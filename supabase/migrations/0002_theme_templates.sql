-- AstroPages 0002: app theme preference + 12-template library.
-- Run after 0001_init.sql. Safe to re-run (idempotent upserts).
-- Non-destructive: legacy template rows (cyber/minimal/bento/executive) are
-- kept so already-published portfolios keep passing can_publish_template();
-- the app maps those ids to cyber-neon/astro-minimal/bento-grid/
-- corporate-executive when rendering.

-- 1. Per-user app theme preference (light / dark / system).
alter table public.profiles
  add column if not exists theme_preference text not null default 'system'
  check (theme_preference in ('light', 'dark', 'system'));

-- 0001 granted column-level update (name, onboarded) only; allow the owner
-- to also update their own theme preference. Plan/role/status stay locked.
grant update (theme_preference) on public.profiles to authenticated;

-- 2. The 12 templates (5 free, 7 premium/pro). Mirrors TEMPLATES in
--    src/types/index.ts — keep ids and plans in sync.
insert into public.templates (id, name, description, plan, active)
values
  ('astro-minimal',       'Astro Minimal',       'Clean typography, a large name and introduction, and a simple project grid.', 'free', true),
  ('developer-terminal',  'Developer Terminal',  'Dark terminal-style introduction, monospace type and GitHub project cards.', 'free', true),
  ('bento-grid',          'Bento Grid',          'Asymmetrical modular cards for profile, skills, projects and experience.', 'pro',  true),
  ('creative-studio',     'Creative Studio',     'Bold editorial typography with large, alternating project layouts.', 'pro',  true),
  ('cyber-neon',          'Cyber Neon',          'Futuristic dark identity, cyan and violet accents, grid backdrop, skill indicators.', 'free', true),
  ('corporate-executive', 'Corporate Executive', 'Professional navy palette, experience timeline, education and a printable CV.', 'pro',  true),
  ('glass-studio',        'Glass Studio',        'Frosted glass cards layered over soft gradient backgrounds.', 'pro',  true),
  ('editorial-magazine',  'Editorial Magazine',  'Magazine typography, large headlines and asymmetrical case-study layouts.', 'pro',  true),
  ('student-launch',      'Student Launch',      'Education-first layout with semester projects, skills and internship availability.', 'free', true),
  ('photography-gallery', 'Photography Gallery', 'Full-width imagery, a masonry gallery and an image lightbox.', 'pro',  true),
  ('freelancer-pro',      'Freelancer Pro',      'Strong call-to-action, services and packages, featured work and a contact form.', 'pro',  true),
  ('cosmic-motion',       'Cosmic Motion',       'Subtle starfield, gradient hero and floating project cards.', 'free', true)
on conflict (id) do update
  set name = excluded.name,
      description = excluded.description,
      plan = excluded.plan,
      active = excluded.active;

-- 3. can_publish_template() already resolves entitlement from the templates
--    table, so the new ids are enforced server-side (free for everyone,
--    pro only with an unexpired Pro plan) with no function change needed.
--    Portfolio appearance (mode/colours/fonts/layout) lives inside the
--    existing portfolios.content / published_portfolios.snapshot JSONB, so
--    no schema change is needed for per-portfolio themes either.

-- 4. portfolios.template still has the original 4-id CHECK constraint from
--    0001; widen it to all 12 current ids + the 4 legacy ids, otherwise
--    saving a portfolio with a new template fails in production.
alter table public.portfolios drop constraint if exists portfolios_template_check;
alter table public.portfolios add constraint portfolios_template_check check (template in (
  'astro-minimal','developer-terminal','bento-grid','creative-studio',
  'cyber-neon','corporate-executive','glass-studio','editorial-magazine',
  'student-launch','photography-gallery','freelancer-pro','cosmic-motion',
  'cyber','minimal','bento','executive'
));
alter table public.portfolios alter column template set default 'cyber-neon';
