-- ===========================================================================
-- Annie Home Help — full schema (v2) for a FRESH Supabase project.
-- (If you already ran v1, run migrate-v2.sql instead.)
-- SQL Editor → New query → paste → Run.
-- ===========================================================================

-- --- Core tables -----------------------------------------------------------

create table if not exists people (
  id          text primary key,
  name        text not null,
  photo_url   text,
  sort_order  int  not null default 0
);

-- Recurring weekly template (the default carer for each weekday).
create table if not exists schedule (
  day         text primary key
                check (day in ('mon','tue','wed','thu','fri','sat','sun')),
  person_id   text not null references people (id)
);

-- One-off changes to a specific date (written by swaps/covers; template untouched).
create table if not exists date_overrides (
  date              date primary key,
  person_id         text not null references people (id),
  reason            text not null check (reason in ('swap','cover')),
  source_request_id uuid
);

create table if not exists swap_requests (
  id              uuid primary key default gen_random_uuid(),
  from_person_id  text not null references people (id),
  from_date       date not null,
  to_person_id    text not null references people (id),
  to_date         date not null,
  status          text not null default 'pending'
                    check (status in ('pending','accepted','declined')),
  created_at      timestamptz not null default now()
);

create table if not exists cover_requests (
  id            uuid primary key default gen_random_uuid(),
  date          date not null,
  requester_id  text not null references people (id),
  status        text not null default 'open'
                  check (status in ('open','covered','cancelled')),
  covered_by    text references people (id),
  created_at    timestamptz not null default now()
);

create table if not exists calendar_events (
  id          uuid primary key default gen_random_uuid(),
  date        date not null,
  title       text not null,
  "time"      text,
  notes       text,
  created_by  text not null references people (id),
  created_at  timestamptz not null default now()
);

-- --- Seed data (Colin's starting rota) ------------------------------------

insert into people (id, name, sort_order) values
  ('colin','Colin',0), ('nicola','Nicola',1), ('dan','Dan',2), ('jane','Jane',3)
on conflict (id) do nothing;

insert into schedule (day, person_id) values
  ('mon','jane'), ('tue','nicola'), ('wed','jane'), ('thu','dan'),
  ('fri','colin'), ('sat','jane'), ('sun','colin')
on conflict (day) do nothing;

-- --- Functions -------------------------------------------------------------

create or replace function effective_carer(d date)
returns text language sql stable as $$
  select coalesce(
    (select person_id from date_overrides where date = d),
    (select person_id from schedule
       where day = (array['sun','mon','tue','wed','thu','fri','sat'])[extract(dow from d)::int + 1])
  );
$$;

create or replace function accept_swap(request_id uuid)
returns void language plpgsql as $$
declare
  r swap_requests%rowtype; carer_from text; carer_to text;
begin
  select * into r from swap_requests where id = request_id and status = 'pending' for update;
  if not found then return; end if;
  carer_from := effective_carer(r.from_date);
  carer_to   := effective_carer(r.to_date);
  insert into date_overrides (date, person_id, reason, source_request_id)
    values (r.from_date, carer_to, 'swap', r.id)
    on conflict (date) do update set person_id = excluded.person_id, reason = 'swap', source_request_id = excluded.source_request_id;
  insert into date_overrides (date, person_id, reason, source_request_id)
    values (r.to_date, carer_from, 'swap', r.id)
    on conflict (date) do update set person_id = excluded.person_id, reason = 'swap', source_request_id = excluded.source_request_id;
  update swap_requests set status = 'accepted' where id = request_id;
end;
$$;

create or replace function accept_cover(request_id uuid, volunteer_id text)
returns void language plpgsql as $$
declare c cover_requests%rowtype;
begin
  select * into c from cover_requests where id = request_id and status = 'open' for update;
  if not found then return; end if;
  insert into date_overrides (date, person_id, reason, source_request_id)
    values (c.date, volunteer_id, 'cover', c.id)
    on conflict (date) do update set person_id = excluded.person_id, reason = 'cover', source_request_id = excluded.source_request_id;
  update cover_requests set status = 'covered', covered_by = volunteer_id where id = request_id;
end;
$$;

-- --- Photo storage ---------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('photos','photos', true)
on conflict (id) do nothing;

-- --- Realtime --------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['schedule','people','date_overrides','swap_requests','cover_requests','calendar_events'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table %I', t);
    end if;
  end loop;
end $$;

-- --- Row Level Security (permissive family-trust model) --------------------

alter table people          enable row level security;
alter table schedule        enable row level security;
alter table date_overrides  enable row level security;
alter table swap_requests   enable row level security;
alter table cover_requests  enable row level security;
alter table calendar_events enable row level security;

drop policy if exists "anon full people"    on people;
drop policy if exists "anon full schedule"  on schedule;
drop policy if exists "anon full overrides" on date_overrides;
drop policy if exists "anon full swaps"     on swap_requests;
drop policy if exists "anon full covers"    on cover_requests;
drop policy if exists "anon full events"    on calendar_events;

create policy "anon full people"    on people          for all using (true) with check (true);
create policy "anon full schedule"  on schedule        for all using (true) with check (true);
create policy "anon full overrides" on date_overrides  for all using (true) with check (true);
create policy "anon full swaps"     on swap_requests   for all using (true) with check (true);
create policy "anon full covers"    on cover_requests  for all using (true) with check (true);
create policy "anon full events"    on calendar_events for all using (true) with check (true);

-- Photos bucket policies (anon read/write/update).
drop policy if exists "anon read photos"   on storage.objects;
drop policy if exists "anon write photos"  on storage.objects;
drop policy if exists "anon update photos" on storage.objects;
create policy "anon read photos"   on storage.objects for select using (bucket_id = 'photos');
create policy "anon write photos"  on storage.objects for insert with check (bucket_id = 'photos');
create policy "anon update photos" on storage.objects for update using (bucket_id = 'photos');
