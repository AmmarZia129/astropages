-- AstroPages 0004: Advanced admin operations (section 20).
-- Run after 0003_admin.sql. Idempotent / non-destructive.

-- ---------------------------------------------------------------------------
-- Portfolio reports (moderation queue). Never auto-unpublishes anything.
-- ---------------------------------------------------------------------------
create table if not exists public.portfolio_reports (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null,
  portfolio_user uuid references public.profiles (id) on delete set null,
  reporter_id    uuid references public.profiles (id) on delete set null,
  reporter_email text not null default '',
  reason         text not null check (reason in ('spam','impersonation','inappropriate','copyright','other')),
  details        text not null default '',
  status         text not null default 'new' check (status in ('new','reviewing','resolved','dismissed')),
  resolution     text not null default '',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists reports_status_idx on public.portfolio_reports (status, created_at desc);
create index if not exists reports_slug_idx on public.portfolio_reports (slug, created_at desc);
alter table public.portfolio_reports enable row level security;
revoke all on public.portfolio_reports from anon, authenticated;
grant select on public.portfolio_reports to authenticated;
grant update (status, resolution) on public.portfolio_reports to authenticated;
drop policy if exists reports_select on public.portfolio_reports;
create policy reports_select on public.portfolio_reports
  for select to authenticated using (public.is_admin() or reporter_id = auth.uid());
drop policy if exists reports_admin_update on public.portfolio_reports;
create policy reports_admin_update on public.portfolio_reports
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
-- Inserts only via submit_portfolio_report() (dedupe + rate limit).

create or replace function public.submit_portfolio_report(
  p_slug text, p_reason text, p_details text default '', p_email text default '')
returns uuid language plpgsql security definer set search_path = public as $$
declare owner uuid; existing uuid; recent integer; new_id uuid;
  reporter uuid := auth.uid();
  email text := lower(trim(coalesce(p_email,'')));
begin
  if p_reason not in ('spam','impersonation','inappropriate','copyright','other') then
    raise exception 'Invalid report reason';
  end if;
  select user_id into owner from public.published_portfolios where slug = p_slug;
  if owner is null then raise exception 'Portfolio not found'; end if;
  if reporter is not null then
    select lower(email) into email from public.profiles where id = reporter;
  end if;
  -- Dedupe: same reporter (account or email) + slug with an open report in 24h.
  select id into existing from public.portfolio_reports
   where slug = p_slug and status in ('new','reviewing')
     and created_at > now() - interval '24 hours'
     and ((reporter is not null and reporter_id = reporter)
          or (email <> '' and reporter_email = email))
   order by created_at desc limit 1;
  if existing is not null then return existing; end if;
  -- Rate limit: max 5 reports per reporter/email per hour.
  select count(*) into recent from public.portfolio_reports
   where created_at > now() - interval '1 hour'
     and ((reporter is not null and reporter_id = reporter)
          or (email <> '' and reporter_email = email));
  if recent >= 5 then raise exception 'Too many reports — please try again later'; end if;
  insert into public.portfolio_reports (slug, portfolio_user, reporter_id, reporter_email, reason, details)
  values (p_slug, owner, reporter, email, p_reason, left(coalesce(p_details,''), 1000))
  returning id into new_id;
  return new_id;
end $$;

create or replace function public.admin_update_report(p_id uuid, p_status text, p_resolution text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  if p_status not in ('new','reviewing','resolved','dismissed') then raise exception 'Invalid status'; end if;
  update public.portfolio_reports
     set status = p_status, resolution = coalesce(p_resolution,''), updated_at = now()
   where id = p_id;
  if not found then raise exception 'Report not found'; end if;
  perform public.write_audit('report.update', 'report', p_id::text,
    jsonb_build_object('status', p_status), p_resolution);
end $$;

-- ---------------------------------------------------------------------------
-- User feedback (private to owner + admins)
-- ---------------------------------------------------------------------------
create table if not exists public.user_feedback (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  category   text not null check (category in ('bug','feature','template','general')),
  subject    text not null default '',
  message    text not null,
  status     text not null default 'new' check (status in ('new','reviewing','planned','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists feedback_status_idx on public.user_feedback (status, created_at desc);
create index if not exists feedback_user_idx on public.user_feedback (user_id, created_at desc);
alter table public.user_feedback enable row level security;
revoke all on public.user_feedback from anon, authenticated;
grant select, insert on public.user_feedback to authenticated;
grant update (status) on public.user_feedback to authenticated;
drop policy if exists feedback_select on public.user_feedback;
create policy feedback_select on public.user_feedback
  for select to authenticated using (public.is_admin() or user_id = auth.uid());
drop policy if exists feedback_insert on public.user_feedback;
create policy feedback_insert on public.user_feedback
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_active_user()
              and length(trim(message)) between 3 and 4000);
drop policy if exists feedback_admin_update on public.user_feedback;
create policy feedback_admin_update on public.user_feedback
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.admin_update_feedback(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  if p_status not in ('new','reviewing','planned','completed') then raise exception 'Invalid status'; end if;
  update public.user_feedback set status = p_status, updated_at = now() where id = p_id;
  if not found then raise exception 'Feedback not found'; end if;
  perform public.write_audit('feedback.update', 'feedback', p_id::text,
    jsonb_build_object('status', p_status), '');
end $$;

-- ---------------------------------------------------------------------------
-- Feature flags (world-readable state, admin-write via RPC, audit-logged).
-- Only flags that actually gate app behaviour exist; unfinished features
-- (custom domains) default OFF.
-- ---------------------------------------------------------------------------
create table if not exists public.feature_flags (
  key         text primary key,
  enabled     boolean not null default false,
  description text not null default '',
  updated_by  uuid references public.profiles (id) on delete set null,
  updated_at  timestamptz not null default now()
);
alter table public.feature_flags enable row level security;
revoke all on public.feature_flags from anon, authenticated;
grant select on public.feature_flags to anon, authenticated;
drop policy if exists flags_select on public.feature_flags;
create policy flags_select on public.feature_flags
  for select to anon, authenticated using (true);

insert into public.feature_flags (key, enabled, description) values
  ('portfolio_reporting', true,  'Report Portfolio action on public portfolio pages'),
  ('user_feedback',       true,  'Feedback form in the user dashboard'),
  ('featured_showcase',   true,  'Featured portfolios/templates showcase on the landing page'),
  ('template_gallery',    true,  'Public template gallery page'),
  ('custom_domains',      false, 'Custom domains (not implemented yet — keep off)')
on conflict (key) do nothing;

create or replace function public.admin_set_feature_flag(p_key text, p_enabled boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  update public.feature_flags
     set enabled = p_enabled, updated_by = auth.uid(), updated_at = now()
   where key = p_key;
  if not found then raise exception 'Unknown feature flag: %', p_key; end if;
  perform public.write_audit('feature_flag.update', 'feature_flag', p_key,
    jsonb_build_object('enabled', p_enabled), '');
end $$;

-- ---------------------------------------------------------------------------
-- Template performance: aggregate daily counters only (no user data).
-- ---------------------------------------------------------------------------
create table if not exists public.template_event_daily (
  template_id text not null,
  event       text not null check (event in ('preview','selection')),
  day         date not null default current_date,
  count       bigint not null default 0,
  primary key (template_id, event, day)
);
alter table public.template_event_daily enable row level security;
revoke all on public.template_event_daily from anon, authenticated;
grant select on public.template_event_daily to authenticated;
drop policy if exists template_events_admin_select on public.template_event_daily;
create policy template_events_admin_select on public.template_event_daily
  for select to authenticated using (public.is_admin());

create or replace function public.track_template_event(p_template text, p_event text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_event not in ('preview','selection') then return; end if;
  if not exists (select 1 from public.templates where id = p_template) then return; end if;
  insert into public.template_event_daily (template_id, event, day, count)
  values (p_template, p_event, current_date, 1)
  on conflict (template_id, event, day) do update set count = template_event_daily.count + 1;
end $$;

-- ---------------------------------------------------------------------------
-- Settings history: prev/new for every platform setting change, restorable.
-- ---------------------------------------------------------------------------
create table if not exists public.settings_history (
  id            uuid primary key default gen_random_uuid(),
  key           text not null,
  prev_value    jsonb,
  new_value     jsonb not null,
  actor_id      uuid references public.profiles (id) on delete set null,
  reason        text not null default '',
  restored_from uuid,
  created_at    timestamptz not null default now()
);
create index if not exists settings_history_key_idx on public.settings_history (key, created_at desc);
alter table public.settings_history enable row level security;
revoke all on public.settings_history from anon, authenticated;
grant select on public.settings_history to authenticated;
drop policy if exists settings_history_admin_select on public.settings_history;
create policy settings_history_admin_select on public.settings_history
  for select to authenticated using (public.is_admin());

-- Replace admin_set_setting with a history-recording version.
create or replace function public.admin_set_setting(p_key text, p_value jsonb, reason text default '')
returns void language plpgsql security definer set search_path = public as $$
declare prev jsonb;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  if p_key not in ('general','announcement','branding','plans','platform','showcase') then
    raise exception 'Unknown setting: %', p_key;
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

-- Restore the value a setting had before a recorded change. The restore is
-- itself recorded (history + audit), so it can be undone the same way.
create or replace function public.admin_restore_setting(p_history_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare h record; current_value jsonb;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  select * into h from public.settings_history where id = p_history_id;
  if h is null then raise exception 'History entry not found'; end if;
  if h.prev_value is null then raise exception 'No previous value to restore'; end if;
  select value into current_value from public.platform_settings where key = h.key;
  insert into public.platform_settings (key, value, updated_by, updated_at)
  values (h.key, h.prev_value, auth.uid(), now())
  on conflict (key) do update set value = excluded.value, updated_by = auth.uid(), updated_at = now();
  insert into public.settings_history (key, prev_value, new_value, actor_id, reason, restored_from)
  values (h.key, current_value, h.prev_value, auth.uid(), 'Restored previous value', p_history_id);
  perform public.write_audit('settings.restore', 'settings', h.key,
    jsonb_build_object('history_id', p_history_id, 'restored', h.prev_value), '');
end $$;

-- Needs Attention counts for the Owner Command Center.
create or replace function public.admin_attention()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare result jsonb;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  select jsonb_build_object(
    'pending_reports', (select count(*) from public.portfolio_reports where status in ('new','reviewing')),
    'new_feedback', (select count(*) from public.user_feedback where status = 'new'),
    'pending_upgrades', (select count(*) from public.upgrade_requests where status = 'pending'),
    'failed_ops_7d', (select count(*) from public.admin_audit_logs
        where action like '%.failed' and created_at > now() - interval '7 days')
  ) into result;
  return result;
end $$;

revoke execute on function public.admin_update_report(uuid,text,text) from public, anon;
revoke execute on function public.admin_update_feedback(uuid,text) from public, anon;
revoke execute on function public.admin_set_feature_flag(text,boolean) from public, anon;
revoke execute on function public.admin_restore_setting(uuid) from public, anon;
revoke execute on function public.admin_attention() from public, anon;
grant execute on function public.submit_portfolio_report(text,text,text,text) to anon, authenticated;
grant execute on function public.track_template_event(text,text) to anon, authenticated;
grant execute on function public.admin_update_report(uuid,text,text) to authenticated;
grant execute on function public.admin_update_feedback(uuid,text) to authenticated;
grant execute on function public.admin_set_feature_flag(text,boolean) to authenticated;
grant execute on function public.admin_restore_setting(uuid) to authenticated;
grant execute on function public.admin_attention() to authenticated;
