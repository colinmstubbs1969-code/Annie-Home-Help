-- ===========================================================================
-- Annie Home Help — v2 migration (date-aware rota, cover requests, appointments)
-- Run this ONCE in your existing Supabase project:
--   SQL Editor → New query → paste all of this → Run.
-- Safe to run on the v1 schema; safe to re-run (idempotent).
-- ===========================================================================

-- 1) Per-date overrides: the weekly `schedule` stays the recurring default;
--    swaps/covers only ever write a row here for a specific date.
create table if not exists date_overrides (
  date              date primary key,
  person_id         text not null references people (id),
  reason            text not null check (reason in ('swap','cover')),
  source_request_id uuid
);

-- 2) swap_requests is now date-based (v1 version was day-of-week based and empty).
drop table if exists swap_requests cascade;
create table swap_requests (
  id              uuid primary key default gen_random_uuid(),
  from_person_id  text not null references people (id),
  from_date       date not null,
  to_person_id    text not null references people (id),
  to_date         date not null,
  status          text not null default 'pending'
                    check (status in ('pending','accepted','declined')),
  created_at      timestamptz not null default now()
);

-- 3) Cover requests (no exchange; first to accept wins).
create table if not exists cover_requests (
  id            uuid primary key default gen_random_uuid(),
  date          date not null,
  requester_id  text not null references people (id),
  status        text not null default 'open'
                  check (status in ('open','covered','cancelled')),
  covered_by    text references people (id),
  created_at    timestamptz not null default now()
);

-- 4) Appointments / special duties per day (any carer adds; creator deletes).
create table if not exists calendar_events (
  id          uuid primary key default gen_random_uuid(),
  date        date not null,
  title       text not null,
  "time"      text,
  notes       text,
  created_by  text not null references people (id),
  created_at  timestamptz not null default now()
);

-- 5) Effective carer for a date = override if present, else weekly template.
create or replace function effective_carer(d date)
returns text language sql stable as $$
  select coalesce(
    (select person_id from date_overrides where date = d),
    (select person_id from schedule
       where day = (array['sun','mon','tue','wed','thu','fri','sat'])[extract(dow from d)::int + 1])
  );
$$;

-- 6) Accept a swap: swap whoever is currently on the two dates (atomic).
create or replace function accept_swap(request_id uuid)
returns void language plpgsql as $$
declare
  r          swap_requests%rowtype;
  carer_from text;
  carer_to   text;
begin
  select * into r from swap_requests where id = request_id and status = 'pending' for update;
  if not found then return; end if;

  carer_from := effective_carer(r.from_date);
  carer_to   := effective_carer(r.to_date);

  insert into date_overrides (date, person_id, reason, source_request_id)
    values (r.from_date, carer_to, 'swap', r.id)
    on conflict (date) do update
      set person_id = excluded.person_id, reason = 'swap', source_request_id = excluded.source_request_id;

  insert into date_overrides (date, person_id, reason, source_request_id)
    values (r.to_date, carer_from, 'swap', r.id)
    on conflict (date) do update
      set person_id = excluded.person_id, reason = 'swap', source_request_id = excluded.source_request_id;

  update swap_requests set status = 'accepted' where id = request_id;
end;
$$;

-- 7) Accept a cover: the volunteer takes that date (first-to-accept wins).
create or replace function accept_cover(request_id uuid, volunteer_id text)
returns void language plpgsql as $$
declare c cover_requests%rowtype;
begin
  select * into c from cover_requests where id = request_id and status = 'open' for update;
  if not found then return; end if;

  insert into date_overrides (date, person_id, reason, source_request_id)
    values (c.date, volunteer_id, 'cover', c.id)
    on conflict (date) do update
      set person_id = excluded.person_id, reason = 'cover', source_request_id = excluded.source_request_id;

  update cover_requests set status = 'covered', covered_by = volunteer_id where id = request_id;
end;
$$;

-- 8) Realtime: publish the new tables (and re-publish the recreated swap_requests).
do $$
declare t text;
begin
  foreach t in array array['date_overrides','swap_requests','cover_requests','calendar_events'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table %I', t);
    end if;
  end loop;
end $$;

-- 9) Row Level Security — same permissive family-trust model as v1.
alter table date_overrides  enable row level security;
alter table swap_requests   enable row level security;
alter table cover_requests  enable row level security;
alter table calendar_events enable row level security;

drop policy if exists "anon full overrides" on date_overrides;
drop policy if exists "anon full swaps"     on swap_requests;
drop policy if exists "anon full covers"    on cover_requests;
drop policy if exists "anon full events"    on calendar_events;

create policy "anon full overrides" on date_overrides  for all using (true) with check (true);
create policy "anon full swaps"     on swap_requests   for all using (true) with check (true);
create policy "anon full covers"    on cover_requests  for all using (true) with check (true);
create policy "anon full events"    on calendar_events for all using (true) with check (true);
