-- AstroPages — Automatic visitor location detection
-- Run after 0001–0008. Safe to re-run. Non-destructive.
-- Privacy model:
--   * One row per anonymous visitor (random UUID kept in their browser),
--     linked to user_id after registration/login. Upserts dedupe by
--     visitor_id — page refreshes never create duplicate records.
--   * GPS coordinates are stored ONLY after explicit in-app consent, and
--     rounded to 3 decimals (~100 m) by the API before they reach here.
--   * IP-derived rows hold approximate city-level data from the platform
--     geo headers. Raw IP addresses are never stored anywhere.
--   * Writes go through the server API route (service role) after
--     validation + rate limiting. RLS below is the backstop: no public
--     read, users may read/delete only their own linked row, admins see
--     aggregates only via admin_location_analytics().

create table if not exists public.visitor_locations (
  visitor_id       uuid primary key,
  user_id          uuid references public.profiles (id) on delete set null,
  country_code     text check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  country_name     text,
  region           text,
  city             text,
  latitude         double precision check (latitude is null or latitude between -90 and 90),
  longitude        double precision check (longitude is null or longitude between -180 and 180),
  detection_method text not null check (detection_method in ('gps','ip')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists visitor_locations_country_idx
  on public.visitor_locations (country_code);
create index if not exists visitor_locations_updated_idx
  on public.visitor_locations (updated_at desc);
create index if not exists visitor_locations_user_idx
  on public.visitor_locations (user_id);

alter table public.visitor_locations enable row level security;
revoke all on public.visitor_locations from anon, authenticated;
-- Signed-in users may read/delete only their own linked record (the
-- "Delete my location data" control). No insert/update grants: all writes
-- are server-controlled through /api/geo/location.
grant select, delete on public.visitor_locations to authenticated;
drop policy if exists visitor_locations_select_own on public.visitor_locations;
create policy visitor_locations_select_own on public.visitor_locations
  for select to authenticated using (user_id = auth.uid());
drop policy if exists visitor_locations_delete_own on public.visitor_locations;
create policy visitor_locations_delete_own on public.visitor_locations
  for delete to authenticated using (user_id = auth.uid());
-- Anonymous deletion is handled by the API route: presenting the random
-- visitor UUID (known only to that browser) is the proof of ownership.

-- Admin aggregates only: counts by country/region/city, GPS vs IP split,
-- recently detected countries. Never returns individual rows or coords.
create or replace function public.admin_location_analytics()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare result jsonb;
begin
  if not public.is_admin() then raise exception 'Admin access required'; end if;
  select jsonb_build_object(
    'total', (select count(*)::integer from public.visitor_locations),
    'by_country', coalesce((
      select jsonb_agg(row_to_json(d) order by d.visitors desc) from (
        select coalesce(country_code,'') as country_code,
               coalesce(max(country_name), 'Unknown') as country_name,
               count(*)::integer as visitors
        from public.visitor_locations group by country_code
        order by visitors desc limit 50) d), '[]'::jsonb),
    'by_region', coalesce((
      select jsonb_agg(row_to_json(d) order by d.visitors desc) from (
        select coalesce(country_code,'') as country_code, region,
               count(*)::integer as visitors
        from public.visitor_locations
        where region is not null and region <> ''
        group by country_code, region
        order by visitors desc limit 20) d), '[]'::jsonb),
    'by_city', coalesce((
      select jsonb_agg(row_to_json(d) order by d.visitors desc) from (
        select coalesce(country_code,'') as country_code, city,
               count(*)::integer as visitors
        from public.visitor_locations
        where city is not null and city <> ''
        group by country_code, city
        order by visitors desc limit 20) d), '[]'::jsonb),
    'by_method', jsonb_build_object(
      'gps', (select count(*)::integer from public.visitor_locations
              where detection_method = 'gps'),
      'ip',  (select count(*)::integer from public.visitor_locations
              where detection_method = 'ip')),
    'recent_countries', coalesce((
      select jsonb_agg(row_to_json(d) order by d.last_seen desc) from (
        select country_code,
               coalesce(max(country_name), country_code) as country_name,
               max(updated_at) as last_seen
        from public.visitor_locations
        where country_code is not null
        group by country_code
        order by last_seen desc limit 10) d), '[]'::jsonb)
  ) into result;
  return result;
end $$;

revoke execute on function public.admin_location_analytics() from public, anon;
grant execute on function public.admin_location_analytics() to authenticated;
