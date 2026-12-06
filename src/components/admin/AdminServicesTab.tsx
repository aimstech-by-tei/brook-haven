"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Dog,
  Edit3,
  Phone,
  Plus,
  Recycle,
  Save,
  Scissors,
  Search,
  Sparkles,
  Trash2,
  Trees,
  Truck,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { formatServiceSchedule, type ServiceFrequency } from "@/lib/adminFormatters";
import {
  deleteCommunityService,
  reorderCollectionItems,
  saveCommunityService,
} from "@/lib/firebase/adminClient";
import {
  deriveTrashSchedule,
  deriveTrashSummary,
  WEEKDAY_NAMES,
  WEEKDAY_SHORT,
} from "@/lib/trashSchedule";
import type { CommunityService, ServiceIconName } from "@/types";

const ICONS: {
  value: ServiceIconName;
  label: string;
  short: string;
  icon: React.ElementType;
  tone: string;
}[] = [
  { value: "Trash2", label: "Household Trash", short: "Trash", icon: Trash2, tone: "bg-emerald-50 text-emerald-700" },
  { value: "Recycle", label: "Recycling", short: "Recycle", icon: Recycle, tone: "bg-sky-50 text-sky-700" },
  { value: "Trees", label: "Yard Waste", short: "Yard", icon: Trees, tone: "bg-amber-50 text-amber-700" },
  { value: "Scissors", label: "Landscaping", short: "Lawn", icon: Scissors, tone: "bg-green-50 text-green-700" },
  { value: "Dog", label: "Pet Stations", short: "Pet", icon: Dog, tone: "bg-indigo-50 text-indigo-700" },
  { value: "Truck", label: "Bulk Pickup", short: "Bulk", icon: Truck, tone: "bg-orange-50 text-orange-700" },
];

const WINDOW_OPTIONS = [
  "None",
  "Early Morning",
  "Morning",
  "Afternoon",
  "All Day",
  "Summer & Fall Schedule",
  "Seasonal: March - December",
];

const EMPTY_SERVICE: CommunityService = {
  id: "",
  title: "",
  provider: "",
  schedule: "Tuesdays & Fridays (Early Morning)",
  description: "",
  days: ["Tuesday", "Friday"],
  contactPhone: "",
  contactEmail: "",
  notes: "",
  iconName: "Trash2",
};

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15";

function detectInitialFreq(svc: CommunityService): ServiceFrequency {
  const days = svc.days ?? [];
  if (days.some((d) => WEEKDAY_NAMES.includes(d as (typeof WEEKDAY_NAMES)[number]))) {
    return "weekly-days";
  }
  if (days.includes("Bi-monthly") || /bi-?monthly/i.test(svc.schedule)) return "bimonthly";
  if (days.includes("Appointment") || /appointment/i.test(svc.schedule)) return "appointment";
  if (days.includes("Weekly") || /weekly/i.test(svc.schedule)) return "weekly";
  return "weekly-days";
}

function detectInitialWindow(schedule: string): string {
  const paren = schedule.match(/\(([^)]+)\)/)?.[1];
  if (paren && WINDOW_OPTIONS.includes(paren)) return paren;
  return "None";
}

function ServiceModalForm({
  initial,
  orderForNew,
  onClose,
  onSaved,
  onNotify,
}: {
  initial: CommunityService;
  orderForNew: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onNotify: (kind: "success" | "error", msg: string) => void;
}) {
  const initFreq = detectInitialFreq(initial);
  const initWeekdays = (initial.days ?? []).filter((d) =>
    WEEKDAY_NAMES.includes(d as (typeof WEEKDAY_NAMES)[number])
  );

  const [title, setTitle] = React.useState(initial.title);
  const [provider, setProvider] = React.useState(initial.provider);
  const [iconName, setIconName] = React.useState<string>(initial.iconName || "Trash2");
  const [freq, setFreq] = React.useState<ServiceFrequency>(initFreq);
  const [weekdays, setWeekdays] = React.useState<string[]>(initWeekdays);
  const [windowLabel, setWindowLabel] = React.useState<string>(
    detectInitialWindow(initial.schedule)
  );
  const [scheduleLabel, setScheduleLabel] = React.useState(initial.schedule);
  const [contactPhone, setContactPhone] = React.useState(initial.contactPhone ?? "");
  const [contactEmail, setContactEmail] = React.useState(initial.contactEmail ?? "");
  const [description, setDescription] = React.useState(initial.description);
  const [notes, setNotes] = React.useState(initial.notes ?? "");
  const [saving, setSaving] = React.useState(false);

  const syncScheduleLabel = (
    nextFreq: ServiceFrequency,
    nextDays: string[],
    nextWindow: string
  ) => {
    setScheduleLabel(formatServiceSchedule(nextFreq, nextDays, nextWindow));
  };

  const handleFreqChange = (nextFreq: ServiceFrequency) => {
    setFreq(nextFreq);
    syncScheduleLabel(nextFreq, weekdays, windowLabel);
  };

  const toggleWeekday = (day: string) => {
    const nextDays = weekdays.includes(day)
      ? weekdays.filter((d) => d !== day)
      : [...weekdays, day];
    setWeekdays(nextDays);
    syncScheduleLabel("weekly-days", nextDays, windowLabel);
  };

  const handleWindowChange = (nextWindow: string) => {
    setWindowLabel(nextWindow);
    syncScheduleLabel(freq, weekdays, nextWindow);
  };

  const computedDays = React.useMemo(() => {
    if (freq === "weekly-days") return WEEKDAY_NAMES.filter((d) => weekdays.includes(d));
    if (freq === "bimonthly") return ["Bi-monthly"];
    if (freq === "weekly") return ["Weekly"];
    return ["Appointment"];
  }, [freq, weekdays]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !provider.trim() || !scheduleLabel.trim() || !description.trim()) {
      onNotify("error", "Title, provider, schedule, and description are required.");
      return;
    }
    if (freq === "weekly-days" && computedDays.length === 0) {
      onNotify("error", "Please select at least one collection day for a weekly schedule.");
      return;
    }
    if (contactEmail.trim() && !/^\S+@\S+\.\S+$/.test(contactEmail.trim())) {
      onNotify("error", "Contact email must be valid (or left blank).");
      return;
    }

    setSaving(true);
    try {
      await saveCommunityService({
        id: initial.id,
        title: title.trim(),
        provider: provider.trim(),
        schedule: scheduleLabel.trim(),
        description: description.trim(),
        days: computedDays,
        contactPhone: contactPhone.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
        notes: notes.trim() || undefined,
        iconName,
        order: initial.id ? initial.order ?? 0 : orderForNew,
      });
      await onSaved();
      onNotify("success", "Community service saved & published.");
      onClose();
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to save service.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Service Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Household Trash Collection"
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Vendor / Provider *</label>
          <input
            type="text"
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            placeholder="Republic Services"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      {/* Visual Icon Selector */}
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-slate-700">Service Category &amp; Icon *</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ICONS.map((ic) => {
            const Icon = ic.icon;
            const selected = iconName === ic.value;
            return (
              <button
                key={ic.value}
                type="button"
                onClick={() => setIconName(ic.value)}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-left text-xs font-semibold transition-all ${
                  selected
                    ? "border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${ic.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
                {ic.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Structured Schedule Builder */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700">Schedule Cadence *</span>
          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-semibold">
            {(
              [
                { key: "weekly-days", label: "Specific Days" },
                { key: "weekly", label: "Weekly" },
                { key: "bimonthly", label: "Bi-monthly" },
                { key: "appointment", label: "By Appointment" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => handleFreqChange(opt.key)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 transition-colors ${
                  freq === opt.key ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {freq === "weekly-days" && (
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Select Collection Days
            </span>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAY_NAMES.map((day, idx) => {
                const selected = weekdays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleWeekday(day)}
                    className={`cursor-pointer rounded-xl border py-2 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-emerald-700 bg-emerald-700 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {WEEKDAY_SHORT[idx]}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Time / Season Window
            </label>
            <select
              value={windowLabel}
              onChange={(e) => handleWindowChange(e.target.value)}
              className={INPUT_CLASS}
            >
              {WINDOW_OPTIONS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Schedule Label (auto-generated)
            </label>
            <input
              type="text"
              value={scheduleLabel}
              onChange={(e) => setScheduleLabel(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Contact Phone (optional)
          </label>
          <input
            type="text"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="703-564-0534"
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Contact Email (optional)
          </label>
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">Description *</label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
          Resident Notice / Guidelines (optional)
        </label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving…" : "Save Service"}
        </Button>
      </div>
    </form>
  );
}

export function AdminServicesTab({
  services,
  onReload,
  onNotify,
}: {
  services: CommunityService[];
  onReload: () => Promise<void>;
  onNotify: (kind: "success" | "error", msg: string) => void;
}) {
  const [editing, setEditing] = React.useState<CommunityService | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<CommunityService | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");

  const trashPreview = React.useMemo(() => deriveTrashSchedule(services), [services]);
  const navbarTrash = React.useMemo(() => deriveTrashSummary(services), [services]);
  const filteredServices = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return services;
    return services.filter(
      (svc) =>
        svc.title.toLowerCase().includes(q) ||
        svc.provider.toLowerCase().includes(q) ||
        svc.schedule.toLowerCase().includes(q)
    );
  }, [services, query]);
  const canReorder = !query.trim();

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setBusyId(confirmDelete.id);
    try {
      await deleteCommunityService(confirmDelete.id);
      setConfirmDelete(null);
      await onReload();
      onNotify("success", "Community service deleted.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to delete service.");
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= services.length) return;
    const reordered = [...services];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setBusyId(services[index].id);
    try {
      await reorderCollectionItems("communityServices", reordered, "services");
      await onReload();
      onNotify("success", "Service order updated.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to reorder services.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Countdown & Navbar Sync Banner */}
      <div className="rounded-2xl border border-emerald-800/30 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-950 p-5 text-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <Clock className="h-3.5 w-3.5" /> Live Public Countdown Sync
            </div>
            <p className="text-sm text-emerald-50/90">
              Provider: <strong className="text-white">{trashPreview.provider}</strong> · Navbar Strip:{" "}
              <strong className="text-white">Trash: {navbarTrash}</strong> · Bulk Phone:{" "}
              <strong className="text-white">{trashPreview.bulkPhone}</strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAY_SHORT.map((short, idx) => {
              const daySched = trashPreview.scheduleByDay[idx];
              return (
                <div
                  key={short}
                  className={`rounded-xl border px-2.5 py-1.5 text-center text-xs ${
                    daySched
                      ? "border-emerald-300/40 bg-emerald-400/15 font-semibold text-white"
                      : "border-white/10 bg-white/5 text-emerald-100/50"
                  }`}
                >
                  <div>{short}</div>
                  {daySched && (
                    <div className="text-[10px] capitalize text-emerald-300">
                      {daySched.kinds.join(" + ")}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Services List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Community Services ({services.length})
              </h2>
              <p className="text-xs text-slate-500">
                Powers /services, TrashCountdownWidget, Navbar trash strip, and Search.
              </p>
            </div>
          </div>
          <Button type="button" size="sm" onClick={() => setEditing({ ...EMPTY_SERVICE })}>
            <Plus className="h-4 w-4" /> Add Service
          </Button>
        </div>

        {services.length > 0 && (
          <div className="mb-5">
            <div className="relative max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter services or providers…"
                className="h-9 w-full rounded-xl border border-slate-300 pl-9 pr-3 text-xs focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
              />
            </div>
          </div>
        )}

        {filteredServices.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">
            {services.length === 0
              ? "No community services in Firestore yet."
              : "No services match your filter."}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredServices.map((svc) => {
              const index = services.findIndex((s) => s.id === svc.id);
              const iconMeta = ICONS.find((ic) => ic.value === svc.iconName) ?? ICONS[0];
              const Icon = iconMeta.icon;
              return (
                <div
                  key={svc.id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/40 p-5 transition-colors hover:border-slate-300 hover:bg-white"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className={`rounded-xl p-2.5 ${iconMeta.tone}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      {svc.provider}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900">{svc.title}</h3>
                  <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    {svc.schedule}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">{svc.description}</p>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {svc.days.map((d) => (
                      <span
                        key={d}
                        className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600"
                      >
                        {d}
                      </span>
                    ))}
                    {svc.contactPhone && (
                      <span className="ml-auto inline-flex items-center gap-1 text-xs text-slate-500">
                        <Phone className="h-3 w-3" /> {svc.contactPhone}
                      </span>
                    )}
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-1 border-t border-slate-200/70 pt-4">
                    <div className="flex items-center gap-1">
                      {canReorder && (
                        <>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={index === 0 || busyId === svc.id}
                            onClick={() => handleMove(index, -1)}
                            aria-label="Move up"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={index === services.length - 1 || busyId === svc.id}
                            onClick={() => handleMove(index, 1)}
                            aria-label="Move down"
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
                        onClick={() => setEditing({ ...svc })}
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={busyId === svc.id}
                        onClick={() => setConfirmDelete(svc)}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        aria-label={`Delete ${svc.title}`}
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
      </div>

      <Modal
        isOpen={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Edit Community Service" : "Add Community Service"}
        maxWidth="xl"
      >
        {editing && (
          <ServiceModalForm
            key={editing.id || "new-service"}
            initial={editing}
            orderForNew={services.length}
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
        title="Delete Community Service"
        description={`Are you sure you want to remove "${confirmDelete?.title}" from Community Services?`}
        confirmLabel="Delete Service"
        loading={!!confirmDelete && busyId === confirmDelete.id}
      />
    </div>
  );
}
