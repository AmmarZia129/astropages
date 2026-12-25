-- AstroPages 0006 — Gemini AI integration.
-- Adds: ai_settings (singleton), ai_usage (per-request log), atomic
-- reserve/finish RPCs enforcing per-user + global daily limits, admin
-- management RPCs (audit-logged), and an admin-only usage summary view.
-- The Gemini API key is NEVER stored in the database — it lives only in the
-- server environment variable GEMINI_API_KEY.
-- Non-destructive and safe to re-run. Requires 0001–0005.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Settings (singleton row id=1). Readable by signed-in users (enabled/limits
-- only — no secrets here); writable only via admin RPC.
-- ---------------------------------------------------------------------------
create table if not exists public.ai_settings (
  id                integer primary key check (id = 1),
  enabled           boolean not null default true,
  model_id          text not null default 'gemini-3.5-flash-lite'
                      check (char_length(model_id) between 3 and 80),
  daily_user_limit  integer not null default 5 check (daily_user_limit between 0 and 10000),
  global_daily_limit integer not null default 200 check (global_daily_limit between 0 and 1000000),
  updated_at        timestamptz not null default now(),
  updated_by        uuid references public.profiles (id) on delete set null
);
insert into public.ai_settings (id) values (1) on conflict (id) do nothing;
alter table public.ai_settings enable row level security;
revoke all on public.ai_settings from anon, authenticated;
grant select on public.ai_settings to authenticated;
drop policy if exists ai_settings_select on public.ai_settings;
create policy ai_settings_select on public.ai_settings
  for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- Usage log. Written ONLY via ai_reserve_request()/ai_finish_request()
-- (security definer). Users see only their own rows; admins see all.
-- No prompt/response content is stored — feature + status only.
-- ---------------------------------------------------------------------------
create table if not exists public.ai_usage (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  feature      text not null check (feature in ('generate','improve','project','review','design')),
  request_date date not null default current_date,
  status       text not null default 'pending'
                 check (status in ('pending','success','failed','rate_limited')),
  created_at   timestamptz not null default now(),
  finished_at  timestamptz
);
create index if not exists ai_usage_user_day_idx on public.ai_usage (user_id, request_date);
create index if not exists ai_usage_day_idx on public.ai_usage (request_date, status);
create index if not exists ai_usage_feature_idx on public.ai_usage (feature, created_at desc);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;
grant select on public.ai_usage to authenticated;
drop policy if exists ai_usage_select on public.ai_usage;
create policy ai_usage_select on public.ai_usage
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- Admin-only aggregate view (security_invoker so RLS above still applies).
create or replace view public.ai_usage_summary
  with (security_invoker = true) as
select request_date, feature, status, count(*)::bigint as requests,
       count(distinct user_id)::bigint as active_users
from public.ai_usage
group by request_date, feature, status;
revoke all on public.ai_usage_summary from anon;
grant select on public.ai_usage_summary to authenticated;

-- ---------------------------------------------------------------------------
-- Atomic reservation. A transaction-scoped advisory lock serializes the
-- count-then-insert so simultaneous requests cannot bypass either limit.
-- Counts success + pending + rate_limited; failed requests count at most
-- the first 3 per user/day (sensible protection without punishing outages).
-- Raises: ai_disabled | global_limit | user_limit:<n> | suspended
-- ---------------------------------------------------------------------------
create or replace function public.ai_reserve_request(p_feature text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s public.ai_settings%rowtype;
  v_user_count integer;
  v_global_count integer;
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  if p_feature not in ('generate','improve','project','review','design') then
    raise exception 'unknown_feature';
  end if;
  if not public.is_active_user() then raise exception 'suspended'; end if;
  perform pg_advisory_xact_lock(hashtext('astropages_ai_reserve'));
  select * into s from public.ai_settings where id = 1;
  if s is null or not s.enabled then raise exception 'ai_disabled'; end if;

  select count(*) into v_global_count from public.ai_usage
   where request_date = current_date and status in ('pending','success','rate_limited');
  if s.global_daily_limit > 0 and v_global_count >= s.global_daily_limit then
    raise exception 'global_limit';
  end if;

  select count(*) filter (where status in ('pending','success','rate_limited'))
       + least(count(*) filter (where status = 'failed'), 3)
    into v_user_count
    from public.ai_usage
   where user_id = auth.uid() and request_date = current_date;
  if s.daily_user_limit > 0 and v_user_count >= s.daily_user_limit then
    raise exception 'user_limit:%', s.daily_user_limit;
  end if;

  insert into public.ai_usage (user_id, feature) values (auth.uid(), p_feature)
  returning id into v_id;
  return jsonb_build_object(
    'usage_id', v_id,
    'model_id', s.model_id,
    'remaining', greatest(s.daily_user_limit - v_user_count - 1, 0),
    'daily_limit', s.daily_user_limit);
end $$;

create or replace function public.ai_finish_request(p_usage_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_status not in ('success','failed','rate_limited') then
    raise exception 'unknown_status';
  end if;
  update public.ai_usage
     set status = p_status, finished_at = now()
   where id = p_usage_id and user_id = auth.uid() and status = 'pending';
end $$;

create or replace function public.ai_my_status()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s public.ai_settings%rowtype; v_used integer;
begin
  if auth.uid() is null then raise exception 'unauthenticated'; end if;
  select * into s from public.ai_settings where id = 1;
  select count(*) filter (where status in ('pending','success','rate_limited'))
       + least(count(*) filter (where status = 'failed'), 3)
    into v_used from public.ai_usage
   where user_id = auth.uid() and request_date = current_date;
  return jsonb_build_object(
    'enabled', coalesce(s.enabled,false),
    'model', coalesce(s.model_id,'gemini-3.5-flash-lite'),
    'usedToday', coalesce(v_used,0),
    'dailyLimit', coalesce(s.daily_user_limit,5),
    'remaining', greatest(coalesce(s.daily_user_limit,5) - coalesce(v_used,0), 0));
end $$;

-- ---------------------------------------------------------------------------
-- Admin RPCs (re-check is_admin, audit-logged). Google's remaining free
-- quota is NOT exposed by the API, so nothing here pretends to know it.
-- ---------------------------------------------------------------------------
create or replace function public.admin_ai_overview()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare s public.ai_settings%rowtype; result jsonb;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  select * into s from public.ai_settings where id = 1;
  select jsonb_build_object(
    'settings', jsonb_build_object('enabled',s.enabled,'model_id',s.model_id,
      'daily_user_limit',s.daily_user_limit,'global_daily_limit',s.global_daily_limit,
      'updated_at',s.updated_at),
    'today', (select jsonb_build_object(
        'total', count(*),
        'success', count(*) filter (where status='success'),
        'failed', count(*) filter (where status='failed'),
        'rate_limited', count(*) filter (where status='rate_limited'),
        'active_users', count(distinct user_id))
      from public.ai_usage where request_date = current_date),
    'total_requests', (select count(*) from public.ai_usage),
    'by_feature', (select coalesce(jsonb_object_agg(feature,n),'{}'::jsonb) from
        (select feature,count(*) n from public.ai_usage group by feature) f),
    'last_14_days', (select coalesce(jsonb_agg(jsonb_build_object(
        'date',d,'requests',n) order by d),'[]'::jsonb) from
        (select request_date d,count(*) n from public.ai_usage
          where request_date >= current_date - 13 group by request_date) t)
  ) into result;
  return result;
end $$;

create or replace function public.admin_ai_update_settings(
  p_enabled boolean, p_model_id text, p_daily_user_limit integer, p_global_daily_limit integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  if char_length(trim(p_model_id)) not between 3 and 80 then
    raise exception 'Invalid model id';
  end if;
  if p_daily_user_limit not between 0 and 10000
     or p_global_daily_limit not between 0 and 1000000 then
    raise exception 'Invalid limit';
  end if;
  update public.ai_settings set
    enabled = p_enabled, model_id = trim(p_model_id),
    daily_user_limit = p_daily_user_limit,
    global_daily_limit = p_global_daily_limit,
    updated_at = now(), updated_by = auth.uid()
  where id = 1;
  perform public.write_audit('ai.settings.update','ai_settings','1',
    jsonb_build_object('enabled',p_enabled,'model_id',trim(p_model_id),
      'daily_user_limit',p_daily_user_limit,'global_daily_limit',p_global_daily_limit),'');
end $$;

-- Reset today's counters (deletes today's usage rows; audit-logged).
create or replace function public.admin_ai_reset_today()
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  delete from public.ai_usage where request_date = current_date;
  get diagnostics n = row_count;
  perform public.write_audit('ai.usage.reset','ai_usage',current_date::text,
    jsonb_build_object('deleted',n),'');
  return n;
end $$;

revoke execute on function public.ai_reserve_request(text) from public, anon;
revoke execute on function public.ai_finish_request(uuid,text) from public, anon;
revoke execute on function public.ai_my_status() from public, anon;
revoke execute on function public.admin_ai_overview() from public, anon;
revoke execute on function public.admin_ai_update_settings(boolean,text,integer,integer) from public, anon;
revoke execute on function public.admin_ai_reset_today() from public, anon;
grant execute on function public.ai_reserve_request(text) to authenticated;
grant execute on function public.ai_finish_request(uuid,text) to authenticated;
grant execute on function public.ai_my_status() to authenticated;
grant execute on function public.admin_ai_overview() to authenticated;
grant execute on function public.admin_ai_update_settings(boolean,text,integer,integer) to authenticated;
grant execute on function public.admin_ai_reset_today() to authenticated;
