import { describe, expect, it } from 'vitest';
import { along, doorCenter, pathLength, roomPath, walkPoints, type Plan } from '../src/engine/presence/route';
import { ATRIUM_TOUR } from '../src/engine/web/viewer';

const apt = ATRIUM_TOUR.LAYOUTS.apartment as unknown as Plan;
const villa = ATRIUM_TOUR.LAYOUTS.villa as unknown as Plan;

describe('walking routes', () => {
  it('finds a room path through doors', () => {
    expect(roomPath(apt, 'entry', 'entry')).toEqual(['entry']);
    const p = roomPath(apt, 'entry', 'bedroom')!;
    expect(p[0]).toBe('entry'); expect(p.at(-1)).toBe('bedroom');
    for (let i = 0; i < p.length - 1; i++) expect(apt.doors.some(d => (d.a === p[i] && d.b === p[i + 1]) || (d.b === p[i] && d.a === p[i + 1]))).toBe(true);
  });
  it('reaches every room of both layouts', () => {
    for (const plan of [apt, villa]) for (const r of plan.rooms) expect(roomPath(plan, plan.rooms[0].id, r.id)).not.toBeNull();
  });
  it('walks through the doorway', () => {
    const pts = walkPoints(apt, 'entry', { x: 1.4, z: -1.5 }, 'living');
    const door = apt.doors.find(d => [d.a, d.b].includes('entry') && [d.a, d.b].includes('living'))!;
    expect(pts[1]).toEqual(doorCenter(door));
  });
  it('moves along a polyline and finishes at the end', () => {
    const pts = [{ x: 0, z: 0 }, { x: 0, z: -2 }, { x: 3, z: -2 }];
    expect(pathLength(pts)).toBeCloseTo(5);
    const mid = along(pts, 1); expect(mid.x).toBeCloseTo(0); expect(mid.z).toBeCloseTo(-1); expect(mid.done).toBe(false);
    expect(mid.yaw).toBeCloseTo(0); // heading toward -z
    const turn = along(pts, 3); expect(turn.x).toBeCloseTo(1); expect(turn.z).toBeCloseTo(-2);
    const end = along(pts, 5.2); expect(end.done).toBe(true); expect(end.x).toBeCloseTo(3);
  });
});
