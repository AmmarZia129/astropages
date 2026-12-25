-- AstroPages seed: legacy templates. The 12 current templates are seeded
-- by supabase/migrations/0002_theme_templates.sql (mirrors src/types/index.ts).
-- Run after supabase/migrations/0001_init.sql. Safe to re-run.

insert into public.templates (id, name, description, plan, active)
values
  ('cyber',     'Cyber Professional',
   'Dark navy, cyan accents and clean technical cards for security and IT profiles.',
   'free', true),
  ('minimal',   'Minimal Professional',
   'Editorial light layout with elegant typography and generous whitespace.',
   'free', true),
  ('bento',     'Developer Bento',
   'Modular violet bento grid with a distinctive creative hero.',
   'pro', true),
  ('executive', 'Executive',
   'Premium black and gold identity with refined, sophisticated spacing.',
   'pro', true)
on conflict (id) do update
  set name = excluded.name,
      description = excluded.description,
      plan = excluded.plan,
      active = excluded.active;
