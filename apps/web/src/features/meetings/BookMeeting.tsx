'use client';
import { useMemo, useState } from 'react';
import { useApp } from '../../app-shell/context';
import { cx } from '../../domain/format';
import { personOf } from '../../domain/listing';
import { MEETING_KINDS, freeSlots, type Meeting, type MeetingKind } from '../../domain/scheduling';
import type { Listing } from '../../domain/types';
import { Icon } from '../../ui/icons';
import { Modal } from '../../ui/primitives';

interface Props {
  listing: Listing;
  /** Pre-selected kind, e.g. "live_3d" from the tour screen. */
  kind?: MeetingKind;
  /** Rescheduling an existing meeting instead of booking a new one. */
  existing?: Meeting;
  onClose: () => void;
}

const KIND_ICON: Record<MeetingKind, string> = { live_3d: 'tour', video: 'video', in_person: 'walk' };
const dayLabel = (d: Date) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const timeLabel = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function BookMeeting({ listing, kind: initialKind, existing, onClose }: Props) {
  const { user, meetingsAll, bookMeeting, rescheduleMeeting, go } = useApp();
  const agent = personOf(listing);
  const [kind, setKind] = useState<MeetingKind>(existing?.kind ?? initialKind ?? 'live_3d');
  const days = useMemo(() => Array.from({ length: 14 }, (_, k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return d; }), []);
  const others = existing ? meetingsAll.filter((m: Meeting) => m.id !== existing.id) : meetingsAll;
  const slotsByDay = useMemo(() => days.map(d => freeSlots(agent?.id || 'unknown', kind, d, others, user.email)), [kind, days, others.length]);
  const firstDay = Math.max(0, slotsByDay.findIndex(s => s.length));
  const [day, setDay] = useState<number | null>(null);
  const di = day ?? firstDay;
  const [slot, setSlot] = useState<Date | null>(null);
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '', note: '', guest: '' });
  const [err, setErr] = useState('');
  const [done, setDone] = useState<Meeting | null>(null);

  if (!agent) return null;
  const first = agent.name.split(' ')[0];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slot) return;
    if (!form.name.trim()) return setErr('Enter your name.');
    if (kind === 'in_person' && !/^[+\d][\d\s-]{6,}$/.test(form.phone.trim())) return setErr('Enter a phone number so the agent can reach you on the day, e.g. +961 70 123 456.');
    if (form.guest && !/^\S+@\S+\.\S+$/.test(form.guest.trim())) return setErr('Enter a valid email for the person you’re inviting, or leave it empty.');
    try {
      const m: Meeting = existing
        ? rescheduleMeeting(existing.id, slot)
        : bookMeeting({ listingId: listing.id, agentId: agent.id, kind, start: slot, buyerEmail: user.email, buyerName: form.name.trim(), phone: form.phone.trim(), note: form.note.trim(), guests: form.guest ? [form.guest.trim()] : [] });
      setDone(m);
    } catch (x: any) { setErr(x.message || 'That time is no longer available.'); setStep(1); setSlot(null); }
  };

  if (done) {
    const d = new Date(done.start);
    return (
      <Modal title={existing ? 'Meeting moved' : done.status === 'confirmed' ? 'You’re booked' : 'Visit requested'} onClose={onClose}>
        <div className="modal-b center bm-done">
          <span className="ok-dot"><Icon n={KIND_ICON[done.kind]} /></span>
          <h3>{dayLabel(d)} · {timeLabel(d)}</h3>
          <p className="muted">
            {MEETING_KINDS[done.kind].label} with {agent.name}, {MEETING_KINDS[done.kind].minutes} minutes.{' '}
            {done.status === 'confirmed' ? 'Confirmed — it’s in your Visits.' : `${first} will confirm shortly (simulated).`}
            {done.kind === 'live_3d' && ' You can join from Visits 10 minutes before it starts.'}
          </p>
          <div className="modal-f">
            <button type="button" className="btn ghost" onClick={onClose}>Done</button>
            <button type="button" className="btn primary" onClick={() => { onClose(); go('visits'); }}>Open my visits</button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={existing ? 'Pick a new time' : `Meet ${first}`} onClose={onClose} sub={`Step ${step} of 2 · ${listing.title}`}>
      {step === 1 ? (
        <div className="modal-b">
          {!existing && (
            <div className="bm-kinds" role="radiogroup" aria-label="Kind of visit">
              {(Object.keys(MEETING_KINDS) as MeetingKind[]).map(k => (
                <button type="button" key={k} role="radio" aria-checked={kind === k} className={cx('bm-kind', kind === k && 'on', k === 'live_3d' && 'star')} disabled={k === 'live_3d' && !listing.tour} onClick={() => { setKind(k); setSlot(null); setDay(null); setErr(''); }}>
                  <Icon n={KIND_ICON[k]} s={20} />
                  <b>{MEETING_KINDS[k].label}{k === 'live_3d' && <span className="bm-rec">No travel</span>}</b>
                  <small>{k === 'live_3d' && !listing.tour ? 'This listing has no 3D tour yet.' : MEETING_KINDS[k].blurb}</small>
                  <small className="bm-min">{MEETING_KINDS[k].minutes} min</small>
                </button>
              ))}
            </div>
          )}
          <h3 className="sub">Choose a day</h3>
          <div className="days" role="radiogroup" aria-label="Day">
            {days.map((d, k) => (
              <button type="button" key={k} role="radio" aria-checked={di === k} disabled={!slotsByDay[k].length} className={cx('day', di === k && 'on')} onClick={() => { setDay(k); setSlot(null); }}>
                <small>{k === 0 ? 'Today' : d.toLocaleDateString('en-GB', { weekday: 'short' })}</small><b>{d.getDate()}</b><small>{slotsByDay[k].length ? plural(slotsByDay[k].length) : 'Full'}</small>
              </button>
            ))}
          </div>
          <h3 className="sub">Choose a time</h3>
          {slotsByDay[di]?.length ? (
            <div className="slots" role="radiogroup" aria-label="Time">
              {slotsByDay[di].map(s => (
                <button type="button" key={s.toISOString()} role="radio" aria-checked={slot?.getTime() === s.getTime()} className={cx('slot', slot?.getTime() === s.getTime() && 'on')} onClick={() => { setSlot(s); setErr(''); }}>{timeLabel(s)}</button>
              ))}
            </div>
          ) : <p className="muted">No free times this day.</p>}
          <p className="tiny muted">Times shown are when {first} is free: weekdays 9:00–18:00{kind === 'live_3d' ? ' (live 3D visits until 21:00)' : ''}, Saturday until 14:00.</p>
          {err && <p className="err" role="alert">{err}</p>}
          <div className="modal-f">
            <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
            <button type="button" className="btn primary" disabled={!slot} onClick={() => setStep(2)}>{slot ? `Continue · ${timeLabel(slot)}` : 'Pick a time'}</button>
          </div>
        </div>
      ) : (
        <form className="modal-b" onSubmit={submit} noValidate>
          <div className="visit-sum"><Icon n={KIND_ICON[kind]} /><div><b>{dayLabel(slot!)} · {timeLabel(slot!)}</b><small>{MEETING_KINDS[kind].label} with {agent.name}</small></div><button type="button" className="link sm" onClick={() => setStep(1)}>Change</button></div>
          {!existing && (
            <>
              <div className="two">
                <label className="field sm"><span>Your name</span><input id="bm-name" value={form.name} onInput={e => { setForm({ ...form, name: e.currentTarget.value }); setErr(''); }} autoComplete="name" /></label>
                <label className="field sm"><span>Phone{kind === 'in_person' ? '' : ' (optional)'}</span><input id="bm-phone" type="tel" value={form.phone} onInput={e => { setForm({ ...form, phone: e.currentTarget.value }); setErr(''); }} placeholder="+961 70 123 456" autoComplete="tel" /></label>
              </div>
              {kind !== 'in_person' && (
                <label className="field sm"><span>Invite someone to join (optional)</span><input id="bm-guest" type="email" value={form.guest} onInput={e => { setForm({ ...form, guest: e.currentTarget.value }); setErr(''); }} placeholder="partner@example.com" /></label>
              )}
              <label className="field sm"><span>Anything {first} should prepare? (optional)</span><textarea id="bm-note" rows={2} value={form.note} onInput={e => setForm({ ...form, note: e.currentTarget.value })} placeholder="e.g. Please show the parking and the generator room." /></label>
            </>
          )}
          {err && <p className="err" role="alert">{err}</p>}
          <div className="modal-f"><button type="button" className="btn ghost" onClick={() => setStep(1)}>Back</button><button type="submit" className="btn primary">{existing ? 'Move meeting' : kind === 'in_person' ? 'Request visit' : 'Book'}</button></div>
        </form>
      )}
    </Modal>
  );
}

const plural = (n: number) => `${n} free`;
