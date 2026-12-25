-- AstroPages — Country detection & regional personalization + seasonal engine
-- Run after 0001–0007. Safe to re-run. Non-destructive: existing accounts
-- simply have no country until they choose one (graceful optional prompt).
-- Privacy: only the user's chosen country preference is stored. IP addresses
-- and precise location are never stored anywhere in this schema.

-- ---------------------------------------------------------------------------
-- Profile regional preference
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists country_code text;
alter table public.profiles add column if not exists country_name text;
alter table public.profiles add column if not exists country_source text;
alter table public.profiles add column if not exists country_updated_at timestamptz;
alter table public.profiles add column if not exists timezone text;
alter table public.profiles add column if not exists regional_prefs jsonb not null default '{}'::jsonb;

do $$ begin
  alter table public.profiles add constraint profiles_country_code_chk
    check (country_code is null or country_code ~ '^[A-Z]{2}$');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.profiles add constraint profiles_country_source_chk
    check (country_source is null or country_source in ('ip_detected','user_selected','admin_updated'));
exception when duplicate_object then null; end $$;

create index if not exists profiles_country_idx on public.profiles (country_code);

-- Users may update ONLY their own regional preference columns (existing
-- profiles_update_own policy restricts rows to id = auth.uid(); column
-- privileges still block plan/role/status self-escalation).
grant update (country_code, country_name, country_source, country_updated_at,
              timezone, regional_prefs)
  on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Regional settings (detection toggle + fallback) in platform_settings
-- ---------------------------------------------------------------------------
insert into public.platform_settings (key, value) values
  ('regional', '{"detection_enabled":true,"fallback_country":""}'::jsonb)
on conflict (key) do nothing;

-- Allow the new key through the history-recording settings RPC (from 0004).
create or replace function public.admin_set_setting(p_key text, p_value jsonb, reason text default '')
returns void language plpgsql security definer set search_path = public as $$
declare prev jsonb;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  if p_key not in ('general','announcement','branding','plans','platform','showcase','regional') then
    raise exception 'Unknown setting: %', p_key;
  end if;
  if p_key = 'regional' then
    if coalesce(p_value ->> 'fallback_country','') <> ''
       and (p_value ->> 'fallback_country') !~ '^[A-Z]{2}$' then
      raise exception 'Fallback country must be an ISO country code';
    end if;
  end if;
  select value into prev from public.platform_settings where key = p_key;
  insert into public.platform_settings (key, value, updated_by, updated_at)
  values (p_key, p_value, auth.uid(), now())
  on conflict (key) do update set value = excluded.value, updated_by = auth.uid(), updated_at = now();
  insert into public.settings_history (key, prev_value, new_value, actor_id, reason)
  values (p_key, prev, p_value, auth.uid(), coalesce(reason,''));
  perform public.write_audit('settings.update', 'settings', p_key,
    jsonb_build_object('prev', prev, 'new', p_value), reason);
end $$;

-- ---------------------------------------------------------------------------
-- Admin-managed occasion overrides/additions over the built-in calendar
-- (src/lib/regional/seasonal.ts). Same id = override; new id = addition.
-- ---------------------------------------------------------------------------
create table if not exists public.regional_occasions (
  id           text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,63}$'),
  country_code text not null default '*' check (country_code = '*' or country_code ~ '^[A-Z]{2}$'),
  name         text not null,
  kind         text not null default 'fixed' check (kind in ('fixed','range','lunar','computed')),
  month        integer check (month between 1 and 12),
  day          integer check (day between 1 and 31),
  end_month    integer check (end_month between 1 and 12),
  end_day      integer check (end_day between 1 and 31),
  computed     text check (computed is null or computed in ('easter','thanksgiving')),
  lead_days    integer not null default 0 check (lead_days between 0 and 60),
  dates        jsonb,
  greeting     text not null default '',
  emoji        text not null default '✨',
  enabled      boolean not null default true,
  approximate  boolean not null default false,
  updated_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
alter table public.regional_occasions enable row level security;
revoke all on public.regional_occasions from anon, authenticated;
grant select on public.regional_occasions to anon, authenticated;
drop policy if exists regional_occasions_select on public.regional_occasions;
create policy regional_occasions_select on public.regional_occasions
  for select to anon, authenticated using (true);
-- No direct write policy: writes go through the admin RPCs below.

create or replace function public.admin_upsert_occasion(p_occasion jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  if coalesce(p_occasion ->> 'id','') !~ '^[a-z0-9][a-z0-9-]{0,63}$' then
    raise exception 'Invalid occasion id';
  end if;
  if coalesce(p_occasion ->> 'country_code','*') <> '*'
     and (p_occasion ->> 'country_code') !~ '^[A-Z]{2}$' then
    raise exception 'Invalid country code';
  end if;
  if coalesce(p_occasion ->> 'kind','fixed') not in ('fixed','range','lunar','computed') then
    raise exception 'Invalid occasion kind';
  end if;
  insert into public.regional_occasions
    (id, country_code, name, kind, month, day, end_month, end_day, computed,
     lead_days, dates, greeting, emoji, enabled, approximate, updated_by, updated_at)
  values (
    p_occasion ->> 'id',
    coalesce(p_occasion ->> 'country_code','*'),
    coalesce(p_occasion ->> 'name',''),
    coalesce(p_occasion ->> 'kind','fixed'),
    nullif(p_occasion ->> 'month','')::integer,
    nullif(p_occasion ->> 'day','')::integer,
    nullif(p_occasion ->> 'end_month','')::integer,
    nullif(p_occasion ->> 'end_day','')::integer,
    nullif(p_occasion ->> 'computed',''),
    coalesce(nullif(p_occasion ->> 'lead_days','')::integer, 0),
    p_occasion -> 'dates',
    coalesce(p_occasion ->> 'greeting',''),
    coalesce(p_occasion ->> 'emoji','✨'),
    coalesce((p_occasion ->> 'enabled')::boolean, true),
    coalesce((p_occasion ->> 'approximate')::boolean, false),
    auth.uid(), now())
  on conflict (id) do update set
    country_code = excluded.country_code, name = excluded.name, kind = excluded.kind,
    month = excluded.month, day = excluded.day, end_month = excluded.end_month,
    end_day = excluded.end_day, computed = excluded.computed,
    lead_days = excluded.lead_days, dates = excluded.dates,
    greeting = excluded.greeting, emoji = excluded.emoji,
    enabled = excluded.enabled, approximate = excluded.approximate,
    updated_by = auth.uid(), updated_at = now();
  perform public.write_audit('regional.occasion_upsert', 'regional_occasion',
    p_occasion ->> 'id', p_occasion, '');
end $$;

create or replace function public.admin_delete_occasion(p_id text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  delete from public.regional_occasions where id = p_id;
  perform public.write_audit('regional.occasion_delete', 'regional_occasion', p_id, '{}'::jsonb, '');
end $$;

-- Aggregate distribution only: counts per country, never individual users/IPs.
create or replace function public.admin_country_distribution()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare result jsonb;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  select coalesce(jsonb_agg(row_to_json(d) order by d.users desc), '[]'::jsonb) into result
  from (
    select coalesce(country_code,'') as country_code,
           coalesce(max(country_name), 'Not set') as country_name,
           count(*)::integer as users
    from public.profiles
    group by country_code
  ) d;
  return result;
end $$;

-- Admin sets a user's country (support corrections), audit-logged.
create or replace function public.admin_set_user_country(target_user uuid, p_code text, p_name text, reason text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  if p_code is not null and p_code !~ '^[A-Z]{2}$' then raise exception 'Invalid country code'; end if;
  update public.profiles
     set country_code = p_code, country_name = p_name,
         country_source = 'admin_updated', country_updated_at = now()
   where id = target_user;
  if not found then raise exception 'User not found'; end if;
  perform public.write_audit('regional.user_country', 'user', target_user::text,
    jsonb_build_object('country_code', p_code), reason);
end $$;

-- ---------------------------------------------------------------------------
-- Signup: carry country/timezone from registration metadata into the profile.
-- (Replaces the 0003 version; registration switch behaviour preserved.)
-- Metadata is user-supplied, so the code is format-validated here and the
-- app validates it against the ISO dataset before sending.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare reg boolean; cc text; cs text;
begin
  select coalesce((value ->> 'registration_enabled')::boolean, true) into reg
  from public.platform_settings where key = 'platform';
  if reg is false then
    raise exception 'Registration is currently disabled';
  end if;
  cc := upper(coalesce(new.raw_user_meta_data ->> 'country_code',''));
  if cc !~ '^[A-Z]{2}$' then cc := null; end if;
  cs := coalesce(new.raw_user_meta_data ->> 'country_source','');
  if cs not in ('ip_detected','user_selected') then cs := 'user_selected'; end if;
  insert into public.profiles (id, email, name, country_code, country_name,
                               country_source, country_updated_at, timezone)
  values (new.id, coalesce(new.email,''), coalesce(new.raw_user_meta_data ->> 'name',''),
          cc,
          case when cc is null then null
               else left(coalesce(new.raw_user_meta_data ->> 'country_name',''), 80) end,
          case when cc is null then null else cs end,
          case when cc is null then null else now() end,
          nullif(left(coalesce(new.raw_user_meta_data ->> 'timezone',''), 64), ''))
  on conflict (id) do nothing;
  return new;
end $$;

revoke execute on function public.admin_upsert_occasion(jsonb) from public, anon;
revoke execute on function public.admin_delete_occasion(text) from public, anon;
revoke execute on function public.admin_country_distribution() from public, anon;
revoke execute on function public.admin_set_user_country(uuid,text,text,text) from public, anon;
grant execute on function public.admin_upsert_occasion(jsonb) to authenticated;
grant execute on function public.admin_delete_occasion(text) to authenticated;
grant execute on function public.admin_country_distribution() to authenticated;
grant execute on function public.admin_set_user_country(uuid,text,text,text) to authenticated;
