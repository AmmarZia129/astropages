-- Astro AI white-label branding: ordinary users must never receive the
-- provider/model identifier. ai_my_status() no longer returns model_id
-- (the API route also strips it defensively). Admin RPCs unchanged —
-- admins may still view/manage provider + model server-side.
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
    'usedToday', coalesce(v_used,0),
    'dailyLimit', coalesce(s.daily_user_limit,5),
    'remaining', greatest(coalesce(s.daily_user_limit,5) - coalesce(v_used,0), 0));
end $$;
revoke execute on function public.ai_my_status() from public, anon;
grant execute on function public.ai_my_status() to authenticated;
