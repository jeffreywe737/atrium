import { describe, expect, it } from 'vitest';
import { bookingProblem, endFor, freeSlots, joinWindow, toICS, withinHours, type Meeting } from '../src/domain/scheduling';
import { BookingError, LocalMeetingsRepository } from '../src/data/meetings';

// Monday 7 December 2026, local time
const at = (h: number, m = 0, day = 7) => new Date(2026, 11, day, h, m);
const NOW = at(8, 0);
const mk = (o: Partial<Meeting>): Meeting => ({ id: 'x', listingId: 'p01', agentId: 'a1', kind: 'live_3d', start: at(10).toISOString(), end: at(10, 30).toISOString(), status: 'confirmed', buyerEmail: 'b@x.com', buyerName: 'B', createdAt: NOW.toISOString(), ...o });
const req = (kind: Meeting['kind'], start: Date, o: Partial<Meeting> = {}) => ({ agentId: 'a1', kind, start: start.toISOString(), end: endFor(kind, start).toISOString(), buyerEmail: 'me@x.com', listingId: 'p01', ...o });

describe('working hours', () => {
  it('weekday office hours; Saturday until 14:00; Sunday closed', () => {
    expect(withinHours(at(9), at(9, 30), 'video')).toBe(true);
    expect(withinHours(at(17, 45), at(18, 15), 'video')).toBe(false);
    expect(withinHours(at(13, 0, 12), at(13, 30, 12), 'video')).toBe(true);   // Saturday
    expect(withinHours(at(14, 0, 12), at(14, 30, 12), 'video')).toBe(false);
    expect(withinHours(at(10, 0, 13), at(10, 30, 13), 'live_3d')).toBe(false); // Sunday
  });
  it('live 3D visits also run in the evening', () => {
    expect(withinHours(at(20), at(20, 30), 'live_3d')).toBe(true);
    expect(withinHours(at(20), at(20, 45), 'in_person')).toBe(false);
    expect(withinHours(at(17, 45), at(18, 15), 'live_3d')).toBe(true); // spans 18:00
  });
});

describe('booking rules', () => {
  it('accepts a free slot', () => { expect(bookingProblem(req('live_3d', at(10)), [], NOW)).toBeNull(); });
  it('refuses an agent clash', () => { expect(bookingProblem(req('video', at(10, 15)), [mk({})], NOW)).toMatch(/already booked/); });
  it('keeps 15 minutes for travel around in-person visits', () => {
    const visit = mk({ kind: 'in_person', start: at(11).toISOString(), end: at(11, 45).toISOString() });
    expect(bookingProblem(req('video', at(11, 50)), [visit], NOW)).toMatch(/already booked/);
    expect(bookingProblem(req('video', at(12, 0)), [visit], NOW)).toBeNull();
  });
  it('ignores cancelled meetings', () => { expect(bookingProblem(req('video', at(10)), [mk({ status: 'cancelled' })], NOW)).toBeNull(); });
  it('needs notice: 2 h in person, 30 min online', () => {
    expect(bookingProblem(req('in_person', at(9)), [], NOW)).toMatch(/2 hours/);
    const nine = at(9, 0);
    expect(bookingProblem(req('live_3d', at(9, 30)), [], nine)).toBeNull();
    expect(bookingProblem(req('live_3d', at(9, 15)), [], nine)).toMatch(/30 minutes/);
  });
  it('stops the buyer from booking two things at once', () => {
    expect(bookingProblem(req('live_3d', at(10), { agentId: 'a2' }), [mk({ buyerEmail: 'me@x.com' })], NOW)).toMatch(/You already/);
  });
  it('lists free slots that respect existing meetings', () => {
    const slots = freeSlots('a1', 'live_3d', at(0), [mk({})], 'me@x.com', NOW).map(d => d.getHours() * 60 + d.getMinutes());
    expect(slots[0]).toBe(9 * 60);
    expect(slots).not.toContain(10 * 60);
    expect(slots.at(-1)).toBe(20 * 60 + 30);   // last live visit starts 20:30
    expect(freeSlots('a1', 'video', at(0, 0, 13), [], 'me@x.com', NOW)).toEqual([]); // Sunday
  });
  it('opens the live visit 10 minutes before it starts', () => {
    const m = mk({});
    expect(joinWindow(m, at(9, 45))).toBe('early');
    expect(joinWindow(m, at(9, 52))).toBe('open');
    expect(joinWindow(m, at(10, 31))).toBe('over');
  });
  it('writes a calendar file', () => {
    const ics = toICS(mk({}), 'Marina Crown Penthouse', 'Beirut');
    expect(ics).toContain('BEGIN:VEVENT'); expect(ics).toContain('SUMMARY:Live 3D visit — Marina Crown Penthouse'); expect(ics).toContain('LOCATION:Atrium app (online)');
  });
});

describe('meetings repository', () => {
  const memory = () => { const m = new Map<string, any>(); return { get: (k: string, d?: any) => (m.has(k) ? m.get(k) : d), set: (k: string, v: any) => { m.set(k, v); return true; } }; };
  it('books, prevents double-booking across buyers, reschedules and cancels', () => {
    const repo = new LocalMeetingsRepository(memory() as any);
    const a = repo.book({ listingId: 'p01', agentId: 'a1', kind: 'live_3d', start: at(10), buyerEmail: 'one@x.com', buyerName: 'One' }, NOW);
    expect(a.status).toBe('confirmed');
    expect(() => repo.book({ listingId: 'p02', agentId: 'a1', kind: 'video', start: at(10, 15), buyerEmail: 'two@x.com', buyerName: 'Two' }, NOW)).toThrow(BookingError);
    const v = repo.book({ listingId: 'p01', agentId: 'a1', kind: 'in_person', start: at(14), buyerEmail: 'two@x.com', buyerName: 'Two' }, NOW);
    expect(v.status).toBe('requested');
    expect(repo.reschedule(a.id, at(11), NOW).start).toBe(at(11).toISOString());
    repo.setStatus(a.id, 'cancelled');
    expect(repo.book({ listingId: 'p02', agentId: 'a1', kind: 'video', start: at(11), buyerEmail: 'two@x.com', buyerName: 'Two' }, NOW)).toBeTruthy();
    expect(repo.forBuyer('two@x.com')).toHaveLength(2);
  });
});
