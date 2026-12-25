"use client";
import Link from "next/link";
import {useCallback, useEffect, useState} from "react";
import {demoKeys, demoRead, demoWrite, useApp, type UpgradeReq} from "@/lib/store";
import {browserClient} from "@/lib/supabase/client";
import {TEMPLATES, type Plan, type TemplateId} from "@/types";

interface AdminUser {
  id: string;
  email: string;
  name?: string;
  plan: Plan;
  role: "user" | "admin";
  status: "active" | "suspended";
  pro_expires_at?: string | null;
  created_at?: string;
}

interface AdminTemplate {
  id: TemplateId;
  name: string;
  plan: Plan;
  active: boolean;
}

const DEMO_TEMPLATES_KEY = "astropages:demo-templates";
const plus30d = () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, {year: "numeric", month: "short", day: "numeric"}) : "—";

export default function AdminPage() {
  const {ready, demo, user, role, setDemoPlan} = useApp();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [requests, setRequests] = useState<UpgradeReq[]>([]);
  const [templates, setTemplates] = useState<AdminTemplate[]>([]);
  const [portfolioCount, setPortfolioCount] = useState(0);
  const [publishedCount, setPublishedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [expiryDraft, setExpiryDraft] = useState<Record<string, string>>({});

  const loadDemo = useCallback(() => {
    const demoUsers: AdminUser[] = demoRead(demoKeys.users, []);
    setUsers(demoUsers);
    setRequests(demoRead(demoKeys.reqs, []));
    setTemplates(
      demoRead(DEMO_TEMPLATES_KEY, null) ??
        TEMPLATES.map((t) => ({id: t.id, name: t.name, plan: t.plan, active: true})),
    );
    setPortfolioCount(demoUsers.length);
    setPublishedCount(demoRead(demoKeys.snap, null) ? 1 : 0);
    setLoading(false);
  }, []);

  const loadSupabase = useCallback(async () => {
    const sb = browserClient();
    if (!sb) {
      setError("Supabase is not configured.");
      setLoading(false);
      return;
    }
    const [profiles, portfolios, published, reqs, tmpls] = await Promise.all([
      sb.from("profiles").select("*").order("created_at", {ascending: true}),
      sb.from("portfolios").select("id", {count: "exact", head: true}),
      sb.from("published_portfolios").select("user_id", {count: "exact", head: true}),
      sb.from("upgrade_requests").select("*").order("created_at", {ascending: false}),
      sb.from("templates").select("*").order("id"),
    ]);
    const firstError =
      profiles.error ?? portfolios.error ?? published.error ?? reqs.error ?? tmpls.error;
    if (firstError) {
      setError(`Could not load admin data: ${firstError.message}`);
      setLoading(false);
      return;
    }
    const profileRows = (profiles.data ?? []) as AdminUser[];
    const emailById = new Map(profileRows.map((p) => [p.id, p.email]));
    setUsers(profileRows);
    setPortfolioCount(portfolios.count ?? 0);
    setPublishedCount(published.count ?? 0);
    setRequests(
      ((reqs.data ?? []) as UpgradeReq[]).map((r) => ({...r, email: emailById.get(r.user_id)})),
    );
    setTemplates((tmpls.data ?? []) as AdminTemplate[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!ready || role !== "admin") return;
    if (demo) loadDemo();
    else loadSupabase();
  }, [ready, role, demo, loadDemo, loadSupabase]);

  const reload = useCallback(async () => {
    setLoading(true);
    if (demo) loadDemo();
    else await loadSupabase();
  }, [demo, loadDemo, loadSupabase]);

  // Run an admin action; only show success when it actually succeeded.
  async function act(key: string, fn: () => Promise<string | null>, success: string) {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      const failure = await fn();
      if (failure) {
        setError(failure);
        return;
      }
      setNotice(success);
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  function approve(req: UpgradeReq) {
    return act(`approve-${req.id}`, async () => {
      if (demo) {
        const expiry = plus30d();
        const allReqs: UpgradeReq[] = demoRead(demoKeys.reqs, []);
        demoWrite(
          demoKeys.reqs,
          allReqs.map((r) =>
            r.id === req.id
              ? {...r, status: "approved" as const, decided_at: new Date().toISOString(), pro_expires_at: expiry}
              : r,
          ),
        );
        const allUsers: AdminUser[] = demoRead(demoKeys.users, []);
        demoWrite(
          demoKeys.users,
          allUsers.map((u) =>
            u.id === req.user_id || (req.email && u.email === req.email)
              ? {...u, plan: "pro" as Plan, pro_expires_at: expiry}
              : u,
          ),
        );
        if (user && (req.user_id === user.id || req.email === user.email)) setDemoPlan("pro");
        // Keep the requester's own "my request" copy in step in demo mode.
        const mine = demoRead(demoKeys.req, null);
        if (mine && mine.id === req.id) {
          demoWrite(demoKeys.req, {...mine, status: "approved", decided_at: new Date().toISOString(), pro_expires_at: expiry});
        }
        return null;
      }
      const sb = browserClient();
      if (!sb) return "Supabase is not configured.";
      // SECURITY DEFINER RPC: sets the request approved (+decided_at,
      // +pro_expires_at = now + 30 days) and the profile to Pro atomically.
      // Direct profile updates are blocked by column privileges by design.
      const {error: rpcError} = await sb.rpc("admin_approve_upgrade", {
        request_id: req.id,
        days: 30,
      });
      return rpcError ? rpcError.message : null;
    }, "Upgrade approved — Pro granted for 30 days.");
  }

  function reject(req: UpgradeReq) {
    return act(`reject-${req.id}`, async () => {
      if (demo) {
        const allReqs: UpgradeReq[] = demoRead(demoKeys.reqs, []);
        demoWrite(
          demoKeys.reqs,
          allReqs.map((r) =>
            r.id === req.id ? {...r, status: "rejected" as const, decided_at: new Date().toISOString()} : r,
          ),
        );
        const mine = demoRead(demoKeys.req, null);
        if (mine && mine.id === req.id) {
          demoWrite(demoKeys.req, {...mine, status: "rejected", decided_at: new Date().toISOString()});
        }
        return null;
      }
      const sb = browserClient();
      if (!sb) return "Supabase is not configured.";
      const {error: rpcError} = await sb.rpc("admin_reject_upgrade", {request_id: req.id});
      return rpcError ? rpcError.message : null;
    }, "Upgrade request rejected.");
  }

  function setStatus(target: AdminUser, status: "active" | "suspended") {
    return act(`status-${target.id}`, async () => {
      if (demo) {
        const allUsers: AdminUser[] = demoRead(demoKeys.users, []);
        demoWrite(demoKeys.users, allUsers.map((u) => (u.id === target.id ? {...u, status} : u)));
        return null;
      }
      const sb = browserClient();
      if (!sb) return "Supabase is not configured.";
      const {error: rpcError} = await sb.rpc("admin_set_user_status", {
        target_user: target.id,
        new_status: status,
      });
      return rpcError ? rpcError.message : null;
    }, status === "suspended" ? `Suspended ${target.email}.` : `Reactivated ${target.email}.`);
  }

  function setExpiry(target: AdminUser) {
    const value = expiryDraft[target.id];
    if (!value) {
      setError("Pick an expiry date first.");
      return;
    }
    const expiry = new Date(`${value}T23:59:59`).toISOString();
    return act(`expiry-${target.id}`, async () => {
      if (demo) {
        const allUsers: AdminUser[] = demoRead(demoKeys.users, []);
        demoWrite(
          demoKeys.users,
          allUsers.map((u) =>
            u.id === target.id
              ? {...u, plan: (new Date(expiry) > new Date() ? "pro" : "free") as Plan, pro_expires_at: expiry}
              : u,
          ),
        );
        if (user && target.id === user.id) {
          setDemoPlan(new Date(expiry) > new Date() ? "pro" : "free");
        }
        return null;
      }
      const sb = browserClient();
      if (!sb) return "Supabase is not configured.";
      const {error: rpcError} = await sb.rpc("admin_set_pro_expiry", {
        target_user: target.id,
        expiry,
      });
      return rpcError ? rpcError.message : null;
    }, `Pro expiry for ${target.email} set to ${fmtDate(expiry)}.`);
  }

  function toggleTemplate(t: AdminTemplate) {
    return act(`template-${t.id}`, async () => {
      if (demo) {
        const next = templates.map((x) => (x.id === t.id ? {...x, active: !x.active} : x));
        demoWrite(DEMO_TEMPLATES_KEY, next);
        return null;
      }
      const sb = browserClient();
      if (!sb) return "Supabase is not configured.";
      const {error: updateError} = await sb
        .from("templates")
        .update({active: !t.active})
        .eq("id", t.id);
      return updateError ? updateError.message : null;
    }, `${t.name} ${t.active ? "deactivated" : "activated"}.`);
  }

  const pending = requests.filter((r) => r.status === "pending");

  return (
    <div className="min-h-screen bg-[#080D18] text-slate-100">
      <header className="border-b border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">AstroPages</p>
            <h1 className="text-xl font-bold sm:text-2xl">Admin</h1>
          </div>
          {demo && (
            <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
              Demo mode — local data only, you are admin here
            </span>
          )}
          <Link
            href="/dashboard"
            className="rounded-lg border border-white/15 px-3 py-2 text-sm font-medium hover:bg-white/5"
          >
            ← Back to dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {!ready ? (
          <p className="text-slate-400">Loading…</p>
        ) : !user ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
            <h2 className="text-lg font-semibold">Sign in required</h2>
            <p className="mt-1 text-sm text-slate-400">Sign in with an admin account to open this page.</p>
            <Link href="/login" className="mt-4 inline-block rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950">
              Go to login
            </Link>
          </div>
        ) : role !== "admin" ? (
          <div className="rounded-2xl border border-red-400/30 bg-red-400/10 p-6">
            <h2 className="text-lg font-semibold text-red-200">Access denied</h2>
            <p className="mt-1 text-sm text-red-200/80">
              This page is for admins only. Your account ({user.email}) does not have the admin role.
            </p>
          </div>
        ) : (
          <>
            {error && (
              <div role="alert" className="mb-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">
                {error}
              </div>
            )}
            {notice && (
              <div className="mb-4 rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200">
                {notice}
              </div>
            )}

            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                {label: "Users", value: users.length},
                {label: "Portfolios", value: portfolioCount},
                {label: "Published", value: publishedCount},
                {label: "Pending requests", value: pending.length},
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{stat.label}</p>
                  <p className="mt-1 text-3xl font-bold">{loading ? "…" : stat.value}</p>
                </div>
              ))}
            </section>

            <section className="mt-8">
              <h2 className="text-lg font-semibold">Upgrade requests</h2>
              {loading ? (
                <p className="mt-2 text-sm text-slate-400">Loading…</p>
              ) : requests.length === 0 ? (
                <p className="mt-2 text-sm text-slate-400">
                  No upgrade requests yet.{demo ? " Submit one from the Upgrade page and it will appear here." : ""}
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {requests.map((req) => (
                    <article key={req.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{req.email ?? req.user_id}</p>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{req.method}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                            req.status === "pending"
                              ? "bg-amber-400/15 text-amber-300"
                              : req.status === "approved"
                                ? "bg-emerald-400/15 text-emerald-300"
                                : "bg-red-400/15 text-red-300"
                          }`}
                        >
                          {req.status}
                        </span>
                        <span className="text-xs text-slate-400">{fmtDate(req.created_at)}</span>
                      </div>
                      {req.note && <p className="mt-2 text-sm text-slate-300">{req.note}</p>}
                      {req.status === "approved" && (
                        <p className="mt-1 text-xs text-slate-400">Pro until {fmtDate(req.pro_expires_at)}</p>
                      )}
                      {req.status === "pending" && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => approve(req)}
                            className="rounded-lg bg-emerald-400 px-3 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50"
                          >
                            {busy === `approve-${req.id}` ? "Approving…" : "Approve — Pro for 30 days"}
                          </button>
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => reject(req)}
                            className="rounded-lg border border-red-400/40 px-3 py-2 text-sm font-semibold text-red-300 disabled:opacity-50"
                          >
                            {busy === `reject-${req.id}` ? "Rejecting…" : "Reject"}
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="mt-8">
              <h2 className="text-lg font-semibold">Users</h2>
              {loading ? (
                <p className="mt-2 text-sm text-slate-400">Loading…</p>
              ) : users.length === 0 ? (
                <p className="mt-2 text-sm text-slate-400">No users yet.</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {users.map((u) => (
                    <article key={u.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{u.name || u.email}</p>
                        <span className="text-sm text-slate-400">{u.email}</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${u.plan === "pro" ? "bg-cyan-400/15 text-cyan-300" : "bg-white/10 text-slate-300"}`}>
                          {u.plan}
                        </span>
                        {u.role === "admin" && (
                          <span className="rounded-full bg-violet-400/15 px-2 py-0.5 text-xs font-semibold text-violet-300">admin</span>
                        )}
                        {u.status === "suspended" && (
                          <span className="rounded-full bg-red-400/15 px-2 py-0.5 text-xs font-semibold text-red-300">suspended</span>
                        )}
                        {u.plan === "pro" && (
                          <span className="text-xs text-slate-400">Pro until {fmtDate(u.pro_expires_at)}</span>
                        )}
                      </div>
                      <div className="mt-3 flex flex-wrap items-end gap-2">
                        <label className="text-xs text-slate-400">
                          Set Pro expiry
                          <input
                            type="date"
                            value={expiryDraft[u.id] ?? ""}
                            onChange={(e) => setExpiryDraft((d) => ({...d, [u.id]: e.target.value}))}
                            className="mt-1 block rounded-lg border border-white/15 bg-slate-900 px-2 py-2 text-sm text-slate-100"
                          />
                        </label>
                        <button
                          type="button"
                          disabled={busy !== null}
                          onClick={() => setExpiry(u)}
                          className="rounded-lg border border-white/15 px-3 py-2 text-sm font-medium hover:bg-white/5 disabled:opacity-50"
                        >
                          {busy === `expiry-${u.id}` ? "Saving…" : "Set expiry"}
                        </button>
                        {u.status === "active" ? (
                          <button
                            type="button"
                            disabled={busy !== null || (!!user && u.id === user.id)}
                            onClick={() => setStatus(u, "suspended")}
                            className="rounded-lg border border-red-400/40 px-3 py-2 text-sm font-medium text-red-300 disabled:opacity-50"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy !== null}
                            onClick={() => setStatus(u, "active")}
                            className="rounded-lg border border-emerald-400/40 px-3 py-2 text-sm font-medium text-emerald-300 disabled:opacity-50"
                          >
                            Activate
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="mt-8 pb-10">
              <h2 className="text-lg font-semibold">Templates</h2>
              {loading ? (
                <p className="mt-2 text-sm text-slate-400">Loading…</p>
              ) : templates.length === 0 ? (
                <p className="mt-2 text-sm text-slate-400">
                  No templates found.{demo ? "" : " Did you run supabase/seed.sql?"}
                </p>
              ) : (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {templates.map((t) => (
                    <article key={t.id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{t.name}</p>
                        <p className="text-xs text-slate-400">
                          {t.id} · {t.plan} · {t.active ? "active" : "inactive"}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => toggleTemplate(t)}
                        className="rounded-lg border border-white/15 px-3 py-2 text-sm font-medium hover:bg-white/5 disabled:opacity-50"
                      >
                        {busy === `template-${t.id}` ? "Saving…" : t.active ? "Deactivate" : "Activate"}
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
