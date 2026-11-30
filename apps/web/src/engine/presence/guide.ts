import type { AppToEngine, Pose } from '@atrium/tour-protocol';
import type { Listing } from '../../domain/types';
import { along, pathLength, roomSize, walkPoints, type Plan, type PlanRoom, type Point } from './route';

export type PresenceMsg = Extract<AppToEngine, { type: 'presence' } | { type: 'presenceLeave' }>;
export interface Caption { from: string; text: string; at: number }

/**
 * A live-visit channel: who else is in the house, where they are, and what they say.
 * Phase 3 implements this over Supabase Realtime (positions) + LiveKit (voice).
 * The prototype uses SimulatedGuide, a scripted agent that walks the buyer through the home.
 */
export interface LiveVisitChannel {
  onPresence(cb: (m: PresenceMsg) => void): () => void;
  onCaption(cb: (c: Caption) => void): () => void;
  /** Where the buyer is (sent ~10 times a second while walking). */
  publishPose(pose: Pose, room: string): void;
  ask(question: string): void;
  start(): void;
  pause(on: boolean): void;
  leave(): void;
}

const ORDER: Record<string, number> = { entry: 0, hall: 0, living: 1, dining: 2, kitchen: 3, balcony: 4, terrace: 4, bedroom: 5, bedroom2: 6, office: 7, bath: 8 };
const SPEED = 1.15; // m/s, a relaxed walking pace
const TICK = 100;   // ms between position updates (10 Hz, as on the real channel)

export class SimulatedGuide implements LiveVisitChannel {
  private presenceL = new Set<(m: PresenceMsg) => void>();
  private captionL = new Set<(c: Caption) => void>();
  private timer: any = 0;
  private paused = false;
  private pose: Pose;
  private room: string;
  private route: PlanRoom[];
  private step = -1;
  private walking: { pts: Point[]; dist: number; len: number; to: PlanRoom } | null = null;
  private talkUntil = 0;
  private speaking = false;
  private pointer: Point | null = null;
  private pending: string[] = [];
  private lastTick = 0;

  constructor(private listing: Listing, private plan: Plan, private agent: { id: string; name: string }) {
    const start = plan.rooms.find(r => r.kind === 'entry' || r.id === 'entry' || r.id === 'hall') || plan.rooms[0];
    this.room = start.id;
    const sp = hostSpot(start);
    this.pose = { x: sp.x, z: sp.z, yaw: facing(sp, start) };
    this.route = [...plan.rooms].sort((a, b) => (ORDER[a.kind || a.id] ?? 9) - (ORDER[b.kind || b.id] ?? 9));
  }

  onPresence(cb: (m: PresenceMsg) => void) { this.presenceL.add(cb); return () => this.presenceL.delete(cb); }
  onCaption(cb: (c: Caption) => void) { this.captionL.add(cb); return () => this.captionL.delete(cb); }
  publishPose(): void { /* the simulated agent does not react to the buyer's position */ }

  start(): void {
    this.say(`Hi, I'm ${this.agent.name.split(' ')[0]}. Welcome to ${this.listing.title}. Follow me, I'll walk you through it room by room. Ask me anything as we go.`, 6500);
    this.lastTick = Date.now();
    this.timer = setInterval(() => this.tick(), TICK);
    this.broadcast();
  }

  pause(on: boolean): void { this.paused = on; }

  ask(question: string): void {
    this.pending.push(question);
  }

  leave(): void {
    clearInterval(this.timer);
    this.presenceL.forEach(l => l({ type: 'presenceLeave', id: this.agent.id }));
    this.presenceL.clear(); this.captionL.clear();
  }

  // ---------- script ----------
  private tick() {
    const now = Date.now();
    // movement uses real elapsed time, so a busy device (late timers) does not slow the agent down
    const dt = Math.min(1, (now - this.lastTick) / 1000); this.lastTick = now;
    if (this.paused) return;
    if (this.pending.length && !this.walking && now >= this.talkUntil) {
      const q = this.pending.shift()!;
      this.say(answer(q, this.listing), 7000);
    } else if (this.walking) {
      this.walking.dist += SPEED * dt;
      const p = along(this.walking.pts, this.walking.dist);
      this.pose = { x: p.x, z: p.z, yaw: p.yaw };
      if (p.done || this.walking.dist >= this.walking.len) {
        const to = this.walking.to; this.walking = null; this.room = to.id;
        this.pose.yaw = facing(this.pose, to);
        this.pointer = { x: (to.x0 + to.x1) / 2, z: (to.z0 + to.z1) / 2 };
        this.say(describe(to, this.listing), 9000);
      }
    } else if (now >= this.talkUntil) {
      this.pointer = null;
      this.step++;
      const next = this.route[this.step];
      if (!next) {
        if (this.step === this.route.length) this.say('That’s the whole home. Take your time walking around on your own — I’m here if you have questions, or we can book an in-person visit.', 9000);
      } else if (next.id === this.room) {
        this.pointer = { x: (next.x0 + next.x1) / 2, z: (next.z0 + next.z1) / 2 };
        this.say(describe(next, this.listing), 9000);
      } else {
        const pts = walkPoints(this.plan, this.room, { x: this.pose.x, z: this.pose.z }, next.id);
        pts[pts.length - 1] = hostSpot(next); // stop beside the visitor's viewpoint, not on it
        this.walking = { pts, dist: 0, len: pathLength(pts), to: next };
        this.speaking = false;
      }
    }
    if (this.speaking && now >= this.talkUntil) this.speaking = false;
    this.broadcast();
  }

  private say(text: string, ms: number) {
    this.speaking = true;
    this.talkUntil = Date.now() + ms;
    const c: Caption = { from: this.agent.name, text, at: Date.now() };
    this.captionL.forEach(l => l(c));
  }

  private broadcast() {
    const m: PresenceMsg = { type: 'presence', id: this.agent.id, name: this.agent.name, role: 'agent', pose: { ...this.pose }, room: this.room, pointer: this.pointer, speaking: this.speaking };
    this.presenceL.forEach(l => l(m));
  }
}

/** What the agent says on entering a room — built only from facts in the listing. */
export function describe(r: PlanRoom, p: Listing): string {
  const { w, d, area } = roomSize(r);
  const size = `about ${w} by ${d} metres, roughly ${area} m²`;
  const v = p.view ? String(p.view).toLowerCase() : '';
  const view = v ? ` From here you get ${/view/.test(v) ? v : v + ' views'}.` : '';
  switch (r.kind || r.id) {
    case 'entry': case 'hall': return `This is the ${r.name.toLowerCase()}, ${size}. The rest of the home opens from here.`;
    case 'living': return `Here’s the ${r.name.toLowerCase()}: ${size}, the biggest room in the home.${p.orientation ? ` It faces ${String(p.orientation).toLowerCase()}, so it gets good light.` : ''}${view}`;
    case 'kitchen': return `The kitchen is ${size}.${p.furnished && p.furnished !== 'unfurnished' ? ' Appliances stay with the home.' : ' It is sold unfurnished, so appliances are not included.'}`;
    case 'balcony': case 'terrace': return `Out on the ${r.name.toLowerCase()} — ${size}.${view}`;
    case 'bath': return `This is the ${r.name.toLowerCase()}, ${size}.${p.water ? ` Water: ${String(p.water).toLowerCase()}.` : ''}`;
    default: return `This is the ${r.name.toLowerCase()}, ${size}.`;
  }
}

/** Simulated answers to common questions, again only from listing facts. */
export function answer(q: string, p: Listing): string {
  const s = q.toLowerCase();
  if (/generator|electric|power|edl/.test(s)) return p.edlHours != null ? `State electricity (EDL) is around ${p.edlHours} hours a day here. ${p.genAmps ? `The building generator gives ${p.genAmps} amps${p.genCost ? `, about $${p.genCost} a month` : ''}.` : 'Ask me for the generator subscription details.'}` : 'I’ll confirm the electricity and generator setup with the building manager and message you.';
  if (/price|negotia|offer/.test(s)) return p.negotiable ? 'The owner is open to serious offers. I can share recent sales nearby so you can judge the price.' : 'The price is firm for now, but I can share recent sales nearby so you can compare.';
  if (/visit|person|see it/.test(s)) return 'Of course. You can book an in-person visit from the listing — pick a time that suits you and I’ll confirm it.';
  if (/park/.test(s)) return p.parking ? `There ${p.parking === 1 ? 'is one parking space' : `are ${p.parking} parking spaces`} with the home.` : 'There is no dedicated parking with this home; street parking nearby.';
  if (/fee|building|charge/.test(s)) return p.buildingFees ? `Building fees are about $${p.buildingFees} a month.` : 'I’ll check the monthly building fees and get back to you.';
  return 'Good question — I’ll check and send you the answer in Messages after the visit.';
}

/** Where the agent stands in a room: about 1.6 m in front of the visitor's viewpoint, toward the room centre, so they are in view but not in the way. */
export function hostSpot(r: PlanRoom): Point {
  const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
  const look = r.look ?? 0, fx = -Math.sin(look), fz = -Math.cos(look); // the visitor's view direction
  let x = r.stand[0] + fx * 1.9 + (cx - r.stand[0]) * 0.25, z = r.stand[1] + fz * 1.9 + (cz - r.stand[1]) * 0.25;
  const m = 0.45; // keep inside the walls
  x = Math.min(r.x1 - m, Math.max(r.x0 + m, x)); z = Math.min(r.z1 - m, Math.max(r.z0 + m, z));
  if (Math.hypot(x - r.stand[0], z - r.stand[1]) < 1.1) {
    // small room: take the inside corner farthest from the viewpoint
    const corners = [[r.x0 + m, r.z0 + m], [r.x1 - m, r.z0 + m], [r.x0 + m, r.z1 - m], [r.x1 - m, r.z1 - m]];
    // prefer corners in front of the visitor, then the farthest one
    const score = (c: number[]) => ((c[0] - r.stand[0]) * fx + (c[1] - r.stand[1]) * fz > 0 ? 100 : 0) + Math.hypot(c[0] - r.stand[0], c[1] - r.stand[1]);
    [x, z] = corners.reduce((best, c) => (score(c) > score(best) ? c : best));
  }
  return { x, z };
}

/** Heading that turns someone at `p` to face the visitor's viewpoint in room `r`. */
export function facing(p: Point, r: PlanRoom): number {
  return Math.atan2(-(r.stand[0] - p.x), -(r.stand[1] - p.z));
}
