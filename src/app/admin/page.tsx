"use client";

import * as React from "react";
import Link from "next/link";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import {
  AlertCircle,
  Bell,
  CalendarDays,
  CheckCircle2,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { AdminAnnouncementsTab } from "@/components/admin/AdminAnnouncementsTab";
import { AdminBoardTab } from "@/components/admin/AdminBoardTab";
import { AdminCalendarTab } from "@/components/admin/AdminCalendarTab";
import { AdminManagementTab } from "@/components/admin/AdminManagementTab";
import { AdminOverviewTab, type AdminSectionKey } from "@/components/admin/AdminOverviewTab";
import { AdminServicesTab } from "@/components/admin/AdminServicesTab";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { Button, buttonVariants } from "@/components/ui/Button";
import {
  loadAllAdminData,
  seedDefaultData,
  type AdminSnapshot,
} from "@/lib/firebase/adminClient";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/config";

export default function AdminPage() {
  const configured = isFirebaseConfigured();

  const [authReady, setAuthReady] = React.useState(!configured);
  const [adminUser, setAdminUser] = React.useState<User | null>(null);
  const [authError, setAuthError] = React.useState<string | null>(null);

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [signingIn, setSigningIn] = React.useState(false);

  const [snapshot, setSnapshot] = React.useState<AdminSnapshot | null>(null);
  const [loadingData, setLoadingData] = React.useState(false);
  const [seeding, setSeeding] = React.useState(false);
  const [confirmReseed, setConfirmReseed] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<AdminSectionKey>("overview");
  const [toast, setToast] = React.useState<{ kind: "success" | "error"; msg: string } | null>(null);

  const notify = React.useCallback((kind: "success" | "error", msg: string) => {
    setToast({ kind, msg });
  }, []);

  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const reloadData = React.useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await loadAllAdminData();
      setSnapshot(data);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Failed to load Firestore data.");
    } finally {
      setLoadingData(false);
    }
  }, [notify]);

  React.useEffect(() => {
    if (!configured) {
      return;
    }

    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setAdminUser(null);
        setSnapshot(null);
        setAuthReady(true);
        return;
      }

      try {
        const token = await user.getIdToken();
        const res = await fetch("/api/admin/verify", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          await signOut(auth);
          setAdminUser(null);
          setSnapshot(null);
          setAuthError(data.error ?? "Access denied: this account is not authorized.");
        } else {
          setAuthError(null);
          setAdminUser(user);
          await reloadData();
        }
      } catch {
        setAuthError("Failed to verify admin authorization.");
        setAdminUser(null);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, [configured, reloadData]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSigningIn(true);
    try {
      const auth = getFirebaseAuth();
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Invalid email or password.";
      setAuthError(message);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    const auth = getFirebaseAuth();
    await signOut(auth);
    setAdminUser(null);
    setSnapshot(null);
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedDefaultData();
      setConfirmReseed(false);
      await reloadData();
      notify("success", "Initial Brook Haven data seeded into Firestore & published.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Failed to seed Firestore.");
    } finally {
      setSeeding(false);
    }
  };

  if (!configured) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-amber-200 bg-white p-8 shadow-xs">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Firebase Setup Required</h1>
              <p className="text-sm text-slate-500">
                Add your Firebase Spark configuration to connect the admin backend.
              </p>
            </div>
          </div>
          <ol className="list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-slate-700">
            <li>
              Enable <strong>Cloud Firestore</strong> (Production mode) and publish{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">firestore.rules</code>{" "}
              with your admin email.
            </li>
            <li>
              Enable <strong>Authentication → Email/Password</strong> in Firebase Console and create
              one admin user.
            </li>
            <li>
              Copy <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">.env.example</code>{" "}
              to <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">.env.local</code>{" "}
              (and Vercel Environment Variables) with your{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">NEXT_PUBLIC_FIREBASE_*</code>{" "}
              keys and <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">ADMIN_EMAIL</code>.
            </li>
            <li>Restart the dev server and return to <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">/admin</code>.</li>
          </ol>
        </div>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-slate-500">
        Verifying administrator session…
      </div>
    );
  }

  if (!adminUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5">
          <div className="bg-slate-950 px-8 py-6 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  Brook Haven HOA
                </span>
                <h1 className="text-xl font-bold tracking-tight">Operations Console</h1>
              </div>
            </div>
          </div>

          <form onSubmit={handleSignIn} className="p-8">
            <p className="mb-5 text-xs leading-relaxed text-slate-500">
              Sign in with the authorized administrator account to manage calendar meetings, board directors,
              management contacts, and community services.
            </p>

            {authError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{authError}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label htmlFor="admin-email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Administrator Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@brook-haven.org"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
                />
              </div>
              <div>
                <label htmlFor="admin-password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-slate-400 hover:text-slate-700"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <Button type="submit" size="lg" className="mt-6 w-full" disabled={signingIn}>
              {signingIn ? "Signing in…" : "Sign in to Console"}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  const navItems: {
    key: AdminSectionKey;
    label: string;
    icon: React.ElementType;
    badge?: number | string;
  }[] = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "announcements", label: "Announcements", icon: Bell, badge: snapshot?.announcements.length },
    { key: "calendar", label: "Calendar & Meetings", icon: CalendarDays, badge: snapshot?.calendarEvents.length },
    {
      key: "board",
      label: "Board Directory",
      icon: Users,
      badge: snapshot ? snapshot.boardMembers.filter((m) => m.active !== false).length : undefined,
    },
    { key: "management", label: "Management & Contacts", icon: ShieldCheck },
    { key: "services", label: "Community Services", icon: Sparkles, badge: snapshot?.communityServices.length },
  ];

  const activeTitle = navItems.find((n) => n.key === activeTab)?.label ?? "Operations Console";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[17rem_1fr]">
        {/* Desktop Sticky Operations Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-28">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-4 border-b border-slate-100 pb-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Firestore Live
              </span>
              <h1 className="mt-2 text-lg font-extrabold tracking-tight text-slate-900">
                Operations Console
              </h1>
              <p className="truncate text-xs text-slate-500">{adminUser.email}</p>
            </div>

            <nav aria-label="Admin sections" className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveTab(item.key)}
                    aria-current={active ? "page" : undefined}
                    className={`flex shrink-0 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                      active
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 whitespace-nowrap">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] ${
                          active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={reloadData}
                  disabled={loadingData}
                  className="w-full"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`} />
                  Sync
                </Button>
                <Link href="/" className={buttonVariants({ variant: "outline", size: "sm", className: "w-full" })}>
                  Site <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
              {snapshot?.meta?.seeded && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmReseed(true)}
                  disabled={seeding}
                  className="w-full justify-start text-xs text-slate-600"
                >
                  <Database className="h-3.5 w-3.5" />
                  Re-seed Defaults
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className="w-full justify-start text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </Button>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="min-w-0 space-y-6">
          {/* Context Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Brook Haven HOA · Admin
              </p>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                {activeTitle}
              </h2>
            </div>
            {snapshot?.meta?.seededAt && (
              <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-500">
                Seeded {new Date(snapshot.meta.seededAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            )}
          </div>

          {/* First-time Seed Banner */}
          {snapshot && !snapshot.meta?.seeded && (
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <h3 className="font-bold text-amber-950">
                  Your Firestore database is currently empty
                </h3>
                <p className="text-sm text-amber-900">
                  All public pages read strictly from Firestore. Click &ldquo;Seed Initial Data&rdquo; to load the
                  starter Brook Haven HOA dataset (Announcements, Calendar Events, Board Meeting, Board Directors,
                  Management &amp; Contacts, and Community Services) into Firestore, or add items manually below.
                </p>
              </div>
              <Button type="button" onClick={handleSeed} disabled={seeding} className="shrink-0">
                <Database className="h-4 w-4" />
                {seeding ? "Seeding…" : "Seed Initial Data"}
              </Button>
            </div>
          )}

          {/* Active Section */}
          {snapshot && (
            <>
              {activeTab === "overview" && (
                <AdminOverviewTab snapshot={snapshot} onNavigate={setActiveTab} />
              )}
              {activeTab === "announcements" && (
                <AdminAnnouncementsTab
                  announcements={snapshot.announcements}
                  onReload={reloadData}
                  onNotify={notify}
                />
              )}
              {activeTab === "calendar" && (
                <AdminCalendarTab
                  key={snapshot.boardMeeting?.updatedAt ?? "calendar-empty"}
                  events={snapshot.calendarEvents}
                  boardMeeting={snapshot.boardMeeting}
                  onReload={reloadData}
                  onNotify={notify}
                />
              )}
              {activeTab === "board" && (
                <AdminBoardTab
                  members={snapshot.boardMembers}
                  onReload={reloadData}
                  onNotify={notify}
                />
              )}
              {activeTab === "management" && (
                <AdminManagementTab
                  key={snapshot.management?.updatedAt ?? "management-empty"}
                  management={snapshot.management}
                  onReload={reloadData}
                  onNotify={notify}
                />
              )}
              {activeTab === "services" && (
                <AdminServicesTab
                  services={snapshot.communityServices}
                  onReload={reloadData}
                  onNotify={notify}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Floating Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 flex max-w-md sm:inset-x-auto sm:right-5 md:bottom-5 items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-xl animate-fade-up ${
            toast.kind === "success"
              ? "border-emerald-200 bg-emerald-950 text-white"
              : "border-rose-200 bg-rose-950 text-white"
          }`}
        >
          {toast.kind === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          )}
          <span className="flex-1">{toast.msg}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="cursor-pointer rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmReseed}
        onClose={() => setConfirmReseed(false)}
        onConfirm={handleSeed}
        title="Reset Firestore to Default Data"
        description="This will overwrite existing calendar events, board members, management settings, and services with the default Brook Haven HOA dataset. Custom additions will remain only if they have different IDs."
        confirmLabel="Re-seed Defaults"
        tone="primary"
        loading={seeding}
      />
    </div>
  );
}
