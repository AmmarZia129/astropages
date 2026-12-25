-- AstroPages 0005 — user features expansion.
-- Adds: contact inbox, portfolio version history, resume documents and
-- privacy-conscious aggregate analytics. Case-study fields, certifications,
-- achievements, custom sections and contact settings live inside the existing
-- portfolios.content / published snapshot JSONB (no backfill needed: the app
-- normalises missing fields to defaults on load).
-- Non-destructive and safe to re-run. Requires 0001–0004.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Contact messages (private inbox). Written ONLY via submit_contact_message()
-- so anonymous visitors never get table access; read only by the owner.
-- Admins intentionally have NO general read access to private messages.
-- ---------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references public.profiles (id) on delete cascade,
  slug         text not null,
  sender_name  text not null check (char_length(sender_name) between 2 and 80),
  sender_email text not null check (char_length(sender_email) <= 160 and sender_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  subject      text not null check (char_length(subject) between 2 and 120),
  message      text not null check (char_length(message) between 10 and 4000),
  status       text not null default 'unread' check (status in ('unread','read','archived')),
  created_at   timestamptz not null default now()
);
create index if not exists contact_owner_idx on public.contact_messages (owner_id, status, created_at desc);
create index if not exists contact_rate_idx on public.contact_messages (slug, sender_email, created_at desc);
alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;
drop policy if exists contact_select_own on public.contact_messages;
create policy contact_select_own on public.contact_messages
  for select to authenticated using (owner_id = auth.uid());
drop policy if exists contact_update_own on public.contact_messages;
create policy contact_update_own on public.contact_messages
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists contact_delete_own on public.contact_messages;
create policy contact_delete_own on public.contact_messages
  for delete to authenticated using (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Portfolio versions (manual / published / backup / duplicate snapshots).
-- Snapshot is the full PortfolioData JSONB; media stays referenced by URL,
-- never duplicated. Retention: max 50 versions per user (trigger below).
-- ---------------------------------------------------------------------------
create table if not exists public.portfolio_versions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 120),
  kind       text not null default 'manual' check (kind in ('manual','published','backup','duplicate')),
  slug       text not null default '',
  snapshot   jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists versions_user_idx on public.portfolio_versions (user_id, created_at desc);
alter table public.portfolio_versions enable row level security;
revoke all on public.portfolio_versions from anon, authenticated;
grant select, insert, update, delete on public.portfolio_versions to authenticated;
drop policy if exists versions_own on public.portfolio_versions;
create policy versions_own on public.portfolio_versions
  for all to authenticated
  using (user_id = auth.uid() and public.is_active_user())
  with check (user_id = auth.uid() and public.is_active_user());

create or replace function public.enforce_version_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.portfolio_versions where user_id = new.user_id) >= 50 then
    raise exception 'Version limit reached (50). Delete an older version first.';
  end if;
  return new;
end $$;
drop trigger if exists portfolio_versions_limit on public.portfolio_versions;
create trigger portfolio_versions_limit before insert on public.portfolio_versions
  for each row execute function public.enforce_version_limit();

-- ---------------------------------------------------------------------------
-- Resume documents. Private by default; a row is publicly readable only when
-- the owner explicitly sets is_public. Uploaded PDFs live in the resumes
-- storage bucket under <uid>/… (policies below).
-- ---------------------------------------------------------------------------
create table if not exists public.resume_documents (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  name             text not null default 'My résumé' check (char_length(name) between 1 and 120),
  template         text not null default 'minimal-professional'
                   check (template in ('minimal-professional','modern-developer','student-internship','corporate-executive','creative-portfolio')),
  data             jsonb not null default '{}'::jsonb,
  is_public        boolean not null default false,
  uploaded_pdf_url text not null default '',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists resumes_user_idx on public.resume_documents (user_id, updated_at desc);
alter table public.resume_documents enable row level security;
revoke all on public.resume_documents from anon, authenticated;
grant select on public.resume_documents to anon, authenticated;
grant insert, update, delete on public.resume_documents to authenticated;
drop policy if exists resumes_select on public.resume_documents;
create policy resumes_select on public.resume_documents
  for select to anon, authenticated using (is_public or user_id = auth.uid());
drop policy if exists resumes_write_own on public.resume_documents;
create policy resumes_write_own on public.resume_documents
  for all to authenticated
  using (user_id = auth.uid() and public.is_active_user())
  with check (user_id = auth.uid() and public.is_active_user());

create or replace function public.enforce_resume_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.resume_documents where user_id = new.user_id) >= 10 then
    raise exception 'Résumé limit reached (10 saved versions). Delete one first.';
  end if;
  return new;
end $$;
drop trigger if exists resume_documents_limit on public.resume_documents;
create trigger resume_documents_limit before insert on public.resume_documents
  for each row execute function public.enforce_resume_limit();

-- Resume PDF storage: private bucket, owner-folder access only, PDF, 5 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 5242880, array['application/pdf'])
on conflict (id) do nothing;
drop policy if exists astropages_resumes_own on storage.objects;
create policy astropages_resumes_own on storage.objects
  for all to authenticated
  using (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- Aggregate analytics. One row per (owner, day, event, project, source,
-- device) with a counter — no IP addresses, no visitor ids, no user agents.
-- Written only via track_portfolio_event(); read only by the owner.
-- ---------------------------------------------------------------------------
create table if not exists public.portfolio_analytics_daily (
  owner_id     uuid not null references public.profiles (id) on delete cascade,
  slug         text not null,
  day          date not null default current_date,
  event_type   text not null check (event_type in
                 ('portfolio_view','project_view','contact_submit','resume_download','external_click')),
  project_slug text not null default '',
  referrer     text not null default 'Direct',
  device       text not null default 'Unknown' check (device in ('Mobile','Tablet','Desktop','Unknown')),
  count        bigint not null default 0,
  primary key (owner_id, slug, day, event_type, project_slug, referrer, device)
);
create index if not exists analytics_owner_day_idx
  on public.portfolio_analytics_daily (owner_id, day desc);
alter table public.portfolio_analytics_daily enable row level security;
revoke all on public.portfolio_analytics_daily from anon, authenticated;
grant select on public.portfolio_analytics_daily to authenticated;
drop policy if exists analytics_select_own on public.portfolio_analytics_daily;
create policy analytics_select_own on public.portfolio_analytics_daily
  for select to authenticated using (owner_id = auth.uid());

create or replace function public.track_portfolio_event(
  p_slug text, p_event text, p_project text default '',
  p_referrer text default 'Direct', p_device text default 'Unknown')
returns void language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_day_total bigint;
begin
  if p_event not in ('portfolio_view','project_view','contact_submit','resume_download','external_click') then
    raise exception 'Unknown event type.';
  end if;
  select user_id into v_owner from public.published_portfolios where slug = p_slug;
  if v_owner is null then return; end if; -- unpublished/unknown: silently ignore
  -- Basic abuse cap: at most 20,000 counted events per portfolio per day.
  select coalesce(sum(count),0) into v_day_total from public.portfolio_analytics_daily
   where slug = p_slug and day = current_date;
  if v_day_total >= 20000 then return; end if;
  insert into public.portfolio_analytics_daily
    (owner_id, slug, day, event_type, project_slug, referrer, device, count)
  values (v_owner, p_slug, current_date, p_event,
          left(coalesce(p_project,''),80),
          left(coalesce(nullif(p_referrer,''),'Direct'),80),
          case when p_device in ('Mobile','Tablet','Desktop') then p_device else 'Unknown' end, 1)
  on conflict (owner_id, slug, day, event_type, project_slug, referrer, device)
  do update set count = public.portfolio_analytics_daily.count + 1;
  if p_event = 'portfolio_view' then
    update public.published_portfolios set view_count = view_count + 1 where slug = p_slug;
  end if;
end $$;
revoke all on function public.track_portfolio_event(text,text,text,text,text) from public;
grant execute on function public.track_portfolio_event(text,text,text,text,text) to anon, authenticated;

-- Contact submission: validates, honeypot + rate limits, owner opt-in check
-- against the *published* snapshot, then stores + counts the event.
create or replace function public.submit_contact_message(
  p_slug text, p_name text, p_email text, p_subject text, p_message text,
  p_honeypot text default '')
returns uuid language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_snapshot jsonb; v_id uuid;
begin
  if coalesce(p_honeypot,'') <> '' then raise exception 'Spam check failed.'; end if;
  if char_length(trim(p_name)) < 2 or char_length(p_name) > 80 then
    raise exception 'Enter your name (2–80 characters).'; end if;
  if p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(p_email) > 160 then
    raise exception 'Enter a valid email address.'; end if;
  if char_length(trim(p_subject)) < 2 or char_length(p_subject) > 120 then
    raise exception 'Enter a subject (2–120 characters).'; end if;
  if char_length(trim(p_message)) < 10 or char_length(p_message) > 4000 then
    raise exception 'Message must be 10–4000 characters.'; end if;
  if p_message ~ '<[^>]+>' or p_subject ~ '<[^>]+>' then
    raise exception 'HTML is not allowed in messages.'; end if;
  select user_id, snapshot into v_owner, v_snapshot
    from public.published_portfolios where slug = p_slug;
  if v_owner is null then raise exception 'This portfolio is not published.'; end if;
  if coalesce((v_snapshot -> 'contact' ->> 'enabled')::boolean, true) = false then
    raise exception 'The owner has disabled contact messages.'; end if;
  if (select count(*) from public.contact_messages
       where slug = p_slug and lower(sender_email) = lower(p_email)
         and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many messages from this email. Try again later.'; end if;
  if (select count(*) from public.contact_messages
       where slug = p_slug and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'This inbox is receiving too many messages. Try again later.'; end if;
  insert into public.contact_messages (owner_id, slug, sender_name, sender_email, subject, message)
  values (v_owner, p_slug, trim(p_name), lower(trim(p_email)), trim(p_subject), trim(p_message))
  returning id into v_id;
  perform public.track_portfolio_event(p_slug, 'contact_submit', '', 'Direct', 'Unknown');
  return v_id;
end $$;
revoke all on function public.submit_contact_message(text,text,text,text,text,text) from public;
grant execute on function public.submit_contact_message(text,text,text,text,text,text) to anon, authenticated;

-- Feature flags for the new user features (admin-toggleable, default on).
insert into public.feature_flags (key, enabled, description) values
  ('contact_form', true, 'Contact form on published portfolios + private inbox'),
  ('portfolio_analytics', true, 'Owner portfolio analytics dashboard'),
  ('resume_builder', true, 'Resume / CV builder'),
  ('version_history', true, 'Portfolio version history and restore')
on conflict (key) do nothing;

-- Pricing is USD: convert the existing plans row (was pro_price_pkr 1000)
-- to pro_price_usd 3, keeping the feature lists. Admin-editable afterwards.
update public.platform_settings
set value = (value - 'pro_price_pkr') || '{"pro_price_usd": 3}'::jsonb
where key = 'plans' and value ? 'pro_price_pkr';
