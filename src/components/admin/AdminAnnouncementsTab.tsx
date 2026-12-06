"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  Calendar,
  Edit3,
  ExternalLink,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import {
  ANNOUNCEMENT_CATEGORIES,
  buildAnnouncementSummary,
  formatAnnouncementDisplayDate,
  slugifyAnnouncementTitle,
} from "@/lib/announcementHelpers";
import { deleteAnnouncement, saveAnnouncement } from "@/lib/firebase/adminClient";
import type { Announcement, AnnouncementCategory } from "@/types";

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15";

const EMPTY_ANNOUNCEMENT: Announcement = {
  id: "",
  slug: "",
  title: "",
  isoDate: new Date().toISOString().slice(0, 10),
  date: "",
  displayDate: "",
  year: "",
  category: "Notice",
  important: false,
  summary: "",
  body: [],
  readingMinutes: 1,
};

function AnnouncementModalForm({
  initial,
  onClose,
  onSaved,
  onNotify,
}: {
  initial: Announcement;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onNotify: (kind: "success" | "error", msg: string) => void;
}) {
  const isNew = !initial.id;
  const [title, setTitle] = React.useState(initial.title);
  const [slug, setSlug] = React.useState(initial.slug);
  const [slugTouched, setSlugTouched] = React.useState(!isNew);
  const [isoDate, setIsoDate] = React.useState(
    initial.isoDate || new Date().toISOString().slice(0, 10)
  );
  const [category, setCategory] = React.useState<AnnouncementCategory>(initial.category);
  const [important, setImportant] = React.useState(Boolean(initial.important));
  const [bodyText, setBodyText] = React.useState(initial.body.join("\n\n"));
  const [customSummary, setCustomSummary] = React.useState(isNew ? "" : initial.summary);
  const [saving, setSaving] = React.useState(false);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugifyAnnouncementTitle(val));
    }
  };

  const handleSlugChange = (val: string) => {
    setSlugTouched(true);
    setSlug(
      val
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+/, "")
    );
  };

  const paragraphs = React.useMemo(
    () =>
      bodyText
        .split(/\n{2,}/)
        .map((p) => p.replace(/\n+/g, " ").trim())
        .filter(Boolean),
    [bodyText]
  );

  const { displayDate } = formatAnnouncementDisplayDate(isoDate);
  const autoSummary = buildAnnouncementSummary(paragraphs, category, displayDate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanSlug = slug.trim().replace(/^-+|-+$/g, "");
    if (!cleanTitle) {
      onNotify("error", "Announcement title is required.");
      return;
    }
    if (!/^[a-z0-9-]+$/.test(cleanSlug)) {
      onNotify("error", "Slug may only contain lowercase letters, numbers, and hyphens.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      onNotify("error", "Please select a valid publication date.");
      return;
    }

    const finalSummary = (customSummary.trim() || autoSummary).slice(0, 600);

    setSaving(true);
    try {
      await saveAnnouncement({
        id: initial.id || cleanSlug,
        slug: cleanSlug,
        title: cleanTitle.slice(0, 200),
        isoDate,
        category,
        important,
        summary: finalSummary,
        body: paragraphs.slice(0, 60),
      });
      await onSaved();
      onNotify("success", "Announcement saved & published.");
      onClose();
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to save announcement.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
          Announcement Title *
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Spring Community Clean-Up & Mulching Day"
          className={INPUT_CLASS}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            URL Slug *
          </label>
          <input
            type="text"
            value={slug}
            onChange={(e) => handleSlugChange(e.target.value)}
            placeholder="spring-community-clean-up"
            className={INPUT_CLASS}
          />
          <p className="mt-1 truncate text-[11px] text-slate-500">
            /announcements/{slug || "…"}
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Publication Date *
          </label>
          <input
            type="date"
            value={isoDate}
            onChange={(e) => setIsoDate(e.target.value)}
            className={INPUT_CLASS}
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Displays as: <strong className="text-emerald-700">{displayDate}</strong>
          </p>
        </div>
      </div>

      {/* Category Pills */}
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-slate-700">Topic Category *</span>
        <div className="flex flex-wrap gap-2">
          {ANNOUNCEMENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                category === cat
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Important Toggle */}
      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">Highlight as Important Notice</p>
          <p className="text-xs text-slate-500">
            Applies an amber attention badge on the Home bulletin and Announcements page.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={important}
          onClick={() => setImportant((v) => !v)}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
            important ? "bg-amber-500" : "bg-slate-300"
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
              important ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700">Body Paragraphs</label>
          <span className="text-[11px] text-slate-400">
            Separate paragraphs with a blank line · {paragraphs.length} paragraph
            {paragraphs.length === 1 ? "" : "s"}
          </span>
        </div>
        <textarea
          rows={6}
          value={bodyText}
          onChange={(e) => setBodyText(e.target.value)}
          placeholder="Write the full announcement details here. Leave a blank line between paragraphs…"
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
          Card Summary (optional — auto-generated if left blank)
        </label>
        <textarea
          rows={2}
          value={customSummary}
          onChange={(e) => setCustomSummary(e.target.value)}
          placeholder={autoSummary}
          className={INPUT_CLASS}
        />
      </div>

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving…" : "Save Announcement"}
        </Button>
      </div>
    </form>
  );
}

export function AdminAnnouncementsTab({
  announcements,
  onReload,
  onNotify,
}: {
  announcements: Announcement[];
  onReload: () => Promise<void>;
  onNotify: (kind: "success" | "error", msg: string) => void;
}) {
  const [editing, setEditing] = React.useState<Announcement | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<Announcement | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [filterCat, setFilterCat] = React.useState<string>("All");
  const [query, setQuery] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return announcements.filter((a) => {
      if (filterCat !== "All" && a.category !== filterCat) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.year.includes(q)
      );
    });
  }, [announcements, filterCat, query]);

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setBusyId(confirmDelete.id);
    try {
      await deleteAnnouncement(confirmDelete.id);
      setConfirmDelete(null);
      await onReload();
      onNotify("success", "Announcement deleted.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to delete announcement.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Announcements &amp; Notices ({announcements.length})
            </h2>
            <p className="text-xs text-slate-500">
              Powers Home latest notices, /announcements, /announcements/[slug], Sitemap &amp; Search.
            </p>
          </div>
        </div>
        <Button type="button" size="sm" onClick={() => setEditing({ ...EMPTY_ANNOUNCEMENT })}>
          <Plus className="h-4 w-4" /> New Announcement
        </Button>
      </div>

      {/* Search & Category Filter */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search announcements…"
            className="h-9 w-full rounded-xl border border-slate-300 pl-9 pr-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["All", ...ANNOUNCEMENT_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                filterCat === cat
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">
          {announcements.length === 0
            ? "No announcements in Firestore yet. Click \"New Announcement\" or seed initial data above."
            : "No announcements match your search or filter."}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {filtered.map((ann) => (
            <li
              key={ann.id}
              className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={ann.important ? "warning" : "default"}>{ann.category}</Badge>
                  {ann.important && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                      <Sparkles className="h-3 w-3" /> Highlighted
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Calendar className="h-3 w-3" /> {ann.displayDate}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900">{ann.title}</h3>
                <p className="line-clamp-2 text-sm text-slate-600">{ann.summary}</p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <Link
                  href={`/announcements/${ann.slug}`}
                  target="_blank"
                  className="inline-flex h-8 items-center gap-1 rounded-xl border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  title="View public notice"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> View
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditing({ ...ann })}
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busyId === ann.id}
                  onClick={() => setConfirmDelete(ann)}
                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  aria-label={`Delete ${ann.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        isOpen={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit Announcement" : "Publish New Announcement"}
        maxWidth="xl"
      >
        {editing && (
          <AnnouncementModalForm
            key={editing.id || "new-announcement"}
            initial={editing}
            onClose={() => setEditing(null)}
            onSaved={onReload}
            onNotify={onNotify}
          />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Announcement"
        description={`Are you sure you want to delete "${confirmDelete?.title}"?`}
        confirmLabel="Delete Announcement"
        loading={!!confirmDelete && busyId === confirmDelete.id}
      />
    </div>
  );
}
