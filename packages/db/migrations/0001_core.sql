-- Atrium core schema: people, agencies, listings, media, price history, verification.
-- Target: Supabase (PostgreSQL 15+). auth.users / auth.uid() are provided by Supabase Auth.

create type user_role as enum ('buyer', 'agent', 'owner', 'admin');
create type deal_kind as enum ('buy', 'rent');
create type property_type as enum ('Apartment', 'House', 'Villa', 'Penthouse', 'Land', 'Commercial');
create type listing_status as enum ('draft', 'available', 'under-offer', 'sold', 'rented', 'withdrawn');
create type currency_code as enum ('USD', 'LBP');

create table agencies (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  licence_no  text,
  phone       text,
  email       text,
  created_at  timestamptz not null default now()
);

-- One profile per Supabase Auth user.
create table profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        user_role not null default 'buyer',
  full_name   text not null,
  phone       text,
  whatsapp    text,
  languages   text[] not null default '{}',
  agency_id   uuid references agencies (id) on delete set null,
  avatar_url  text,
  created_at  timestamptz not null default now(),
  constraint agency_only_for_agents check (agency_id is null or role = 'agent')
);

create table listings (
  id             uuid primary key default gen_random_uuid(),
  advertiser_id  uuid not null references profiles (id) on delete restrict,
  title          text not null check (char_length(title) between 8 and 120),
  description    text not null default '',
  deal           deal_kind not null,
  type           property_type not null,
  status         listing_status not null default 'draft',
  price          numeric(14, 2) not null check (price > 0),
  currency       currency_code not null default 'USD',
  negotiable     boolean not null default false,
  -- location
  region text not null, district text not null, city text not null, neighbourhood text not null, street text,
  lat double precision not null check (lat between 33 and 34.8),   -- Lebanon
  lng double precision not null check (lng between 35 and 36.7),
  -- size and rooms
  beds smallint not null default 0 check (beds >= 0),
  baths smallint not null default 0 check (baths >= 0),
  size_m2 numeric(8, 1) check (size_m2 > 0),
  plot_m2 numeric(10, 1) check (plot_m2 > 0),
  floor smallint, year_built smallint, parking smallint not null default 0,
  furnished text check (furnished in ('furnished', 'semi', 'unfurnished')),
  features text[] not null default '{}',
  -- Lebanon facts
  title_deed text,            -- e.g. green deed (taboo)
  edl_hours smallint check (edl_hours between 0 and 24),
  generator_amps smallint, generator_cost_usd numeric(8, 2),
  water text, building_fees_usd numeric(8, 2),
  view text, orientation text,
  completion text check (completion in ('ready', 'under-construction')) default 'ready',
  delivery text,
  payment_terms text,
  -- lifecycle
  confirmed_at timestamptz,   -- last time the advertiser confirmed it is still available
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint size_needed check (type = 'Land' or size_m2 is not null)
);
create index listings_search on listings (deal, status, type, district, price);
create index listings_text on listings using gin (to_tsvector('simple', title || ' ' || neighbourhood || ' ' || city || ' ' || district));

create table listing_media (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references listings (id) on delete cascade,
  kind        text not null check (kind in ('photo', 'floorplan', 'video')),
  path        text not null,                 -- Supabase Storage object path
  room_label  text,
  position    smallint not null default 0,
  created_at  timestamptz not null default now(),
  unique (listing_id, position)
);

create table price_history (
  id          bigint generated always as identity primary key,
  listing_id  uuid not null references listings (id) on delete cascade,
  old_price   numeric(14, 2),
  new_price   numeric(14, 2) not null,
  changed_at  timestamptz not null default now()
);

-- Every price change is recorded automatically.
-- security definer: the history row is written by the database, not by the user who changed the price
create function record_price_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.price is distinct from old.price then
    insert into price_history (listing_id, old_price, new_price)
    values (new.id, case when tg_op = 'UPDATE' then old.price end, new.price);
  end if;
  return new;
end $$;
create trigger listings_price_history after insert or update of price on listings
  for each row execute function record_price_change();

create function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger listings_touch before update on listings for each row execute function touch_updated_at();

create type verification_kind as enum ('identity', 'ownership', 'photos', 'licence');
create table verifications (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references listings (id) on delete cascade,
  kind        verification_kind not null,
  status      text not null check (status in ('pending', 'passed', 'failed')) default 'pending',
  checked_by  uuid references profiles (id),
  checked_at  timestamptz,
  note        text,
  unique (listing_id, kind)
);
