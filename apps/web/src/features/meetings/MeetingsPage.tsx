'use client';
import { useEffect, useState } from 'react';
import { useApp } from '../../app-shell/context';
import { cx } from '../../domain/format';
import { byId, personById, photoOf } from '../../domain/listing';
import { MEETING_KINDS, joinWindow, toICS, type Meeting } from '../../domain/scheduling';
import { Icon } from '../../ui/icons';
import { Confirm, Img, Seg } from '../../ui/primitives';
import { BookMeeting } from './BookMeeting';

const STATUS_LABEL: Record<Meeting['status'], [string, string]> = {
  requested: ['Awaiting confirmation', 'warn'], confirmed: ['Confirmed', 'ok'], cancelled: ['Cancelled', 'off'], completed: ['Completed', 'off'],
};

/** The buyer's visits: live 3D visits, video calls and in-person visits, upcoming and past. */
export function MeetingsPage() {
  const { meetings, cancelMeeting, go, toast } = useApp();
  const [tab, setTab] = useState<'up' | 'past'>('up');
  const [ask, setAsk] = useState<Meeting | null>(null);
  const [move, setMove] = useState<Meeting | null>(null);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(x => x + 1), 30000); return () => clearInterval(t); }, []);

  const now = Date.now();
  const isPast = (m: Meeting) => Date.parse(m.end) < now || m.status === 'cancelled' || m.status === 'completed';
  const up = meetings.filter((m: Meeting) => !isPast(m)).sort((a: Meeting, b: Meeting) => Date.parse(a.start) - Date.parse(b.start));
  const past = meetings.filter(isPast).sort((a: Meeting, b: Meeting) => Date.parse(b.start) - Date.parse(a.start));
  const list: Meeting[] = tab === 'up' ? up : past;

  const download = (m: Meeting) => {
    const p = byId(m.listingId); if (!p) return;
    const blob = new Blob([toICS(m, p.title, `${p.street || ''} ${p.hood}, ${p.city}`.trim())], { type: 'text/calendar' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `atrium-${m.id}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <main className="page band narrow meetings">
      <div className="page-h">
        <h1>Visits</h1>
        <p className="muted">Live 3D visits, video calls and in-person visits with agents.</p>
      </div>
      <Seg label="Show" value={tab} onChange={setTab} options={[['up', `Upcoming (${up.length})`], ['past', `Past & cancelled (${past.length})`]]} />
      {!list.length ? (
        <div className="empty">
          <Icon n="calendar" s={36} />
          <h3>{tab === 'up' ? 'No upcoming visits' : 'Nothing here yet'}</h3>
          <p className="muted">Open any home with a 3D tour and choose <b>Meet the agent</b> to walk through it together — no travel needed.</p>
          <button type="button" className="btn primary" onClick={() => go('search')}>Find a home</button>
        </div>
      ) : (
        <ul className="mt-list">
          {list.map(m => {
            const p = byId(m.listingId); const a = personById(m.agentId); if (!p) return null;
            const d = new Date(m.start); const win = joinWindow(m); const [sl, sc] = STATUS_LABEL[m.status];
            const live = m.kind === 'live_3d', active = m.status === 'confirmed' || m.status === 'requested';
            return (
              <li key={m.id} className={cx('mt-card', !active && 'off')}>
                <button type="button" className="mt-ph" onClick={() => go('listing-' + p.id)} aria-label={'Open ' + p.title}><Img src={photoOf(p, 0, 400)} alt="" /></button>
                <div className="mt-when"><small>{d.toLocaleDateString('en-GB', { weekday: 'short', month: 'short' })}</small><b>{d.getDate()}</b><small>{d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</small></div>
                <div className="mt-body">
                  <span className={cx('mt-kind', m.kind)}><Icon n={live ? 'tour' : m.kind === 'video' ? 'video' : 'walk'} s={14} />{MEETING_KINDS[m.kind].label} · {MEETING_KINDS[m.kind].minutes} min</span>
                  <button type="button" className="link-plain" onClick={() => go('listing-' + p.id)}><b>{p.title}</b></button>
                  <small className="muted">with {a ? a.name : 'the advertiser'}{m.kind === 'in_person' ? ` · ${p.hood}, ${p.city}` : ''}{m.guests && m.guests.length ? ` · + ${m.guests.join(', ')}` : ''}</small>
                  <span className={cx('pill', sc)}>{sl}</span>
                </div>
                {active && (
                  <div className="mt-act">
                    {live && (win === 'open'
                      ? <button type="button" className="btn primary sm" onClick={() => go(`tour-${p.id}?live=${m.id}`)}><Icon n="tour" s={16} />Join live visit</button>
                      : <button type="button" className="btn primary sm" onClick={() => go(`tour-${p.id}?live=${m.id}`)} title="In the prototype you can start any live visit now"><Icon n="tour" s={16} />Start now (demo)</button>)}
                    {m.kind === 'video' && <button type="button" className="btn primary sm" onClick={() => toast('Video calls connect through LiveKit once the backend is live (phase 3).')}><Icon n="video" s={16} />Join call</button>}
                    <button type="button" className="btn ghost sm" onClick={() => setMove(m)}>Reschedule</button>
                    <button type="button" className="btn ghost sm" onClick={() => download(m)}><Icon n="calendar" s={16} />Add to calendar</button>
                    <button type="button" className="link sm danger" onClick={() => setAsk(m)}>Cancel</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {ask && <Confirm title="Cancel this visit?" body={`${MEETING_KINDS[ask.kind].label} on ${new Date(ask.start).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}. The agent will be told.`} ok="Cancel visit" danger onOk={() => { cancelMeeting(ask.id); setAsk(null); }} onClose={() => setAsk(null)} />}
      {move && byId(move.listingId) && <BookMeeting listing={byId(move.listingId)} existing={move} onClose={() => setMove(null)} />}
    </main>
  );
}
