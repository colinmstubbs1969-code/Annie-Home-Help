-- ===========================================================================
-- Annie Home Help — Supabase schema
-- Run this once in your Supabase project: SQL Editor → New query → paste → Run.
-- ===========================================================================

-- --- Tables ---------------------------------------------------------------

create table if not exists people (
  id          text primary key,
  name        text not null,
  photo_url   text,
  sort_order  int  not null default 0
);

create table if not exists schedule (
  day         text primary key
                check (day in ('mon','tue','wed','thu','fri','sat','sun')),
  person_id   text not null references people (id)
);

create table if not exists swap_requests (
  id              uuid primary key default gen_random_uuid(),
  from_person_id  text not null references people (id),
  from_day        text not null,
  to_person_id    text not null references people (id),
  to_day          text not null,
  status          text not null default 'pending'
                    check (status in ('pending','accepted','declined')),
  created_at      timestamptz not null default now()
);

-- --- Seed data (Colin's starting rota) ------------------------------------

insert into people (id, name, sort_order) values
  ('colin','Colin',0),
  ('nicola','Nicola',1),
  ('dan','Dan',2),
  ('jane','Jane',3)
on conflict (id) do nothing;

insert into schedule (day, person_id) values
  ('mon','jane'),
  ('tue','nicola'),
  ('wed','jane'),
  ('thu','dan'),
  ('fri','colin'),
  ('sat','jane'),
  ('sun','colin')
on conflict (day) do nothing;

-- --- Atomic swap on acceptance --------------------------------------------
-- Swaps the carers assigned to the two days and marks the request accepted,
-- all in one transaction so the rota can never end up half-swapped.

create or replace function accept_swap(request_id uuid)
returns void
language plpgsql
as $$
declare
  r          swap_requests%rowtype;
  carer_from text;
  carer_to   text;
begin
  select * into r from swap_requests where id = request_id and status = 'pending';
  if not found then
    return;
  end if;

  select person_id into carer_from from schedule where day = r.from_day;
  select person_id into carer_to   from schedule where day = r.to_day;

  update schedule set person_id = carer_to   where day = r.from_day;
  update schedule set person_id = carer_from where day = r.to_day;

  update swap_requests set status = 'accepted' where id = request_id;
end;
$$;

-- --- Photo storage --------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('photos','photos', true)
on conflict (id) do nothing;

-- --- Realtime -------------------------------------------------------------

alter publication supabase_realtime add table schedule;
alter publication supabase_realtime add table swap_requests;
alter publication supabase_realtime add table people;

-- --- Row Level Security ----------------------------------------------------
-- This is a private family rota of four trusted carers using a shared anon
-- key, so we allow full read/write with the anon key. (Tighten later if you
-- ever add real per-person login.)

alter table people        enable row level security;
alter table schedule      enable row level security;
alter table swap_requests enable row level security;

create policy "anon full people"   on people        for all using (true) with check (true);
create policy "anon full schedule" on schedule      for all using (true) with check (true);
create policy "anon full swaps"    on swap_requests for all using (true) with check (true);

-- Allow anyone with the anon key to read/write the photos bucket.
create policy "anon read photos"   on storage.objects for select using (bucket_id = 'photos');
create policy "anon write photos"  on storage.objects for insert with check (bucket_id = 'photos');
create policy "anon update photos" on storage.objects for update using (bucket_id = 'photos');
