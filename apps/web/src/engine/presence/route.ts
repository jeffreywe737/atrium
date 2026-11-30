/**
 * Walking routes through a floor plan: rooms are nodes, doorways are edges.
 * Used by the guided-visit agent to walk from room to room through real doors.
 */
export interface PlanRoom { id: string; name: string; kind?: string; x0: number; x1: number; z0: number; z1: number; stand: [number, number]; look?: number; outdoor?: boolean }
export interface PlanDoor { a: string; b: string; axis: 'x' | 'z'; c: number; from: number; to: number }
export interface Plan { rooms: PlanRoom[]; doors: PlanDoor[] }
export interface Point { x: number; z: number }

/** Centre of a doorway on the floor. */
export function doorCenter(d: PlanDoor): Point {
  const mid = (d.from + d.to) / 2;
  return d.axis === 'z' ? { x: mid, z: d.c } : { x: d.c, z: mid };
}

/** Shortest sequence of rooms from one room to another (breadth-first over doors). */
export function roomPath(plan: Plan, from: string, to: string): string[] | null {
  if (from === to) return [from];
  const prev = new Map<string, string>([[from, '']]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const d of plan.doors) {
      const next = d.a === cur ? d.b : d.b === cur ? d.a : null;
      if (!next || prev.has(next)) continue;
      prev.set(next, cur);
      if (next === to) {
        const path = [to];
        let p = cur;
        while (p) { path.unshift(p); p = prev.get(p)!; }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

/** Points to walk through: start point, each doorway on the way, then the target room's standing spot. */
export function walkPoints(plan: Plan, fromRoom: string, start: Point, toRoom: string): Point[] {
  const rooms = roomPath(plan, fromRoom, toRoom);
  const target = plan.rooms.find(r => r.id === toRoom);
  if (!rooms || !target) return [start];
  const pts: Point[] = [start];
  for (let i = 0; i < rooms.length - 1; i++) {
    const d = plan.doors.find(x => (x.a === rooms[i] && x.b === rooms[i + 1]) || (x.b === rooms[i] && x.a === rooms[i + 1]));
    if (d) pts.push(doorCenter(d));
  }
  pts.push({ x: target.stand[0], z: target.stand[1] });
  return pts;
}

/** Total length of a polyline in metres. */
export function pathLength(pts: Point[]): number {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  return s;
}

/** Position and heading after walking `dist` metres along a polyline. */
export function along(pts: Point[], dist: number): { x: number; z: number; yaw: number; done: boolean } {
  let left = dist;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const seg = Math.hypot(b.x - a.x, b.z - a.z);
    const yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z)); // three.js: yaw 0 looks toward -z
    if (left <= seg || i === pts.length - 1) {
      const t = seg ? Math.min(1, left / seg) : 1;
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw, done: i === pts.length - 1 && left >= seg };
    }
    left -= seg;
  }
  const p = pts[pts.length - 1];
  return { x: p.x, z: p.z, yaw: 0, done: true };
}

/** Room dimensions rounded for speech, e.g. "5.6 × 7.4 m, about 41 m²". */
export function roomSize(r: PlanRoom): { w: number; d: number; area: number } {
  const w = Math.round((r.x1 - r.x0) * 10) / 10, d = Math.round((r.z1 - r.z0) * 10) / 10;
  return { w, d, area: Math.round(w * d) };
}
