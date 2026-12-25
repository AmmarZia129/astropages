-- AstroPages — Global automatic seasonal effects (final)
-- Run after 0001–0009. Safe to re-run. Non-destructive.
-- The user's single Special Effects toggle lives in profiles.regional_prefs
-- ({"special_effects": bool}, default on when absent) — no new table needed.
-- Admin occasion overrides gain an optional effect type + tuning config;
-- the global seasonal switch lives in platform_settings.regional
-- ({"seasonal_enabled": bool}, default on when absent).

alter table public.regional_occasions add column if not exists effect text;
alter table public.regional_occasions add column if not exists effect_config jsonb;

do $$ begin
  alter table public.regional_occasions add constraint regional_occasions_effect_chk
    check (effect is null or effect in
      ('snow','fireworks','lanterns','festive','national','leaves','petals','sparkles','sun'));
exception when duplicate_object then null; end $$;

-- Seed the global switch without clobbering existing regional settings.
update public.platform_settings
   set value = value || '{"seasonal_enabled":true}'::jsonb
 where key = 'regional' and not (value ? 'seasonal_enabled');

-- Occasion upsert now carries effect + effect_config (validated here;
-- numeric tuning is clamped again in the app before rendering).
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
  if nullif(p_occasion ->> 'effect','') is not null
     and (p_occasion ->> 'effect') not in
       ('snow','fireworks','lanterns','festive','national','leaves','petals','sparkles','sun') then
    raise exception 'Invalid effect type';
  end if;
  if p_occasion -> 'effect_config' is not null
     and jsonb_typeof(p_occasion -> 'effect_config') <> 'object' then
    raise exception 'effect_config must be an object';
  end if;
  insert into public.regional_occasions
    (id, country_code, name, kind, month, day, end_month, end_day, computed,
     lead_days, dates, greeting, emoji, enabled, approximate, effect,
     effect_config, updated_by, updated_at)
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
    nullif(p_occasion ->> 'effect',''),
    p_occasion -> 'effect_config',
    auth.uid(), now())
  on conflict (id) do update set
    country_code = excluded.country_code, name = excluded.name, kind = excluded.kind,
    month = excluded.month, day = excluded.day, end_month = excluded.end_month,
    end_day = excluded.end_day, computed = excluded.computed,
    lead_days = excluded.lead_days, dates = excluded.dates,
    greeting = excluded.greeting, emoji = excluded.emoji,
    enabled = excluded.enabled, approximate = excluded.approximate,
    effect = excluded.effect, effect_config = excluded.effect_config,
    updated_by = auth.uid(), updated_at = now();
  perform public.write_audit('regional.occasion_upsert', 'regional_occasion',
    p_occasion ->> 'id', p_occasion, '');
end $$;

revoke execute on function public.admin_upsert_occasion(jsonb) from public, anon;
grant execute on function public.admin_upsert_occasion(jsonb) to authenticated;
