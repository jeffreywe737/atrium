-- Meetings between buyers and advertisers: live guided 3D visits, video calls, in-person visits.
-- The database itself refuses to book an agent twice at the same time (exclusion constraint).
create extension if not exists btree_gist;

create type meeting_kind as enum ('live_3d', 'video', 'in_person');
create type meeting_status as enum ('requested', 'confirmed', 'cancelled', 'completed');

-- Weekly working hours. minutes_from / minutes_to are minutes after midnight, local time.
create table availability (
  id          bigint generated always as identity primary key,
  agent_id    uuid not null references profiles (id) on delete cascade,
  weekday     smallint not null check (weekday between 0 and 6),   -- 0 = Sunday
  minutes     int4range not null check (lower(minutes) >= 0 and upper(minutes) <= 1440 and not isempty(minutes)),
  exclude using gist (agent_id with =, weekday with =, minutes with &&)
);

create table meetings (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references listings (id) on delete cascade,
  agent_id    uuid not null references profiles (id),
  buyer_id    uuid not null references profiles (id),
  kind        meeting_kind not null,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  busy        tstzrange not null,   -- set by trigger: the meeting plus travel buffers
  status      meeting_status not null default 'requested',
  note        text,
  room_name   text,              -- LiveKit room for live_3d / video
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at),
  check (ends_at - starts_at <= interval '2 hours'),
  check (agent_id <> buyer_id),
  constraint no_double_booking exclude using gist (agent_id with =, busy with &&)
    where (status in ('requested', 'confirmed'))
);
create index meetings_buyer on meetings (buyer_id, starts_at);

-- In-person visits keep 15 minutes free on each side for travel; online meetings need none.
create function meetings_set_busy() returns trigger language plpgsql as $$
declare pad interval := case when new.kind = 'in_person' then interval '15 minutes' else interval '0' end;
begin
  new.busy := tstzrange(new.starts_at - pad, new.ends_at + pad, '[)');
  return new;
end $$;
create trigger meetings_busy before insert or update of starts_at, ends_at, kind on meetings
  for each row execute function meetings_set_busy();

create table meeting_participants (
  meeting_id  uuid not null references meetings (id) on delete cascade,
  email       text not null,
  profile_id  uuid references profiles (id),
  role        text not null check (role in ('buyer', 'agent', 'guest')),
  joined_at   timestamptz,
  primary key (meeting_id, email)
);
