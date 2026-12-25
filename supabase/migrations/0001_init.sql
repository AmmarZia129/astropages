-- AstroPages — initial schema
-- Run in Supabase Dashboard > SQL Editor (or `supabase db push`), then run supabase/seed.sql.
-- Safe to re-run: tables/indexes use IF NOT EXISTS, policies are dropped before creation.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  email          text not null,
  name           text not null default '',
  plan           text not null default 'free' check (plan in ('free', 'pro')),
  role           text not null default 'user' check (role in ('user', 'admin')),
  status         text not null default 'active' check (status in ('active', 'suspended')),
  pro_expires_at timestamptz,
  onboarded      boolean not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- One draft portfolio per user. `content` is the full PortfolioData JSONB
-- document the editor autosaves (see src/types/index.ts); slug/template/
-- published are mirrored as columns for querying and uniqueness.
create table if not exists public.portfolios (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null unique references public.profiles (id) on delete cascade,
  slug       text unique,
  template   text not null default 'cyber'
             check (template in ('cyber', 'minimal', 'bento', 'executive')),
  content    jsonb not null default '{}'::jsonb,
  published  boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Normalised mirrors of the arrays inside portfolios.content. The app reads
-- and writes the JSONB document; these tables exist for querying/reporting
-- and future features, and mirror the TypeScript types field-for-field.
create table if not exists public.portfolio_projects (
  id           uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios (id) on delete cascade,
  title        text not null default '',
  description  text not null default '',
  image        text not null default '',
  technologies text[] not null default '{}',
  url          text not null default '',
  repo         text not null default '',
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.portfolio_skills (
  id           uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios (id) on delete cascade,
  name         text not null default '',
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.portfolio_education (
  id           uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios (id) on delete cascade,
  institution  text not null default '',
  degree       text not null default '',
  start_date   text not null default '',
  end_date     text not null default '',
  description  text not null default '',
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.portfolio_experience (
  id           uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios (id) on delete cascade,
  title        text not null default '',
  company      text not null default '',
  start_date   text not null default '',
  end_date     text not null default '',
  description  text not null default '',
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.templates (
  id          text primary key,
  name        text not null,
  description text not null default '',
  plan        text not null default 'free' check (plan in ('free', 'pro')),
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- The public, frozen copy of a portfolio. Editing the draft never changes
-- this row; only an explicit publish (upsert) does. One per user.
create table if not exists public.published_portfolios (
  user_id      uuid primary key references public.profiles (id) on delete cascade,
  slug         text not null unique,
  snapshot     jsonb not null,
  published_at timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.upgrade_requests (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles (id) on delete cascade,
  method         text not null default 'other',
  note           text not null default '',
  status         text not null default 'pending'
                 check (status in ('pending', 'approved', 'rejected')),
  created_at     timestamptz not null default now(),
  decided_at     timestamptz,
  pro_expires_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists profiles_email_idx        on public.profiles (email);
create index if not exists profiles_plan_idx         on public.profiles (plan);
create index if not exists portfolios_slug_idx       on public.portfolios (slug);
create index if not exists portfolios_user_idx       on public.portfolios (user_id);
create index if not exists published_slug_idx        on public.published_portfolios (slug);
create index if not exists upgrade_user_idx          on public.upgrade_requests (user_id);
create index if not exists upgrade_status_idx        on public.upgrade_requests (status, created_at desc);
create index if not exists projects_portfolio_idx    on public.portfolio_projects (portfolio_id, sort_order);
create index if not exists skills_portfolio_idx      on public.portfolio_skills (portfolio_id, sort_order);
create index if not exists education_portfolio_idx   on public.portfolio_education (portfolio_id, sort_order);
create index if not exists experience_portfolio_idx  on public.portfolio_experience (portfolio_id, sort_order);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'portfolios', 'portfolio_projects', 'portfolio_skills',
    'portfolio_education', 'portfolio_experience', 'templates',
    'published_portfolios'
  ] loop
    execute format('drop trigger if exists %I on public.%I', t || '_set_updated_at', t);
    execute format(
      'create trigger %I before update on public.%I
         for each row execute function public.set_updated_at()',
      t || '_set_updated_at', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Helpers (SECURITY DEFINER so RLS policies can consult profiles/templates
-- without recursing into those tables' own policies)
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- True when the signed-in user may publish with the given template id:
-- free templates for everyone, pro templates only with an unexpired Pro plan.
-- Enforced again in the publish RLS policy below, so calling the Supabase
-- API directly cannot bypass the entitlement check in /api/publish.
create or replace function public.can_publish_template(template_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.templates t
    left join public.profiles p on p.id = auth.uid()
    where t.id = template_id
      and t.active
      and (
        t.plan = 'free'
        or (p.plan = 'pro' and (p.pro_expires_at is null or p.pro_expires_at > now()))
      )
      and coalesce(p.status, 'active') = 'active'
  );
$$;

revoke execute on function public.is_admin() from public;
revoke execute on function public.can_publish_template(text) from public;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.can_publish_template(text) to authenticated;

-- ---------------------------------------------------------------------------
-- New-user trigger: every auth signup gets a profiles row
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Admin actions as SECURITY DEFINER RPCs.
-- Column privileges (below) stop *any* authenticated session — including an
-- admin's — from updating plan/role/status/pro_expires_at directly, so admin
-- changes go through these functions, which re-check is_admin() themselves.
-- ---------------------------------------------------------------------------

create or replace function public.admin_approve_upgrade(request_id uuid, days integer default 30)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  target_user uuid;
  new_expiry  timestamptz;
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  select user_id into target_user
  from public.upgrade_requests
  where id = request_id and status = 'pending';
  if target_user is null then
    raise exception 'Pending upgrade request not found';
  end if;

  -- Extend from the current expiry when Pro is still active, else from now.
  select greatest(now(), coalesce(pro_expires_at, now())) + make_interval(days => days)
    into new_expiry
  from public.profiles where id = target_user;

  update public.profiles
     set plan = 'pro', pro_expires_at = new_expiry
   where id = target_user;

  update public.upgrade_requests
     set status = 'approved', decided_at = now(), pro_expires_at = new_expiry
   where id = request_id;

  return new_expiry;
end;
$$;

create or replace function public.admin_reject_upgrade(request_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;
  update public.upgrade_requests
     set status = 'rejected', decided_at = now()
   where id = request_id and status = 'pending';
  if not found then
    raise exception 'Pending upgrade request not found';
  end if;
end;
$$;

create or replace function public.admin_set_pro_expiry(target_user uuid, expiry timestamptz)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;
  update public.profiles
     set pro_expires_at = expiry,
         plan = case when expiry is null or expiry > now() then 'pro' else 'free' end
   where id = target_user;
  if not found then
    raise exception 'User not found';
  end if;
end;
$$;

create or replace function public.admin_set_user_status(target_user uuid, new_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;
  if new_status not in ('active', 'suspended') then
    raise exception 'Invalid status: %', new_status;
  end if;
  if target_user = auth.uid() then
    raise exception 'You cannot suspend your own account';
  end if;
  update public.profiles set status = new_status where id = target_user;
  if not found then
    raise exception 'User not found';
  end if;
end;
$$;

revoke execute on function public.admin_approve_upgrade(uuid, integer) from public;
revoke execute on function public.admin_reject_upgrade(uuid) from public;
revoke execute on function public.admin_set_pro_expiry(uuid, timestamptz) from public;
revoke execute on function public.admin_set_user_status(uuid, text) from public;
grant execute on function public.admin_approve_upgrade(uuid, integer) to authenticated;
grant execute on function public.admin_reject_upgrade(uuid) to authenticated;
grant execute on function public.admin_set_pro_expiry(uuid, timestamptz) to authenticated;
grant execute on function public.admin_set_user_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles             enable row level security;
alter table public.portfolios           enable row level security;
alter table public.portfolio_projects   enable row level security;
alter table public.portfolio_skills     enable row level security;
alter table public.portfolio_education  enable row level security;
alter table public.portfolio_experience enable row level security;
alter table public.templates            enable row level security;
alter table public.published_portfolios enable row level security;
alter table public.upgrade_requests     enable row level security;

-- Privileges first (RLS then narrows rows). Start from nothing for the
-- API roles so Supabase's default grants cannot widen access.
revoke all on public.profiles, public.portfolios, public.portfolio_projects,
  public.portfolio_skills, public.portfolio_education, public.portfolio_experience,
  public.templates, public.published_portfolios, public.upgrade_requests
  from anon, authenticated;

-- profiles: read own (admins read all, via policy). A user may update ONLY
-- name and onboarded — plan/role/status/pro_expires_at have no UPDATE
-- privilege for the authenticated role at all, so nobody can self-upgrade
-- by calling the API directly. Admin changes use the RPCs above.
grant select on public.profiles to authenticated;
grant update (name, onboarded) on public.profiles to authenticated;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());
-- No insert/delete policy: rows are created by handle_new_user() and removed
-- by cascade when the auth user is deleted.

-- portfolios: own rows only (admins may read for stats/support).
grant select, insert, update, delete on public.portfolios to authenticated;

drop policy if exists portfolios_select on public.portfolios;
create policy portfolios_select on public.portfolios
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists portfolios_insert on public.portfolios;
create policy portfolios_insert on public.portfolios
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists portfolios_update on public.portfolios;
create policy portfolios_update on public.portfolios
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists portfolios_delete on public.portfolios;
create policy portfolios_delete on public.portfolios
  for delete to authenticated
  using (user_id = auth.uid());

-- Child tables: ownership is inherited from the parent portfolio.
grant select, insert, update, delete on
  public.portfolio_projects, public.portfolio_skills,
  public.portfolio_education, public.portfolio_experience
  to authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'portfolio_projects', 'portfolio_skills',
    'portfolio_education', 'portfolio_experience'
  ] loop
    execute format('drop policy if exists %I on public.%I', t || '_all_own', t);
    execute format(
      'create policy %I on public.%I
         for all to authenticated
         using (exists (select 1 from public.portfolios p
                        where p.id = portfolio_id and p.user_id = auth.uid()))
         with check (exists (select 1 from public.portfolios p
                        where p.id = portfolio_id and p.user_id = auth.uid()))',
      t || '_all_own', t);
  end loop;
end;
$$;

-- templates: public catalogue, admin-only writes.
grant select on public.templates to anon, authenticated;
grant insert, update, delete on public.templates to authenticated;

drop policy if exists templates_select on public.templates;
create policy templates_select on public.templates
  for select to anon, authenticated
  using (true);

drop policy if exists templates_admin_write on public.templates;
create policy templates_admin_write on public.templates
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- published_portfolios: world-readable (that's the point of publishing),
-- writable only by the owner, and only with a template their plan allows.
grant select on public.published_portfolios to anon, authenticated;
grant insert, update, delete on public.published_portfolios to authenticated;

drop policy if exists published_select on public.published_portfolios;
create policy published_select on public.published_portfolios
  for select to anon, authenticated
  using (true);

drop policy if exists published_insert on public.published_portfolios;
create policy published_insert on public.published_portfolios
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.can_publish_template(snapshot ->> 'template')
  );

drop policy if exists published_update on public.published_portfolios;
create policy published_update on public.published_portfolios
  for update to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and public.can_publish_template(snapshot ->> 'template')
  );

drop policy if exists published_delete on public.published_portfolios;
create policy published_delete on public.published_portfolios
  for delete to authenticated
  using (user_id = auth.uid());

-- upgrade_requests: users create (as pending) and read their own; admins
-- read all and decide via the RPCs (the update policy also permits a direct
-- admin update for manual fixes in the dashboard/API).
grant select, insert on public.upgrade_requests to authenticated;
grant update on public.upgrade_requests to authenticated;

drop policy if exists upgrade_select on public.upgrade_requests;
create policy upgrade_select on public.upgrade_requests
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists upgrade_insert on public.upgrade_requests;
create policy upgrade_insert on public.upgrade_requests
  for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending');

drop policy if exists upgrade_admin_update on public.upgrade_requests;
create policy upgrade_admin_update on public.upgrade_requests
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage: avatars + project-images (public read, 2 MB, images only).
-- Uploads must live under a folder named after the owner's user id, e.g.
-- avatars/<auth.uid()>/photo.jpg — enforced by the write policies.
-- SVG is deliberately excluded (script-bearing files in a public bucket).
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars',        'avatars',        true, 2097152,
   array['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  ('project-images', 'project-images', true, 2097152,
   array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists astropages_storage_public_read on storage.objects;
create policy astropages_storage_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id in ('avatars', 'project-images'));

drop policy if exists astropages_storage_insert_own on storage.objects;
create policy astropages_storage_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('avatars', 'project-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists astropages_storage_update_own on storage.objects;
create policy astropages_storage_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id in ('avatars', 'project-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id in ('avatars', 'project-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists astropages_storage_delete_own on storage.objects;
create policy astropages_storage_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('avatars', 'project-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
