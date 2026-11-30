import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * Runs every migration on a real PostgreSQL engine (PGlite, in-process) and checks the rules
 * that matter most: no double-booking, price history, and row-level security.
 * Supabase provides the auth schema; here a minimal stand-in reads the user id from a setting,
 * the same way Supabase reads it from the request's JWT.
 */
const AUTH_STUB = `
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create role authenticated nologin;
`;

const dir = join(__dirname, '..', 'migrations');
const migrations = readdirSync(dir).filter(f => f.endsWith('.sql')).sort();

const U = {
  buyer: '00000000-0000-0000-0000-00000000000b',
  buyer2: '00000000-0000-0000-0000-0000000000b2',
  agent: '00000000-0000-0000-0000-00000000000a',
  agent2: '00000000-0000-0000-0000-0000000000a2',
  admin: '00000000-0000-0000-0000-0000000000ad',
};

let db: PGlite;
let listingId: string;

/** Run SQL as a signed-in user, with RLS applied (like a request through Supabase). */
async function as<T = any>(user: string, sql: string, params: any[] = []): Promise<T[]> {
  return db.transaction(async tx => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user]);
    await tx.exec('set local role authenticated');
    const r = await tx.query<T>(sql, params);
    return r.rows;
  });
}

beforeAll(async () => {
  db = await PGlite.create({ extensions: { btree_gist } });
  await db.exec(AUTH_STUB);
  for (const f of migrations) await db.exec(readFileSync(join(dir, f), 'utf8'));
  await db.exec(`grant usage on schema public, auth to authenticated;
    grant all on all tables in schema public to authenticated;
    grant all on all sequences in schema public to authenticated;`);
  for (const [k, id] of Object.entries(U)) await db.query('insert into auth.users (id, email) values ($1, $2)', [id, k + '@example.com']);
  await db.query(`insert into profiles (id, role, full_name) values
    ($1, 'buyer', 'Maya Haddad'), ($2, 'buyer', 'Karim Saad'), ($3, 'agent', 'Lea Farah'), ($4, 'agent', 'Rami Khoury'), ($5, 'admin', 'Admin')`,
    [U.buyer, U.buyer2, U.agent, U.agent2, U.admin]);
  const r = await db.query<{ id: string }>(`insert into listings (advertiser_id, title, deal, type, status, price, region, district, city, neighbourhood, lat, lng, beds, baths, size_m2)
    values ($1, 'Marina Crown Penthouse', 'buy', 'Penthouse', 'available', 1250000, 'Beirut', 'Beirut', 'Beirut', 'Ain el Mreisseh', 33.9, 35.48, 3, 3, 240) returning id`, [U.agent]);
  listingId = r.rows[0].id;
});

describe('migrations', () => {
  it('apply cleanly and create every table', async () => {
    const r = await db.query<{ n: number }>(`select count(*)::int as n from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'`);
    expect(r.rows[0].n).toBe(20);
  });
  it('close every table with row-level security', async () => {
    const r = await db.query<{ relname: string }>(`select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`);
    expect(r.rows).toEqual([]);
  });
});

describe('listings', () => {
  it('keep a price history automatically', async () => {
    await as(U.agent, 'update listings set price = 1190000 where id = $1', [listingId]);
    const h = await db.query<{ old_price: string; new_price: string }>('select old_price, new_price from price_history where listing_id = $1 order by id', [listingId]);
    expect(h.rows.map(r => [r.old_price && Number(r.old_price), Number(r.new_price)])).toEqual([[null, 1250000], [1250000, 1190000]]);
  });
  it('reject coordinates outside Lebanon', async () => {
    await expect(db.query(`insert into listings (advertiser_id, title, deal, type, price, region, district, city, neighbourhood, lat, lng, size_m2)
      values ($1, 'Somewhere else entirely', 'buy', 'House', 1, 'x', 'x', 'x', 'x', 48.8, 2.3, 100)`, [U.agent])).rejects.toThrow(/lat_check/);
  });
  it('let only the advertiser edit a listing', async () => {
    const other = await as(U.agent2, `update listings set title = 'Hijacked listing title' where id = $1 returning id`, [listingId]);
    expect(other).toHaveLength(0);
    const own = await as(U.agent, `update listings set negotiable = true where id = $1 returning id`, [listingId]);
    expect(own).toHaveLength(1);
  });
  it('hide drafts from everyone but their advertiser', async () => {
    await db.query(`insert into listings (advertiser_id, title, deal, type, status, price, region, district, city, neighbourhood, lat, lng, size_m2)
      values ($1, 'Draft flat in Hamra', 'rent', 'Apartment', 'draft', 900, 'Beirut', 'Beirut', 'Beirut', 'Hamra', 33.89, 35.48, 80)`, [U.agent2]);
    const buyerSees = await as<{ title: string }>(U.buyer, 'select title from listings');
    expect(buyerSees.map(r => r.title)).not.toContain('Draft flat in Hamra');
    const ownerSees = await as<{ title: string }>(U.agent2, 'select title from listings');
    expect(ownerSees.map(r => r.title)).toContain('Draft flat in Hamra');
  });
});

describe('meetings', () => {
  const book = (buyer: string, kind: string, start: string, end: string, agent = U.agent) =>
    as(buyer, `insert into meetings (listing_id, agent_id, buyer_id, kind, starts_at, ends_at, status) values ($1, $2, $3, $4, $5, $6, 'confirmed') returning id`, [listingId, agent, buyer, kind, start, end]);

  it('book a live 3D visit', async () => {
    const r = await book(U.buyer, 'live_3d', '2026-12-07T10:00:00Z', '2026-12-07T10:30:00Z');
    expect(r).toHaveLength(1);
  });
  it('refuse to double-book the agent', async () => {
    await expect(book(U.buyer2, 'video', '2026-12-07T10:15:00Z', '2026-12-07T10:35:00Z')).rejects.toThrow(/no_double_booking/);
  });
  it('keep a travel buffer around in-person visits', async () => {
    await book(U.buyer, 'in_person', '2026-12-08T10:00:00Z', '2026-12-08T10:45:00Z');
    // 10:50 starts inside the 15-minute buffer after 10:45
    await expect(book(U.buyer2, 'live_3d', '2026-12-08T10:50:00Z', '2026-12-08T11:20:00Z')).rejects.toThrow(/no_double_booking/);
    expect(await book(U.buyer2, 'live_3d', '2026-12-08T11:00:00Z', '2026-12-08T11:30:00Z')).toHaveLength(1);
  });
  it('free the slot when a meeting is cancelled', async () => {
    const [m] = await book(U.buyer, 'video', '2026-12-09T09:00:00Z', '2026-12-09T09:20:00Z');
    await as(U.buyer, `update meetings set status = 'cancelled' where id = $1`, [m.id]);
    expect(await book(U.buyer2, 'video', '2026-12-09T09:00:00Z', '2026-12-09T09:20:00Z')).toHaveLength(1);
  });
  it('allow the same time with a different agent', async () => {
    expect(await book(U.buyer2, 'live_3d', '2026-12-07T10:00:00Z', '2026-12-07T10:30:00Z', U.agent2)).toHaveLength(1);
  });
  it('show meetings only to their buyer and agent', async () => {
    const mine = await as(U.buyer, 'select id from meetings');
    const theirs = await as(U.buyer2, 'select id from meetings');
    const agent = await as(U.agent, 'select id from meetings');
    expect(mine.length).toBeGreaterThan(0);
    expect(agent.length).toBeGreaterThanOrEqual(mine.length);
    const mineIds = new Set(mine.map((r: any) => r.id));
    expect(theirs.some((r: any) => mineIds.has(r.id))).toBe(false);
  });
  it('stop a buyer from booking on someone else’s behalf', async () => {
    await expect(as(U.buyer, `insert into meetings (listing_id, agent_id, buyer_id, kind, starts_at, ends_at) values ($1, $2, $3, 'video', '2026-12-10T09:00:00Z', '2026-12-10T09:20:00Z')`,
      [listingId, U.agent, U.buyer2])).rejects.toThrow(/row-level security/);
  });
  it('reject overlapping working hours for the same agent', async () => {
    await as(U.agent, `insert into availability (agent_id, weekday, minutes) values ($1, 1, '[540,1080)')`, [U.agent]);
    await expect(as(U.agent, `insert into availability (agent_id, weekday, minutes) values ($1, 1, '[1000,1200)')`, [U.agent])).rejects.toThrow(/exclusion|conflicting/);
  });
});

describe('personal data', () => {
  it('keep favourites private', async () => {
    await as(U.buyer, 'insert into favorites (user_id, listing_id) values ($1, $2)', [U.buyer, listingId]);
    expect(await as(U.buyer2, 'select * from favorites')).toHaveLength(0);
    expect(await as(U.buyer, 'select * from favorites')).toHaveLength(1);
  });
  it('let only thread parties read messages', async () => {
    const [t] = await as(U.buyer, 'insert into threads (listing_id, buyer_id, advertiser_id) values ($1, $2, $3) returning id', [listingId, U.buyer, U.agent]);
    await as(U.buyer, 'insert into messages (thread_id, sender_id, body) values ($1, $2, $3)', [t.id, U.buyer, 'Is the generator 24/7?']);
    expect(await as(U.agent, 'select body from messages')).toHaveLength(1);
    expect(await as(U.buyer2, 'select body from messages')).toHaveLength(0);
    await expect(as(U.buyer2, 'insert into messages (thread_id, sender_id, body) values ($1, $2, $3)', [t.id, U.buyer2, 'hello'])).rejects.toThrow(/row-level security/);
  });
  it('share collections with members only', async () => {
    const [c] = await as(U.buyer, `insert into collections (owner_id, name) values ($1, 'Family shortlist') returning id`, [U.buyer]);
    expect(await as(U.buyer2, 'select * from collections')).toHaveLength(0);
    await as(U.buyer, 'insert into collection_members (collection_id, user_id) values ($1, $2)', [c.id, U.buyer2]);
    expect(await as(U.buyer2, 'select name from collections')).toEqual([{ name: 'Family shortlist' }]);
  });
});
