'use client';
import type { AppToEngine, TourEngine, TourMode } from '@atrium/tour-protocol';
import { createTourEngine } from '../../engine';
import { SimulatedGuide, type Caption, type LiveVisitChannel } from '../../engine/presence/guide';
import type { Plan } from '../../engine/presence/route';
import { personOf } from '../../domain/listing';
import type { AnyProps } from '../../ui/types';
import { useApp } from '../../app-shell/context';
import { NotFound } from '../../app-shell/pages';
import { cx } from '../../domain/format';
import { byId } from '../../domain/listing';
import { ATRIUM_TOUR } from '../../engine/web/viewer';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../ui/icons';

/* ---------- 3D walkthrough ---------- */
export const SHORT: Record<string, any> = { 'Entrance hall': 'Entry', 'Main bedroom': 'Bedroom', 'Main suite': 'Suite', 'Main bathroom': 'Bath', 'Bathroom': 'Bath', 'Kitchen & dining': 'Kitchen', 'Gallery hall': 'Gallery', 'Pool terrace': 'Terrace', 'Guest bedroom': 'Guest', 'Living room': 'Living' };
export const roomDims = r => { const w = r.x1 - r.x0, d = r.z1 - r.z0; return { w, d, area: Math.round(w * d) }; };
export function FloorPlan({ layout, room, onPick, poseRef, seen }: AnyProps) {
  const xs = layout.rooms.flatMap(r => [r.x0, r.x1]), zs = layout.rooms.flatMap(r => [r.z0, r.z1]);
  const x0 = Math.min(...xs) - .6, z0 = Math.min(...zs) - .6, w = Math.max(...xs) - x0 + .6, h = Math.max(...zs) - z0 + .6;
  return (<svg className="plan" viewBox={`${x0} ${z0} ${w} ${h}`} role="group" aria-label="Floor plan — select a room to walk there">
    {layout.rooms.map((r, i) => (<g key={r.id} className={cx('p-room', r.id === room && 'on', r.outdoor && 'out', seen.has(r.id) && 'seen')} onClick={() => onPick(r.id)} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick(r.id))} role="button" tabIndex={0} aria-label={`${r.name}, ${roomDims(r).area} square metres${r.id === room ? ', you are here' : ''}`}>
      <title>{r.name} · {roomDims(r).w.toFixed(1)} × {roomDims(r).d.toFixed(1)} m</title>
      <rect x={r.x0} y={r.z0} width={r.x1 - r.x0} height={r.z1 - r.z0} /><text x={(r.x0 + r.x1) / 2} y={(r.z0 + r.z1) / 2} text-anchor="middle">{SHORT[r.name] || r.name}</text><text className="p-num" x={(r.x0 + r.x1) / 2} y={(r.z0 + r.z1) / 2 + .6} text-anchor="middle">{roomDims(r).area} m²</text></g>))}
    {layout.doors.map((d, k) => d.axis === 'z' ? (<line key={k} className="p-door" x1={d.from} x2={d.to} y1={d.c} y2={d.c} />) : (<line key={k} className="p-door" y1={d.from} y2={d.to} x1={d.c} x2={d.c} />))}
    <path ref={el => { poseRef.current.cone = el; }} className="p-cone" d="" />
    <circle ref={el => { poseRef.current.agent = el; }} className="p-agent" r=".42" cx="-99" cy="-99" />
    <circle ref={el => { poseRef.current.dot = el; }} className="p-dot" r=".32" cx="0" cy="0" />
  </svg>);
}
export function WalkPad({ call, mode, disabled }: AnyProps) {
  const hold = (down, up) => ({ onPointerDown: e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); down(); }, onPointerUp: up, onPointerCancel: up, onPointerLeave: e => e.buttons && up() });
  const photo = mode === 'photo';
  const mv = (f, sd) => hold(() => call('setMove', f, sd), () => !photo && call('setMove', 0, 0));
  const tn = t => hold(() => call('setTurn', t), () => call('setTurn', 0));
  return (<div className={cx('walkpad', disabled && 'off')} role="group" aria-label="Walk controls">
    <span></span><button type="button" aria-label={photo ? 'Go forward to the next room' : 'Walk forward'} {...mv(1, 0)}><Icon n="chevU" s={22} w={2.4} /></button><span></span>
    <button type="button" aria-label="Turn left" {...tn(1)}><Icon n="chevL" s={22} w={2.4} /></button><button type="button" aria-label={photo ? 'Go back' : 'Walk backward'} {...mv(-1, 0)}><Icon n="chevD" s={22} w={2.4} /></button><button type="button" aria-label="Turn right" {...tn(-1)}><Icon n="chevR" s={22} w={2.4} /></button>
  </div>);
}
export function Joystick({ call }: AnyProps) {
  const [k, setK] = useState<any>(null); const base = useRef<any>(null);
  const move = e => { const r = base.current.getBoundingClientRect(), cxp = r.left + r.width / 2, cyp = r.top + r.height / 2, R = r.width / 2; let dx = (e.clientX - cxp) / R, dy = (e.clientY - cyp) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } setK([dx, dy]); call('setMove', Math.abs(dy) > .18 ? -dy : 0, Math.abs(dx) > .25 ? dx * .8 : 0); };
  const end = () => { setK(null); call('setMove', 0, 0); };
  return (<div className="joystick" ref={base} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={e => k && move(e)} onPointerUp={end} onPointerCancel={end} role="application" aria-label="Walk joystick: drag to move"><i style={k ? { transform: `translate(${k[0] * 34}px, ${k[1] * 34}px)` } : null}></i><span>Move</span></div>);
}
export function TourHelp({ onClose }: AnyProps) {
  const rows = [['Walk', 'W / ↑ forward · S / ↓ back · A / D step sideways · ← → or Q / E turn · or hold the on-screen arrows · on phones use the Move joystick'], ['Tap to walk', 'Tap any spot on the floor to walk there, or a floor arrow to go through a door'], ['Modes', '360° Photos: real photographed rooms · 3D Walk: walk through a 3D model · Dollhouse: see the whole home from above'], ['Look around', 'Drag with mouse or finger · arrow keys'], ['Zoom', 'Scroll, pinch, or + / − keys and buttons'], ['Move to a room', 'Tap a floor ring or room label, the room bar, or the floor plan · keys 1–9'], ['Auto tour', 'Plays through every room; any drag pauses it'], ['Full screen', 'Full-screen button or F key · Esc to exit']];
  return (<div className="tour-help" role="dialog" aria-modal="true" aria-label="How to use the walkthrough"><div className="th-h"><b>How to explore</b><button type="button" className="tbtn sq" aria-label="Close help" onClick={onClose}><Icon n="x" s={18} /></button></div>
    <dl>{rows.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}</dl>
    <p className="th-note"><Icon n="info" s={14} />The 360° photos are free-licence sample panoramas (Poly Haven, CC0) and the 3D model is generated from a standard floor plan. Neither is a capture of this property — confirm details during a visit.</p></div>);
}
interface TourViewProps { id: string; live?: string | null }
const MODE_TO_ENGINE: Record<string, TourMode> = { photo: 'photos', '3d': 'walk', doll: 'dollhouse' };

export function TourView({ id, live }: TourViewProps) {
  const { go, toast, meetings } = useApp(); const p = byId(id);
  const host = useRef<any>(null), wrap = useRef<any>(null), engineRef = useRef<TourEngine | null>(null), pose = useRef<any>({});
  const meeting = live ? meetings.find(m => m.id === live) : null;
  const agent = p ? personOf(p) : null;
  const hasPhotos = !!(p && p.panos && Object.keys(p.panos).length);
  const [mode, setMode] = useState(hasPhotos && !live ? 'photo' : '3d'); // photo | 3d | doll
  const engine = mode === 'photo' ? 'pano' : '3d';
  const [room, setRoom] = useState<any>(null), [auto, setAuto] = useState(false), [fs, setFs] = useState(false), [hint, setHint] = useState(true), [failed, setFailed] = useState(false), [walking, setWalking] = useState<any>(null), [plan, setPlan] = useState<any>(() => window.innerWidth > 640), [zoom, setZoom] = useState(72), [ready, setReady] = useState(false), [help, setHelp] = useState(false), [seen, setSeen] = useState<any>(() => new Set()), [attempt, setAttempt] = useState(0), [loadingRoom, setLoadingRoom] = useState<any>(null);
  const modeRef = useRef(mode); modeRef.current = mode;
  const touch = useMemo(() => window.matchMedia && matchMedia('(pointer: coarse)').matches, []);
  const send = (m: AppToEngine) => engineRef.current?.send(m);
  useEffect(() => { // start the tour engine (web or Unity) and listen to it through the protocol
    if (!p || !p.tour) return;
    const eng = createTourEngine(p);
    if (!eng) { setFailed(true); return; }
    setReady(false); setFailed(false); setWalking(null);
    engineRef.current = eng; eng.mount(host.current);
    let readyT: any = 0;
    const off = eng.on(msg => {
      switch (msg.type) {
        case 'ready': setReady(true); clearTimeout(readyT); break;
        case 'roomChanged': setRoom(msg.room); setWalking(null); setSeen(s => new Set([...s, msg.room])); break;
        case 'walking': { const r = msg.toRoom && ATRIUM_TOUR.LAYOUTS[p.layout]?.rooms.find(x => x.id === msg.toRoom); setWalking(r ? r.name : null); break; }
        case 'loading': setLoadingRoom(msg.room); break;
        case 'cameraChanged':
          if (msg.auto !== undefined) setAuto(msg.auto);
          if (msg.fov !== undefined) setZoom(msg.fov);
          if (msg.dollhouse === false && modeRef.current === 'doll') setMode('3d');
          break;
        case 'interacted': setHint(false); break;
        case 'pose': {
          const { x, z, yaw } = msg.pose; const P = pose.current; liveRef.current?.publishPose(msg.pose, msg.room); if (!P.dot) break;
          P.dot.setAttribute('cx', x.toFixed(2)); P.dot.setAttribute('cy', z.toFixed(2));
          const R = 2.4, a = .62, f = (t: number) => [x - Math.sin(yaw + t) * R, z - Math.cos(yaw + t) * R]; const [l, r] = [f(a), f(-a)];
          P.cone && P.cone.setAttribute('d', `M${x.toFixed(2)} ${z.toFixed(2)} L${l[0].toFixed(2)} ${l[1].toFixed(2)} A${R} ${R} 0 0 1 ${r[0].toFixed(2)} ${r[1].toFixed(2)}Z`);
          break;
        }
        case 'error':
          if (msg.recoverable) { toast(msg.message); setMode('3d'); } else { console.error('[tour]', msg.message); setFailed(true); }
          break;
      }
    });
    const startT = setTimeout(() => { eng.send({ type: 'load', listingId: p.id, mode: MODE_TO_ENGINE[modeRef.current], startRoom: room }); setTimeout(() => eng.send({ type: 'focus' }), 100); }, 60);
    readyT = setTimeout(() => { if (!engineRef.current) setFailed(true); }, 20000);
    return () => { clearTimeout(startT); clearTimeout(readyT); off(); eng.dispose(); engineRef.current = null; setLoadingRoom(null); };
  }, [id, attempt]);
  const lastMode = useRef(mode);
  useEffect(() => { // mode changes go to the engine; switching to or from 360° photos rebuilds the scene
    if (lastMode.current === mode) return;
    const rebuild = (lastMode.current === 'photo') !== (mode === 'photo');
    lastMode.current = mode;
    if (rebuild) setReady(false);
    send({ type: 'setMode', mode: MODE_TO_ENGINE[mode] });
  }, [mode]);

  /* ---------- live guided visit (simulated agent; Realtime + LiveKit in phase 3) ---------- */
  const liveRef = useRef<LiveVisitChannel | null>(null);
  const [captions, setCaptions] = useState<Caption[]>([]), [follow, setFollow] = useState(true), [mic, setMic] = useState(true), [agentRoom, setAgentRoom] = useState<string | null>(null), [startedAt] = useState(() => Date.now()), [, tick] = useState(0);
  const followRef = useRef(follow); followRef.current = follow;
  const roomRef = useRef(room); roomRef.current = room;
  useEffect(() => {
    if (!live || !ready || !p || !agent || mode === 'photo') return;
    const L = ATRIUM_TOUR.LAYOUTS[p.layout] || ATRIUM_TOUR.LAYOUTS.apartment;
    const ch: LiveVisitChannel = new SimulatedGuide(p, L as unknown as Plan, { id: agent.id, name: agent.name });
    liveRef.current = ch;
    let lastRoom: string | null = null;
    const offP = ch.onPresence(m => {
      send(m);
      if (m.type !== 'presence') return;
      const P = pose.current; if (P.agent) { P.agent.setAttribute('cx', m.pose.x.toFixed(2)); P.agent.setAttribute('cy', m.pose.z.toFixed(2)); }
      if (m.room && m.room !== lastRoom) {
        lastRoom = m.room; setAgentRoom(m.room);
        if (followRef.current && m.room !== roomRef.current) send({ type: 'goToRoom', room: m.room });
      }
    });
    const offC = ch.onCaption(c => setCaptions(cs => [...cs.slice(-2), c]));
    ch.start();
    const t = setInterval(() => tick(x => x + 1), 1000);
    return () => { offP(); offC(); ch.leave(); liveRef.current = null; clearInterval(t); };
  }, [live, ready, mode === 'photo']);
  const leaveLive = () => { liveRef.current?.leave(); go('visits'); };
  const elapsed = Math.floor((Date.now() - startedAt) / 1000);
  useEffect(() => {
    const t = setTimeout(() => setHint(false), 7000);
    const onFs = () => setFs(!!document.fullscreenElement);
    const key = e => { if (e.target.tagName === 'INPUT') return; if (e.key === 'f' || e.key === 'F') toggleFs(); if (e.key === '?' || e.key === 'h') setHelp(h => !h); if (e.key === 'Escape') setHelp(false); };
    document.addEventListener('fullscreenchange', onFs); window.addEventListener('keydown', key);
    return () => { clearTimeout(t); document.removeEventListener('fullscreenchange', onFs); window.removeEventListener('keydown', key); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); };
  }, [id]);
  if (!p) return (<NotFound />);
  if (!p.tour) return (<main className="page"><div className="empty"><Icon n="tour" s={36} /><h3>This listing doesn’t have a virtual tour</h3><button type="button" className="btn primary" onClick={() => go('listing-' + p.id)}>Back to listing</button></div></main>);
  const layout = ATRIUM_TOUR.LAYOUTS[p.layout];
  const tourRooms = mode === 'photo' ? layout.rooms.filter(r => p.panos[r.id]) : layout.rooms;
  const cur = layout.rooms.find(r => r.id === room), idx = tourRooms.findIndex(r => r.id === room);
  async function toggleFs() { const el = wrap.current; try { if (document.fullscreenElement) await document.exitFullscreen(); else if (el && el.requestFullscreen) await el.requestFullscreen(); else throw 0; } catch (e) { setFs(f => !f); toast('Full screen isn’t available here — using the expanded view'); } }
  const exit = () => go('listing-' + p.id);
  // Controls speak the tour protocol; the engine (web or Unity) does the rest.
  const call = (fn: string, ...a: any[]) => {
    switch (fn) {
      case 'goTo': if (live && follow && a[0] !== agentRoom) setFollow(false); return send({ type: 'goToRoom', room: a[0] });
      case 'setMove': if (live && follow && (a[0] || a[1])) setFollow(false); return send({ type: 'input', move: clamp(a[0]), strafe: clamp(a[1] || 0) });
      case 'setTurn': return send({ type: 'input', turn: clamp(a[0]) });
      case 'zoomBy': return send({ type: 'camera', zoomBy: a[0] });
      case 'setAuto': return send({ type: 'camera', auto: a[0] });
      case 'resetView': return send({ type: 'camera', reset: true });
    }
  };
  const dims = cur && roomDims(cur);
  const modes = [hasPhotos && !live && ['photo', 'image', '360° Photos'], ['3d', 'tour', '3D Walk'], ['doll', 'layers', 'Dollhouse']].filter(Boolean);
  return (<main className={cx('tourview', fs && 'tour-fs')} ref={wrap}>
    <div className="tour-stage" ref={host} key={attempt}></div>
    {!ready && !failed && (<div className="tour-loading" role="status"><span className="spin lg"></span><b>{engine === 'pano' ? 'Loading 360° photos…' : 'Building the 3D interior…'}</b><span>{p.title}</span></div>)}
    {loadingRoom && ready && (<div className="walking" role="status">Loading {loadingRoom}…</div>)}
    {failed && (<div className="tour-fail"><Icon n="tour" s={36} /><h3>The virtual tour couldn’t start</h3><p>Your browser or device couldn’t start the viewer (it needs WebGL). The listing photos are still available.</p><div className="modal-f" style={{ justifyContent: 'center' }}><button type="button" className="btn ghost" onClick={() => setAttempt(a => a + 1)}>Try again</button><button type="button" className="btn primary" onClick={exit}>Back to listing</button></div></div>)}
    <header className="tour-top">
      <button type="button" className="tbtn" onClick={exit}><Icon n="arrowL" s={18} /><span className="hide-sm">Back to listing</span></button>
      <div className="tour-title"><b>{mode === 'doll' ? 'Dollhouse view' : cur ? cur.name : 'Loading…'}</b><small>{mode === 'doll' ? (<span>Drag to orbit · scroll to zoom · click a room to step inside</span>) : cur && (<span>{dims.w.toFixed(1)} × {dims.d.toFixed(1)} m · {dims.area} m² · room {idx + 1} of {tourRooms.length}</span>)}<span className="sim"> · {mode === 'photo' ? 'Sample 360° photos' : 'Simulated model'}</span></small></div>
      <div className="tour-actions">
        <button type="button" className={cx('tbtn', auto && 'on')} onClick={() => call('setAuto', !auto)} aria-pressed={auto} disabled={!ready || mode === 'doll'}><Icon n={auto ? 'pause' : 'play'} s={17} /><span className="hide-sm">{auto ? 'Pause' : 'Auto tour'}</span></button>
        <button type="button" className={cx('tbtn sq', help && 'on')} onClick={() => setHelp(!help)} aria-label="How to explore" aria-pressed={help}><Icon n="help" s={18} /></button>
        <button type="button" className="tbtn sq" onClick={toggleFs} aria-label={fs ? 'Exit full screen' : 'Full screen'}><Icon n={fs ? 'fsx' : 'fs'} s={18} /></button>
        <button type="button" className="tbtn sq" onClick={exit} aria-label="Close tour"><Icon n="x" s={18} /></button>
      </div>
    </header>
    <div className="tour-modes" role="radiogroup" aria-label="Tour mode">{modes.map(([k, ic, l]) => (<button type="button" key={k} role="radio" aria-checked={mode === k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)}><Icon n={ic} s={16} />{l}</button>))}</div>
    <div className="tour-progress" aria-hidden="true"><i style={{ width: Math.min(1, seen.size / tourRooms.length) * 100 + '%' }}></i></div>
    {walking && mode !== 'photo' && (<div className="walking" role="status">Walking to {walking}…</div>)}
    {hint && ready && !failed && !help && mode !== 'doll' && (<button type="button" className="tour-hint" onClick={() => setHint(false)}><span className="drag-ic"></span><span><b>{mode === 'photo' ? 'Drag to look around' : 'Walk with the arrows or W A S D'}</b><span>{mode === 'photo' ? 'Tap the circles on the floor or ▲ to move to the next room' : touch ? 'Use the Move joystick, tap the floor to walk there, drag to look' : 'Drag to look · tap the floor to walk there · floor arrows lead through doors'}</span></span></button>)}
    {help && (<TourHelp onClose={() => setHelp(false)} />)}
    {mode === 'photo' && ready && (<p className="pano-credit">360° photography: Poly Haven (CC0). Illustrative rooms, not this property.</p>)}
    {live && (
      <section className="live-panel" aria-label="Live guided visit">
        <div className="lp-h"><span className="lp-dot" aria-hidden="true"></span><b>Live visit with {agent ? agent.name : 'the agent'}</b><span className="lp-t">{String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}</span></div>
        {!meeting && <p className="lp-note">Demo visit — book one from the listing to add it to your Visits.</p>}
        <ul className="lp-caps" aria-live="polite" ref={el => { if (el) el.scrollTop = el.scrollHeight; }}>{captions.map(c => (<li key={c.at}><b>{c.from.split(' ')[0]}</b>{c.text}</li>))}{!captions.length && <li className="muted">{agent ? agent.name.split(' ')[0] : 'The agent'} is joining…</li>}</ul>
        <div className="lp-ask">{['Generator & electricity?', 'Is the price negotiable?', 'Parking?', 'Building fees?'].map(q => (<button type="button" key={q} className="chip sm" onClick={() => { liveRef.current?.ask(q); setCaptions(cs => [...cs.slice(-2), { from: 'You', text: q, at: Date.now() }]); }}>{q}</button>))}</div>
        <div className="lp-act">
          <button type="button" className={cx('tbtn', follow && 'on')} aria-pressed={follow} onClick={() => { const on = !follow; setFollow(on); if (on && agentRoom && agentRoom !== room) send({ type: 'goToRoom', room: agentRoom }); }}><Icon n="follow" s={16} />{follow ? 'Following' : 'Follow agent'}</button>
          <button type="button" className={cx('tbtn sq', !mic && 'on')} aria-pressed={!mic} aria-label={mic ? 'Mute microphone' : 'Unmute microphone'} title="Voice connects through LiveKit in phase 3" onClick={() => setMic(!mic)}><Icon n={mic ? 'mic' : 'micOff'} s={16} /></button>
          <button type="button" className="tbtn danger" onClick={leaveLive}>Leave</button>
        </div>
      </section>
    )}
    <div className="tour-side">
      <button type="button" className="tbtn sq" aria-label="Zoom in" onClick={() => call('zoomBy', -8)} disabled={mode === 'doll'}><Icon n="plus" s={18} /></button>
      <span className="zoomv" aria-live="polite">{Math.round(72 / zoom * 100)}%</span>
      <button type="button" className="tbtn sq" aria-label="Zoom out" onClick={() => call('zoomBy', 8)} disabled={mode === 'doll'}><Icon n="minus" s={18} /></button>
      <button type="button" className="tbtn sq" aria-label="Reset view" onClick={() => call('resetView')} disabled={mode === 'doll'}><Icon n="compass" s={18} /></button>
    </div>
    {mode !== 'doll' && ready && (<WalkPad call={call} mode={mode} />)}
    {mode === '3d' && ready && touch && (<Joystick call={call} />)}
    <div className={cx('tour-plan', !plan && 'min')}>
      <button type="button" className="plan-h" onClick={() => setPlan(!plan)} aria-expanded={plan}><Icon n="plan" s={16} />Floor plan<span className="plan-seen">{[...seen].filter(r => tourRooms.some(x => x.id === r)).length}/{tourRooms.length} seen</span><Icon n="chevD" s={16} className={plan ? '' : 'flip'} /></button>
      {plan && (<FloorPlan layout={layout} room={room} poseRef={pose} seen={seen} onPick={r => { if (mode === 'photo' && !p.panos[r]) { toast('No 360° photo for this room — try 3D Walk'); return; } if (mode === 'doll') setMode('3d'); call('goTo', r); }} />)}
    </div>
    <nav className="tour-rooms" aria-label="Rooms">{tourRooms.map((r, i) => (<button type="button" key={r.id} className={cx(r.id === room && mode !== 'doll' && 'on', seen.has(r.id) && 'seen')} aria-current={r.id === room} onClick={() => { if (mode === 'doll') setMode('3d'); call('goTo', r.id); }} disabled={!ready}><span className="rn">{i + 1}</span>{r.name}</button>))}</nav>
  </main>);
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v || 0));
