-- ===========================================================================
-- Annie Home Help — Shopping List setup. Run ONCE in the Supabase SQL editor.
-- Creates the produce catalogue, weekly items, and per-week status. Safe to re-run.
-- ===========================================================================

-- Predefined produce catalogue (free-text additions get inserted here too).
create table if not exists produce (
  id           uuid primary key default gen_random_uuid(),
  name         text unique not null,
  default_qty  int not null default 1,
  sort_order   int not null default 0,
  created_at   timestamptz not null default now()
);

-- Each week's shopping list (one row per item per week).
create table if not exists shopping_items (
  id          uuid primary key default gen_random_uuid(),
  week_start  date not null,
  name        text not null,
  quantity    int not null default 1,
  added_by    text not null references people (id),
  created_at  timestamptz not null default now(),
  unique (week_start, name)
);

-- Per-week confirmation status.
create table if not exists shopping_weeks (
  week_start    date primary key,
  status        text not null default 'building' check (status in ('building','confirmed')),
  confirmed_by  text references people (id),
  confirmed_at  timestamptz
);

-- Seed the predefined produce from Colin's "shopping items" list (with default quantities).
insert into produce (name, default_qty, sort_order) values
  ('Bottle of Whiskey', 1, 0),
  ('Lemonade', 6, 1),
  ('Diet Coke', 6, 2),
  ('Two Pints of Full Fat Milk', 1, 3),
  ('Crème Caramels', 4, 4),
  ('Yogurts', 4, 5),
  ('Trifles', 2, 6),
  ('Sliced Ham', 1, 7),
  ('Sliced Chicken', 1, 8),
  ('Sliced Beef', 1, 9),
  ('Eggs', 6, 10),
  ('1-pack Medium Cheddar Cheese', 1, 11),
  ('Tin of Salmon', 1, 12),
  ('Small Wholemeal Loaf', 1, 13),
  ('Box of Cakes', 1, 14),
  ('Toilet Rolls', 1, 15),
  ('Kitchen Roll', 1, 16),
  ('Bleach', 1, 17),
  ('Honey', 1, 18),
  ('Silver Foil', 1, 19),
  ('Clingfilm', 1, 20),
  ('Ready Meal', 1, 21),
  ('Lettuce', 1, 22),
  ('Beetroot', 1, 23),
  ('Cucumber', 1, 24),
  ('Tomatoes (on the vine)', 1, 25),
  ('Spring Onion', 1, 26),
  ('Onion', 1, 27),
  ('Banana', 1, 28),
  ('Grapes', 1, 29)
on conflict (name) do nothing;

-- Realtime so the list updates live across carers' phones.
do $$
declare t text;
begin
  foreach t in array array['produce','shopping_items','shopping_weeks'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table %I', t);
    end if;
  end loop;
end $$;

-- Row Level Security — same permissive family-trust model as the rest of the app.
alter table produce        enable row level security;
alter table shopping_items enable row level security;
alter table shopping_weeks enable row level security;

drop policy if exists "anon full produce"        on produce;
drop policy if exists "anon full shopping_items" on shopping_items;
drop policy if exists "anon full shopping_weeks" on shopping_weeks;

create policy "anon full produce"        on produce        for all using (true) with check (true);
create policy "anon full shopping_items" on shopping_items for all using (true) with check (true);
create policy "anon full shopping_weeks" on shopping_weeks for all using (true) with check (true);
