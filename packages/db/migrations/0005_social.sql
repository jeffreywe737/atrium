-- Saved homes, shared collections, saved searches, messaging, reports, notifications.
create table favorites (
  user_id     uuid not null references profiles (id) on delete cascade,
  listing_id  uuid not null references listings (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table collections (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references profiles (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 60),
  created_at  timestamptz not null default now()
);
create table collection_members (
  collection_id uuid not null references collections (id) on delete cascade,
  user_id       uuid not null references profiles (id) on delete cascade,
  can_edit      boolean not null default true,
  primary key (collection_id, user_id)
);
create table collection_items (
  collection_id uuid not null references collections (id) on delete cascade,
  listing_id    uuid not null references listings (id) on delete cascade,
  added_by      uuid references profiles (id),
  votes         jsonb not null default '{}',     -- user_id -> 1 | -1
  status        text not null default 'considering' check (status in ('considering', 'visit', 'offer', 'rejected')),
  primary key (collection_id, listing_id)
);

create table saved_searches (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles (id) on delete cascade,
  name        text not null,
  filters     jsonb not null,
  alert       text not null default 'daily' check (alert in ('off', 'instant', 'daily', 'weekly')),
  created_at  timestamptz not null default now()
);

create table threads (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references listings (id) on delete cascade,
  buyer_id    uuid not null references profiles (id) on delete cascade,
  advertiser_id uuid not null references profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (listing_id, buyer_id)
);
create table messages (
  id          bigint generated always as identity primary key,
  thread_id   uuid not null references threads (id) on delete cascade,
  sender_id   uuid not null references profiles (id),
  body        text not null check (char_length(body) between 1 and 4000),
  channel     text not null default 'atrium' check (channel in ('atrium', 'whatsapp')),
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index messages_thread on messages (thread_id, created_at);

create table reports (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references listings (id) on delete cascade,
  reporter_id uuid not null references profiles (id),
  reason      text not null,
  detail      text,
  status      text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'rejected')),
  created_at  timestamptz not null default now(),
  unique (listing_id, reporter_id)
);

create table notifications (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references profiles (id) on delete cascade,
  kind        text not null,
  title       text not null,
  body        text,
  link        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
