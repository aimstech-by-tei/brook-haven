"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, Edit3, Mail, Plus, Save, Search, Trash2, UserCheck, Users } from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { MONTH_NAMES, parseMonthYear, TERM_YEARS } from "@/lib/adminFormatters";
import {
  deleteBoardMember,
  reorderCollectionItems,
  saveBoardMember,
} from "@/lib/firebase/adminClient";
import type { BoardMember } from "@/types";

const ROLE_PRESETS = [
  "Board Director",
  "President",
  "Vice President",
  "Treasurer",
  "Secretary",
  "ARC Chair",
];

const EMPTY_MEMBER: BoardMember = {
  id: "",
  name: "",
  title: "Board Director",
  termStart: "January 2026",
  termEnd: "January 2029",
  email: "directors@brook-haven.org",
  phone: "",
  active: true,
};

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15";

function MemberModalForm({
  initial,
  orderForNew,
  onClose,
  onSaved,
  onNotify,
}: {
  initial: BoardMember;
  orderForNew: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onNotify: (kind: "success" | "error", msg: string) => void;
}) {
  const startInit = parseMonthYear(initial.termStart, "January", "2026");
  const endInit = parseMonthYear(initial.termEnd, "January", "2029");

  const [name, setName] = React.useState(initial.name);
  const [title, setTitle] = React.useState(initial.title);
  const [startMonth, setStartMonth] = React.useState(startInit.month);
  const [startYear, setStartYear] = React.useState(startInit.year);
  const [endMonth, setEndMonth] = React.useState(endInit.month);
  const [endYear, setEndYear] = React.useState(endInit.year);
  const [email, setEmail] = React.useState(initial.email);
  const [phone, setPhone] = React.useState(initial.phone ?? "");
  const [active, setActive] = React.useState(initial.active);
  const [saving, setSaving] = React.useState(false);

  const applyThreeYearTerm = () => {
    setEndMonth(startMonth);
    setEndYear(String(Math.min(2036, Number(startYear) + 3)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !title.trim()) {
      onNotify("error", "Full name and role/title are required.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      onNotify("error", "Please enter a valid email address.");
      return;
    }

    setSaving(true);
    try {
      await saveBoardMember({
        id: initial.id,
        name: name.trim(),
        title: title.trim(),
        termStart: `${startMonth} ${startYear}`,
        termEnd: `${endMonth} ${endYear}`,
        email: email.trim(),
        phone: phone.trim() || undefined,
        active,
        order: initial.id ? initial.order ?? 0 : orderForNew,
      });
      await onSaved();
      onNotify("success", "Board member saved & published.");
      onClose();
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to save board member.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Full Name *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jane Doe"
            className={INPUT_CLASS}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Role / Title *</label>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {ROLE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTitle(preset)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                  title === preset
                    ? "bg-emerald-700 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Board Director"
            className={INPUT_CLASS}
          />
        </div>

        {/* Term Start Selector */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <span className="mb-2 block text-xs font-semibold text-slate-700">Term Start *</span>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={startMonth}
              onChange={(e) => setStartMonth(e.target.value)}
              className={INPUT_CLASS}
              aria-label="Term start month"
            >
              {MONTH_NAMES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={startYear}
              onChange={(e) => setStartYear(e.target.value)}
              className={INPUT_CLASS}
              aria-label="Term start year"
            >
              {TERM_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Term End Selector */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">Term End *</span>
            <button
              type="button"
              onClick={applyThreeYearTerm}
              className="cursor-pointer text-[11px] font-semibold text-emerald-700 hover:underline"
            >
              +3 yr term
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={endMonth}
              onChange={(e) => setEndMonth(e.target.value)}
              className={INPUT_CLASS}
              aria-label="Term end month"
            >
              {MONTH_NAMES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={endYear}
              onChange={(e) => setEndYear(e.target.value)}
              className={INPUT_CLASS}
              aria-label="Term end year"
            >
              {TERM_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email *</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="directors@brook-haven.org"
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Phone (optional)</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(703) 555-0100"
            className={INPUT_CLASS}
          />
        </div>

        <div className="sm:col-span-2">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">Active Director</p>
              <p className="text-xs text-slate-500">
                When enabled, this director appears on /directory and in website search results.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={active}
              onClick={() => setActive((v) => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                active ? "bg-emerald-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  active ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving…" : "Save Member"}
        </Button>
      </div>
    </form>
  );
}

export function AdminBoardTab({
  members,
  onReload,
  onNotify,
}: {
  members: BoardMember[];
  onReload: () => Promise<void>;
  onNotify: (kind: "success" | "error", msg: string) => void;
}) {
  const [editing, setEditing] = React.useState<BoardMember | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<BoardMember | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"All" | "Active" | "Inactive">("All");

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setBusyId(confirmDelete.id);
    try {
      await deleteBoardMember(confirmDelete.id);
      setConfirmDelete(null);
      await onReload();
      onNotify("success", "Board member deleted.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to delete board member.");
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= members.length) return;
    const reordered = [...members];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setBusyId(members[index].id);
    try {
      await reorderCollectionItems("boardMembers", reordered, "board");
      await onReload();
      onNotify("success", "Board directory order updated.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to reorder board members.");
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = members.filter((m) => m.active !== false).length;

  const filteredMembers = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter === "Active" && m.active === false) return false;
      if (statusFilter === "Inactive" && m.active !== false) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.title.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q)
      );
    });
  }, [members, query, statusFilter]);
  const canReorder = statusFilter === "All" && !query.trim();

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Board of Directors ({activeCount} active / {members.length} total)
            </h2>
            <p className="text-xs text-slate-500">
              Select term months/years and active status — syncs directly to /directory and Search.
            </p>
          </div>
        </div>
        <Button type="button" size="sm" onClick={() => setEditing({ ...EMPTY_MEMBER })}>
          <Plus className="h-4 w-4" /> Add Director
        </Button>
      </div>

      {members.length > 0 && (
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter directors…"
              className="h-9 w-full rounded-xl border border-slate-300 pl-9 pr-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(["All", "Active", "Inactive"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  statusFilter === status
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      )}

      {filteredMembers.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">
          {members.length === 0
            ? "No board members in Firestore yet."
            : "No board members match your filter."}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredMembers.map((member) => {
            const index = members.findIndex((m) => m.id === member.id);
            const initials = member.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2);
            return (
              <div
                key={member.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/40 p-5 transition-colors hover:border-slate-300 hover:bg-white"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-slate-900 text-base font-bold text-white shadow-sm">
                    {initials}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      member.active
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-slate-100 text-slate-500"
                    }`}
                  >
                    <UserCheck className="h-3 w-3" />
                    {member.active ? "Active" : "Inactive"}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900">{member.name}</h3>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  {member.title}
                </p>

                <div className="mt-4 rounded-xl border border-slate-200/80 bg-white p-3 text-xs text-slate-600">
                  <p className="font-semibold text-slate-800">
                    {member.termStart} → {member.termEnd}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 truncate text-slate-500">
                    <Mail className="h-3.5 w-3.5 shrink-0" /> {member.email}
                  </p>
                </div>

                <div className="mt-auto flex items-center justify-between gap-1 border-t border-slate-200/70 pt-4">
                  <div className="flex items-center gap-1">
                    {canReorder && (
                      <>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={index === 0 || busyId === member.id}
                          onClick={() => handleMove(index, -1)}
                          aria-label="Move left or up"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={index === members.length - 1 || busyId === member.id}
                          onClick={() => handleMove(index, 1)}
                          aria-label="Move right or down"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditing({ ...member })}
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busyId === member.id}
                      onClick={() => setConfirmDelete(member)}
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      aria-label={`Delete ${member.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit Board Member" : "Add Board Director"}
        maxWidth="lg"
      >
        {editing && (
          <MemberModalForm
            key={editing.id || "new-member"}
            initial={editing}
            orderForNew={members.length}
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
        title="Remove Board Member"
        description={`Are you sure you want to delete "${confirmDelete?.name}" from the Board Directory?`}
        confirmLabel="Delete Member"
        loading={!!confirmDelete && busyId === confirmDelete.id}
      />
    </div>
  );
}
