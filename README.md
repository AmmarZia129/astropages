# AstroPages

**Your portfolio. Your identity.**

AstroPages is a no-code portfolio builder for students and professionals.
Sign up, fill in your details, pick a template, and publish a public
portfolio page at `/p/<your-slug>` — no coding required.

- 4 templates: **Cyber Professional** and **Minimal Professional** (Free),
  **Developer Bento** and **Executive** (Pro).
- Draft editor with autosave, live preview, section reordering/hiding,
  accent/background colours, fonts and corner radius.
- Publishing freezes a **snapshot**: editing your draft never changes the
  public page until you publish again.
- Pro is granted manually: users submit an upgrade request (bank /
  Easypaisa / JazzCash / other + a note with payment proof details), and an
  admin approves it for 30 days from the `/admin` page. There is no payment
  gateway integration.
- Built with Next.js 15 (App Router), TypeScript, Tailwind CSS, Supabase
  (Postgres + Auth + Storage) and Zod. Deploys to Vercel.

---

## Demo mode vs Supabase mode

AstroPages runs in one of two modes, decided purely by environment
variables:

| | Demo mode | Supabase mode |
|---|---|---|
| Trigger | `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` blank or missing | Both variables set |
| Accounts | Fake local sign-in (any email/password) | Real Supabase Auth (email + password) |
| Data | Browser `localStorage` only, on that one device | Supabase Postgres, synced across devices |
| Publishing | Snapshot saved locally; public page works in the same browser | Snapshot in `published_portfolios`; public page works for anyone |
| Admin | You are admin; demo users/requests in `localStorage` | Only profiles with `role = 'admin'` |
| API routes | `/api/publish`, `/api/upgrade-request` return `503` | Fully active |

Demo mode is **labelled in the UI** and is for trying the product and for
development. Nothing in demo mode is shared, backed up, or secure — do not
treat it as production. The moment the two `NEXT_PUBLIC_SUPABASE_*`
variables are set, the app switches to real accounts and data.

---

## Install, run, build, test

Requirements: Node.js 20+ and npm.

```bash
npm install        # install dependencies
npm run dev        # dev server → http://localhost:3000  (demo mode without env vars)
npm run build      # production build
npm start          # serve the production build
npm test           # unit tests (vitest)
```

To run against a real backend locally, copy `.env.example` to `.env.local`
and fill it in (see below), then restart `npm run dev`.

Environment variables:

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser + server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser + server | Supabase anon/public key (safe to expose; RLS protects the data) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | Reserved for server-side admin jobs. Never expose to the browser, never prefix with `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SITE_URL` | Browser + server | Canonical site URL, e.g. `https://astropages.example.com` |
| `NEXT_PUBLIC_PRO_PRICE_USD` | Browser | Displayed Pro price in USD (default `3`) |

---

## Supabase setup (step by step)

1. **Create a project** at [supabase.com](https://supabase.com) → *New
   project*. Pick a region close to your users and save the database
   password somewhere safe. Wait for provisioning to finish.
2. **Run the migration.** Dashboard → *SQL Editor* → *New query* → paste the
   whole of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
   → *Run*. This creates:
   - Tables: `profiles`, `portfolios` (draft, `content` JSONB),
     `portfolio_projects` / `portfolio_skills` / `portfolio_education` /
     `portfolio_experience` (normalised mirrors), `templates`,
     `published_portfolios` (public snapshot), `upgrade_requests`.
   - Row Level Security on every table, an `is_admin()` helper, a
     `handle_new_user` trigger that creates a profile row for every signup,
     admin RPCs (`admin_approve_upgrade`, `admin_reject_upgrade`,
     `admin_set_pro_expiry`, `admin_set_user_status`), and column privileges
     so users can update only `name`/`onboarded` on their own profile —
     nobody can self-upgrade to Pro or admin through the API.
   - **Storage buckets** `avatars` and `project-images` (public read, 2 MB
     limit, PNG/JPEG/WebP/GIF only) with policies that let a user write only
     under a folder named after their own user id
     (`avatars/<user-id>/photo.jpg`). No manual bucket setup is needed.
3. **Run the seed, then the remaining migrations IN ORDER.** SQL Editor →
   paste [`supabase/seed.sql`](supabase/seed.sql) → *Run* (legacy templates).
   Then run each of these in turn — every one is non-destructive and safe
   to re-run:
   - [`0002_theme_templates.sql`](supabase/migrations/0002_theme_templates.sql)
     — `profiles.theme_preference` (Light/Dark/System), the 12-template
     registry rows (5 free / 7 premium; legacy `cyber`/`minimal`/`bento`/
     `executive` rows kept so published portfolios keep rendering), and the
     widened `portfolios.template` constraint.
   - [`0003_admin.sql`](supabase/migrations/0003_admin.sql) — Super Admin
     backend: `platform_settings`, `admin_audit_logs`,
     `entitlement_history`, featured flags + `view_count` on
     `published_portfolios`, template metadata columns
     (category/featured/sort_order/thumbnail_url), suspension enforcement
     in RLS, the registration on/off switch in the signup trigger, and all
     admin RPCs (each `SECURITY DEFINER` and re-checking `is_admin()`).
   - [`0004_advanced_admin.sql`](supabase/migrations/0004_advanced_admin.sql)
     — `portfolio_reports`, `user_feedback`, `feature_flags`,
     `template_event_daily` (aggregate preview/selection counters),
     `settings_history` with restore, and their RLS/RPCs.
   - [`0005_user_features.sql`](supabase/migrations/0005_user_features.sql)
     — user-features expansion: `contact_messages` (owner-only inbox),
     `portfolio_versions` (named/published/backup/duplicate snapshots,
     max 50/user), `resume_documents` (max 10/user, private by default) +
     private `resumes` storage bucket (PDF, 5 MB), and
     `portfolio_analytics_daily` aggregate counters with the
     `track_portfolio_event` / `submit_contact_message` RPCs (validated,
     honeypot + rate limits, no IP/visitor data). Also seeds the
     `contact_form` / `portfolio_analytics` / `resume_builder` /
     `version_history` feature flags and converts the Pro price setting to
     **USD $3/month** (`pro_price_usd`, admin-editable). Case-study fields,
     certifications, achievements, custom sections and contact settings
     live in the existing portfolio JSONB, so no backfill is needed —
     older portfolios get defaults when loaded.
   - [`0006_gemini_ai.sql`](supabase/migrations/0006_gemini_ai.sql) — Astro AI
     usage/settings tables and limit RPCs.
   - [`0007_astro_ai_branding.sql`](supabase/migrations/0007_astro_ai_branding.sql)
     — Astro AI white-label status (no provider/model exposed to users).
   - [`0010_global_seasonal_effects.sql`](supabase/migrations/0010_global_seasonal_effects.sql)
     — occasion effect type/config overrides + global seasonal switch.
   - [`0008_country_seasonal.sql`](supabase/migrations/0008_country_seasonal.sql)
     — country preference columns on `profiles`, `regional_occasions`
     admin overrides, regional detection settings, distribution RPC, and
     signup country/timezone capture. See "Country detection & regional
     seasonal experience" below.
   - [`0009_visitor_location.sql`](supabase/migrations/0009_visitor_location.sql)
     — `visitor_locations` (one row per anonymous visitor, linked to the
     account on login) + admin aggregate RPC. Writes are server-only via
     `/api/geo/location` (needs `SUPABASE_SERVICE_ROLE_KEY` in Vercel env);
     RLS lets users read/delete only their own linked row.
4. **Auth settings.** Dashboard → *Authentication* → *URL Configuration*:
   - *Site URL*: your production URL (or `http://localhost:3000` while
     developing).
   - *Redirect URLs*: add
     - `http://localhost:3000/**` (local development)
     - `https://your-domain.example.com/**` (production)
     Sign-up confirmation redirects to `/onboarding` and password reset to
     `/login`, both on your own origin.
   - Under *Authentication → Providers → Email*, keep email/password
     enabled. Decide whether *Confirm email* is on: on is safer for a
     public launch; off makes testing faster.
5. **Copy your keys.** Dashboard → *Project Settings → API*: copy the
   *Project URL* and the *anon public* key into `.env.local` (local) and
   into Vercel (production) as `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`. The *service_role* key goes only in
   `SUPABASE_SERVICE_ROLE_KEY` on the server — never in browser code.
6. **Restart / redeploy** so the new env vars take effect. Sign up with your
   own email; a row should appear in *Table Editor → profiles*.

### Make yourself the first admin

There is **no public admin registration** and no hardcoded admin password.
Every new account is created with `role = 'user'`, and column privileges
make it impossible to self-promote through the API. The first admin is
activated once, by hand, in SQL:

1. Register normally on the site (e.g. https://astropages-six.vercel.app/register).
2. In Supabase: *Authentication → Users* (or *Table Editor → profiles*),
   find your account and copy its **UUID**.
3. SQL Editor → run (replace the placeholder UUID with yours):

   ```sql
   update public.profiles
   set role = 'admin'
   where id = '00000000-0000-0000-0000-000000000000'; -- ← your UUID
   ```

4. Verify: `select email, role from public.profiles where role = 'admin';`
5. Sign in on the site and open **`/admin`**
   (https://astropages-six.vercel.app/admin). An *Admin Panel* link also
   appears in your dashboard profile menu.

**Revoke:** from `/admin/users` (another admin can demote you), or in SQL:
`update public.profiles set role = 'user' where id = '<uuid>';`
The panel and the `admin_set_role` RPC both refuse to remove the **last**
admin, so you cannot lock yourself out through the UI.

---

## Deploying to Vercel

1. Push the repo to GitHub (below).
2. [vercel.com](https://vercel.com) → *Add New → Project* → import the
   GitHub repository. Framework preset: **Next.js** (auto-detected). Root
   directory: the repo root. Build command and output are the defaults.
3. **Environment variables** (Project → *Settings → Environment
   Variables*), for *Production* (and *Preview* if you want previews to use
   the real backend):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only; do not expose)
   - `NEXT_PUBLIC_SITE_URL` = your production URL
   - `NEXT_PUBLIC_PRO_PRICE_USD` (optional)
4. *Deploy*. Then update Supabase *Authentication → URL Configuration*
   (Site URL + redirect URLs) to the Vercel URL.
5. **Custom domain** (optional): Vercel → Project → *Settings → Domains* →
   add your domain and follow the DNS instructions (usually a `CNAME` to
   `cname.vercel-dns.com`, or an `A` record for the apex). After it
   verifies, update `NEXT_PUBLIC_SITE_URL` and the Supabase auth URLs to the
   custom domain and redeploy.

Every push to the production branch redeploys automatically.

---

## Pushing to GitHub

```bash
git init
git add .
git commit -m "AstroPages"
git branch -M main
git remote add origin https://github.com/<your-username>/astropages.git
git push -u origin main
```

`.env.local` is git-ignored — never commit real keys. `.env.example` is the
committed template. If you use the GitHub CLI, `gh repo create astropages
--private --source=. --push` does the create + push in one step.

---

## Pro approval workflow

There is no payment gateway; Pro is a manual, admin-approved upgrade.

1. A free user opens **Upgrade**, picks a payment method
   (bank / Easypaisa / JazzCash / other), pays you through that channel
   outside the app, and submits a request with a note (e.g. transaction ID).
   One pending request per user is enforced.
2. You verify the payment arrived.
3. Open **`/admin`** → *Upgrade requests* → **Approve — Pro for 30 days**
   (or **Reject**). Approval atomically marks the request approved with
   `decided_at` and `pro_expires_at`, and sets the user's profile to
   `plan = 'pro'` with the same expiry (extending from the current expiry
   if Pro is still active). In Supabase mode this runs through the
   `admin_approve_upgrade` RPC, which re-checks that you are an admin.
4. The user can now publish with the seven Premium templates (Bento Grid,
   Creative Studio, Corporate Executive, Glass Studio, Editorial Magazine,
   Photography Gallery, Freelancer Pro). When Pro expires, `isProActive` treats them as free again:
   already-published pages stay live, but re-publishing with a Pro template
   is blocked until renewal.
5. From `/admin/subscriptions` you can also grant/revoke Premium, set a
   custom expiry date per user, and see the full entitlement history.
   Every change is audit-logged.

**Payment-provider extension point:** entitlements are manual today —
`profiles.plan` + `profiles.pro_expires_at`, changed only through the
admin RPCs (`admin_set_plan`, `admin_approve_upgrade`,
`admin_set_pro_expiry`), which write `entitlement_history` and the audit
log. To add live billing later (Stripe, Safepay, etc.), add a webhook
route that verifies the provider signature server-side and then calls the
same entitlement update with `SUPABASE_SERVICE_ROLE_KEY`; no UI or RLS
changes are needed, and revenue figures should only be shown once real
payment rows exist.

---


## Themes (Light / Dark / System)

The app chrome (landing, auth, dashboard, admin) uses `next-themes` with
semantic CSS-variable tokens in `src/app/globals.css` (`--background`,
`--foreground`, `--card`, `--muted`, `--border`, `--primary`, `--accent`,
`--destructive`, …) mapped in `tailwind.config.ts`. The Sun/Moon/Monitor
selector lives in the landing navbar, dashboard header, admin sidebar and
account settings. New visitors default to **System** (or the admin's
*default theme* setting); the choice persists in `localStorage`
(`astropages:theme`) and, for signed-in users, in
`profiles.theme_preference`. System mode follows OS changes live.

**Portfolios are independent:** each portfolio has its own appearance mode
(Template default / Light / Dark / System = the *visitor's* OS) plus
colours, gradient, font family/size, hero/project layout, radius, section
order/visibility and an animation toggle, edited with live preview under
*Dashboard → Appearance*. The app theme never overrides a published page.

## Template library (12 templates)

Astro Minimal, Developer Terminal, Bento Grid, Creative Studio, Cyber
Neon, Corporate Executive, Glass Studio, Editorial Magazine, Student
Launch, Photography Gallery, Freelancer Pro, Cosmic Motion — five free,
seven Premium. The gallery (`/templates`, *Dashboard → Templates*) renders
**actual scaled live previews** (not images), with category tabs, search,
Free/Premium and Light/Dark filters, and a full-screen desktop/mobile live
preview. Switching templates preserves all content. Legacy IDs
(`cyber`, `minimal`, `bento`, `executive`) still render via aliases.
Demo pages: `/p/demo-<template-id>` with six fictional personas.

**Registering a new template layout:**

1. Add a `TemplateMeta` entry (unique `id`, name, category, tone, plan,
   persona) to `TEMPLATES` in `src/types/index.ts`.
2. Add its layout branch + palette in
   `src/components/templates/PortfolioView.tsx`, reusing the shared
   section renderer so content stays presentation-independent.
3. Map a fictional demo persona in `src/lib/personas.ts`.
4. Insert a matching row into `public.templates` (new migration or the
   admin Templates page metadata) so publish gating
   (`can_publish_template`) recognises the ID and its plan.
5. Extend the registry tests in `src/lib/utilities/logic.test.ts`.

Admins can rename/re-categorise/feature/reorder templates and disable them
for **new** selections from `/admin/templates`; disabling never breaks
already-published portfolios.

## Super Admin Panel

Routes: `/admin` (Owner Command Center), `/admin/users`,
`/admin/portfolios`, `/admin/templates`, `/admin/analytics`,
`/admin/subscriptions`, `/admin/reports`, `/admin/feedback`,
`/admin/content`, `/admin/settings`, `/admin/activity`.
Unauthenticated visitors are redirected to login (middleware); signed-in
non-admins see an access-denied screen; every data operation is enforced
again by RLS and admin RPCs that re-check `is_admin()` server-side — the
browser never holds a privileged key. **Ctrl/Cmd+K** opens a command
palette searching users, portfolios and templates (bounded, admin-only).

- **Command Center:** *Needs Attention* (pending reports, unread feedback,
  pending upgrade requests, failed admin operations), real stats (users,
  active users = signed in or edited within 30 days, portfolios,
  published/drafts, free/premium, active templates, aggregate page
  views), 7/30/90/all charts. Revenue shows "Billing not connected"
  until a payment provider exists — never invented figures.
- **Users:** server-paginated search + plan/status/role/date filters,
  detail view, grant/revoke Premium, suspend/reactivate (suspended users
  get a blocked screen; writes are also blocked in RLS), assign/revoke
  admin with a last-admin guard. Passwords/tokens are never exposed.
- **Portfolios:** search/filter, preview, feature/unfeature (featured
  portfolios appear in the landing showcase), unpublish with a recorded
  moderation reason. Unpublishing removes only the public snapshot —
  content is preserved and the owner can republish.
- **Reports:** every public portfolio has a *Report Portfolio* action
  (reason + optional explanation). Reports are deduplicated per
  reporter+slug (24 h) and rate-limited (5/hour) in the
  `submit_portfolio_report` RPC; nothing is ever auto-unpublished.
  Admins triage New → Reviewing → Resolved/Dismissed in `/admin/reports`.
- **Feedback:** users send bug/feature/template/general feedback from
  *Dashboard → Feedback*; it is private to the owner and admins (RLS).
  Admins manage status in `/admin/feedback`.
- **Content & Settings:** landing announcement, featured showcase,
  platform name/description/contact, branding (logo/favicon/accent),
  plan price/features, registration on/off (enforced in the signup
  trigger — note it also blocks users created from the Supabase
  dashboard while off), maintenance mode (middleware-enforced, admins
  bypass), feature flags, and **settings history** with one-click restore
  of previous values (restores are themselves recorded; irreversible
  actions are not presented as undoable).
- **Feature flags** (`feature_flags` table): `portfolio_reporting`,
  `user_feedback`, `featured_showcase`, `template_gallery` (on) and
  `custom_domains` (off — not implemented yet; enabling the flag alone
  does not create the feature). Disabling preserves existing content.
- **Analytics:** registrations/creation/published over time, template
  popularity, free vs premium, template preview→selection conversion and
  adoption. Page views and template events are **aggregate counters
  only** — no visitor identities, no personal data; views are page
  views, not unique visitors.
- **Activity:** immutable audit log (`admin_audit_logs`) of role,
  suspension, entitlement, moderation, template, settings, flag, report
  and feedback changes, plus failed admin operations. Searchable and
  paginated; not editable through the UI; no secrets are logged.

In **demo mode** (no Supabase keys) the admin panel runs on a clearly
labelled fictional local dataset so every screen can be explored; it is
not production data and grants no real access.

## Testing checklist

Unit tests: `npm test` covers slugify/validation, the 12-template
registry (unique IDs, 5 free/7 premium, categories/tones), legacy aliases,
switching preserving content, gallery filters, portfolio theme-mode
resolution, demo personas, snapshot isolation and URL safety
(`src/lib/utilities/logic.test.ts`), plus admin authorization logic
(role checks, last-admin guard, self-suspension guard, entitlements,
active-user definition, aggregation) and platform-settings validation
(`src/lib/admin/logic.test.ts`). Live RLS/RPC permission behaviour must be
verified against Supabase after running migrations 0002–0004.

Manual checks, mapped to the product workflows (run in Supabase mode before
launch; demo mode covers the same flows locally):

- [ ] **Sign up / sign in / sign out / password reset** — profile row is
      created automatically; confirmation and reset emails land on
      `/onboarding` and `/login`.
- [ ] **Onboarding** — new users are routed through onboarding once;
      `onboarded` persists after reload.
- [ ] **Editor autosave** — edits save (debounced) and survive a reload;
      save status text reflects reality, including failures.
- [ ] **Slug rules** — reserved slugs (`admin`, `dashboard`, …), bad
      characters and taken slugs are rejected with clear errors.
- [ ] **Templates** — free user can preview but not publish Pro templates;
      the publish API returns `403` for a Pro template on a free/expired
      plan even if the request is crafted by hand.
- [ ] **Publish / snapshot isolation** — publish, then edit the draft:
      `/p/<slug>` still shows the old version until you publish again.
      Unpublish removes the public page.
- [ ] **Public page** — `/p/<slug>` loads logged-out; unknown slug shows a
      friendly not-found; user URLs (`javascript:` etc.) are never rendered
      as links.
- [ ] **Upgrade request** — submit as a free user; duplicate pending
      request is refused; request appears in `/admin`.
- [ ] **Admin approve/reject** — approve grants Pro for 30 days and unlocks
      Pro templates; reject leaves the plan unchanged; non-admins see
      *Access denied* on `/admin`.
- [ ] **Admin controls** — set Pro expiry, suspend/reactivate a user
      (suspended users cannot publish or request upgrades), toggle a
      template active/inactive.
- [ ] **RLS spot-checks** — as a normal user, try updating your own
      `profiles.plan`/`role` via the Supabase API: it must fail. Another
      user's draft portfolio must not be readable.
- [ ] **Storage** — avatar/project image upload works under your own
      folder, rejects files over 2 MB and non-image types, and cannot write
      into another user's folder.
- [ ] **Rate limits** — hammering `/api/publish` or `/api/upgrade-request`
      returns `429` after the per-minute allowance.
- [ ] **Demo mode** — with env vars blank, the app is clearly labelled demo,
      everything works locally, and the API routes return `503`.

---

## User features

- **Live editor** (`/dashboard/portfolios/main/edit`) — Content / Sections /
  Design / Templates / Settings panels beside a real-time preview
  (desktop/tablet/mobile), undo/redo, debounced autosave with
  Saving/Saved/Failed + retry, leave warning, and a concurrent-edit guard
  that refuses to silently overwrite a newer draft from another tab/device.
  Draft edits never change the live portfolio until Publish/Update.
  Sections can be added (custom), hidden, renamed, drag-and-drop or
  keyboard reordered, and removed with confirmation. Mobile gets an
  Edit/Preview switch instead of a squeezed desktop editor.
- **Template marketplace** — search, categories, real miniature previews,
  full-screen desktop/mobile preview before applying, cancel without
  changes, a warning when a template does not display a section you have
  content in, and content-preserving switches. Premium entitlement is
  enforced again server-side at publish; admin-disabled templates are
  hidden for new selections but published portfolios keep rendering.
- **Project case studies** (`/p/<slug>/projects/<project-slug>`) — cover,
  screenshots + lightbox, category, role, duration, problem, solution,
  process, challenges, results, lessons, repo/demo links, featured flag,
  next-project navigation. Only published snapshot content is public;
  empty fields are hidden; no arbitrary HTML is rendered.
- **Résumé builder** (`/dashboard/resume`) — import from portfolio, edit
  independently, reorder/hide sections, hide personal info, 5 templates
  (Minimal Professional, Modern Developer, Student Internship, Corporate
  Executive, Creative Portfolio), live A4 preview with zoom, up to 10 saved
  versions, upload an existing PDF (private bucket), Download PDF via the
  browser print dialog (selectable text, dashboard hidden). Private by
  default; public availability is an explicit opt-in.
- **Analytics** (`/dashboard/analytics`) — only real tracked events:
  portfolio page views, project page views, contact submissions, résumé
  downloads, external link clicks. 7/30/90-day filters, views-over-time,
  most-viewed projects, traffic sources, devices, previous-period
  comparison (no percentage invented when the previous period is zero).
  Page views are never labelled unique visitors; no IPs or personal
  visitor data are stored — daily aggregate counters only.
- **Sharing / QR** — Share dialog on the dashboard, My Portfolios, editor
  and publish success: copy link, locally generated QR (PNG + SVG
  download, contrast-checked colours, never sent to an external service),
  LinkedIn share, native device share, copy a short introduction. Public
  pages carry canonical + Open Graph/Twitter metadata from the published
  snapshot with a branded default image.
- **Contact form + inbox** (`/dashboard/inbox`) — owners enable/disable the
  form and choose whether their email is shown. Server-validated with
  length limits, honeypot and rate limits; messages are private to the
  owner (admins have no general inbox access — only the abuse-report
  route). Inbox: search, status filters, unread badge, archive/restore,
  delete, reply via your own email app (AstroPages does not send email).
- **Version history** (`/dashboard/portfolios/main/history`) — named
  versions, an automatic snapshot on every publish, preview, and a safe
  restore flow (backup current draft → restore to draft → publish
  separately; the live site is never silently overwritten). Duplicate
  creates a saved draft copy with a unique slug. Note: each account has
  one active publishable portfolio; duplicates are restored to become
  active. Limits: 50 versions, 10 résumés per account.
- **Readiness checklist** on the overview — real progress from actual
  items (name, headline, biography, project, contact method, previewed,
  published) linking to the relevant editor panel, plus optional
  suggestions. It is not a quality or hiring-probability score.
- **Pricing is USD**: Free $0, Pro **$3/month** by default, configurable in
  Admin → Settings (stored as `pro_price_usd` in platform settings).
  Payment confirmation stays manual — no card collection, no simulated
  payment success.

### How to test

As a regular user: register → onboarding → Live Editor (edit, watch
autosave, undo/redo, device previews) → Templates (preview, cancel, apply)
→ publish → open `/p/<slug>` in a private window (contact form, case-study
links, Share/QR) → send yourself a message → check Inbox + Analytics →
Résumé Builder (import, switch templates, Download PDF) → Version history
(save a named version, change something, restore, confirm the live page is
unchanged until you republish). As an admin: Admin Panel link appears only
for admins; check Settings (Pro price USD, new feature flags), and confirm
a normal user cannot open `/admin` or read another user's inbox/résumés.

## Astro AI (Gemini-backed, white-labelled)

User-facing brand: **Astro AI** — "Your intelligent portfolio companion."
Ordinary users never see the provider/model name in UI, errors, or API
responses (`/api/ai/status` returns no model field; migration
`0007_astro_ai_branding.sql` removes it from `ai_my_status()` too).
Provider/model stay server-side and admin-manageable (`/admin/ai`).
Astro AI is not claimed to be an independently trained model; the in-app
privacy notice discloses processing by an external AI provider under its
data-use terms.

Optional AI help inside the portfolio editor (**Astro AI** button):
Generate with Astro AI, Improve with Astro AI (improve/grammar/professional/concise/
expand/simplify/first/third person), Project Description generator, Portfolio
Reviewer, and Design Advisor (recommends only real AstroPages templates).
Nothing is applied or published without the user's approval; the AI only uses
facts the user provides and never invents qualifications. The app works fully
without AI — in demo mode or without a key the panel says so honestly and
never fakes results.

### Get a free Gemini API key (Google AI Studio)

1. Go to <https://aistudio.google.com> and sign in with a Google account.
2. Click **Get API key** → **Create API key** → pick/create a Google Cloud project.
3. Copy the key. The free tier needs no billing/card; quotas are per model
   and can change — check Google's current rate-limit docs.

### Configure

Set in Vercel → Project → Settings → Environment Variables (and `.env.local`
locally), then redeploy:

- `GEMINI_API_KEY` — server-only. **Never** prefix with `NEXT_PUBLIC_`, never
  commit it, never paste it in chat. It is never sent to the browser or logged.
- `GEMINI_MODEL` — optional; defaults to `gemini-3.5-flash-lite` (free tier).
  The admin panel's model setting takes precedence over this variable.

Run migration `supabase/migrations/0006_gemini_ai.sql` (after 0001–0005) in
the Supabase SQL Editor. It adds `ai_settings`, `ai_usage`, an admin-only
`ai_usage_summary` view, and atomic reserve/finish RPCs. No key is stored in
the database and no prompt/response content is logged — feature + status only.

### Limits and admin

- Default **5 AI requests per user per day** and a **200/day global cap**,
  both adjustable in **Admin → Astro AI Management** (`/admin/ai`), along with
  enable/disable, model ID, usage analytics and resetting today's counters.
  Changes are server-authorized and audit-logged.
- Limits are enforced atomically in Postgres, so parallel requests cannot
  bypass them. Failed requests count at most 3/user/day.
- When a limit or Google's free quota is hit, users see a friendly
  "temporarily unavailable" message and manual editing keeps working.
  There is **no paid fallback**. Google does not expose remaining quota via
  the API, so the admin page does not pretend to know it.

### Privacy

Before every request the panel shows exactly what will be sent. Email
addresses, phone numbers and secret-looking text are stripped server-side;
only the fields needed for the task are sent, and only on explicit user
action. Content sent through Google's free API tier may be handled under
Google's applicable data-use terms — users are told not to include anything
private. Model output is validated as structured JSON and treated as
untrusted plain text (no HTML/scripts ever render).


## Country detection & regional seasonal experience

- **Registration** asks for a required country (searchable flag/name/code
  dropdown, full ISO dataset in `src/lib/regional/countries.ts`). The likely
  country is preselected via `GET /api/geo/country`, which reads Vercel's
  `x-vercel-ip-country` header **server-side only and only on Vercel**
  (`VERCEL=1`) — off-platform the header is ignored so it cannot be spoofed.
  Detection failure never blocks registration; the user can always change it.
- **Privacy:** the chosen country preference is stored on the profile
  (`profiles.country_code/name/source/updated_at`, plus `timezone` and
  `regional_prefs`). IP addresses are never stored, logged, or shown.
  Country is a personalization preference, not proof of citizenship or
  residence, and nothing is inferred about beliefs. Visuals are controlled
  by one toggle: **Settings → Appearance → Special Effects** (default on).
- **Automatic location detection** (`src/lib/regional/location.ts`,
  `LocationConsent` card, `/api/geo/location`): on first visit a one-time,
  non-blocking consent card offers **Allow location** (browser GPS — the
  prompt is only ever triggered by that explicit click, never
  automatically), **Use approximate** (city-level IP location from Vercel
  geo headers, derived server-side), or **Not now**. Any choice is
  remembered; prompts never repeat and browsing is never blocked. GPS
  coordinates are rounded to 3 decimals (~100 m) before storage; country
  naming uses a bundled offline nearest-centroid lookup (no external
  geocoding service — region/city are known only for IP detection, and
  border areas may name a neighbouring country, which the user can always
  override with their saved country). One `visitor_locations` row per
  anonymous visitor UUID (localStorage), upserted — refreshes never
  duplicate — refreshed at most daily, linked to the account on
  login/registration, and IP data never overwrites a GPS record younger
  than 30 days. Detected country feeds the global seasonal layer for anonymous
  visitors and registration preselection; a saved country preference
  always wins. Users can view/delete stored location and turn detection
  off in **Settings → Regional Preferences**. Admins see aggregates only
  (below) — never individual coordinates.
- **Saved preference wins:** detection only supplies a default; a saved
  country is never overridden by later IP detection. Existing users get an
  optional prompt on the dashboard.
- **Global automatic seasonal effects** (`GlobalSeasonalEffects`, mounted
  once in the root layout): a fixed, pointer-events-none canvas overlay +
  one small dismissible greeting pill on **every** route — landing,
  dashboard, settings, templates, editor, preview, and published public
  portfolios — surviving client-side navigation with no duplicates. Country
  comes from the saved preference (signed in) or IP detection (anonymous);
  browser IANA timezone gives the local date; effects activate/deactivate
  automatically (live occasion beats season; lead windows never greet
  early). **Boundaries:** every effect is confined to the top of the
  viewport — snow clear 0–20vh fading 20–30vh and invisible below,
  New Year fireworks/confetti upper 25%, Ramadan lanterns at the top
  corners, Eid golden particles low-density, leaves/petals fading within
  30%, summer glow at the top edge only — via per-particle opacity by
  height plus a gradient mask, so there is no visible boundary line and
  content below is always clear. Snow adapts contrast for light/dark;
  mobile gets reduced density and a slightly shorter region; animation
  pauses when the tab is hidden and `prefers-reduced-motion` renders a
  static frame. The **Special Effects** toggle (Settings → Appearance,
  default on) removes visuals immediately (greeting may stay), persists in
  `profiles.regional_prefs.special_effects` when signed in and in
  localStorage for anonymous visitors (preserved on sign-in unless the
  account already has a preference), and re-enabling activates the current
  effect without a refresh. **Regional Preferences** is deliberately
  minimal: country + flag, region when available, human-readable timezone,
  one short greeting (plus change-location and location-data privacy
  controls) — no calendars, countdowns, previews, or per-celebration
  toggles.
- **Seasonal Experience Engine** (`src/lib/regional/seasonal.ts`):
  hemisphere-aware seasons (Australia is summer in December; equatorial
  countries are tropical), plus a centralized occasion calendar — PK
  (Ramadan/Eid, 14 Aug), US (4 Jul, Halloween, Thanksgiving, Christmas), GB
  (Easter computus, Bonfire Night, Christmas), IN (Holi, Diwali, 15 Aug),
  AE (Ramadan/Eid, 2 Dec), New Year everywhere, generic seasons elsewhere.
  Lunar/movable dates are approximate per-year estimates, labelled as such.
  Effect selection/config is centralized in `src/lib/regional/effects.ts`
  (per-effect enabled, region height, fade start/end, density, speed,
  opacity, position).
- **Admin → Regional Management** (`/admin/regional`): aggregate users-by-
  country counts (no IPs), **Location analytics** (visitors by
  country/region/city, GPS-vs-IP split, recently detected countries,
  current seasonal experience per country — counts only), enable/disable
  detection, fallback country, the **global seasonal system switch**,
  occasion CRUD (fixed/range/lunar/computed, greetings, effect type +
  particle/opacity tuning, enable/disable — overrides over the built-in
  calendar in `regional_occasions`), and a country/date preview. Changes
  propagate without a redeploy (occasion config cached ≤5 min client-side).
  All writes are server-authorized RPCs, audit-logged.
- **Migrations:** run `supabase/migrations/0008_country_seasonal.sql` after
  0001–0007, then `0009_visitor_location.sql`, then
  `0010_global_seasonal_effects.sql` (occasion `effect`/`effect_config`
  columns + global seasonal switch seed; the Special Effects preference
  needs no migration — it lives in `regional_prefs` JSONB). Non-destructive; before
  0008 runs, detection still preselects at registration and built-in
  occasions still render, but saving a country to the profile and admin
  occasion overrides need it. Before 0009 runs (or without
  `SUPABASE_SERVICE_ROLE_KEY`), location storage honestly no-ops and
  seasonal personalization falls back to live IP country detection.

## Costs and limits

- **Vercel Hobby** is free but its terms are for **personal,
  non-commercial** use. If AstroPages charges for Pro (or otherwise becomes
  a commercial product), move to Vercel **Pro** (~US$20/user/month) to stay
  within the terms. Hobby also caps bandwidth (~100 GB/month), function
  execution, and build minutes — check current limits at
  [vercel.com/pricing](https://vercel.com/pricing).
- **Supabase Free** includes ~500 MB database, 1 GB file storage, 50,000
  monthly active auth users and ~5 GB egress, and free projects **pause
  after ~1 week of inactivity** (a paused project must be manually
  restored; published pages will be down meanwhile). For a public launch,
  Supabase **Pro** (~US$25/month) removes pausing and raises limits. Check
  current numbers at [supabase.com/pricing](https://supabase.com/pricing).
- A custom domain is a separate registrar cost. Nothing else in the stack
  is paid: Next.js, Tailwind, Zod and Vitest are open source.

---

## Security notes

- **RLS everywhere.** Every table has Row Level Security. Drafts and
  upgrade requests are owner-only; `published_portfolios` and `templates`
  are public-read by design; admins get broader read access via
  `is_admin()`.
- **No self-upgrade.** Column privileges mean the `authenticated` role can
  update only `profiles.name` and `profiles.onboarded`. `plan`, `role`,
  `status` and `pro_expires_at` change only through admin-checked
  `SECURITY DEFINER` RPCs or direct SQL.
- **Entitlement is checked three times**: in the UI, in
  `/api/publish` (server-side, against the profile row — never the
  client's claim), and in the `published_portfolios` RLS policy via
  `can_publish_template()`, so bypassing the API doesn't help.
- **Keys.** The anon key is public by design and safe only because RLS is
  on. The service-role key bypasses RLS: server-only, never
  `NEXT_PUBLIC_`, never committed.
- **Input validation.** API routes validate bodies with Zod (length caps,
  slug rules, `safeUrl` rejecting `javascript:`/`data:` URLs), require
  auth, and are rate-limited per IP (in-memory; resets on cold start —
  swap in a shared store if abuse becomes real).
- **Storage.** Public-read buckets with a 2 MB cap and image-only MIME
  types (SVG excluded — it can carry scripts). Writes are restricted to
  the owner's folder. Remember public means public: anything uploaded is
  reachable by URL.
- **Snapshots.** Published pages render the frozen snapshot, so draft
  content (including anything not yet reviewed) is never exposed early.
- Keep dependencies updated (`npm audit`), and review Supabase *Auth*
  settings (email confirmation, password policy) before a public launch.

---

## Project structure

```
astropages/
├── supabase/
│   ├── migrations/
│   │   └── 0001_init.sql        # tables, RLS, triggers, RPCs, storage buckets
│   └── seed.sql                 # the four templates
├── src/
│   ├── app/
│   │   ├── admin/page.tsx       # admin dashboard (standalone layout)
│   │   ├── api/
│   │   │   ├── publish/route.ts          # auth + entitlement + snapshot upsert
│   │   │   └── upgrade-request/route.ts  # auth + validated request insert
│   │   ├── dashboard/ editor/ onboarding/ p/[slug]/ pricing/ templates/ upgrade/
│   │   ├── login/ register/ forgot-password/
│   │   ├── layout.tsx           # root layout (AppProvider + toasts)
│   │   ├── page.tsx             # landing page
│   │   └── globals.css
│   ├── components/
│   │   ├── templates/PortfolioView.tsx   # renders a portfolio in its template
│   │   └── ui/                  # shell, buttons, inputs, toasts, …
│   ├── lib/
│   │   ├── store.tsx            # app state: auth, draft, publish, demo mode
│   │   ├── supabase/client.ts   # browser client (+ supabaseConfigured)
│   │   ├── supabase/server.ts   # server client for API routes
│   │   ├── utilities/logic.ts   # slug, entitlement, completion, snapshot, safeUrl
│   │   ├── utilities/logic.test.ts
│   │   └── validation/schemas.ts  # Zod schemas
│   ├── middleware.ts
│   └── types/index.ts           # PortfolioData, TEMPLATES, SAMPLE
├── .env.example
├── vitest.config.ts             # "@/" alias for tests
└── README.md
```
