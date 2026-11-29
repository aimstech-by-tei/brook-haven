"""Build a section-level search index from downloaded_documents/ (run locally).

Pipeline
  1. Extract text page by page: native PDF text, Tesseract OCR (via PyMuPDF)
     for scanned pages, DOCX paragraphs, CSV rows. OCR output is cached in
     .index-cache/ keyed by file hash, so rebuilds only re-OCR changed files.
  2. Build a corpus vocabulary and use it to drop OCR noise (recorder stamps,
     garbled lines, gibberish headings).
  3. Segment each document into a heading hierarchy:
       level 1  ARTICLE n / standalone ALL-CAPS titles / DOCX headings
       level 2  Section n / "1." / "II." / inline "TOPIC - text" labels
     e.g. "Article VI — Use Restrictions › Section 5 — Trash".
  4. Split long sections into sentence-aligned chunks with overlap and write
     src/data/documentSectionsIndex.json, which the /api/search route loads.

Usage:  npm run index:docs     (or: python scripts/build_document_index.py)
"""

from __future__ import annotations

import csv
import datetime as dt
import hashlib
import json
import os
import re
import shutil
import zipfile
import xml.etree.ElementTree as ET
from collections import Counter
from dataclasses import asdict, dataclass
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parent.parent
DOCS_DIR = ROOT / "downloaded_documents"
DOCUMENTS_TS = ROOT / "src" / "data" / "documents.ts"
OUTPUT_JSON = ROOT / "src" / "data" / "documentSectionsIndex.json"
CACHE_DIR = ROOT / ".index-cache"

INDEX_VERSION = 2
OCR_DPI = 300
MIN_NATIVE_CHARS_PER_PAGE = 50
TARGET_CHUNK_WORDS = 200
MAX_CHUNK_WORDS = 300
OVERLAP_WORDS = 25
MIN_CHUNK_QUALITY = 0.55  # share of tokens that are real corpus words

WORD_NS = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "in", "is",
    "it", "of", "on", "or", "the", "to", "was", "were", "with", "this", "that",
}
KEEP_UPPER = {"HOA", "ARB", "ARC", "ASG", "BRL", "CMG", "VA", "LLC", "LLP", "USA", "II", "III", "IV",
              "VI", "VII", "VIII", "IX", "XI", "XII", "XIII", "XIV", "XV"}
SMALL_WORDS = {"a", "an", "and", "as", "at", "but", "by", "for", "in", "of", "on", "or", "the", "to", "with"}

# Lines that are recorder stamps / page furniture, never content.
NOISE_LINE_RE = re.compile(
    r"(\bpa[gn]e:?\s*\S{1,3}\s*of\s*\d+\b|\binstr\b|\binetr\b|deed book|instrument no|"
    r"^\s*(?:page\s*)?\d{1,3}\s*$|^[\W_]{1,6}$)",
    re.IGNORECASE,
)


# --------------------------------------------------------------------------- data


@dataclass
class DocMeta:
    id: str
    title: str
    fileName: str
    filePath: str
    category: str
    format: str
    date: str
    tags: list[str]
    description: str = ""


@dataclass
class SectionChunk:
    id: str
    docId: str
    docTitle: str
    docCategory: str
    fileName: str
    filePath: str
    format: str
    date: str
    tags: list[str]
    sectionHeading: str
    pageStart: int
    pageEnd: int
    ocrUsed: bool
    text: str


@dataclass
class Line:
    text: str
    page: int
    ocr: bool
    heading_hint: bool = False  # DOCX heading style / bold paragraph


@dataclass
class Unit:
    text: str
    page: int
    ocr: bool
    level: int = 0  # 0 = body, 1/2 = heading level
    kind: str = ""  # article | caps | section | topic | numbered | docx


# --------------------------------------------------------------------- metadata


def load_document_metadata() -> dict[str, DocMeta]:
    """Parse src/data/documents.ts object literals keyed by fileName."""
    raw = DOCUMENTS_TS.read_text(encoding="utf-8")
    block_re = re.compile(r"\{([^{}]*?fileName:\s*\"[^\"]+\"[^{}]*?)\}", re.DOTALL)

    def field(block: str, name: str) -> str | None:
        m = re.search(rf"\b{name}:\s*\"((?:[^\"\\]|\\.)*)\"", block)
        return m.group(1) if m else None

    metas: dict[str, DocMeta] = {}
    for m in block_re.finditer(raw):
        block = m.group(1)
        file_name, doc_id, title, file_path = (field(block, k) for k in ("fileName", "id", "title", "filePath"))
        if not (file_name and doc_id and title and file_path):
            continue
        tags_m = re.search(r"tags:\s*\[([^\]]*)\]", block, re.DOTALL)
        metas[file_name] = DocMeta(
            id=doc_id,
            title=title,
            fileName=file_name,
            filePath=file_path,
            category=field(block, "category") or "governance",
            format=field(block, "format") or "pdf",
            date=field(block, "date") or "",
            tags=re.findall(r"\"([^\"]+)\"", tags_m.group(1)) if tags_m else [],
            description=field(block, "description") or "",
        )

    metas.setdefault(
        "Board_Directory.csv",
        DocMeta(
            id="doc-board-directory-csv",
            title="Board of Directors Directory",
            fileName="Board_Directory.csv",
            filePath="/directory",
            category="governance",
            format="csv",
            date="Current Term",
            tags=["board", "directors", "directory", "email", "term", "contact"],
            description="Current Brook Haven board members, positions, terms and contact emails.",
        ),
    )
    return metas


# ------------------------------------------------------------------- extraction


def configure_tesseract() -> None:
    if os.environ.get("TESSDATA_PREFIX"):
        return
    candidates = [Path(r"C:\Program Files\Tesseract-OCR\tessdata"), Path(r"C:\Program Files (x86)\Tesseract-OCR\tessdata")]
    tess_bin = shutil.which("tesseract")
    if tess_bin:
        candidates.insert(0, Path(tess_bin).parent / "tessdata")
    for c in candidates:
        if c.exists():
            os.environ["TESSDATA_PREFIX"] = str(c)
            return


def file_hash(path: Path) -> str:
    return hashlib.sha1(path.read_bytes()).hexdigest()


def extract_pdf_pages(pdf_path: Path) -> list[tuple[int, str, bool]]:
    """Return [(page_number, text, ocr_used)], OCR-ing sparse pages. Cached by file hash."""
    CACHE_DIR.mkdir(exist_ok=True)
    cache_file = CACHE_DIR / f"{pdf_path.stem}.{file_hash(pdf_path)[:12]}.dpi{OCR_DPI}.json"
    if cache_file.exists():
        return [tuple(p) for p in json.loads(cache_file.read_text(encoding="utf-8"))]

    pages: list[tuple[int, str, bool]] = []
    with pymupdf.open(pdf_path) as doc:
        for idx, page in enumerate(doc):
            text = page.get_text("text") or ""
            ocr = False
            if len(re.sub(r"\s+", "", text)) < MIN_NATIVE_CHARS_PER_PAGE:
                tp = page.get_textpage_ocr(language="eng", dpi=OCR_DPI, full=True)
                text = page.get_text("text", textpage=tp) or ""
                ocr = True
            pages.append((idx + 1, text, ocr))
    cache_file.write_text(json.dumps(pages, ensure_ascii=False), encoding="utf-8")
    return pages


def fix_ocr_spacing(text: str) -> str:
    """Split words Tesseract glued together ("ofthe", "ofAssessments", "shail")."""
    text = re.sub(r"\bof(the|a|an|any|each|such|this|its|his|their|either|all|said|record)\b", r"of \1", text)
    text = re.sub(r"\b(of|to|in|on|by|for|at|from|with|upon)(the)\b", r"\1 \2", text)
    text = re.sub(r"\bof([A-Z][a-z]{2,})", r"of \1", text)
    text = re.sub(r"\b(in|on|for)([A-Z][a-z]{2,})", r"\1 \2", text)
    for wrong, right in {
        "shail": "shall", "shalt": "shall", "Mernber": "Member", "inwriting": "in writing",
        "anyother": "any other", "approvedin": "approved in", "writingby": "writing by",
        "assumedby": "assumed by", "areasonable": "a reasonable", "aDeclarant": "a Declarant",
    }.items():
        text = re.sub(rf"\b{wrong}\b", right, text)
    text = re.sub(r"\bSection(\d)", r"Section \1", text)
    text = re.sub(r"\bARB(is|has|shall|may)\b", r"ARB \1", text)
    return text


def normalize_line(ln: str, ocr: bool) -> str:
    ln = ln.replace("\u00a0", " ").replace("\ufb01", "fi").replace("\ufb02", "fl")
    ln = ln.replace("\u2014", " - ").replace("\u2013", "-").replace("\u25a0", " ")
    ln = re.sub(r"[“”]", '"', ln)
    ln = re.sub(r"[‘’]", "'", ln)
    if ocr:
        # Margin artefacts: leading/trailing stray single chars and pipes
        ln = re.sub(r"^(?:[|!;:.,'`°~^_{}\[\]ei]\s+)+", "", ln)
        ln = re.sub(r"(?:\s+[|!;:'`°~^_{}\[\]ij])+$", "", ln)
        ln = re.sub(r"\s[|!]\s", " ", ln)
        ln = fix_ocr_spacing(ln)
    return re.sub(r"[ \t]+", " ", ln).strip()


def pdf_lines(path: Path) -> list[Line]:
    lines: list[Line] = []
    for page, text, ocr in extract_pdf_pages(path):
        text = re.sub(r"-\n([a-z])", r"\1", text.replace("\r", ""))
        for raw in text.split("\n"):
            ln = normalize_line(raw, ocr)
            lines.append(Line(ln, page, ocr))
    return lines


def docx_lines(path: Path) -> list[Line]:
    with zipfile.ZipFile(path) as zf:
        root = ET.fromstring(zf.read("word/document.xml"))
    w = f"{{{WORD_NS['w']}}}"
    out: list[Line] = []
    for p in root.iter(f"{w}p"):
        txt = re.sub(r"\s+", " ", "".join(t.text or "" for t in p.iter(f"{w}t"))).strip()
        if not txt:
            out.append(Line("", 1, False))
            continue
        style_el = p.find(f"./{w}pPr/{w}pStyle")
        style = style_el.attrib.get(f"{w}val", "") if style_el is not None else ""
        runs = [r for r in p.iter(f"{w}r") if "".join(t.text or "" for t in r.iter(f"{w}t")).strip()]
        all_bold = bool(runs) and all(r.find(f"./{w}rPr/{w}b") is not None for r in runs)
        hint = (bool(re.search(r"heading|title", style, re.I)) or all_bold) and len(txt.split()) <= 12 and not txt.endswith(".")
        out.append(Line(normalize_line(txt, False), 1, False, heading_hint=hint))
    return out


def csv_units(path: Path) -> list[Unit]:
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    units = [Unit("Board Members Directory", 1, False, level=1, kind="caps")]
    for row in rows:
        parts = [f"{k}: {v.strip()}" for k, v in row.items() if k and v and v.strip()]
        if parts:
            units.append(Unit(" | ".join(parts) + ".", 1, False))
    return units


# ---------------------------------------------------------- vocabulary & quality


def tokens(text: str) -> list[str]:
    return re.findall(r"[a-z]+", text.lower())


class Vocabulary:
    def __init__(self, texts: list[str]):
        self.freq = Counter(t for txt in texts for t in tokens(txt) if len(t) >= 2)

    def is_word(self, tok: str, min_freq: int = 3) -> bool:
        tok = tok.lower()
        return len(tok) >= 2 and re.search(r"[aeiouy]", tok) is not None and self.freq[tok] >= min_freq

    def quality(self, text: str) -> float:
        toks = re.findall(r"\S+", text)
        if not toks:
            return 0.0
        good = sum(1 for t in toks if (w := re.sub(r"[^A-Za-z]", "", t)) and self.is_word(w))
        return good / len(toks)


# ------------------------------------------------------------- heading detection

ARTICLE_RE = re.compile(r"^ARTICLE\s+([IVXLTl1]{1,6}|\d{1,2})\b\.?\s*[-:.]?\s*(.*)$")
SECTION_RE = re.compile(r"^SECTION\s+(\d{1,2}(?:\.\d+)?)\s*[.,:\-]?\s*(.*)$", re.IGNORECASE)
ROMAN_RE = re.compile(r"^([IVX]{1,5})\.\s+([A-Z][A-Za-z0-9 ,&/'()\-]{2,80})$")
NUMBERED_RE = re.compile(r"^(\d{1,2})\.\s+([A-Z][A-Za-z ,&/'()\-]{3,60}):?$")
TOPIC_RE = re.compile(r"^([A-Z][A-Z0-9,/&'()]*(?:[ \-][A-Z0-9,/&'()]+){0,7})\s*[-:]\s*(.*)$")
RESOLVED_RE = re.compile(r"^NOW,?\s+THEREFORE,?\s+BE\s+IT\s+RESOLVED", re.IGNORECASE)


def is_caps_heading(s: str, vocab: Vocabulary) -> bool:
    if s.endswith(".") or s.startswith("WHEREAS") or len(s) > 90:
        return False
    letters = [c for c in s if c.isalpha()]
    if len(letters) < 4 or s.upper() != s or sum(c.isalpha() or c in " ,&'/-()" for c in s) / len(s) < 0.9:
        return False
    words = [w for w in tokens(s) if len(w) >= 2]
    content = [w for w in words if w not in STOPWORDS]
    if not content or len(words) > 12:
        return False
    return sum(vocab.is_word(w) for w in content) / len(content) >= 0.75


def classify(line: Line, vocab: Vocabulary) -> list[Unit]:
    """Turn one line into a heading unit, a body unit, or a heading + body pair."""
    s, p, o = line.text, line.page, line.ocr
    if (m := ARTICLE_RE.match(s)) and len(s) <= 90:
        title = m.group(2).strip(" .:-")
        num = m.group(1)
        num = str(int(num)) if num.isdigit() else re.sub(r"[Tl1]", "I", num.upper())  # OCR: "XT" -> "XI"
        if num.isdigit():
            num = to_roman(int(num))
        return [Unit(f"Article {num}" + (f" - {smart_title(title)}" if title else ""), p, o, 1, "article")]
    if (m := SECTION_RE.match(s)):
        rest = m.group(2).strip()
        head = Unit(f"Section {m.group(1)}", p, o, 2, "section")
        return [head, Unit(rest, p, o)] if rest else [head]
    if RESOLVED_RE.match(s):
        return [Unit("Adopted Policy", p, o, 2, "numbered"), Unit(s, p, o)]
    if (m := ROMAN_RE.match(s)) and vocab.quality(m.group(2)) >= 0.6:
        return [Unit(f"{m.group(1)}. {m.group(2).strip(' :')}", p, o, 2, "numbered")]
    if (m := NUMBERED_RE.match(s)) and vocab.quality(m.group(2)) >= 0.6:
        return [Unit(f"{m.group(1)}. {m.group(2).strip(' :')}", p, o, 2, "numbered")]
    if (m := TOPIC_RE.match(s)):
        label = m.group(1).strip(" -,")
        label_words = tokens(label)
        if (
            sum(c.isalpha() for c in label) >= 4
            and not re.fullmatch(r"[IVX]+", label)
            and label.upper() == label
            and 1 <= len(label_words) <= 6
            # Topic labels are often rare words ("ANTENNAS", "CLOTHESLINES"): only require word-like tokens.
            and all(re.search(r"[aeiouy]", w) and (len(w) >= 3 or w in STOPWORDS) for w in label_words)
            and (m.group(2) == "" or m.group(2)[:1].isupper() or m.group(2)[:1] == "(")
            and not (m.group(2) == "" and is_caps_heading(s, vocab) and not s.rstrip().endswith(("-", ":")))
        ):
            body = m.group(2).strip()
            head = Unit(label, p, o, 2, "topic")
            return [head, Unit(body, p, o)] if body else [head]
    if line.heading_hint or is_caps_heading(s, vocab):
        return [Unit(s.strip(" :-"), p, o, 1, "caps" if not line.heading_hint else "docx")]
    return [Unit(s, p, o)]


ROMAN_VALUES = [(10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")]


def to_roman(n: int) -> str:
    out = ""
    for value, sym in ROMAN_VALUES:
        while n >= value:
            out, n = out + sym, n - value
    return out


def from_roman(s: str) -> int | None:
    vals = {"I": 1, "V": 5, "X": 10, "L": 50}
    if not s or any(c not in vals for c in s):
        return None
    total = 0
    for i, c in enumerate(s):
        v = vals[c]
        total += -v if i + 1 < len(s) and vals[s[i + 1]] > v else v
    return total


def article_number(heading: str) -> int | None:
    m = re.match(r"^Article ([IVXL]+)\b", heading)
    return from_roman(m.group(1)) if m else None


def section_number(heading: str) -> int | None:
    m = re.match(r"^Section (\d+)", heading)
    return int(m.group(1)) if m else None


def smart_title(s: str) -> str:
    """'COVENANT FOR MAINTENANCE ASSESSMENTS' -> 'Covenant for Maintenance Assessments'."""
    if s.upper() != s:
        return s
    out = []
    for i, word in enumerate(s.split()):
        core = re.sub(r"[^A-Za-z]", "", word)
        if core in KEEP_UPPER:
            out.append(word)
        elif i > 0 and core.lower() in SMALL_WORDS:
            out.append(word.lower())
        else:
            out.append("-".join(part.capitalize() for part in word.lower().split("-")))
    return " ".join(out)


# ------------------------------------------------------------------ segmentation


@dataclass
class Section:
    l1: str | None
    l2: str | None
    units: list[Unit]


def lines_to_units(lines: list[Line], vocab: Vocabulary) -> list[Unit]:
    """Classify lines, drop noise, and merge wrapped body lines into paragraphs."""
    units: list[Unit] = []
    para: list[Line] = []

    def flush() -> None:
        if para:
            units.append(Unit(" ".join(l.text for l in para), para[0].page, any(l.ocr for l in para)))
            para.clear()

    for line in lines:
        s = line.text
        if not s:
            flush()
            continue
        if NOISE_LINE_RE.search(s) and len(s) < 60:
            continue
        # Short OCR fragments with no real words are margin noise ("iete oe", "RAAT").
        if line.ocr and len(s) < 25 and vocab.quality(s) < 0.5:
            continue
        for u in classify(line, vocab):
            if u.level:
                flush()
                units.append(u)
            else:
                para.append(Line(u.text, u.page, u.ocr))
    flush()

    # "Section 3" at the start of a wrapped line ("...under Sections 3 / or 4 shall...") is not a heading.
    for i, u in enumerate(units):
        nxt = units[i + 1] if i + 1 < len(units) else None
        if u.kind == "section" and nxt is not None and not nxt.level and nxt.text[:1].islower():
            u.level, u.kind = 0, ""
            nxt.text = f"{u.text} {nxt.text}"
            u.text = ""
    return [u for u in units if u.level or u.text]


def segment(units: list[Unit]) -> list[Section]:
    sections: list[Section] = []
    l1: str | None = None
    l2: str | None = None
    buf: list[Unit] = []
    last_heading: Unit | None = None  # heading seen with (almost) no body since
    noise_words = 0
    article_mode = sum(u.kind == "article" for u in units) >= 2
    art: int | None = None  # current article number (explicit or inferred)
    last_sec: int | None = None

    # Lookahead helpers for inferring article headings that OCR dropped.
    next_explicit: list[int | None] = [None] * (len(units) + 1)
    for i in range(len(units) - 1, -1, -1):
        n = article_number(units[i].text) if units[i].kind == "article" else None
        next_explicit[i] = n if n is not None else next_explicit[i + 1]

    def followed_by_sections(i: int) -> bool:
        for u in units[i + 1 :]:
            if u.level == 1:
                return False
            if u.kind == "section":
                return True
        return False

    def close() -> None:
        nonlocal buf
        if buf:
            sections.append(Section(l1, l2, buf))
            buf = []

    for i, u in enumerate(units):
        if not u.level:
            buf.append(u)
            noise_words += len(u.text.split())
            if noise_words >= 8:
                last_heading = None
            continue

        if u.level == 1:
            # "ARTICLE III" followed by "MEMBERSHIP AND VOTING RIGHTS" -> one heading;
            # also join wrapped caps headings ("... MOBILE HOMES OR" / "RECREATIONAL VEHICLES").
            if last_heading is not None and last_heading.level == 1 and (
                (last_heading.kind == "article" and " - " not in (l1 or ""))
                or (last_heading.kind == "caps" and re.search(r"(\bOR|\bAND|,|\bOF)$", (l1 or "").upper()))
            ):
                joiner = " - " if last_heading.kind == "article" else " "
                l1 = f"{l1}{joiner}{smart_title(u.text)}"
                last_heading = Unit(l1, u.page, u.ocr, 1, "caps")
                buf, noise_words = [], 0  # drop the stray fragment between number and title
                continue
            close()
            l2, last_sec = None, None
            if u.kind == "article":
                art = article_number(u.text)
                l1 = u.text
            elif article_mode and art is not None and (
                (next_explicit[i + 1] is not None and next_explicit[i + 1] > art + 1) or followed_by_sections(i)
            ):
                # Title-only article heading (OCR lost "ARTICLE n"): number it from context.
                art += 1
                l1 = f"Article {to_roman(art)} - {smart_title(u.text)}"
                u = Unit(l1, u.page, u.ocr, 1, "article")
            else:
                l1 = smart_title(u.text)
        else:
            close()
            sec = section_number(u.text) if u.kind == "section" else None
            if sec == 1 and last_sec is not None and art is not None and article_mode:
                # Numbering restarted without an article heading: a new article began.
                art += 1
                l1 = f"Article {to_roman(art)}"
            if sec is not None:
                last_sec = sec
            l2 = smart_title(u.text) if u.kind == "topic" else u.text
        last_heading = u
        noise_words = 0
    close()
    return sections


def heading_for(sec: Section) -> tuple[str, list[Unit]]:
    """Build 'L1 › L2 - Title', lifting a short leading title sentence into the heading."""
    units = sec.units
    l2 = sec.l2
    if l2 and re.fullmatch(r"Section [\d.]+", l2) and units:
        first = units[0].text
        m = re.match(r"^([A-Z][^.;:]{2,90}?)[.:]\s+(.*)$", first)
        if m and len(m.group(1).split()) <= 12:
            l2 = f"{l2} - {m.group(1).strip()}"
    parts = [p for p in (sec.l1, l2) if p]
    return (" › ".join(parts) if parts else "Overview"), units


# ---------------------------------------------------------------------- chunking


def split_sentences(text: str) -> list[str]:
    sents = re.split(r"(?<=[.!?;])\s+(?=[A-Z0-9(\"])", text.strip())
    return [s.strip() for s in sents if s.strip()]


def make_chunks(meta: DocMeta, sections: list[Section], vocab: Vocabulary) -> list[SectionChunk]:
    chunks: list[SectionChunk] = []

    def emit(heading: str, text: str, pages: list[int], ocr: bool) -> None:
        text = re.sub(r"\s+", " ", text).strip()
        if len(text) < 30 or vocab.quality(text) < MIN_CHUNK_QUALITY:
            return
        chunks.append(
            SectionChunk(
                id=f"{meta.id}-s{len(chunks) + 1:03d}",
                docId=meta.id,
                docTitle=meta.title,
                docCategory=meta.category,
                fileName=meta.fileName,
                filePath=meta.filePath,
                format=meta.format,
                date=meta.date,
                tags=meta.tags,
                sectionHeading=heading,
                pageStart=min(pages),
                pageEnd=max(pages),
                ocrUsed=ocr,
                text=text,
            )
        )

    # A summary chunk makes every file findable by its catalogue description.
    if meta.description:
        emit("Document Summary", f"{meta.title}. {meta.description}", [1], False)

    for sec in sections:
        heading, units = heading_for(sec)
        sents: list[tuple[str, int, bool]] = [(s, u.page, u.ocr) for u in units for s in split_sentences(u.text)]
        total = sum(len(s.split()) for s, _, _ in sents)
        if total <= MAX_CHUNK_WORDS:
            emit(heading, " ".join(s for s, _, _ in sents), [p for _, p, _ in sents] or [1], any(o for *_, o in sents))
            continue

        i, part = 0, 0
        while i < len(sents):
            j, words = i, 0
            while j < len(sents) and (j == i or words + len(sents[j][0].split()) <= TARGET_CHUNK_WORDS):
                words += len(sents[j][0].split())
                j += 1
            part += 1
            window = sents[i:j]
            emit(f"{heading} (part {part})", " ".join(s for s, _, _ in window), [p for _, p, _ in window], any(o for *_, o in window))
            if j >= len(sents):
                break
            k, back = j - 1, 0
            while k > i and back < OVERLAP_WORDS:
                back += len(sents[k][0].split())
                k -= 1
            i = max(i + 1, k + 1)
    return chunks


# -------------------------------------------------------------------------- main


def main() -> None:
    configure_tesseract()
    metas = load_document_metadata()
    files = sorted(p for p in DOCS_DIR.iterdir() if p.is_file())
    print(f"Indexing {len(files)} files from {DOCS_DIR.relative_to(ROOT)} ...")

    raw: dict[Path, list[Line] | list[Unit]] = {}
    for path in files:
        if path.name not in metas:
            print(f"  [SKIP] no metadata entry in documents.ts for {path.name}")
            continue
        ext = path.suffix.lower()
        if ext == ".pdf":
            raw[path] = pdf_lines(path)
        elif ext == ".docx":
            raw[path] = docx_lines(path)
        elif ext == ".csv":
            raw[path] = csv_units(path)
        else:
            print(f"  [SKIP] unsupported file type: {path.name}")

    vocab = Vocabulary([x.text for items in raw.values() for x in items])

    all_chunks: list[SectionChunk] = []
    for path, items in raw.items():
        meta = metas[path.name]
        units = items if path.suffix.lower() == ".csv" else lines_to_units(items, vocab)  # type: ignore[arg-type]
        if meta.category == "floor-plans":
            # Labels pulled out of the drawings ("REC. ROOM", "OPT. AREAWAY") are not section headings.
            units = [Unit(u.text, u.page, u.ocr) for u in units]
        chunks = make_chunks(meta, segment(units), vocab)  # type: ignore[arg-type]
        ocr_pages = sorted({u.page for u in units if u.ocr})
        note = f"  (OCR: {len(ocr_pages)} pages)" if ocr_pages else ""
        print(f"  [OK] {path.name:48s} -> {len(chunks):3d} sections{note}")
        all_chunks.extend(chunks)

    payload = {
        "version": INDEX_VERSION,
        "generatedAt": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "documentCount": len({c.docId for c in all_chunks}),
        "sectionCount": len(all_chunks),
        "sections": [asdict(c) for c in all_chunks],
    }
    OUTPUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    kb = OUTPUT_JSON.stat().st_size / 1024
    print(f"\nWrote {OUTPUT_JSON.relative_to(ROOT)}: {len(all_chunks)} sections, {payload['documentCount']} documents, {kb:.0f} KB")


if __name__ == "__main__":
    main()
