-- ===========================================================================
-- Annie Home Help — push notifications setup. Run ONCE in the Supabase SQL editor.
-- Creates the subscriptions table and triggers that ping the notify function
-- when a swap/cover row changes. Safe to re-run.
-- ===========================================================================

-- pg_net lets Postgres make outbound HTTP calls (already available on Supabase).
create extension if not exists pg_net;

-- Where each carer's device push subscription is stored.
create table if not exists push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  person_id    text not null references people (id),
  endpoint     text not null unique,
  subscription jsonb not null,
  created_at   timestamptz not null default now()
);

alter table push_subscriptions enable row level security;
drop policy if exists "anon full push" on push_subscriptions;
create policy "anon full push" on push_subscriptions for all using (true) with check (true);

-- Trigger function: POST the changed row to the Vercel notify function.
create or replace function annie_notify()
returns trigger language plpgsql security definer as $$
begin
  perform net.http_post(
    url     := 'https://annie-home-help.vercel.app/api/notify',
    body    := jsonb_build_object(
                 'type', TG_OP,
                 'table', TG_TABLE_NAME,
                 'record', to_jsonb(NEW),
                 'old_record', case when TG_OP = 'UPDATE' then to_jsonb(OLD) else null end
               ),
    headers := jsonb_build_object(
                 'Content-Type', 'application/json',
                 'x-annie-secret', '51af4c7e38ad3937e360db81eff5a78f9de25f0c6c4249b7'
               )
  );
  return NEW;
end;
$$;

drop trigger if exists trg_swap_notify on swap_requests;
create trigger trg_swap_notify
  after insert or update on swap_requests
  for each row execute function annie_notify();

drop trigger if exists trg_cover_notify on cover_requests;
create trigger trg_cover_notify
  after insert or update on cover_requests
  for each row execute function annie_notify();
