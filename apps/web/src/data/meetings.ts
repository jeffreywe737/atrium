import { bookingProblem, endFor, type Meeting, type MeetingKind } from '../domain/scheduling';
import { store } from './store';

/**
 * Meetings repository. Screens use this interface only.
 * LocalMeetingsRepository keeps every account's meetings on this device (so agent availability
 * is shared between accounts in the same browser). SupabaseMeetingsRepository (phase 1) will
 * insert into public.meetings, where an exclusion constraint makes double-booking impossible.
 */
export interface BookingInput {
  listingId: string; agentId: string; kind: MeetingKind; start: Date;
  buyerEmail: string; buyerName: string; phone?: string; note?: string; guests?: string[];
}

export interface MeetingsRepository {
  all(): Meeting[];
  forBuyer(email: string): Meeting[];
  book(input: BookingInput, now?: Date): Meeting;
  setStatus(id: string, status: Meeting['status']): Meeting | null;
  reschedule(id: string, start: Date, now?: Date): Meeting;
}

export class BookingError extends Error {}

const KEY = 'meetings';

export class LocalMeetingsRepository implements MeetingsRepository {
  constructor(private s: { get: typeof store.get; set: typeof store.set } = store) {}

  all(): Meeting[] { return this.s.get<Meeting[]>(KEY, []) || []; }

  forBuyer(email: string): Meeting[] { return this.all().filter(m => m.buyerEmail === email); }

  book(input: BookingInput, now = new Date()): Meeting {
    const m: Meeting = {
      id: 'm' + now.getTime().toString(36) + Math.random().toString(36).slice(2, 6),
      listingId: input.listingId, agentId: input.agentId, kind: input.kind,
      start: input.start.toISOString(), end: endFor(input.kind, input.start).toISOString(),
      status: input.kind === 'in_person' ? 'requested' : 'confirmed',
      buyerEmail: input.buyerEmail, buyerName: input.buyerName, phone: input.phone, note: input.note, guests: input.guests || [],
      createdAt: now.toISOString(),
    };
    const problem = bookingProblem(m, this.all(), now);
    if (problem) throw new BookingError(problem);
    this.s.set(KEY, [...this.all(), m]);
    return m;
  }

  setStatus(id: string, status: Meeting['status']): Meeting | null {
    let out: Meeting | null = null;
    this.s.set(KEY, this.all().map(m => (m.id === id ? (out = { ...m, status }) : m)));
    return out;
  }

  reschedule(id: string, start: Date, now = new Date()): Meeting {
    const all = this.all(); const cur = all.find(m => m.id === id);
    if (!cur) throw new BookingError('Meeting not found.');
    const next: Meeting = { ...cur, start: start.toISOString(), end: endFor(cur.kind, start).toISOString(), status: cur.kind === 'in_person' ? 'requested' : 'confirmed' };
    const problem = bookingProblem(next, all.filter(m => m.id !== id), now);
    if (problem) throw new BookingError(problem);
    this.s.set(KEY, all.map(m => (m.id === id ? next : m)));
    return next;
  }
}

export const meetingsRepo: MeetingsRepository = new LocalMeetingsRepository();
