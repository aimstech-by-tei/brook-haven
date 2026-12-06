"use client";

import * as React from "react";
import {
  CheckCircle2,
  Clock,
  Globe,
  Mail,
  MapPin,
  Phone,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import {
  formatOfficeHours,
  parseOfficeHours,
  TIME_SLOTS_30,
  WEEKDAYS_MON_FIRST,
} from "@/lib/adminFormatters";
import { deleteManagementCompany, saveManagementCompany } from "@/lib/firebase/adminClient";
import type { ManagementCompany } from "@/types";

const INPUT_CLASS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15";

const SYNCED_SURFACES = [
  "Navbar Strip",
  "Footer",
  "Home Help Card",
  "/management",
  "/contact & ARC",
  "/api/search",
];

const EMPTY_MANAGEMENT: ManagementCompany = {
  name: "",
  address: "",
  mailingAddress: "",
  phone: "",
  email: "",
  boardEmail: "",
  officeHours: "Monday - Friday: 9:00 AM - 5:00 PM",
  portalUrl: "https://",
  servicesHandled: [],
};

export function AdminManagementTab({
  management,
  onReload,
  onNotify,
}: {
  management: ManagementCompany | null;
  onReload: () => Promise<void>;
  onNotify: (kind: "success" | "error", msg: string) => void;
}) {
  const initialManagement = management ?? EMPTY_MANAGEMENT;
  const initialHours = parseOfficeHours(initialManagement.officeHours);

  const [form, setForm] = React.useState<ManagementCompany>(initialManagement);
  const [hoursMode, setHoursMode] = React.useState<"structured" | "custom">(
    initialHours.mode
  );
  const [startDay, setStartDay] = React.useState(
    initialHours.mode === "structured" ? initialHours.startDay : "Monday"
  );
  const [endDay, setEndDay] = React.useState(
    initialHours.mode === "structured" ? initialHours.endDay : "Friday"
  );
  const [openTime, setOpenTime] = React.useState(
    initialHours.mode === "structured" ? initialHours.open : "09:00"
  );
  const [closeTime, setCloseTime] = React.useState(
    initialHours.mode === "structured" ? initialHours.close : "17:00"
  );

  const [newService, setNewService] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const effectiveOfficeHours =
    hoursMode === "structured"
      ? formatOfficeHours(startDay, endDay, openTime, closeTime)
      : form.officeHours;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !form.name.trim() ||
      !form.address.trim() ||
      !form.mailingAddress.trim() ||
      !form.phone.trim() ||
      !effectiveOfficeHours.trim()
    ) {
      onNotify("error", "All management company, address, and office hour fields are required.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim()) || !/^\S+@\S+\.\S+$/.test(form.boardEmail.trim())) {
      onNotify("error", "Please enter valid management and board email addresses.");
      return;
    }
    if (!/^https?:\/\/.+/.test(form.portalUrl.trim())) {
      onNotify("error", "Portal URL must start with https:// or http://.");
      return;
    }

    setSaving(true);
    try {
      await saveManagementCompany({
        ...form,
        name: form.name.trim(),
        address: form.address.trim(),
        mailingAddress: form.mailingAddress.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        boardEmail: form.boardEmail.trim(),
        officeHours: effectiveOfficeHours.trim(),
        portalUrl: form.portalUrl.trim(),
        servicesHandled: form.servicesHandled.map((s) => s.trim()).filter(Boolean),
      });
      await onReload();
      onNotify("success", "Management & contact settings saved across the entire site.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to save management settings.");
    } finally {
      setSaving(false);
    }
  };

  const addHandledItem = () => {
    const trimmed = newService.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      servicesHandled: [...prev.servicesHandled, trimmed],
    }));
    setNewService("");
  };

  const removeHandledItem = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      servicesHandled: prev.servicesHandled.filter((_, i) => i !== idx),
    }));
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteManagementCompany();
      setConfirmDelete(false);
      await onReload();
      onNotify("success", "Management & contact record deleted from Firestore.");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to delete management settings.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Main Form */}
      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">Management Company &amp; HOA Contacts</h2>
                {!management && (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    Not saved in Firestore yet
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Single source of truth for HOA contact info, dues mailing address, and ARC recipient email.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {management && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmDelete(true)}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-4 w-4" /> Delete Record
              </Button>
            )}
            <Button type="submit" size="sm" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving…" : "Save Settings"}
            </Button>
          </div>
        </div>

        {/* Identity & Contact */}
        <section className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Identity &amp; Primary Contacts
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Management Company Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Phone Number *</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Management &amp; ARC Email *
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Board of Directors Email *
              </label>
              <input
                type="email"
                value={form.boardEmail}
                onChange={(e) => setForm({ ...form, boardEmail: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </section>

        {/* Addresses & Portal */}
        <section className="space-y-4 border-t border-slate-100 pt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Addresses &amp; Resident Portal
          </h3>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Office Address *</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Check Mailing Address *
              </label>
              <input
                type="text"
                value={form.mailingAddress}
                onChange={(e) => setForm({ ...form, mailingAddress: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Portal URL *</label>
              <input
                type="url"
                value={form.portalUrl}
                onChange={(e) => setForm({ ...form, portalUrl: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </section>

        {/* Structured Office Hours Picker */}
        <section className="space-y-3 border-t border-slate-100 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Office Hours *
            </h3>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
              {(
                [
                  { key: "structured", label: "Day & Time Selectors" },
                  { key: "custom", label: "Custom Text" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setHoursMode(opt.key)}
                  className={`cursor-pointer rounded-lg px-3 py-1 transition-colors ${
                    hoursMode === opt.key
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {hoursMode === "structured" ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    From Day
                  </label>
                  <select
                    value={startDay}
                    onChange={(e) => setStartDay(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {WEEKDAYS_MON_FIRST.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    To Day
                  </label>
                  <select
                    value={endDay}
                    onChange={(e) => setEndDay(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {WEEKDAYS_MON_FIRST.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Opens
                  </label>
                  <select
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {TIME_SLOTS_30.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Closes
                  </label>
                  <select
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {TIME_SLOTS_30.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs text-slate-600">
                Displays as: <strong className="text-emerald-800">{effectiveOfficeHours}</strong>
              </div>
            </div>
          ) : (
            <input
              type="text"
              value={form.officeHours}
              onChange={(e) => setForm({ ...form, officeHours: e.target.value })}
              className={INPUT_CLASS}
            />
          )}
        </section>

        {/* Services Handled */}
        <section className="border-t border-slate-100 pt-5">
          <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-400">
            Responsibilities Listed ({form.servicesHandled.length})
          </label>
          <ul className="mb-3 space-y-2">
            {form.servicesHandled.map((item, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={item}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      servicesHandled: prev.servicesHandled.map((v, i) => (i === idx ? e.target.value : v)),
                    }))
                  }
                  className={INPUT_CLASS}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeHandledItem(idx)}
                  className="shrink-0 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  aria-label="Remove responsibility"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <input
              type="text"
              value={newService}
              onChange={(e) => setNewService(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addHandledItem();
                }
              }}
              placeholder="Add another responsibility…"
              className={INPUT_CLASS}
            />
            <Button type="button" variant="outline" size="sm" onClick={addHandledItem}>
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
        </section>
      </form>

      {/* Live Resident Preview Column */}
      <aside className="space-y-4 lg:sticky lg:top-8 lg:col-span-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Live Resident Preview
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
              /management
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-bold text-slate-900">{form.name || "Management Company"}</p>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                Managing Agent
              </p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 text-xs text-slate-600">
            <div className="flex gap-2.5">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <dd>{form.address}</dd>
            </div>
            <div className="flex gap-2.5">
              <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <dd className="font-semibold text-slate-900">{form.phone}</dd>
            </div>
            <div className="flex gap-2.5">
              <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <dd className="break-all">{form.email}</dd>
            </div>
            <div className="flex gap-2.5">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <dd>{effectiveOfficeHours}</dd>
            </div>
            <div className="flex gap-2.5">
              <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <dd className="truncate text-emerald-700">{form.portalUrl}</dd>
            </div>
          </dl>

          {form.servicesHandled.length > 0 && (
            <ul className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
              {form.servicesHandled.map((s, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-950 p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Site-Wide Sync Targets
          </p>
          <p className="mt-1 text-xs text-slate-300">
            Saving here updates all 6 public surfaces immediately:
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {SYNCED_SURFACES.map((s) => (
              <span
                key={s}
                className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-emerald-200"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      </aside>

      <ConfirmDialog
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Management & Contact Settings"
        description="Are you sure you want to remove the management company and HOA contact record from Firestore? Public pages will show unconfigured states until saved again."
        confirmLabel="Delete Record"
        loading={deleting}
      />
    </div>
  );
}
