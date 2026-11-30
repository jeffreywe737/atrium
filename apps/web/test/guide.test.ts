import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SimulatedGuide, answer, describe as describeRoom, hostSpot } from '../src/engine/presence/guide';
import type { Plan } from '../src/engine/presence/route';
import { ATRIUM_TOUR } from '../src/engine/web/viewer';
import { PROPS } from '../src/data/seed';

const apt = ATRIUM_TOUR.LAYOUTS.apartment as unknown as Plan;
const listing = PROPS.find(p => p.layout === 'apartment' && p.tour)!;

describe('simulated guide (live 3D visit)', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-01T10:00:00Z')); });
  afterEach(() => vi.useRealTimers());

  it('walks the agent from room to room and talks in each', () => {
    const g = new SimulatedGuide(listing, apt, { id: 'a1', name: 'Lea Farah' });
    const rooms: string[] = []; const captions: string[] = [];
    g.onPresence(m => { if (m.type === 'presence' && m.room && rooms.at(-1) !== m.room) rooms.push(m.room); });
    g.onCaption(c => captions.push(c.text));
    g.start();
    vi.advanceTimersByTime(4 * 60_000);
    g.leave();
    expect(rooms[0]).toBe('entry');
    expect(new Set(rooms).size).toBe(apt.rooms.length); // visits every room
    expect(captions.length).toBeGreaterThanOrEqual(apt.rooms.length + 1);
    expect(captions.at(-1)).toMatch(/whole home/);
  });

  it('answers questions from listing facts only', () => {
    expect(answer('What about the generator?', listing)).toMatch(listing.genAmps ? new RegExp(String(listing.genAmps)) : /generator/);
    expect(answer('Is there parking?', { ...listing, parking: 0 })).toMatch(/no dedicated parking/);
  });

  it('describes rooms with their real size', () => {
    const living = apt.rooms.find(r => r.id === 'living')!;
    const w = Math.round((living.x1 - living.x0) * 10) / 10;
    expect(describeRoom(living, listing)).toContain(String(w));
  });

  it('stands inside the room, away from the visitor viewpoint', () => {
    for (const r of apt.rooms) {
      const s = hostSpot(r);
      expect(s.x).toBeGreaterThan(r.x0); expect(s.x).toBeLessThan(r.x1);
      expect(s.z).toBeGreaterThan(r.z0); expect(s.z).toBeLessThan(r.z1);
      expect(Math.hypot(s.x - r.stand[0], s.z - r.stand[1])).toBeGreaterThan(0.8);
    }
  });
});
