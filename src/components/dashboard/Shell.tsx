"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronsLeft,
  ChevronsRight,
  Crown,
  ExternalLink,
  FolderGit2,
  LayoutDashboard,
  LayoutTemplate,
  Loader2,
  LogOut,
  Menu,
  Palette,
  PenLine,
  Rocket,
  MessageSquare,
  Settings,
  BarChart3,
  FileText,
  Inbox,
  Layers,
  ShieldCheck,
  X,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { Logo, useToast } from "@/components/ui/ui";
import ThemeToggle from "@/components/theme/ThemeToggle";
import type { Plan } from "@/types";
import { unreadCount } from "@/lib/user/data";

const NAV = [
  { href: "/dashboard", label: "Overview", Icon: LayoutDashboard },
  { href: "/dashboard/portfolios", label: "My Portfolios", Icon: Layers },
  { href: "/dashboard/templates", label: "Templates", Icon: LayoutTemplate },
  { href: "/dashboard/resume", label: "Résumé Builder", Icon: FileText },
  { href: "/dashboard/analytics", label: "Analytics", Icon: BarChart3 },
  { href: "/dashboard/inbox", label: "Inbox", Icon: Inbox },
  { href: "/dashboard/settings", label: "Settings", Icon: Settings },
  { href: "/dashboard/feedback", label: "Feedback", Icon: MessageSquare },
];
/* Existing tools stay reachable below the main navigation. */
const TOOLS_NAV = [
  { href: "/dashboard/portfolios/main/edit", label: "Live Editor", Icon: PenLine },
  { href: "/dashboard/projects", label: "Projects", Icon: FolderGit2 },
  { href: "/dashboard/appearance", label: "Appearance", Icon: Palette },
  { href: "/dashboard/publishing", label: "Publishing", Icon: Rocket },
];
const MOBILE_NAV = [NAV[0], TOOLS_NAV[0], NAV[2], NAV[5], NAV[6]];

export default function Shell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const {
    ready, demo, user, plan, role, status, settings, proExpires, data, saveState,
    publish, signOut, setDemoPlan,
  } = useApp();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (user) void unreadCount(user.id).then(setUnread).catch(() => setUnread(0));
  }, [user, pathname]);

  useEffect(() => {
    if (ready && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname || "/dashboard")}`);
    }
  }, [ready, user, pathname, router]);

  useEffect(() => { setDrawer(false); setProfileOpen(false); }, [pathname]);

  if (!ready || !user) {
    return (
      <main className="min-h-screen bg-ink grid place-items-center">
        <div className="text-center">
          <Loader2 className="animate-spin text-accent mx-auto" size={28} />
          <p className="text-sm text-muted2 mt-3">
            {ready ? "Redirecting to sign in…" : "Loading your dashboard…"}
          </p>
        </div>
      </main>
    );
  }
  if (status === "suspended") {
    return (
      <main className="min-h-screen grid place-items-center bg-background px-5 text-foreground">
        <div className="max-w-md text-center">
          <div className="flex justify-center"><Logo /></div>
          <h1 className="mt-10 font-display text-3xl font-extrabold">Account suspended</h1>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Your account has been suspended by the platform team, so dashboard actions are
            disabled. Your portfolio content is preserved.
            {settings.general.contact_email && (
              <> If you believe this is a mistake, contact {settings.general.contact_email}.</>
            )}
          </p>
          <button type="button" onClick={() => void signOut()}
            className="mt-7 rounded-xl border border-border px-5 py-2.5 text-sm font-semibold hover:bg-muted">
            Sign out
          </button>
        </div>
      </main>
    );
  }


  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === href : !!pathname?.startsWith(href);
  const displayName = data.name || user.name || user.email;
  const initials =
    displayName.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "A";
  const canView = data.published && !!data.slug;
  const saveDot = /fail/i.test(saveState)
    ? "bg-red-400"
    : /saving|unsaved/i.test(saveState)
      ? "bg-amber-400 animate-pulse"
      : "bg-emerald-400";

  async function onPublish() {
    setPublishing(true);
    const err = await publish();
    setPublishing(false);
    if (err) toast(err, "err");
    else toast(data.slug ? `Published — live at /p/${data.slug}` : "Published!");
  }

  async function onSignOut() {
    await signOut();
    router.push("/login");
  }

  const navList = (mini: boolean) => (
    <nav className="space-y-1" aria-label="Dashboard">
      {NAV.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={href}
          title={mini ? label : undefined}
          aria-current={isActive(href) ? "page" : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
            mini ? "justify-center px-0" : ""
          } ${
            isActive(href)
              ? "bg-gradient-to-r from-accent/20 to-violet2/20 text-mist border border-accent/30"
              : "text-muted2 hover:bg-muted hover:text-mist border border-transparent"
          }`}
        >
          <Icon size={18} className={isActive(href) ? "text-accent shrink-0" : "shrink-0"} />
          {!mini && <span className="truncate flex-1">{label}</span>}
          {!mini && href === "/dashboard/inbox" && unread > 0 && (
            <span className="rounded-full bg-accent text-ink text-[11px] font-bold px-2 py-0.5" aria-label={`${unread} unread messages`}>{unread}</span>
          )}
        </Link>
      ))}
      {!mini && <p className="px-3 pt-4 pb-1 text-[11px] font-bold uppercase tracking-widest text-muted2">Portfolio tools</p>}
      {TOOLS_NAV.map(({ href, label, Icon }) => (
        <Link key={href} href={href} title={mini ? label : undefined}
          aria-current={isActive(href) ? "page" : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${mini ? "justify-center px-0" : ""} ${
            isActive(href)
              ? "bg-gradient-to-r from-accent/20 to-violet2/20 text-mist border border-accent/30"
              : "text-muted2 hover:bg-muted hover:text-mist border border-transparent"}`}>
          <Icon size={18} className={isActive(href) ? "text-accent shrink-0" : "shrink-0"} />
          {!mini && <span className="truncate">{label}</span>}
        </Link>
      ))}
      {role === "admin" && (
        <Link
          href="/admin"
          title={mini ? "Admin" : undefined}
          aria-current={pathname?.startsWith("/admin") ? "page" : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
            mini ? "justify-center px-0" : ""
          } ${
            pathname?.startsWith("/admin")
              ? "bg-amber-400/15 text-amber-700 dark:text-amber-300 border border-amber-400/30"
              : "text-muted2 hover:bg-muted hover:text-mist border border-transparent"
          }`}
        >
          <ShieldCheck size={18} className="text-amber-700 dark:text-amber-300 shrink-0" />
          {!mini && <span className="truncate">Admin</span>}
        </Link>
      )}
    </nav>
  );

  const upgradeCard = (mini: boolean) =>
    mini ? (
      <Link
        href="/dashboard/upgrade"
        title={plan === "pro" ? "Pro plan" : "Upgrade to Pro"}
        className="grid place-items-center w-11 h-11 mx-auto rounded-xl bg-gradient-to-br from-accent to-violet2 text-white shadow-glow"
      >
        <Crown size={19} />
      </Link>
    ) : plan === "pro" ? (
      <div className="rounded-2xl border border-violet2/40 bg-gradient-to-br from-violet2/25 to-accent/10 p-4">
        <p className="flex items-center gap-2 font-display font-bold text-sm">
          <Crown size={16} className="text-accent" /> Pro plan active
        </p>
        <p className="text-xs text-muted2 mt-1.5 leading-relaxed">
          All templates unlocked.
          {proExpires
            ? ` Renews/expires ${new Date(proExpires).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}.`
            : ""}
        </p>
        <Link href="/dashboard/upgrade" className="inline-block mt-3 text-xs font-semibold text-accent hover:underline">
          Manage plan →
        </Link>
      </div>
    ) : (
      <div className="rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/15 to-violet2/20 p-4">
        <p className="flex items-center gap-2 font-display font-bold text-sm">
          <Crown size={16} className="text-accent" /> Upgrade to Pro
        </p>
        <p className="text-xs text-muted2 mt-1.5 leading-relaxed">
          Unlock all seven premium templates and advanced appearance controls.
        </p>
        <Link
          href="/dashboard/upgrade"
          className="mt-3 flex items-center justify-center rounded-xl bg-gradient-to-r from-accent to-violet2 px-4 py-2 text-sm font-semibold text-white shadow-glow transition hover:-translate-y-0.5"
        >
          See Pro plans
        </Link>
      </div>
    );

  return (
    <div className="min-h-screen bg-ink text-mist">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(800px_400px_at_90%_-10%,rgba(57,213,255,.12),transparent),radial-gradient(700px_400px_at_-10%_20%,rgba(139,92,246,.12),transparent)]" />

      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden lg:flex flex-col border-r border-border bg-surface/90 backdrop-blur transition-all duration-300 ${
          collapsed ? "w-20" : "w-72"
        }`}
      >
        <div className={`flex items-center h-16 px-5 border-b border-border ${collapsed ? "justify-center px-0" : "justify-between"}`}>
          {!collapsed && <Logo />}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-2 rounded-lg text-muted2 hover:bg-muted hover:text-mist"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {navList(collapsed)}
          {upgradeCard(collapsed)}
        </div>
        <div className="border-t border-border p-4">
          <div className={`flex items-center gap-3 ${collapsed ? "justify-center" : ""}`}>
            {data.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.photo} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" />
            ) : (
              <span className="grid place-items-center w-10 h-10 rounded-full bg-gradient-to-br from-accent to-violet2 font-display font-bold text-sm text-white shrink-0">
                {initials}
              </span>
            )}
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{displayName}</p>
                <p className="text-xs text-muted2 truncate">
                  {user.email} · <span className="uppercase">{plan}</span>
                </p>
              </div>
            )}
            {!collapsed && (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="p-2 rounded-lg text-muted2 hover:bg-muted hover:text-mist shrink-0"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={17} />
              </button>
            )}
          </div>
          {collapsed && (
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="mt-3 mx-auto grid place-items-center w-10 h-10 rounded-lg text-muted2 hover:bg-muted hover:text-mist"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={17} />
            </button>
          )}
        </div>
      </aside>

      {/* Mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="ui-overlay absolute inset-0 bg-black/70"
            onClick={() => setDrawer(false)}
          />
          <aside className="ui-drawer absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-surface border-r border-border flex flex-col">
            <div className="flex items-center justify-between h-16 px-5 border-b border-border">
              <Logo />
              <button
                type="button"
                onClick={() => setDrawer(false)}
                className="p-2 rounded-lg text-muted2 hover:bg-muted hover:text-mist"
                aria-label="Close menu"
              >
                <X size={19} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {navList(false)}
              {upgradeCard(false)}
            </div>
            <div className="border-t border-border p-4">
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="flex items-center gap-2 text-sm font-medium text-muted2 hover:text-mist"
              >
                <LogOut size={16} /> Sign out ({user.email})
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className={`relative transition-all duration-300 ${collapsed ? "lg:pl-20" : "lg:pl-72"}`}>
        {/* Header */}
        <header className="sticky top-0 z-30 border-b border-border bg-ink/85 backdrop-blur">
          <div className="flex items-center gap-3 px-4 sm:px-6 lg:px-8 h-16 max-w-6xl mx-auto">
            <button
              type="button"
              onClick={() => setDrawer(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-muted2 hover:bg-muted hover:text-mist"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0 flex-1">
              <h1 className="font-display font-bold text-lg leading-tight truncate">{title}</h1>
              {subtitle && <p className="text-xs text-muted2 truncate hidden sm:block">{subtitle}</p>}
            </div>
            <span className="hidden md:inline-flex items-center gap-2 text-xs text-muted2 shrink-0" aria-live="polite">
              <span className={`w-2 h-2 rounded-full ${saveDot}`} />
              {saveState}
            </span>
            <span
              className={`hidden sm:inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider shrink-0 ${
                plan === "pro" ? "bg-violet2/25 text-violet-700 dark:text-violet-300" : "bg-muted text-muted2"
              }`}
            >
              {plan}
            </span>
            {canView ? (
              <a
                href={`/p/${data.slug}`}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-sm font-semibold text-mist hover:bg-muted transition shrink-0"
              >
                View Portfolio <ExternalLink size={14} />
              </a>
            ) : (
              <button
                type="button"
                disabled
                title="Publish your portfolio first to view it live"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-sm font-semibold text-muted2 opacity-50 cursor-not-allowed shrink-0"
              >
                View Portfolio <ExternalLink size={14} />
              </button>
            )}
            <span className="hidden md:block shrink-0"><ThemeToggle compact /></span>
            <button
              type="button"
              onClick={() => void onPublish()}
              disabled={publishing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-accent to-violet2 px-3.5 sm:px-4 py-2 text-sm font-semibold text-white shadow-glow transition hover:-translate-y-0.5 disabled:opacity-50 disabled:translate-y-0 shrink-0"
            >
              {publishing ? <Loader2 size={15} className="animate-spin" /> : <Rocket size={15} />}
              <span className="hidden sm:inline">{publishing ? "Publishing…" : "Publish Changes"}</span>
              <span className="sm:hidden">{publishing ? "…" : "Publish"}</span>
            </button>
            <div className="relative shrink-0">
              <button type="button" onClick={() => setProfileOpen((o) => !o)} aria-haspopup="menu" aria-expanded={profileOpen}
                aria-label="Profile menu" className="block rounded-full focus-visible:outline-none">
                {data.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={data.photo} alt="" className="w-9 h-9 rounded-full object-cover" />
                ) : (
                  <span className="grid place-items-center w-9 h-9 rounded-full bg-gradient-to-br from-accent to-violet2 font-display font-bold text-xs text-white">{initials}</span>
                )}
              </button>
              {profileOpen && (
                <div role="menu" aria-label="Profile" className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-border bg-card p-2 shadow-card2">
                  <div className="px-3 py-2.5 border-b border-border mb-1">
                    <p className="text-sm font-semibold truncate">{displayName}</p>
                    <p className="text-xs text-muted2 truncate">{user.email} · <span className="uppercase">{plan}</span>{role === "admin" ? " · Admin" : ""}</p>
                  </div>
                  <div className="px-3 py-2 md:hidden"><ThemeToggle compact /></div>
                  <Link href="/dashboard/settings" role="menuitem" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted">
                    <Settings size={16} /> Account settings</Link>
      {role === "admin" && (
                    <Link href="/admin" role="menuitem" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-400/10">
                      <ShieldCheck size={16} /> Admin Panel</Link>
                  )}
                  <button type="button" role="menuitem" onClick={() => void onSignOut()}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted text-left">
                    <LogOut size={16} /> Sign out</button>
                </div>
              )}
            </div>
          </div>
        </header>

        {demo && (
          <div className="border-b border-amber-400/25 bg-amber-400/10">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-amber-700 dark:text-amber-300">
              <span>
                <strong className="font-semibold">Demo mode</strong> — your data is saved
                locally in this browser only.
              </span>
              <span className="inline-flex items-center gap-1 ml-auto">
                <span className="text-amber-700 dark:text-amber-300/80 mr-1">Preview plan:</span>
                {(["free", "pro"] as Plan[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setDemoPlan(p)}
                    aria-pressed={plan === p}
                    className={`rounded-lg px-2.5 py-1 font-semibold capitalize transition ${
                      plan === p ? "bg-amber-300 text-amber-950" : "border border-amber-300/40 text-amber-700 dark:text-amber-300 hover:bg-amber-300/10"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </span>
            </div>
          </div>
        )}

        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-28 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t border-border bg-surface/95 backdrop-blur"
        aria-label="Dashboard mobile"
      >
        <div className="grid grid-cols-5">
          {MOBILE_NAV.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                isActive(href) ? "text-accent" : "text-muted2"
              }`}
            >
              <Icon size={20} />
              {label.replace("Portfolio ", "")}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
