"use client";

import * as React from "react";
import { Download, CheckCircle2, AlertCircle, Send, FileCheck, Copy, Check, Mail, RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const CHECKLIST = [
  "Completed Architectural Change Request form (signed)",
  "Property plat / site diagram showing the location of the work",
  "Material samples, color swatches or paint codes",
  "Contractor license and county permits (if required)",
  "Neighbor acknowledgement signatures (adjacent owners)",
];

const PROJECT_TYPES = [
  { value: "Fence", label: "Rear yard / privacy fence" },
  { value: "Deck", label: "Deck addition, replacement or stain" },
  { value: "Patio", label: "Paver patio, walkway or retaining wall" },
  { value: "Door / Windows", label: "Storm door, entry door or windows" },
  { value: "Roofing", label: "Roof shingle replacement" },
  { value: "Landscaping", label: "Tree removal or foundation planting" },
  { value: "Paint / Siding", label: "Exterior paint or siding color" },
  { value: "Other", label: "Other exterior modification" },
];

type Fields = {
  name: string;
  address: string;
  email: string;
  phone: string;
  projectType: string;
  startDate: string;
  description: string;
};

const EMPTY: Fields = { name: "", address: "", email: "", phone: "", projectType: "Fence", startDate: "", description: "" };

function validate(f: Fields) {
  const e: Partial<Record<keyof Fields, string>> = {};
  if (!f.name.trim()) e.name = "Please enter your name.";
  if (!f.address.trim()) e.address = "Please enter your Brook Haven address.";
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Please enter a valid email address.";
  if (f.phone.replace(/\D/g, "").length < 10) e.phone = "Please enter a 10-digit phone number.";
  if (f.description.trim().length < 20) e.description = "Please describe the work in a little more detail (20+ characters).";
  return e;
}

function composeBody(f: Fields, ready: boolean[]) {
  return [
    "Architectural Review Committee – Change Request",
    "",
    `Homeowner: ${f.name}`,
    `Property address: ${f.address}`,
    `Email: ${f.email}`,
    `Phone: ${f.phone}`,
    `Project type: ${f.projectType}`,
    `Proposed start date: ${f.startDate || "Not specified"}`,
    "",
    "Description of proposed work:",
    f.description,
    "",
    "Attachments checklist:",
    ...CHECKLIST.map((c, i) => `[${ready[i] ? "x" : " "}] ${c}`),
    "",
    "Please find my signed application and supporting documents attached.",
  ].join("\n");
}

function FieldWrap({
  id,
  label,
  children,
  hint,
  error,
}: {
  id: keyof Fields;
  label: string;
  children: React.ReactNode;
  hint?: string;
  error?: string;
}) {
  return (
    <div>
      <label htmlFor={`arc-${id}`} className="mb-1.5 block text-xs font-semibold text-slate-700">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`arc-${id}-error`} className="mt-1 flex items-center gap-1 text-xs text-rose-600">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

export function ARCRequestForm({ arcEmail = null }: { arcEmail?: string | null } = {}) {
  const [fields, setFields] = React.useState<Fields>(EMPTY);
  const [touched, setTouched] = React.useState<Partial<Record<keyof Fields, boolean>>>({});
  const [ready, setReady] = React.useState<boolean[]>(CHECKLIST.map(() => false));
  const [submitted, setSubmitted] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const errors = validate(fields);
  const readyCount = ready.filter(Boolean).length;
  const subject = `ARC Application – ${fields.projectType} – ${fields.address}`;
  const body = composeBody(fields, ready);
  const mailto = arcEmail
    ? `mailto:${arcEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    : "#";

  const set = (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setFields((f) => ({ ...f, [key]: e.target.value }));
  const blur = (key: keyof Fields) => () => setTouched((t) => ({ ...t, [key]: true }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!arcEmail) return;
    if (Object.keys(errors).length) {
      setTouched({ name: true, address: true, email: true, phone: true, description: true });
      const first = Object.keys(errors)[0];
      document.getElementById(`arc-${first}`)?.focus();
      return;
    }
    window.location.href = mailto;
    setSubmitted(true);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`To: ${arcEmail ?? ""}\nSubject: ${subject}\n\n${body}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const inputClass = (key: keyof Fields) =>
    cn(
      "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm transition-colors focus:outline-none focus:ring-4",
      touched[key] && errors[key]
        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
        : "border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/15"
    );

  const err = (k: keyof Fields) => (touched[k] ? errors[k] : undefined);

  const aria = (id: keyof Fields) => ({
    id: `arc-${id}`,
    "aria-invalid": !!(touched[id] && errors[id]),
    "aria-describedby": touched[id] && errors[id] ? `arc-${id}-error` : undefined,
  });

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {/* Guidelines */}
      <div className="space-y-5 lg:sticky lg:top-32 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
              <FileCheck className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-slate-900">Before you apply</h3>
          </div>
          <p className="mb-5 text-sm leading-relaxed text-slate-600">
            All exterior changes — fencing, decks, storm doors, pavers, siding or paint colors — need written ARC approval
            <strong> before work begins</strong>.
          </p>

          <fieldset>
            <legend className="mb-2 flex w-full items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
              Application checklist
              <span className="normal-case tracking-normal text-emerald-700">
                {readyCount}/{CHECKLIST.length} ready
              </span>
            </legend>
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(readyCount / CHECKLIST.length) * 100}%` }} />
            </div>
            <div className="space-y-1">
              {CHECKLIST.map((item, i) => (
                <label key={item} className="flex cursor-pointer items-start gap-2.5 rounded-lg p-2 text-sm text-slate-600 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={ready[i]}
                    onChange={() => setReady((r) => r.map((v, j) => (j === i ? !v : v)))}
                    className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-emerald-600"
                  />
                  <span className={cn(ready[i] && "text-slate-400 line-through")}>{item}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-5">
            <a href="/documents/Architectural_Change_Request.pdf" download className={buttonVariants({ className: "w-full" })}>
              <Download className="h-4 w-4" /> ARC application form (PDF)
            </a>
            <a href="/documents/Arch_Standards.pdf" download className={buttonVariants({ variant: "outline", className: "w-full" })}>
              <Download className="h-4 w-4" /> Architectural standards (PDF)
            </a>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <p>
            Allow up to <strong>30 days</strong> for review of a complete package. Incomplete submissions are returned for
            more information.
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="lg:col-span-7">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          {submitted ? (
            <div className="py-8 text-center animate-fade-up" role="status">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Your email is ready to send</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                We opened your email app with the request pre-filled and addressed to{" "}
                <strong className="text-slate-900">{arcEmail}</strong>. Attach your signed application, plat and material
                specs, then press send.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a href={mailto} className={buttonVariants()}>
                  <Mail className="h-4 w-4" /> Open email again
                </a>
                <Button variant="outline" onClick={copy}>
                  {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied" : "Copy request text"}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSubmitted(false);
                    setFields(EMPTY);
                    setTouched({});
                    setReady(CHECKLIST.map(() => false));
                  }}
                >
                  <RotateCcw className="h-4 w-4" /> New request
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <h3 className="text-xl font-bold text-slate-900">ARC application request</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Fill in your project details and we&apos;ll prepare a complete email to the Architectural Review Committee.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldWrap id="name" error={err("name")} label="Homeowner name *">
                  <input {...aria("name")} type="text" autoComplete="name" value={fields.name} onChange={set("name")} onBlur={blur("name")} placeholder="Jane Doe" className={inputClass("name")} />
                </FieldWrap>
                <FieldWrap id="address" error={err("address")} label="Property address *">
                  <input {...aria("address")} type="text" autoComplete="street-address" value={fields.address} onChange={set("address")} onBlur={blur("address")} placeholder="12345 Oakgrove Rd" className={inputClass("address")} />
                </FieldWrap>
                <FieldWrap id="email" error={err("email")} label="Email *">
                  <input {...aria("email")} type="email" autoComplete="email" value={fields.email} onChange={set("email")} onBlur={blur("email")} placeholder="jane@example.com" className={inputClass("email")} />
                </FieldWrap>
                <FieldWrap id="phone" error={err("phone")} label="Phone *">
                  <input {...aria("phone")} type="tel" autoComplete="tel" value={fields.phone} onChange={set("phone")} onBlur={blur("phone")} placeholder="(703) 000-0000" className={inputClass("phone")} />
                </FieldWrap>
                <FieldWrap id="projectType" error={err("projectType")} label="Project type">
                  <select id="arc-projectType" value={fields.projectType} onChange={set("projectType")} className={cn(inputClass("projectType"), "cursor-pointer")}>
                    {PROJECT_TYPES.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </FieldWrap>
                <FieldWrap id="startDate" error={err("startDate")} label="Proposed start date" hint="Allow 30 days for review.">
                  <input id="arc-startDate" type="date" value={fields.startDate} onChange={set("startDate")} className={inputClass("startDate")} />
                </FieldWrap>
              </div>

              <FieldWrap id="description" error={err("description")} label="Description of proposed work *" hint="Dimensions, materials, colors, contractor and schedule.">
                <textarea
                  {...aria("description")}
                  rows={5}
                  value={fields.description}
                  onChange={set("description")}
                  onBlur={blur("description")}
                  placeholder="e.g. Replace the rear 6ft wood privacy fence with the same style, stained Cedar Naturaltone. Approx. 48 linear ft…"
                  className={inputClass("description")}
                />
              </FieldWrap>

              <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">
                  {arcEmail ? (
                    <>
                      Opens your email app addressed to <span className="font-medium text-slate-700">{arcEmail}</span>.
                    </>
                  ) : (
                    "ARC contact email is not configured in the database yet."
                  )}
                </p>
                <Button type="submit" size="lg" disabled={!arcEmail}>
                  <Send className="h-4 w-4" /> Prepare ARC email
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
