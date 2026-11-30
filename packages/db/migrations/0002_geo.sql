-- Map and distance search with PostGIS (enabled on Supabase).
-- Skipped automatically where PostGIS is not installed (e.g. the in-memory test database);
-- the lat/lng columns stay the source of truth either way.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'postgis') then
    create extension if not exists postgis;
    alter table listings add column geo geography(point, 4326)
      generated always as (st_setsrid(st_makepoint(lng, lat), 4326)::geography) stored;
    create index listings_geo on listings using gist (geo);
  end if;
end $$;
