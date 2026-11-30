/**
 * Meetings between buyers and advertisers: the three kinds of visit, agent working hours,
 * free slots, and the no-double-booking rule (the database enforces the same rule with an
 * exclusion constraint — see packages/db/migrations/0003_meetings.sql).
 */

export type MeetingKind = 'live_3d' | 'video' | 'in_person';
export type MeetingStatus = 'requested' | 'confirmed' | 'cancelled' | 'completed';

export interface Meeting {
  id: string;
  listingId: string;
  agentId: string;
  kind: MeetingKind;
  /** ISO timestamps */
  start: string;
  end: string;
  status: MeetingStatus;
  buyerEmail: string;
  buyerName: string;
  phone?: string;
  note?: string;
  /** Extra people invited (family), by email */
  guests?: string[];
  createdAt: string;
}

export const MEETING_KINDS: Record<MeetingKind, { label: string; short: string; minutes: number; blurb: string }> = {
  live_3d: { label: 'Live 3D visit', short: 'Live 3D', minutes: 30, blurb: 'Walk through the home together in 3D while the agent guides you and answers questions. No travel.' },
  video: { label: 'Video call', short: 'Video', minutes: 20, blurb: 'A video call with the agent, who shows the home on camera.' },
  in_person: { label: 'In-person visit', short: 'In person', minutes: 45, blurb: 'Meet the agent at the property.' },
};

/** Weekly working hours per weekday (0 = Sunday), in minutes from midnight. Empty = closed. */
export type WeeklyHours = Record<number, Array<[number, number]>>;

/** Default hours in Lebanon: Monday–Friday 9:00–18:00, Saturday 9:00–14:00, Sunday closed. */
export const DEFAULT_HOURS: WeeklyHours = {
  0: [], 1: [[540, 1080]], 2: [[540, 1080]], 3: [[540, 1080]], 4: [[540, 1080]], 5: [[540, 1080]], 6: [[540, 840]],
};

/** Live 3D visits need no travel, so agents also take them in the evening on weekdays. */
export const LIVE_EXTRA_HOURS: WeeklyHours = { 1: [[1080, 1260]], 2: [[1080, 1260]], 3: [[1080, 1260]], 4: [[1080, 1260]], 5: [[1080, 1260]] };

export const SLOT_STEP_MIN = 30;
/** Minimum notice before a meeting: 2 h in person, 30 min online. */
export const NOTICE_MIN: Record<MeetingKind, number> = { live_3d: 30, video: 30, in_person: 120 };
/** Travel buffer kept free around in-person visits. */
export const BUFFER_MIN: Record<MeetingKind, number> = { live_3d: 0, video: 0, in_person: 15 };

const active = (m: Meeting) => m.status === 'requested' || m.status === 'confirmed';

export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** The interval an agent is busy for a meeting, including travel buffers. */
export function busyRange(m: Pick<Meeting, 'start' | 'end' | 'kind'>): [number, number] {
  const b = BUFFER_MIN[m.kind] * 60000;
  return [Date.parse(m.start) - b, Date.parse(m.end) + b];
}

/** Why a meeting cannot be booked, or null if it can. */
export function bookingProblem(
  req: Pick<Meeting, 'agentId' | 'kind' | 'start' | 'end' | 'buyerEmail' | 'listingId'>,
  existing: Meeting[],
  now: Date = new Date(),
  hours: WeeklyHours = DEFAULT_HOURS,
): string | null {
  const s = Date.parse(req.start), e = Date.parse(req.end);
  if (!(e > s)) return 'The meeting must end after it starts.';
  if (s < now.getTime() + NOTICE_MIN[req.kind] * 60000) return req.kind === 'in_person' ? 'In-person visits need at least 2 hours’ notice.' : 'Online visits need at least 30 minutes’ notice.';
  if (!withinHours(new Date(s), new Date(e), req.kind, hours)) return 'That time is outside the agent’s working hours.';
  const [bs, be] = busyRange(req);
  const clash = existing.find(m => active(m) && m.agentId === req.agentId && overlaps(bs, be, ...busyRange(m)));
  if (clash) return 'The agent is already booked at that time.';
  const mine = existing.find(m => active(m) && m.buyerEmail === req.buyerEmail && overlaps(s, e, Date.parse(m.start), Date.parse(m.end)));
  if (mine) return 'You already have a meeting at that time.';
  return null;
}

export function withinHours(start: Date, end: Date, kind: MeetingKind, hours: WeeklyHours = DEFAULT_HOURS): boolean {
  if (start.toDateString() !== new Date(end.getTime() - 1).toDateString()) return false;
  const day = start.getDay();
  const ranges = [...(hours[day] || []), ...(kind === 'live_3d' ? LIVE_EXTRA_HOURS[day] || [] : [])].sort((a, b) => a[0] - b[0]);
  // merge touching ranges so 9:00–18:00 + 18:00–21:00 counts as one block
  const merged: Array<[number, number]> = [];
  for (const r of ranges) { const l = merged[merged.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else merged.push([r[0], r[1]]); }
  const a = start.getHours() * 60 + start.getMinutes(), b = a + Math.round((end.getTime() - start.getTime()) / 60000);
  return merged.some(([from, to]) => a >= from && b <= to);
}

/** Free start times on a given day for an agent and a kind of meeting. */
export function freeSlots(
  agentId: string, kind: MeetingKind, day: Date, existing: Meeting[], buyerEmail: string,
  now: Date = new Date(), hours: WeeklyHours = DEFAULT_HOURS,
): Date[] {
  const out: Date[] = [];
  const minutes = MEETING_KINDS[kind].minutes;
  const base = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  for (let m = 6 * 60; m + minutes <= 23 * 60; m += SLOT_STEP_MIN) {
    const s = new Date(base.getTime() + m * 60000), e = new Date(s.getTime() + minutes * 60000);
    const req = { agentId, kind, start: s.toISOString(), end: e.toISOString(), buyerEmail, listingId: '' };
    if (!bookingProblem(req, existing, now, hours)) out.push(s);
  }
  return out;
}

/** Can the buyer join the live visit now? Opens 10 minutes before the start, closes at the end. */
export function joinWindow(m: Meeting, now: Date = new Date()): 'early' | 'open' | 'over' {
  const s = Date.parse(m.start), e = Date.parse(m.end), t = now.getTime();
  if (t < s - 10 * 60000) return 'early';
  if (t > e) return 'over';
  return 'open';
}

export function endFor(kind: MeetingKind, start: Date): Date {
  return new Date(start.getTime() + MEETING_KINDS[kind].minutes * 60000);
}

/** Calendar file (.ics) for a meeting. */
export function toICS(m: Meeting, title: string, location: string): string {
  const f = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const esc = (s: string) => s.replace(/[\\,;]/g, c => '\\' + c).replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Atrium//Visits//EN', 'BEGIN:VEVENT', `UID:${m.id}@atrium`, `DTSTAMP:${f(m.createdAt)}`,
    `DTSTART:${f(m.start)}`, `DTEND:${f(m.end)}`, `SUMMARY:${esc(MEETING_KINDS[m.kind].label + ' — ' + title)}`,
    `LOCATION:${esc(m.kind === 'in_person' ? location : 'Atrium app (online)')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
