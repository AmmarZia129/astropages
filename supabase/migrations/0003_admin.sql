-- AstroPages 0003: Super Admin Panel backend.
-- Run after 0002_theme_templates.sql. Idempotent / non-destructive.
-- All privileged writes go through SECURITY DEFINER RPCs that re-check
-- public.is_admin(); column privileges from 0001 still prevent any
-- authenticated session (admins included) from editing plan/role/status
-- directly. No passwords/tokens are ever exposed by these objects.

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists username text;
alter table public.profiles add column if not exists last_active_at timestamptz;
create unique index if not exists profiles_username_idx
  on public.profiles (lower(username)) where username is not null;
grant update (last_active_at) on public.profiles to authenticated;

alter table public.published_portfolios add column if not exists featured boolean not null default false;
alter table public.published_portfolios add column if not exists view_count bigint not null default 0;
create index if not exists published_featured_idx on public.published_portfolios (featured) where featured;

alter table public.templates add column if not exists category text not null default 'Professional';
alter table public.templates add column if not exists featured boolean not null default false;
alter table public.templates add column if not exists sort_order integer not null default 0;
alter table public.templates add column if not exists thumbnail_url text not null default '';

-- Template catalogue metadata (mirrors src/types/index.ts registry).
update public.templates set category = v.category, sort_order = v.sort_order
from (values
  ('astro-minimal','Professional',1),('developer-terminal','Developer',2),
  ('bento-grid','Developer',3),('creative-studio','Creative',4),
  ('cyber-neon','Developer',5),('corporate-executive','Professional',6),
  ('glass-studio','Creative',7),('editorial-magazine','Creative',8),
  ('student-launch','Student',9),('photography-gallery','Photography',10),
  ('freelancer-pro','Freelancer',11),('cosmic-motion','Student',12),
  ('cyber','Developer',105),('minimal','Professional',101),
  ('bento','Developer',103),('executive','Professional',106)
) as v(id, category, sort_order)
where public.templates.id = v.id;

-- ---------------------------------------------------------------------------
-- Platform settings (non-sensitive, world-readable; admin-write via RPC)
-- ---------------------------------------------------------------------------
create table if not exists public.platform_settings (
  key        text primary key,
  value      jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.platform_settings enable row level security;
revoke all on public.platform_settings from anon, authenticated;
grant select on public.platform_settings to anon, authenticated;
drop policy if exists platform_settings_select on public.platform_settings;
create policy platform_settings_select on public.platform_settings
  for select to anon, authenticated using (true);
-- No direct write policy: writes go through admin_set_setting().

insert into public.platform_settings (key, value) values
  ('general',      '{"name":"AstroPages","description":"Create, customize and publish your professional portfolio in minutes. No coding required.","contact_email":""}'::jsonb),
  ('announcement', '{"text":"","visible":false}'::jsonb),
  ('branding',     '{"logo_url":"","favicon_url":"","accent":""}'::jsonb),
  ('plans',        '{"pro_price_pkr":1000,"free_features":["5 free templates, light & dark","No-code editor with real-time preview","Publish to a public AstroPages link"],"pro_features":["All 7 premium templates","Remove AstroPages branding","Custom colours and section ordering"]}'::jsonb),
  ('platform',     '{"registration_enabled":true,"maintenance_mode":false,"maintenance_message":"AstroPages is briefly down for maintenance. Please check back soon.","default_theme":"system"}'::jsonb),
  ('showcase',     '{"featured_portfolios_enabled":true,"featured_templates_enabled":true}'::jsonb)
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Audit log + entitlement history (admin-read only, RPC-written, immutable
-- through the API: no update/delete grants or policies)
-- ---------------------------------------------------------------------------
create table if not exists public.admin_audit_logs (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references public.profiles (id) on delete set null,
  actor_email text not null default '',
  action      text not null,
  target_type text not null default '',
  target_id   text not null default '',
  details     jsonb not null default '{}'::jsonb,
  reason      text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists audit_created_idx on public.admin_audit_logs (created_at desc);
create index if not exists audit_action_idx on public.admin_audit_logs (action, created_at desc);
alter table public.admin_audit_logs enable row level security;
revoke all on public.admin_audit_logs from anon, authenticated;
grant select on public.admin_audit_logs to authenticated;
drop policy if exists audit_admin_select on public.admin_audit_logs;
create policy audit_admin_select on public.admin_audit_logs
  for select to authenticated using (public.is_admin());

create table if not exists public.entitlement_history (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  actor_id   uuid references public.profiles (id) on delete set null,
  action     text not null check (action in ('grant','revoke','expiry','approve')),
  plan       text not null check (plan in ('free','pro')),
  expires_at timestamptz,
  reason     text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists entitlement_user_idx on public.entitlement_history (user_id, created_at desc);
alter table public.entitlement_history enable row level security;
revoke all on public.entitlement_history from anon, authenticated;
grant select on public.entitlement_history to authenticated;
drop policy if exists entitlement_admin_select on public.entitlement_history;
create policy entitlement_admin_select on public.entitlement_history
  for select to authenticated using (public.is_admin() or user_id = auth.uid());

create or replace function public.write_audit(p_action text, p_target_type text, p_target_id text, p_details jsonb, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.admin_audit_logs (actor_id, actor_email, action, target_type, target_id, details, reason)
  select auth.uid(), coalesce(email,''), p_action, coalesce(p_target_type,''), coalesce(p_target_id,''),
         coalesce(p_details,'{}'::jsonb), coalesce(p_reason,'')
  from public.profiles where id = auth.uid();
end $$;
revoke execute on function public.write_audit(text,text,text,jsonb,text) from public, anon, authenticated;

-- Record a failed admin operation (for the Needs Attention queue).
create or replace function public.admin_log_failure(p_action text, p_details jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  perform public.write_audit(p_action || '.failed', 'operation', '', coalesce(p_details,'{}'::jsonb), '');
end $$;

-- ---------------------------------------------------------------------------
-- Suspension enforcement helpers + policy tightening
-- ---------------------------------------------------------------------------
create or replace function public.is_active_user()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'active');
$$;
revoke execute on function public.is_active_user() from public;
grant execute on function public.is_active_user() to authenticated;

drop policy if exists portfolios_insert on public.portfolios;
create policy portfolios_insert on public.portfolios
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_active_user());
drop policy if exists portfolios_update on public.portfolios;
create policy portfolios_update on public.portfolios
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.is_active_user());
drop policy if exists upgrade_insert on public.upgrade_requests;
create policy upgrade_insert on public.upgrade_requests
  for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and public.is_active_user());
-- Publishing already requires an active account via can_publish_template().

-- Registration switch enforced at account creation (server-side).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare reg boolean;
begin
  select coalesce((value ->> 'registration_enabled')::boolean, true) into reg
  from public.platform_settings where key = 'platform';
  if reg is false then
    raise exception 'Registration is currently disabled';
  end if;
  insert into public.profiles (id, email, name)
  values (new.id, coalesce(new.email,''), coalesce(new.raw_user_meta_data ->> 'name',''))
  on conflict (id) do nothing;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Admin RPCs (all re-check is_admin, all audit-logged)
-- ---------------------------------------------------------------------------
create or replace function public.admin_set_role(target_user uuid, new_role text, reason text default '')
returns void language plpgsql security definer set search_path = public as $$
declare admins integer; old_role text;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  if new_role not in ('user','admin') then raise exception 'Invalid role: %', new_role; end if;
  select role into old_role from public.profiles where id = target_user;
  if old_role is null then raise exception 'User not found'; end if;
  if old_role = 'admin' and new_role = 'user' then
    select count(*) into admins from public.profiles where role = 'admin';
    if admins <= 1 then raise exception 'Cannot remove the last admin'; end if;
  end if;
  update public.profiles set role = new_role where id = target_user;
  perform public.write_audit('user.role', 'user', target_user::text,
    jsonb_build_object('from', old_role, 'to', new_role), reason);
end $$;

create or replace function public.admin_set_plan(target_user uuid, new_plan text, expiry timestamptz default null, reason text default '')
returns void language plpgsql security definer set search_path = public as $$
declare old_plan text;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  if new_plan not in ('free','pro') then raise exception 'Invalid plan: %', new_plan; end if;
  select plan into old_plan from public.profiles where id = target_user;
  if old_plan is null then raise exception 'User not found'; end if;
  update public.profiles
     set plan = new_plan,
         pro_expires_at = case when new_plan = 'pro' then expiry else null end
   where id = target_user;
  insert into public.entitlement_history (user_id, actor_id, action, plan, expires_at, reason)
  values (target_user, auth.uid(),
          case when new_plan = 'pro' then 'grant' else 'revoke' end,
          new_plan, case when new_plan = 'pro' then expiry else null end, coalesce(reason,''));
  perform public.write_audit('user.plan', 'user', target_user::text,
    jsonb_build_object('from', old_plan, 'to', new_plan, 'expires_at', expiry), reason);
end $$;

-- Existing RPCs, now audit-logged (signatures unchanged).
create or replace function public.admin_approve_upgrade(request_id uuid, days integer default 30)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare target_user uuid; new_expiry timestamptz;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  select user_id into target_user from public.upgrade_requests
   where id = request_id and status = 'pending';
  if target_user is null then raise exception 'Pending upgrade request not found'; end if;
  select greatest(now(), coalesce(pro_expires_at, now())) + make_interval(days => days)
    into new_expiry from public.profiles where id = target_user;
  update public.profiles set plan = 'pro', pro_expires_at = new_expiry where id = target_user;
  update public.upgrade_requests
     set status = 'approved', decided_at = now(), pro_expires_at = new_expiry
   where id = request_id;
  insert into public.entitlement_history (user_id, actor_id, action, plan, expires_at, reason)
  values (target_user, auth.uid(), 'approve', 'pro', new_expiry, 'Upgrade request approved');
  perform public.write_audit('upgrade.approve', 'user', target_user::text,
    jsonb_build_object('request_id', request_id, 'expires_at', new_expiry), '');
  return new_expiry;
end $$;

create or replace function public.admin_reject_upgrade(request_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare target_user uuid;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  update public.upgrade_requests set status = 'rejected', decided_at = now()
   where id = request_id and status = 'pending' returning user_id into target_user;
  if target_user is null then raise exception 'Pending upgrade request not found'; end if;
  perform public.write_audit('upgrade.reject', 'user', target_user::text,
    jsonb_build_object('request_id', request_id), '');
end $$;

create or replace function public.admin_set_pro_expiry(target_user uuid, expiry timestamptz)
returns void language plpgsql security definer set search_path = public as $$
declare new_plan text;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  new_plan := case when expiry is null or expiry > now() then 'pro' else 'free' end;
  update public.profiles set pro_expires_at = expiry, plan = new_plan where id = target_user;
  if not found then raise exception 'User not found'; end if;
  insert into public.entitlement_history (user_id, actor_id, action, plan, expires_at, reason)
  values (target_user, auth.uid(), 'expiry', new_plan, expiry, '');
  perform public.write_audit('user.expiry', 'user', target_user::text,
    jsonb_build_object('expires_at', expiry, 'plan', new_plan), '');
end $$;

create or replace function public.admin_set_user_status(target_user uuid, new_status text)
returns void language plpgsql security definer set search_path = public as $$
declare old_status text;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  if new_status not in ('active','suspended') then raise exception 'Invalid status: %', new_status; end if;
  if target_user = auth.uid() then raise exception 'You cannot suspend your own account'; end if;
  select status into old_status from public.profiles where id = target_user;
  if old_status is null then raise exception 'User not found'; end if;
  update public.profiles set status = new_status where id = target_user;
  perform public.write_audit('user.status', 'user', target_user::text,
    jsonb_build_object('from', old_status, 'to', new_status), '');
end $$;

-- Moderation unpublish: removes the public snapshot only. The owner's draft
-- (portfolios.content) is preserved untouched and can be re-published later
-- unless the account is suspended.
create or replace function public.admin_unpublish_portfolio(target_user uuid, reason text default '')
returns void language plpgsql security definer set search_path = public as $$
declare pub_slug text;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  delete from public.published_portfolios where user_id = target_user returning slug into pub_slug;
  if pub_slug is null then raise exception 'Portfolio is not published'; end if;
  update public.portfolios set published = false where user_id = target_user;
  perform public.write_audit('portfolio.unpublish', 'portfolio', target_user::text,
    jsonb_build_object('slug', pub_slug), reason);
end $$;

create or replace function public.admin_set_featured_portfolio(target_user uuid, is_featured boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  update public.published_portfolios set featured = is_featured where user_id = target_user;
  if not found then raise exception 'Only published portfolios can be featured'; end if;
  perform public.write_audit('portfolio.featured', 'portfolio', target_user::text,
    jsonb_build_object('featured', is_featured), '');
end $$;

-- Template metadata edits. Disabling (active=false) only blocks *new*
-- selections/publishes via can_publish_template(); published portfolios
-- keep rendering because rendering never consults this table.
create or replace function public.admin_update_template(
  p_id text, p_name text, p_description text, p_category text, p_plan text,
  p_active boolean, p_featured boolean, p_sort_order integer, p_thumbnail_url text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  if p_plan not in ('free','pro') then raise exception 'Invalid plan: %', p_plan; end if;
  if length(trim(p_name)) < 2 then raise exception 'Template name is too short'; end if;
  update public.templates
     set name = trim(p_name), description = coalesce(p_description,''),
         category = coalesce(nullif(trim(p_category),''),'Professional'),
         plan = p_plan, active = p_active, featured = p_featured,
         sort_order = coalesce(p_sort_order,0), thumbnail_url = coalesce(p_thumbnail_url,'')
   where id = p_id;
  if not found then raise exception 'Template not found'; end if;
  perform public.write_audit('template.update', 'template', p_id,
    jsonb_build_object('name', p_name, 'plan', p_plan, 'active', p_active,
                       'featured', p_featured, 'category', p_category), '');
end $$;

-- Settings write (history + audit added in 0004; this version is replaced there).
create or replace function public.admin_set_setting(p_key text, p_value jsonb, reason text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  if p_key not in ('general','announcement','branding','plans','platform','showcase') then
    raise exception 'Unknown setting: %', p_key;
  end if;
  insert into public.platform_settings (key, value, updated_by, updated_at)
  values (p_key, p_value, auth.uid(), now())
  on conflict (key) do update set value = excluded.value, updated_by = auth.uid(), updated_at = now();
  perform public.write_audit('settings.update', 'settings', p_key, p_value, reason);
end $$;

-- Privacy-conscious page-view counter: aggregate count only, no visitor data.
create or replace function public.increment_portfolio_view(p_slug text)
returns bigint language plpgsql security definer set search_path = public as $$
declare n bigint;
begin
  update public.published_portfolios set view_count = view_count + 1
   where slug = p_slug returning view_count into n;
  return coalesce(n, 0);
end $$;

-- Aggregate stats / time series / template usage for the dashboard.
-- "Active user" = signed in (last_active_at) or edited a portfolio in 30 days.
create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare result jsonb;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  select jsonb_build_object(
    'total_users', (select count(*) from public.profiles),
    'active_users_30d', (select count(distinct p.id) from public.profiles p
        left join public.portfolios pf on pf.user_id = p.id
        where p.last_active_at > now() - interval '30 days'
           or pf.updated_at > now() - interval '30 days'),
    'total_portfolios', (select count(*) from public.portfolios),
    'published', (select count(*) from public.published_portfolios),
    'free_users', (select count(*) from public.profiles where plan = 'free'),
    'premium_users', (select count(*) from public.profiles where plan = 'pro'
        and (pro_expires_at is null or pro_expires_at > now())),
    'active_templates', (select count(*) from public.templates where active),
    'pending_upgrades', (select count(*) from public.upgrade_requests where status = 'pending'),
    'total_views', (select coalesce(sum(view_count),0) from public.published_portfolios),
    'new_users_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days')
  ) into result;
  return result;
end $$;

create or replace function public.admin_timeseries(days integer default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare result jsonb; span integer := greatest(1, least(coalesce(days,30), 3650));
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  with days_list as (
    select generate_series((now() - make_interval(days => span - 1))::date, now()::date, interval '1 day')::date as day
  )
  select jsonb_build_object(
    'registrations', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count',
        (select count(*) from public.profiles p where p.created_at::date = d.day)) order by d.day), '[]'::jsonb) from days_list d),
    'portfolios_created', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count',
        (select count(*) from public.portfolios p where p.created_at::date = d.day)) order by d.day), '[]'::jsonb) from days_list d),
    'published', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count',
        (select count(*) from public.published_portfolios p where p.published_at::date = d.day)) order by d.day), '[]'::jsonb) from days_list d)
  ) into result;
  return result;
end $$;

create or replace function public.admin_template_usage()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare result jsonb;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  select coalesce(jsonb_agg(row_to_json(u)), '[]'::jsonb) into result from (
    select t.id as template_id,
      (select count(*) from public.portfolios p where p.template = t.id) as portfolios,
      (select count(*) from public.published_portfolios pp where pp.snapshot ->> 'template' = t.id) as published
    from public.templates t
  ) u;
  return result;
end $$;

-- Bounded global admin search (users / portfolios / templates).
create or replace function public.admin_search(q text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare needle text := '%' || replace(replace(coalesce(q,''),'%',''),'_','') || '%'; result jsonb;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  select jsonb_build_object(
    'users', (select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'email',email,'plan',plan,'role',role,'status',status)),'[]'::jsonb)
      from (select * from public.profiles where name ilike needle or email ilike needle order by created_at desc limit 8) s),
    'portfolios', (select coalesce(jsonb_agg(jsonb_build_object('user_id',user_id,'slug',slug,'template',template,'published',published)),'[]'::jsonb)
      from (select * from public.portfolios where slug ilike needle or content ->> 'name' ilike needle order by updated_at desc limit 8) s),
    'templates', (select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'category',category,'plan',plan,'active',active)),'[]'::jsonb)
      from (select * from public.templates where name ilike needle or id ilike needle order by sort_order limit 8) s)
  ) into result;
  return result;
end $$;

-- Grants: RPCs callable by authenticated sessions; each re-checks is_admin().
revoke execute on function public.admin_log_failure(text,jsonb) from public, anon;
revoke execute on function public.admin_set_role(uuid,text,text) from public, anon;
revoke execute on function public.admin_set_plan(uuid,text,timestamptz,text) from public, anon;
revoke execute on function public.admin_unpublish_portfolio(uuid,text) from public, anon;
revoke execute on function public.admin_set_featured_portfolio(uuid,boolean) from public, anon;
revoke execute on function public.admin_update_template(text,text,text,text,text,boolean,boolean,integer,text) from public, anon;
revoke execute on function public.admin_set_setting(text,jsonb,text) from public, anon;
revoke execute on function public.admin_stats() from public, anon;
revoke execute on function public.admin_timeseries(integer) from public, anon;
revoke execute on function public.admin_template_usage() from public, anon;
revoke execute on function public.admin_search(text) from public, anon;
grant execute on function public.admin_log_failure(text,jsonb) to authenticated;
grant execute on function public.admin_set_role(uuid,text,text) to authenticated;
grant execute on function public.admin_set_plan(uuid,text,timestamptz,text) to authenticated;
grant execute on function public.admin_unpublish_portfolio(uuid,text) to authenticated;
grant execute on function public.admin_set_featured_portfolio(uuid,boolean) to authenticated;
grant execute on function public.admin_update_template(text,text,text,text,text,boolean,boolean,integer,text) to authenticated;
grant execute on function public.admin_set_setting(text,jsonb,text) to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.admin_timeseries(integer) to authenticated;
grant execute on function public.admin_template_usage() to authenticated;
grant execute on function public.admin_search(text) to authenticated;
grant execute on function public.increment_portfolio_view(text) to anon, authenticated;
