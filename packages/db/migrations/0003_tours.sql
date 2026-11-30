-- 3D tours. The house description (rooms, walls, doors, furniture) is JSON the engines read;
-- scans and 360° photos live in Storage.
create type tour_kind as enum ('scan', 'panorama', 'procedural');

create table tours (
  id           uuid primary key default gen_random_uuid(),
  listing_id   uuid not null references listings (id) on delete cascade,
  kind         tour_kind not null,
  house        jsonb not null,                 -- engine-readable house description
  model_path   text,                           -- glTF / USDZ scan in Storage (kind = 'scan')
  version      integer not null default 1,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  constraint scan_has_model check (kind <> 'scan' or model_path is not null)
);
-- Only one active tour per listing.
create unique index one_active_tour on tours (listing_id) where active;

create table tour_rooms (
  tour_id      uuid not null references tours (id) on delete cascade,
  room_key     text not null,                  -- e.g. 'living'
  name         text not null,
  panorama_path text,                          -- 360° photo in Storage
  stand_x      real not null, stand_z real not null, look real not null default 0,
  primary key (tour_id, room_key)
);
