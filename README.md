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
| `NEXT_PUBLIC_PRO_PRICE_PKR` | Browser | Displayed Pro price in PKR (default `1000`) |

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
3. **Run the seed.** SQL Editor → paste [`supabase/seed.sql`](supabase/seed.sql)
   → *Run*. This inserts the four templates. (Both SQL files are safe to
   re-run.)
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

After signing up once, run this in the SQL Editor with your email:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

Sign out and back in, then open `/admin`. (This must be done in SQL: the
API deliberately cannot change `role`.)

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
   - `NEXT_PUBLIC_PRO_PRICE_PKR` (optional)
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
4. The user can now publish with the Pro templates (Developer Bento,
   Executive). When Pro expires, `isProActive` treats them as free again:
   already-published pages stay live, but re-publishing with a Pro template
   is blocked until renewal.
5. From `/admin` you can also set a custom Pro expiry date per user,
   suspend/reactivate accounts, and activate/deactivate templates.

---

## Testing checklist

Unit tests: `npm test` covers slugify/validation (valid, reserved, bad
characters), template entitlement, Pro expiry, completion %, snapshot
isolation, and URL safety (`src/lib/utilities/logic.test.ts`).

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
