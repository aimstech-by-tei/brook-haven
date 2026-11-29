import type { DocumentSectionChunk, ExtractiveAnswer, ExtractiveCitation } from "@/types";

const STOPWORDS = new Set([
  "a", "about", "above", "after", "again", "against", "all", "am", "an", "and",
  "any", "are", "as", "at", "be", "because", "been", "before", "being", "below",
  "between", "both", "but", "by", "can", "could", "did", "do", "does", "doing",
  "down", "during", "each", "few", "for", "from", "further", "had", "has",
  "have", "having", "he", "her", "here", "hers", "herself", "him", "himself",
  "his", "how", "i", "if", "in", "into", "is", "it", "its", "itself", "just",
  "me", "more", "most", "my", "myself", "no", "nor", "not", "now", "of", "off",
  "on", "once", "only", "or", "other", "our", "ours", "ourselves", "out", "over",
  "own", "same", "she", "should", "so", "some", "such", "than", "that", "the",
  "their", "theirs", "them", "themselves", "then", "there", "these", "they",
  "this", "those", "through", "to", "too", "under", "until", "up", "very",
  "was", "we", "were", "what", "when", "where", "which", "while", "who", "whom",
  "why", "will", "with", "would", "you", "your", "yours", "yourself",
  // Natural-language question framing words
  "tell", "explain", "find", "show", "give", "need", "want", "know", "please",
  "regarding", "related", "hoa", "brook", "haven", "brooks", "assemblage",
  "put", "away", "get", "got", "make", "made", "take", "taken", "new", "rule", "rules",
  "allowed", "anything", "something",
]);

/** Synthetic per-document summary chunks: searchable, but never quoted as policy text. */
const SUMMARY_HEADING = "Document Summary";

/**
 * Bidirectional HOA domain thesaurus (raw tokens, stemmed at query time).
 * Expanded terms receive a lower weight than exact user query terms.
 */
const SYNONYM_GROUPS: string[][] = [
  ["trash", "garbage", "refuse", "rubbish", "bin", "bins", "container", "containers", "receptacle", "toter", "toters", "cans", "curbside", "store", "stored", "storage", "remove", "removed"],
  ["recycle", "recycling", "cardboard", "commingled"],
  ["park", "parking", "vehicle", "vehicles", "car", "cars", "truck", "trucks", "van", "commercial", "visitor", "guest", "tow", "towing"],
  ["fence", "fencing", "enclosure", "privacy", "gate", "yard"],
  ["paint", "color", "colors", "stain", "exterior", "siding", "trim", "shutter", "shutters", "door", "roof", "deck", "patio"],
  ["arc", "arb", "architectural", "modification", "alteration", "improvement", "approval", "application", "request", "committee"],
  ["dues", "assessment", "assessments", "fee", "fees", "payment", "pay", "late", "delinquent", "lien", "interest", "collection"],
  ["board", "director", "directors", "officer", "officers", "president", "secretary", "treasurer", "election", "vote", "voting", "proxy", "quorum"],
  ["pet", "pets", "dog", "dogs", "cat", "cats", "animal", "animals", "leash", "waste"],
  ["tree", "trees", "lawn", "grass", "shrub", "landscaping", "mow", "mulch"],
  ["violation", "violations", "fine", "fines", "penalty", "penalties", "hearing", "notice", "compliance", "enforce", "enforcement"],
  ["floorplan", "floor", "plan", "model", "fulton", "pinewood", "princeton", "blueprint", "bedroom", "garage", "square"],
  ["meeting", "minutes", "annual", "special", "agenda", "budget"],
  ["big", "size", "large", "maximum", "max", "dimension", "dimensions", "height", "tall", "high", "feet"],
  ["color", "colour", "colors", "colours", "shade"],
];

/** Standard Porter Stemmer (Martin Porter, 1980). */
export function porterStem(word: string): string {
  let w = word.toLowerCase();
  if (w.length < 3) return w;

  const c = "[^aeiou]";
  const v = "[aeiouy]";
  const C = `${c}[^aeiouy]*`;
  const V = `${v}[aeiou]*`;
  const mgr0 = new RegExp(`^(${C})?${V}${C}`);
  const meq1 = new RegExp(`^(${C})?${V}${C}(${V})?$`);
  const mgr1 = new RegExp(`^(${C})?${V}${C}${V}${C}`);
  const sV = new RegExp(`^(${C})?${v}`);

  let firstCh = "";
  if (w[0] === "y") {
    firstCh = "y";
    w = "Y" + w.slice(1);
  }

  // Step 1a
  if (/^.+?(ss|i)es$/.test(w)) {
    w = w.replace(/^(.+?)(ss|i)es$/, "$1$2");
  } else if (/^.+?[^s]s$/.test(w)) {
    w = w.replace(/^(.+?)([^s])s$/, "$1$2");
  }

  // Step 1b
  let m = /^(.+?)eed$/.exec(w);
  if (m) {
    if (mgr0.test(m[1])) w = w.slice(0, -1);
  } else if ((m = /^(.+?)(ed|ing)$/.exec(w)) && sV.test(m[1])) {
    w = m[1];
    if (/(at|bl|iz)$/.test(w)) {
      w += "e";
    } else if (/([^aeiouylsz])\1$/.test(w)) {
      w = w.slice(0, -1);
    } else if (new RegExp(`^${C}${v}[^aeiouwxy]$`).test(w)) {
      w += "e";
    }
  }

  // Step 1c
  if ((m = /^(.+?)y$/.exec(w)) && sV.test(m[1])) {
    w = m[1] + "i";
  }

  // Step 2
  const step2: Record<string, string> = {
    ational: "ate", tional: "tion", enci: "ence", anci: "ance", izer: "ize",
    bli: "ble", alli: "al", entli: "ent", eli: "e", ousli: "ous",
    ization: "ize", ation: "ate", ator: "ate", alism: "al", iveness: "ive",
    fulness: "ful", ousness: "ous", aliti: "al", iviti: "ive", biliti: "ble",
    logi: "log",
  };
  m = /^(.+?)(ational|tional|enci|anci|izer|bli|alli|entli|eli|ousli|ization|ation|ator|alism|iveness|fulness|ousness|aliti|iviti|biliti|logi)$/.exec(w);
  if (m && mgr0.test(m[1])) {
    w = m[1] + step2[m[2]];
  }

  // Step 3
  const step3: Record<string, string> = {
    icate: "ic", ative: "", alize: "al", iciti: "ic", ical: "ic", ful: "", ness: "",
  };
  m = /^(.+?)(icate|ative|alize|iciti|ical|ful|ness)$/.exec(w);
  if (m && mgr0.test(m[1])) {
    w = m[1] + step3[m[2]];
  }

  // Step 4
  m = /^(.+?)(al|ance|ence|er|ic|able|ible|ant|ement|ment|ent|ou|ism|ate|iti|ous|ive|ize)$/.exec(w);
  if (m) {
    if (mgr1.test(m[1])) w = m[1];
  } else if ((m = /^(.+?)(s|t)(ion)$/.exec(w)) && mgr1.test(m[1] + m[2])) {
    w = m[1] + m[2];
  }

  // Step 5a
  m = /^(.+?)e$/.exec(w);
  if (m) {
    const a = mgr1.test(m[1]);
    const b = meq1.test(m[1]) && !new RegExp(`^${C}${v}[^aeiouwxy]$`).test(m[1]);
    if (a || b) w = m[1];
  }

  // Step 5b
  if (/ll$/.test(w) && mgr1.test(w)) {
    w = w.slice(0, -1);
  }

  if (firstCh === "y") {
    w = "y" + w.slice(1);
  }
  return w;
}

export function tokenizeRaw(text: string): string[] {
  const raw = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const out: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    const tok = raw[i];
    if (tok.length < 2) continue;
    // Treat singular "can" as a noun only when paired with waste nouns; otherwise modal stopword
    if (tok === "can") {
      const prev = raw[i - 1];
      if (prev === "trash" || prev === "garbage" || prev === "rubbish" || prev === "recycling") {
        out.push("cans");
      }
      continue;
    }
    if (!STOPWORDS.has(tok)) {
      out.push(tok);
    }
  }
  return out;
}

export function tokenizeStems(text: string): string[] {
  return tokenizeRaw(text).map(porterStem);
}

// Build stem-level synonym lookup once
const STEM_SYNONYMS = new Map<string, Set<string>>();
for (const group of SYNONYM_GROUPS) {
  const stems = group.map(porterStem);
  for (const s of stems) {
    let set = STEM_SYNONYMS.get(s);
    if (!set) {
      set = new Set<string>();
      STEM_SYNONYMS.set(s, set);
    }
    for (const peer of stems) {
      if (peer !== s) set.add(peer);
    }
  }
}

interface IndexedChunk {
  chunk: DocumentSectionChunk;
  bodyStems: string[];
  bodyTf: Map<string, number>;
  headingTf: Map<string, number>;
  titleTf: Map<string, number>;
  tagsTf: Map<string, number>;
  /** Weighted BM25F pseudo-TF across fields */
  weightedTf: Map<string, number>;
  weightedLen: number;
  tfidfVec: Map<string, number>;
  tfidfNorm: number;
}

export interface SectionSearchHit {
  chunk: DocumentSectionChunk;
  score: number;
  normalizedScore: number;
  bm25Score: number;
  tfidfScore: number;
  matchedTerms: string[];
  snippet: string;
}

export interface SectionSearchResponse {
  hits: SectionSearchHit[];
  answer: ExtractiveAnswer | null;
}

function buildTf(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const t of tokens) {
    tf.set(t, (tf.get(t) ?? 0) + 1);
  }
  return tf;
}

const FIELD_WEIGHTS = {
  body: 1.0,
  heading: 2.5,
  title: 2.0,
  tags: 1.6,
};

const BM25_K1 = 1.5;
const BM25_B = 0.75;

export class ClassicSectionSearchEngine {
  private readonly docs: IndexedChunk[] = [];
  private readonly idf = new Map<string, number>();
  private readonly avgWeightedLen: number;

  constructor(chunks: DocumentSectionChunk[]) {
    const N = chunks.length;
    const df = new Map<string, number>();
    let totalWeightedLen = 0;

    // Pass 1: tokenize fields and compute DF
    for (const chunk of chunks) {
      const bodyStems = tokenizeStems(chunk.text);
      const headingStems = tokenizeStems(chunk.sectionHeading);
      const titleStems = tokenizeStems(chunk.docTitle);
      const tagsStems = tokenizeStems(chunk.tags.join(" "));

      const bodyTf = buildTf(bodyStems);
      const headingTf = buildTf(headingStems);
      const titleTf = buildTf(titleStems);
      const tagsTf = buildTf(tagsStems);

      const weightedTf = new Map<string, number>();
      const addField = (tf: Map<string, number>, w: number) => {
        for (const [term, count] of tf) {
          weightedTf.set(term, (weightedTf.get(term) ?? 0) + count * w);
        }
      };
      addField(bodyTf, FIELD_WEIGHTS.body);
      addField(headingTf, FIELD_WEIGHTS.heading);
      addField(titleTf, FIELD_WEIGHTS.title);
      addField(tagsTf, FIELD_WEIGHTS.tags);

      let weightedLen = 0;
      for (const [term, val] of weightedTf) {
        weightedLen += val;
        df.set(term, (df.get(term) ?? 0) + 1);
      }
      totalWeightedLen += weightedLen;

      this.docs.push({
        chunk,
        bodyStems,
        bodyTf,
        headingTf,
        titleTf,
        tagsTf,
        weightedTf,
        weightedLen,
        tfidfVec: new Map(),
        tfidfNorm: 0,
      });
    }

    this.avgWeightedLen = N > 0 ? totalWeightedLen / N : 1;

    // Pass 2: compute Lucene-style BM25 IDF & L2-normalized sublinear TF-IDF vectors
    for (const [term, docFreq] of df) {
      this.idf.set(term, Math.log(1 + (N - docFreq + 0.5) / (docFreq + 0.5)));
    }

    for (const doc of this.docs) {
      let sqSum = 0;
      for (const [term, wtf] of doc.weightedTf) {
        const termIdf = this.idf.get(term) ?? 0;
        const w = (1 + Math.log(wtf)) * termIdf;
        doc.tfidfVec.set(term, w);
        sqSum += w * w;
      }
      doc.tfidfNorm = Math.sqrt(sqSum) || 1;
    }
  }

  /** Expand raw query into exact stems (weight 1.0) + domain synonyms (weight 0.42). */
  private expandQuery(query: string): {
    rawTokens: string[];
    exactStems: string[];
    termWeights: Map<string, number>;
  } {
    const rawTokens = tokenizeRaw(query);
    const exactStems = Array.from(new Set(rawTokens.map(porterStem)));
    const termWeights = new Map<string, number>();

    for (const stem of exactStems) {
      termWeights.set(stem, 1.0);
      const peers = STEM_SYNONYMS.get(stem);
      if (peers) {
        for (const p of peers) {
          if (!termWeights.has(p)) {
            termWeights.set(p, 0.42);
          }
        }
      }
    }
    return { rawTokens, exactStems, termWeights };
  }

  /** Compute fraction of adjacent query stem pairs appearing within a 4-token window. */
  private proximityBonus(doc: IndexedChunk, exactStems: string[], rawQueryLower: string): number {
    let bonus = 0;
    const textLower = doc.chunk.text.toLowerCase();
    const headingLower = doc.chunk.sectionHeading.toLowerCase();

    if (rawQueryLower.length >= 5) {
      if (headingLower.includes(rawQueryLower)) bonus += 0.6;
      else if (textLower.includes(rawQueryLower)) bonus += 0.45;
    }

    if (exactStems.length >= 2) {
      // Index positions of query stems in body
      const positions = new Map<string, number[]>();
      const setExact = new Set(exactStems);
      for (let i = 0; i < doc.bodyStems.length; i++) {
        const s = doc.bodyStems[i];
        if (setExact.has(s)) {
          let arr = positions.get(s);
          if (!arr) {
            arr = [];
            positions.set(s, arr);
          }
          arr.push(i);
        }
      }

      let pairHits = 0;
      const totalPairs = exactStems.length - 1;
      for (let i = 0; i < exactStems.length - 1; i++) {
        const posA = positions.get(exactStems[i]);
        const posB = positions.get(exactStems[i + 1]);
        if (!posA || !posB) continue;
        let foundClose = false;
        for (const a of posA) {
          for (const b of posB) {
            if (Math.abs(a - b) <= 4) {
              foundClose = true;
              break;
            }
          }
          if (foundClose) break;
        }
        if (foundClose) pairHits++;
      }
      bonus += 0.4 * (pairHits / totalPairs);
    }

    return Math.min(1, bonus);
  }

  /** Extract the best matching 1-2 sentences from a chunk as a focused snippet. */
  private extractBestSnippet(
    chunk: DocumentSectionChunk,
    exactStems: string[],
    termWeights: Map<string, number>
  ): string {
    const sentences = splitSentences(chunk.text);
    if (sentences.length === 0) return chunk.text.slice(0, 260);
    if (sentences.length <= 2 && chunk.text.length <= 320) return chunk.text;

    let bestIdx = 0;
    let bestScore = -1;
    const exactSet = new Set(exactStems);

    for (let i = 0; i < sentences.length; i++) {
      const s = sentences[i];
      const stems = tokenizeStems(s);
      if (stems.length === 0) continue;

      let score = 0;
      const seen = new Set<string>();
      for (const st of stems) {
        const w = termWeights.get(st);
        if (w && !seen.has(st)) {
          seen.add(st);
          score += w * (this.idf.get(st) ?? 1) * (exactSet.has(st) ? 1.5 : 1.0);
        }
      }
      if (/^whereas\b/i.test(s)) score *= 0.7;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    const picked = [sentences[bestIdx]];
    if (bestIdx + 1 < sentences.length && picked[0].length < 150) {
      picked.push(sentences[bestIdx + 1]);
    }
    const joined = picked.join(" ");
    return joined.length > 340 ? `${joined.slice(0, 337).trimEnd()}…` : joined;
  }

  /** Synthesize a grounded extractive answer from top-ranked section sentences. */
  private buildExtractiveAnswer(
    hits: SectionSearchHit[],
    exactStems: string[],
    termWeights: Map<string, number>
  ): ExtractiveAnswer | null {
    if (hits.length === 0 || exactStems.length === 0) return null;

    const candidates: ExtractiveCitation[] = [];
    const seenSentences = new Set<string>();
    const exactSet = new Set(exactStems);

    for (const hit of hits.filter((h) => h.chunk.sectionHeading !== SUMMARY_HEADING).slice(0, 5)) {
      const sentences = splitSentences(hit.chunk.text);
      for (const sentence of sentences) {
        const cleanKey = sentence.toLowerCase().replace(/\s+/g, " ").trim();
        if (cleanKey.length < 35 || seenSentences.has(cleanKey)) continue;

        const stems = tokenizeStems(sentence);
        if (stems.length < 4) continue;

        let exactMatchCount = 0;
        let weightedMatch = 0;
        const uniqueMatched = new Set<string>();

        for (const st of stems) {
          const w = termWeights.get(st);
          if (w && !uniqueMatched.has(st)) {
            uniqueMatched.add(st);
            const idfVal = this.idf.get(st) ?? 1;
            weightedMatch += w * idfVal;
            if (exactSet.has(st)) exactMatchCount++;
          }
        }

        if (uniqueMatched.size === 0) continue;

        const coverage = exactMatchCount / exactSet.size;
        // Boost concrete prescriptive rules (numbers, durations, shall/must/prohibited)
        let ruleSignal = 0;
        if (/\b(\d+|shall|must|prohibited|permitted|allowed|required|within|prior to|towed|fine|days?|hours?|a\.m\.|p\.m\.)\b/i.test(sentence)) {
          ruleSignal += 0.45;
        }
        // Favor authoritative policy/governance/ARC documents over historical minutes
        const cat = hit.chunk.docCategory;
        const authorityBoost =
          cat === "resolutions" || cat === "governance" || cat === "arc" ? 1.25 : 1.0;

        // Reward sentences whose chunk title/heading/text covers more exact query stems
        const chunkStems = new Set([
          ...tokenizeStems(hit.chunk.docTitle),
          ...tokenizeStems(hit.chunk.sectionHeading),
          ...stems,
        ]);
        const chunkExactHits = exactStems.filter((s) => chunkStems.has(s)).length;
        const chunkExactRatio = chunkExactHits / exactSet.size;

        // Penalize purely introductory recitals ("WHEREAS ...") so operative clauses win
        const recitalPenalty = /^whereas\b/i.test(sentence) ? 0.5 : 1.0;

        const score =
          (weightedMatch * (1 + coverage) + ruleSignal) *
          recitalPenalty *
          authorityBoost *
          (0.5 + 0.5 * chunkExactRatio) *
          (0.55 + 0.45 * hit.normalizedScore);

        seenSentences.add(cleanKey);
        candidates.push({
          chunkId: hit.chunk.id,
          docId: hit.chunk.docId,
          docTitle: hit.chunk.docTitle,
          sectionHeading: hit.chunk.sectionHeading,
          pageStart: hit.chunk.pageStart,
          pageEnd: hit.chunk.pageEnd,
          filePath: hit.chunk.filePath,
          format: hit.chunk.format,
          sentence: sentence.length > 360 ? `${sentence.slice(0, 357).trimEnd()}…` : sentence,
          score,
        });
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.score - a.score);

    // Pick up to 3 diverse citations (preferring at most 2 from the same chunk)
    const selected: ExtractiveCitation[] = [];
    const perChunk = new Map<string, number>();
    for (const c of candidates) {
      const count = perChunk.get(c.chunkId) ?? 0;
      if (count >= 2) continue;
      selected.push(c);
      perChunk.set(c.chunkId, count + 1);
      if (selected.length >= 3) break;
    }

    const topScore = hits[0]?.normalizedScore ?? 0;
    const confidence: "high" | "medium" | "low" =
      topScore >= 0.72 && selected.length >= 1 ? "high" : topScore >= 0.45 ? "medium" : "low";

    return { citations: selected, confidence };
  }

  search(
    query: string,
    options?: { limit?: number; docCategory?: string; includeAnswer?: boolean }
  ): SectionSearchResponse {
    const trimmed = query.trim();
    if (!trimmed) return { hits: [], answer: null };

    const limit = options?.limit ?? 15;
    const docCategory = options?.docCategory;
    const includeAnswer = options?.includeAnswer ?? true;

    const { rawTokens, exactStems, termWeights } = this.expandQuery(trimmed);
    if (exactStems.length === 0) return { hits: [], answer: null };

    const rawQueryLower = rawTokens.join(" ");

    // Build query TF-IDF vector
    const qTfidf = new Map<string, number>();
    let qSq = 0;
    for (const [term, w] of termWeights) {
      const val = w * (this.idf.get(term) ?? 0.5);
      qTfidf.set(term, val);
      qSq += val * val;
    }
    const qNorm = Math.sqrt(qSq) || 1;

    const rawResults: Array<{
      doc: IndexedChunk;
      bm25: number;
      tfidf: number;
      prox: number;
      matchedTerms: string[];
    }> = [];

    for (const doc of this.docs) {
      if (docCategory && docCategory !== "all" && doc.chunk.docCategory !== docCategory) {
        continue;
      }

      let bm25 = 0;
      let dot = 0;
      const matched = new Set<string>();
      const lenNorm = 1 - BM25_B + BM25_B * (doc.weightedLen / this.avgWeightedLen);

      for (const [term, qWeight] of termWeights) {
        const wtf = doc.weightedTf.get(term);
        if (!wtf) continue;

        const idfVal = this.idf.get(term) ?? 0;
        bm25 += qWeight * idfVal * ((wtf * (BM25_K1 + 1)) / (wtf + BM25_K1 * lenNorm));

        const dTfidf = doc.tfidfVec.get(term) ?? 0;
        const qVal = qTfidf.get(term) ?? 0;
        dot += dTfidf * qVal;

        matched.add(term);
      }

      if (bm25 <= 0) continue;

      const tfidf = dot / (doc.tfidfNorm * qNorm);
      const prox = this.proximityBonus(doc, exactStems, rawQueryLower);

      // Require at least one exact stem match unless query only matched synonyms strongly
      const hasExact = exactStems.some((s) => doc.weightedTf.has(s));
      if (!hasExact && tfidf < 0.08) continue;

      rawResults.push({
        doc,
        bm25,
        tfidf,
        prox,
        matchedTerms: Array.from(matched),
      });
    }

    if (rawResults.length === 0) return { hits: [], answer: null };

    const maxBm25 = Math.max(...rawResults.map((r) => r.bm25), 1e-6);
    const maxTfidf = Math.max(...rawResults.map((r) => r.tfidf), 1e-6);

    // IDF-weighted share of the user's own (non-synonym) terms each section contains.
    const exactIdfTotal = exactStems.reduce((sum, s) => sum + (this.idf.get(s) ?? 0.5), 0) || 1;

    const scored: SectionSearchHit[] = rawResults.map((r) => {
      const bm25Norm = r.bm25 / maxBm25;
      const tfidfNorm = r.tfidf / maxTfidf;
      let combined = 0.55 * bm25Norm + 0.30 * tfidfNorm + 0.15 * r.prox;

      let covered = 0;
      let headingCovered = 0;
      for (const s of exactStems) {
        const w = this.idf.get(s) ?? 0.5;
        if (r.doc.weightedTf.has(s)) covered += w;
        if (r.doc.headingTf.has(s)) headingCovered += w;
      }
      combined *= 0.35 + 0.65 * (covered / exactIdfTotal);
      combined *= 1 + 0.6 * (headingCovered / exactIdfTotal);
      if (r.doc.chunk.sectionHeading === SUMMARY_HEADING) combined *= 0.8;

      return {
        chunk: r.doc.chunk,
        score: combined,
        normalizedScore: Math.min(1, combined),
        bm25Score: r.bm25,
        tfidfScore: r.tfidf,
        matchedTerms: r.matchedTerms,
        snippet: this.extractBestSnippet(r.doc.chunk, exactStems, termWeights),
      };
    });

    scored.sort((a, b) => b.score - a.score || b.bm25Score - a.bm25Score);

    // Diversity: each further hit from the same document, and especially from another
    // part of the same section, is damped so one long document doesn't flood the list.
    const perDoc = new Map<string, number>();
    const perSection = new Map<string, number>();
    for (const hit of scored) {
      const sectionKey = `${hit.chunk.docId}|${hit.chunk.sectionHeading.replace(/ \(part \d+\)$/, "")}`;
      const d = perDoc.get(hit.chunk.docId) ?? 0;
      const sec = perSection.get(sectionKey) ?? 0;
      hit.score *= Math.pow(0.9, d) * Math.pow(0.7, sec);
      perDoc.set(hit.chunk.docId, d + 1);
      perSection.set(sectionKey, sec + 1);
    }
    scored.sort((a, b) => b.score - a.score || b.bm25Score - a.bm25Score);
    const topCombined = scored[0]?.score || 1;
    for (const hit of scored) {
      // Display score: relative to the best hit, capped by how well that best hit matched.
      hit.normalizedScore = Math.min(1, (hit.score / topCombined) * Math.min(1, topCombined + 0.25));
    }

    // Quality threshold relative to top hit and absolute BM25 floor
    const topAbs = scored[0]?.bm25Score ?? 0;
    const filtered = scored
      .filter((h) => h.bm25Score >= Math.max(0.8, topAbs * 0.22))
      .slice(0, limit);

    const answer = includeAnswer
      ? this.buildExtractiveAnswer(filtered, exactStems, termWeights)
      : null;

    return { hits: filtered, answer };
  }
}

function splitSentences(text: string): string[] {
  return text
    .replace(/\n+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z0-9("])/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}
