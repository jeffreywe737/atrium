'use client';
import type { AnyProps } from '../../ui/types';
import { useApp } from '../../app-shell/context';
import { NotFound } from '../../app-shell/pages';
import { ORIGINS, PROPS, TREND } from '../../data/seed';
import { store } from '../../data/store';
import { originOf } from '../../domain/filters';
import { ago, cx, dayDate, fmtDate, fmtKm, fmtMoney, fmtShort, fmtUSD, haversine, plural, priceText, usd } from '../../domain/format';
import { STATUS, VERIFY, areaStats, byId, duplicatesOf, freshness, personOf, photoOf, priceDrop, quality } from '../../domain/listing';
import { ART } from '../../engine/art';
import { ATRIUM_TOUR } from '../../engine/web/viewer';
import { ContactModal, ReportModal, ShareModal, WhatsAppModal } from './actions';
import { CompareToggle, FavButton, Fresh, PropertyCard, StatusPill, priceLabel } from './components';
import { BookMeeting } from '../meetings/BookMeeting';
import { MapView } from '../search/MapView';
import { roomDims } from '../tour/TourView';
import { useEffect, useRef, useState } from 'react';
import { AMEN_ICON, Icon, NEAR_IC } from '../../ui/icons';
import { Avatar, Carousel, Img, Seg, SimNote } from '../../ui/primitives';

/* Atrium — views: listing details & transparency, contact / WhatsApp / visits / report, 3D tour UI,
   messages and the trust explainer. */

/* ---------- gallery + lightbox ---------- */
export function Gallery({ images, pending, onOpen, generated, illustrative }: AnyProps) {
  const ref = useRef<any>(null); const [i, setI] = useState(0);
  const total = images.length + pending;
  const to = k => { const el = ref.current; if (!el) return; const n = Math.max(0, Math.min(total - 1, k)); el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' }); };
  return (<div className="gallery">
    <div className="g-main">
      <div className="g-track" ref={ref} tabIndex={0} aria-label="Photo gallery, use arrow keys" onScroll={e => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} onKeyDown={e => { if (e.key === 'ArrowRight') to(i + 1); if (e.key === 'ArrowLeft') to(i - 1); if (e.key === 'Enter') onOpen(Math.min(i, images.length - 1)); }}>
        {images.map((im, k) => (<figure className="g-slide" key={k} onClick={() => onOpen(k)}><Img src={im.src} alt={im.label} eager={k < 2} /><figcaption>{im.label}</figcaption></figure>))}
        {Array.from({ length: pending }, (_, k) => (<figure className="g-slide" key={'p' + k}><div className="shimmer"><span>Rendering interior…</span></div></figure>))}
      </div>
      <button type="button" className="g-arrow l" aria-label="Previous photo" onClick={() => to(i - 1)} disabled={i === 0}><Icon n="chevL" /></button>
      <button type="button" className="g-arrow r" aria-label="Next photo" onClick={() => to(i + 1)} disabled={i >= total - 1}><Icon n="chevR" /></button>
      <span className="g-count">{i + 1} / {total}</span>
      {generated && (<span className="g-gen" title="Sample listings use computer-generated imagery">Generated imagery</span>)}{illustrative && (<span className="g-gen" title="Free-licence photos from Unsplash used to illustrate this sample listing">Illustrative photos · not this property</span>)}
      <button type="button" className="g-expand" onClick={() => onOpen(Math.min(i, images.length - 1))}><Icon n="fs" s={16} />Full screen</button>
    </div>
    <div className="g-thumbs">{images.map((im, k) => (<button type="button" key={k} className={k === i ? 'on' : ''} aria-label={'Show ' + im.label} onClick={() => to(k)}><Img src={im.thumb || im.src} alt="" /></button>))}{Array.from({ length: pending }, (_, k) => (<span className="shimmer t" key={'t' + k}></span>))}</div>
  </div>);
}
export function Lightbox({ images, start, onClose }: AnyProps) {
  const ref = useRef<any>(null); const [i, setI] = useState(start);
  const to = k => { const el = ref.current; if (!el) return; const n = Math.max(0, Math.min(images.length - 1, k)); el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' }); };
  const iRef = useRef(i); iRef.current = i;
  useEffect(() => { const el = ref.current; el.scrollTo({ left: start * el.clientWidth }); el.focus(); document.body.classList.add('modal-open');
    const k = e => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') to(iRef.current + 1); if (e.key === 'ArrowLeft') to(iRef.current - 1); }; window.addEventListener('keydown', k); return () => { window.removeEventListener('keydown', k); document.body.classList.remove('modal-open'); }; }, []);
  return (<div className="lightbox" role="dialog" aria-modal="true" aria-label="Photos">
    <header><span>{images[i] && images[i].label} · {i + 1} / {images.length}</span><button type="button" className="icon-btn" aria-label="Close photos" onClick={onClose}><Icon n="x" /></button></header>
    <div className="lb-track" ref={ref} tabIndex={0} onScroll={e => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>{images.map((im, k) => (<div className="lb-slide" key={k}><img src={im.src} alt={im.label} /></div>))}</div>
    <div className="lb-thumbs">{images.map((im, k) => (<button type="button" key={k} className={k === i ? 'on' : ''} aria-label={'Show ' + im.label} onClick={() => to(k)}><img src={im.thumb || im.src} alt="" /></button>))}</div>
    <button type="button" className="g-arrow l" aria-label="Previous photo" onClick={() => to(i - 1)} disabled={i === 0}><Icon n="chevL" /></button><button type="button" className="g-arrow r" aria-label="Next photo" onClick={() => to(i + 1)} disabled={i >= images.length - 1}><Icon n="chevR" /></button>
  </div>);
}
/* ---------- agent-grade listing sections (Lebanon) ---------- */
export function LebanonFacts({ p }: AnyProps) {
  const rows = [
    p.deal === 'buy' ? ['Payment terms', p.payment || 'Ask the advertiser'] : ['Rent terms', p.rentTerms ? `${p.rentTerms.advance} months in advance + ${p.rentTerms.deposit} month deposit · minimum ${p.rentTerms.minLease} months` : 'Ask the advertiser'],
    ['Price', p.negotiable ? 'Negotiable' : 'Fixed'],
    ['Completion', p.completion === 'under-construction' ? `Under construction · delivery ${p.delivery}` : 'Ready to move in'],
    ['Title deed', p.titleDeed],
    p.type !== 'Land' && ['Electricity', `EDL ~${p.edlHours} h/day${p.genAmps ? ` + 24/7 generator (${p.genAmps} A, ~$${p.genCost}/month)` : ' · no generator subscription'}`],
    p.water && ['Water', p.water], p.heating && ['Heating & cooling', p.heating],
    p.buildingFees > 0 && ['Building fees', `~$${p.buildingFees}/month (concierge, elevator, common areas)`],
    p.floors && p.type !== 'Villa' && p.type !== 'House' && ['Building', `${p.floors} floors${p.aptPerFloor ? ` · ${p.aptPerFloor} apartment${p.aptPerFloor > 1 ? 's' : ''} per floor` : ''}`],
    ['View', p.view], ['Orientation', p.orientation],
  ].filter(Boolean);
  return (<section><h2>Key facts for Lebanon</h2><dl className="facts lb-facts">{rows.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}</dl><p className="tiny muted">As declared by the advertiser. Electricity hours and generator costs are typical estimates for the area. Sample data.</p></section>);
}
export function CostCalculator({ p }: AnyProps) {
  const a = personOf(p); const P = usd(p);
  const [law, setLaw] = useState(1.5), [agency, setAgency] = useState(a && a.kind === 'agent' ? 2 : 0), [adv, setAdv] = useState(p.rentTerms ? p.rentTerms.advance : 3), [fee, setFee] = useState(a && a.kind === 'agent' ? 50 : 0);
  if (p.deal === 'rent') {
    const total = p.price * adv + p.price * (p.rentTerms ? p.rentTerms.deposit : 1) + p.price * fee / 100;
    return (<section><h2>Move-in cost</h2><div className="calc"><div className="calc-out"><small>Due before moving in</small><b>{fmtUSD(total)}</b><small className="muted">then {fmtUSD(p.price + (p.buildingFees || 0) + (p.genCost || 0))}/month incl. building fees & generator</small></div>
      <div className="calc-rows"><div><span>Rent paid in advance</span><select value={adv} onChange={e => setAdv(+e.currentTarget.value)} aria-label="Months in advance">{[1, 3, 6, 12].map(m => (<option key={m} value={m}>{m} month{m > 1 ? 's' : ''}</option>))}</select><b>{fmtUSD(p.price * adv)}</b></div>
        <div><span>Security deposit</span><span></span><b>{fmtUSD(p.price * (p.rentTerms ? p.rentTerms.deposit : 1))}</b></div>
        <div><span>Agency fee</span><select value={fee} onChange={e => setFee(+e.currentTarget.value)} aria-label="Agency fee">{[0, 50, 100].map(v => (<option key={v} value={v}>{v ? v + '% of a month' : 'None'}</option>))}</select><b>{fmtUSD(p.price * fee / 100)}</b></div></div></div>
      <p className="tiny muted">Illustrative. Terms are agreed with the landlord; some landlords ask for a Lebanese guarantor.</p></section>);
  }
  const items: any[] = [['Registration (transfer) fee', 5, null], ['Stamp duty', .3, null], ['Bar association fee', .1, null], ['Lawyer & notary', law, setLaw, [1, 1.5, 2, 3]], ['Agency commission', agency, setAgency, [0, 1, 2, 3]]];
  const extra = items.reduce((s, [, r]) => s + P * r / 100, 0);
  return (<section><h2>Total buying cost</h2><div className="calc"><div className="calc-out"><small>Price + purchase costs</small><b>{fmtUSD(P + extra)}</b><small className="muted">{fmtUSD(extra)} in fees and taxes on top of {fmtUSD(P)}</small>{(p.buildingFees || p.genCost) ? (<small className="muted">Running costs ~{fmtUSD((p.buildingFees || 0) + (p.genCost || 0))}/month (building fees + generator)</small>) : null}</div>
    <div className="calc-rows">{items.map(([l, r, set, opts]) => (<div key={l}><span>{l}</span>{set ? (<select value={r} onChange={e => set(+e.currentTarget.value)} aria-label={l}>{opts.map(v => (<option key={v} value={v}>{v}%</option>))}</select>) : (<span className="muted">{r}%</span>)}<b>{fmtUSD(P * r / 100)}</b></div>))}</div></div>
    <p className="tiny muted">Indicative rates paid by the buyer in Lebanon; confirm with your lawyer. Most purchases today are paid in cash or by bank transfer, as housing loans are limited. Not legal or financial advice.</p></section>);
}
export function PriceTrend({ p }: AnyProps) {
   const series = TREND[p.district]; const [yrs, setYrs] = useState(5);
  if (!series || p.type === 'Land' || p.deal !== 'buy' || !p.size) return null;
  const pts = series.slice(-(yrs * 4 + 1)), mine = usd(p) / p.size, lo = Math.min(...pts, mine) * .92, hi = Math.max(...pts, mine) * 1.05;
  const W = 600, H = 180, x = i => 8 + i / (pts.length - 1) * (W - 16), y = v => H - 22 - (v - lo) / (hi - lo) * (H - 40);
  const chg = Math.round((pts[pts.length - 1] / pts[0] - 1) * 100), yNow = new Date().getFullYear();
  return (<section><div className="sec-h"><div><h2>Price trend in {p.district}</h2><p className="muted">Average asking price per m² for apartments and houses · {chg >= 0 ? '+' : ''}{chg}% over {yrs} year{yrs > 1 ? 's' : ''}</p></div><Seg small label="Period" value={yrs} onChange={setYrs} options={[[1, '1Y'], [2, '2Y'], [5, '5Y']]} /></div>
    <div className="trend"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Price trend chart for ${p.district}`}>
      <defs><linearGradient id="tg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--brand)" stop-opacity=".22" /><stop offset="1" stop-color="var(--brand)" stop-opacity="0" /></linearGradient></defs>
      <path d={'M' + pts.map((v, i) => `${x(i)} ${y(v)}`).join(' L') + ` L${x(pts.length - 1)} ${H - 22} L${x(0)} ${H - 22}Z`} fill="url(#tg)" />
      <path d={'M' + pts.map((v, i) => `${x(i)} ${y(v)}`).join(' L')} fill="none" stroke="var(--brand)" stroke-width="2.5" stroke-linejoin="round" />
      <line x1="8" x2={W - 8} y1={y(mine)} y2={y(mine)} stroke="var(--ink)" stroke-dasharray="5 5" stroke-width="1.2" /><text x={W - 10} y={y(mine) - 6} text-anchor="end" font-size={12} fill="var(--ink)">This listing {fmtUSD(mine)}/m²</text>
      <text x="8" y={H - 4} font-size={11} fill="var(--muted)">{yNow - yrs}</text><text x={W - 8} y={H - 4} font-size={11} text-anchor="end" fill="var(--muted)">{yNow}</text>
      <text x={x(pts.length - 1)} y={y(pts[pts.length - 1]) - 8} text-anchor="end" font-size={12} font-weight="600" fill="var(--brand)">{fmtUSD(pts[pts.length - 1])}/m²</text></svg></div>
    <p className="tiny muted">Simulated index for this prototype, based on asking prices, not completed sales.</p></section>);
}
export function StaticPlan({ p }: AnyProps) {
  const L = ATRIUM_TOUR && ATRIUM_TOUR.LAYOUTS[p.layout]; if (!L || !p.tour) return null;
  const xs = L.rooms.flatMap(r => [r.x0, r.x1]), zs = L.rooms.flatMap(r => [r.z0, r.z1]); const x0 = Math.min(...xs) - .4, z0 = Math.min(...zs) - .4, w = Math.max(...xs) - x0 + .4, h = Math.max(...zs) - z0 + .4;
  const { go } = useApp();
  return (<section><div className="sec-h"><div><h2>Floor plan</h2><p className="muted">Indicative layout · tap a room to open it in the virtual tour</p></div></div>
    <div className="splan"><svg viewBox={`${x0} ${z0} ${w} ${h}`} role="group" aria-label="Floor plan">{L.rooms.map(r => (<g key={r.id} className={cx('sp-room', r.outdoor && 'out')} onClick={() => go('tour-' + p.id)} role="button" tabIndex={0} aria-label={r.name}><rect x={r.x0} y={r.z0} width={r.x1 - r.x0} height={r.z1 - r.z0} /><text x={(r.x0 + r.x1) / 2} y={(r.z0 + r.z1) / 2} text-anchor="middle">{r.name}</text><text className="sp-a" x={(r.x0 + r.x1) / 2} y={(r.z0 + r.z1) / 2 + .6} text-anchor="middle">{roomDims(r).w.toFixed(1)} × {roomDims(r).d.toFixed(1)} m</text></g>))}
      {L.doors.map((d, k) => d.axis === 'z' ? (<line key={k} className="sp-door" x1={d.from} x2={d.to} y1={d.c} y2={d.c} />) : (<line key={k} className="sp-door" y1={d.from} y2={d.to} x1={d.c} x2={d.c} />))}</svg></div>
    <p className="tiny muted">Generated from a standard plan for this property type; not a surveyed drawing.</p></section>);
}
export function Nearby({ p }: AnyProps) { if (!p.nearby) return null; return (<ul className="nearby">{p.nearby.map(n => (<li key={n.k}><span className="nb-ic"><Icon n={NEAR_IC[n.k] || 'pin'} s={17} /></span><span>{n.l}</span><b>{n.d} km</b></li>))}</ul>); }
export const DUE: any[] = [['deed', 'Copy of the title deed (sanad) in the seller’s name'], ['cert', 'Real-estate certificate (ifadeh aakariyeh): no mortgage, no seizure'], ['permit', 'Building permit & occupancy for the apartment'], ['fees', 'Building fees and generator bills paid up to date'], ['lawyer', 'Lawyer reviews the sale contract before any deposit'], ['visit', 'Visit in person, at different times of day']];
export function DueDiligence({ p }: AnyProps) {
  const key = 'dd.' + p.id; const [done, setDone] = useState<any>(() => store.get(key, []));
  if (p.deal !== 'buy') return null;
  const toggle = k => { const n = done.includes(k) ? done.filter(x => x !== k) : [...done, k]; setDone(n); store.set(key, n); };
  return (<section><div className="sec-h"><div><h2>Buyer checklist</h2><p className="muted">What a good agent will help you check before paying · {done.length}/{DUE.length} done</p></div></div>
    <ul className="dd">{DUE.map(([k, l]) => (<li key={k}><label className="check"><input type="checkbox" checked={done.includes(k)} onChange={() => toggle(k)} /><span>{l}</span></label></li>))}</ul></section>);
}
/* ---------- listing details ---------- */
export function Mortgage({ price }: AnyProps) {
  const [down, setDown] = useState(30), [years, setYears] = useState(20), [rate, setRate] = useState(7.5);
  const P = price * (1 - down / 100), r = rate / 1200, n = years * 12, m = P * r / (1 - Math.pow(1 + r, -n));
  return (<div className="mortgage"><div className="mort-out"><small>Estimated monthly payment</small><b>{fmtUSD(m)}</b><small className="muted">{rate}% fixed · {fmtUSD(P)} loan · {years} years</small></div>
    <div className="mort-in"><label className="field sm"><span>Down payment</span><select id="m-down" value={down} onChange={e => setDown(+e.currentTarget.value)}>{[20, 30, 40, 50].map(v => (<option key={v} value={v}>{v}% · {fmtShort(price * v / 100)}</option>))}</select></label>
    <label className="field sm"><span>Term</span><select id="m-years" value={years} onChange={e => setYears(+e.currentTarget.value)}>{[10, 15, 20, 25].map(v => (<option key={v} value={v}>{v} years</option>))}</select></label>
    <label className="field sm"><span>Rate</span><select id="m-rate" value={rate} onChange={e => setRate(+e.currentTarget.value)}>{[5.5, 6.5, 7.5, 8.5, 9.5].map(v => (<option key={v} value={v}>{v}%</option>))}</select></label></div></div>);
}
export function QualityRing({ score, size = 64 }: AnyProps) {
  const r = (size - 8) / 2, c = 2 * Math.PI * r, tone = score >= 85 ? 'var(--ok)' : score >= 70 ? 'var(--accent)' : score >= 50 ? 'var(--warn)' : 'var(--danger)';
  return (<svg className="qring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Listing completeness ${score} out of 100`}><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" stroke-width="6" /><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone} stroke-width="6" stroke-linecap="round" stroke-dasharray={`${c * score / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} /><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size={size * .28} font-weight="600" fill="currentColor">{score}</text></svg>);
}
export function VerificationList({ p }: AnyProps) {
  return (<ul className="verlist">{VERIFY.map(v => { const d = p.verify && p.verify[v.k]; const on = d != null; return (<li key={v.k} className={on ? 'on' : ''}>
    <span className="v-ic"><Icon n={v.icon} s={20} /></span>
    <details><summary><span><b>{v.label}</b><small>{on ? (v.k === 'availability' ? 'Confirmed ' + ago(d) : 'Checked ' + fmtDate(dayDate(d))) : 'Not checked'}</small></span><Icon n="chevD" s={16} /></summary>
      <p>{v.what}</p><p className="muted">{v.not}</p></details></li>); })}</ul>);
}
export function HistoryList({ p }: AnyProps) {
  const ev = [...(p.history || [])].sort((a, b) => a.d - b.d);
  const txt = e => e.kind === 'price' ? <>Price {e.to < e.from ? 'reduced' : 'changed'} from {fmtMoney(e.from, p.currency)} to <b>{fmtMoney(e.to, p.currency)}</b></> : e.text;
  const ic = { price: 'tag', listed: 'plus', confirmed: 'circleCheck', status: 'flag', photos: 'image', edited: 'edit' };
  return (<ol className="timeline">{ev.map((e, k) => (<li key={k}><span className="tl-ic"><Icon n={ic[e.kind] || 'history'} s={15} /></span><div><span>{txt(e)}</span><small>{fmtDate(dayDate(e.d))} · {ago(e.d)}</small></div></li>))}</ol>);
}
export function AdvertiserCard({ p, onContact, onVisit, onWA, sticky }: AnyProps) {
  const { go, threads, meetings } = useApp(); const a = personOf(p); const [reveal, setReveal] = useState(false);
  if (a.mine) return (<div className="agent-card"><div className="agent-top"><Avatar name={a.name} tone={a.tone} size={56} /><div><b>Your listing</b><small>{a.kind === 'agent' ? 'Listed as agent' : 'Listed as owner'}</small></div></div><p className="tiny muted">Keep it fresh: confirm availability every 14 days so buyers see it near the top.</p><button type="button" className="btn primary block" onClick={() => go('my-listings')}><Icon n="edit" s={18} />Manage listing</button>{p.tour && (<button type="button" className="btn accent-soft block" onClick={() => go('tour-' + p.id)}><Icon n="tour" s={18} />Preview 3D walkthrough</button>)}</div>);
  const active = PROPS.filter(x => (x.advertiser || x.agent) === a.id && (x.status === 'available' || x.status === 'under-offer')).length;
  const myMsgs = threads.filter(t => t.agent === a.id).reduce((s, t) => s + t.msgs.filter(m => m.me).length, 0), myVisits = meetings.filter(m => m.agentId === a.id && m.status !== 'cancelled').length;
  const off = p.status === 'sold' || p.status === 'rented';
  return (<div className="agent-card">
    <div className="agent-top"><Avatar name={a.name} tone={a.tone} size={56} /><div><button type="button" className="link-plain agent-name" onClick={() => go('agent-' + a.id)}><b>{a.name}</b></button><small>{a.kind === 'owner' ? 'Private owner' : a.agency}</small>
      <span className={cx('idv', a.verified && 'on')}><Icon n={a.verified ? 'userCheck' : 'user'} s={14} />{a.verified ? 'Identity verified' : 'Identity not verified'}</span></div></div>
    <dl className="metrics">
      <div><dt>Response rate</dt><dd className={a.respRate < 80 ? 'warn' : ''}>{a.respRate}%</dd></div><div><dt>Response time</dt><dd>{a.respHrs < 1 ? '< 1 h' : '~' + Math.round(a.respHrs) + ' h'}</dd></div>
      <div><dt>Active listings</dt><dd>{active}</dd></div><div><dt>Last active</dt><dd>{a.lastActive < 24 ? a.lastActive + ' h ago' : Math.round(a.lastActive / 24) + ' d ago'}</dd></div>
    </dl>
    {(myMsgs > 0 || myVisits > 0) && (<p className="contact-hist"><Icon n="history" s={15} />You’ve sent {plural(myMsgs, 'message')}{myVisits ? ` and booked ${plural(myVisits, 'visit')}` : ''} with {a.name.split(' ')[0]}.</p>)}
    {off ? (<div className="callout"><Icon n="info" s={18} /><span>This property is {STATUS[p.status].label.toLowerCase()}. You can still message the {a.kind} about similar homes.</span></div>) : null}
    <button type="button" className="btn primary block" onClick={onContact}><Icon n="chat" s={18} />Contact {a.kind === 'owner' ? 'owner' : 'agent'}</button>
    <div className="two"><button type="button" className="btn wa-btn" onClick={onWA}><Icon n="whatsapp" s={18} />WhatsApp</button><button type="button" className="btn ghost" onClick={onVisit} disabled={off}><Icon n="calendar" s={18} />Meet the agent</button></div>
    {p.tour && (<button type="button" className="btn accent-soft block" onClick={() => go('tour-' + p.id)}><Icon n="tour" s={18} />Start 3D walkthrough</button>)}
    <div className="agent-lines">{reveal ? <><span><Icon n="phone" s={16} />{a.phone}</span><span><Icon n="mail" s={16} />{a.email}</span></> : (<button type="button" className="link sm" onClick={() => setReveal(true)}><Icon n="phone" s={16} />Show phone & email</button>)}<span className="tiny">Speaks {a.langs.join(', ')} · on Atrium since {a.joined}</span></div>
    <SimNote>Advertiser metrics are simulated for this prototype.</SimNote>
  </div>);
}
export function Details({ id }: AnyProps) {
  const { go, back, addRecent, toast, filters, openCollect } = useApp(); const p = byId(id);
  const [stills, setStills] = useState<any>(null), [lb, setLb] = useState<any>(null), [modal, setModal] = useState<any>(null);
  const canRender = p && !p.photos && !p.gallery && ATRIUM_TOUR && ATRIUM_TOUR.supported() && p.type !== 'Land' && p.type !== 'Commercial';
  useEffect(() => { if (!p) return; addRecent(p.id); window.scrollTo(0, 0); setStills(null); if (!canRender) { setStills([]); return; } let live = true; ATRIUM_TOUR.renderStills(p).then(s => live && setStills(s)); return () => { live = false; }; }, [id]);
  if (!p) return (<NotFound />);
  const a = personOf(p), origin = originOf(filters), q = quality(p), fr = freshness(p), drop = priceDrop(p), stats = areaStats(p), dups = duplicatesOf(p);
  const images = p.photos ? p.photos.map((src, k) => ({ src, label: 'Photo ' + (k + 1) })) : p.gallery ? p.gallery.map((g, k) => ({ src: photoOf(p, k, 1800), thumb: photoOf(p, k, 320), label: g.label })) : [{ src: ART.photo(p, 0), label: 'Exterior' }, { src: ART.photo(p, 1), label: 'Exterior at dusk' }, ...(stills || []), { src: ART.photo(p, 2), label: p.type === 'Land' ? 'Plot detail' : 'Façade detail' }];
  const pending = stills === null && canRender ? 5 : 0;
  const similar = PROPS.filter(x => x.id !== p.id && x.deal === p.deal && x.status !== 'draft' && (x.status === 'available' || x.status === 'under-offer')).map(x => ({ x, s: (x.type === p.type ? 3 : 0) + (x.district === p.district ? 2 : 0) - Math.abs(Math.log(usd(x) / usd(p))) * 2 })).sort((m, n) => n.s - m.s).slice(0, 6).map(o => ({ ...o.x, dist: haversine(origin, o.x) }));
  const furn = { furnished: 'Furnished', semi: 'Partly furnished', unfurnished: 'Unfurnished' }[p.furnished];
  const facts = [['Listing ID', 'ATR-' + p.id.replace(/\D/g, '').padStart(4, '0')], ['Type', p.type], ['Listing', p.deal === 'rent' ? 'For rent' : 'For sale'], ['Status', STATUS[p.status].label], ['Price', priceText(p)], p.type !== 'Land' && ['Living area', p.size + ' m²'], p.plot > 0 && ['Plot area', p.plot.toLocaleString() + ' m²'], p.year > 0 && ['Year built', p.year], p.type !== 'Land' && ['Floor', p.floor > 0 ? p.floor : 'Ground'], p.type !== 'Land' && ['Parking', p.parking ? plural(p.parking, 'space') : 'None'], p.type !== 'Land' && furn && ['Furnishing', furn], p.type !== 'Land' && ['Generator', p.generator ? '24/7 coverage' : 'Not included'], ['District', p.district], ['Listed', fmtDate(dayDate(p.added))]].filter(Boolean);
  const dists = ORIGINS.slice(0, 5).map(o => [o.label, haversine(o, p)]).sort((m, n) => m[1] - n[1]);
  const open = k => () => setModal(k);
  const off = p.status === 'sold' || p.status === 'rented';
  return (<main className="page details">
    <div className="d-bar"><button type="button" className="btn ghost sm" onClick={back} aria-label="Back"><Icon n="arrowL" s={18} /><span>Back</span></button>
      <div className="d-bar-r"><CompareToggle id={p.id} label /><button type="button" className="btn ghost sm" onClick={() => openCollect(p.id)} title="Add to collection"><Icon n="folderPlus" s={18} /><span className="hide-sm">Collect</span></button><button type="button" className="btn ghost sm" onClick={open('share')}><Icon n="share" s={18} /><span className="hide-sm">Share</span></button><button type="button" className="btn ghost sm sq" onClick={open('report')} aria-label="Report listing" title="Report listing"><Icon n="flag" s={18} /></button><FavButton id={p.id} big /></div></div>
    <Gallery images={images} pending={pending} onOpen={k => setLb(k)} generated={!p.photos && !p.gallery} illustrative={!!p.gallery && !p.photos} />
    <div className="d-grid">
      <div className="d-main">
        <div className="d-head">
          <div className="badges static"><StatusPill p={p} /><span className="badge">{p.type}</span><span className="badge">{p.deal === 'rent' ? 'For rent' : 'For sale'}</span>{p.tour && (<span className="badge tour"><Icon n="tour" s={14} w={2} />3D walkthrough</span>)}{p.sample && (<span className="badge sample" title="Sample data for this prototype">Sample listing</span>)}{p.mine && (<span className="badge tour">Your listing</span>)}</div>
          <h1>{p.title}</h1>
          <p className="addr"><Icon n="pin" s={17} />{[p.street, ...new Set([p.hood, p.city, p.district !== p.city ? p.district + ' district' : null, p.region !== p.city ? p.region : null].filter(Boolean))].join(', ')} · {fmtKm(haversine(origin, p))} from {origin.label}</p>
          <div className="d-price">{priceLabel(p)}{p.deal === 'buy' && p.type !== 'Land' && p.size > 0 && (<small>{fmtUSD(usd(p) / p.size)} per m²</small>)}{drop && (<span className="drop-tag"><Icon n="trendDown" s={14} />Reduced {drop.pct}% {ago(drop.d)}</span>)}{p.negotiable && (<span className="neg-tag">Negotiable</span>)}{p.completion === 'under-construction' && (<span className="uc-tag">Under construction · {p.delivery}</span>)}</div>
          <div className="fresh-row"><Fresh p={p} long /><span className="muted tiny">· Listed {fmtDate(dayDate(p.added))} · Expires {fmtDate(dayDate(-p.expires))}</span></div>
          <div className="keyfacts">{p.type === 'Land' ? <><div><Icon n="area" /><b>{p.size.toLocaleString()} m²</b><small>Plot</small></div><div><Icon n="sea" /><b>{p.seaView ? 'Sea view' : 'Valley view'}</b><small>Outlook</small></div><div><Icon n="car" /><b>Yes</b><small>Road access</small></div></> : <>
            {p.type !== 'Commercial' && (<div><Icon n="bed" /><b>{p.beds}</b><small>Bedrooms</small></div>)}<div><Icon n="bath" /><b>{p.baths}</b><small>Bathrooms</small></div><div><Icon n="area" /><b>{p.size} m²</b><small>Living area</small></div>{p.plot > 0 && (<div><Icon n="leaf" /><b>{p.plot.toLocaleString()} m²</b><small>Plot</small></div>)}<div><Icon n="car" /><b>{p.parking || '—'}</b><small>Parking</small></div>{p.year > 0 && (<div><Icon n="calendar" /><b>{p.year}</b><small>Built</small></div>)}</>}</div>
        </div>
        {p.status !== 'available' && (<div className={cx('callout', off ? '' : 'warn')}><Icon n="info" s={18} /><span>{p.status === 'under-offer' ? 'An offer has been accepted on this property. It stays listed until the sale completes, so you can still enquire as a back-up.' : `This property was marked ${STATUS[p.status].label.toLowerCase()} ${ago((p.history.find(e => e.kind === 'status') || { d: p.confirmed }).d)}. It’s shown for reference only.`}</span></div>)}
        {dups.length > 0 && (<div className="callout warn"><Icon n="copy" s={18} /><span><b>Possible duplicate.</b> {dups.map(d => d.title).join(', ')} looks like the same property (same building area, size within 6%, price within 10%). Duplicate detection is automated and simulated. <button type="button" className="link sm" onClick={() => go('listing-' + dups[0].id)}>View the other listing</button></span></div>)}
        {p.tour ? (<><button type="button" className="tour-cta" onClick={() => go('tour-' + p.id)}>
            <div className="tc-img">{stills && stills[0] ? (<img src={stills[0].src} alt="" />) : (<Img src={photoOf(p, 1)} alt="" />)}<span className="tc-play"><Icon n="tour" s={30} w={1.8} /></span></div>
            <div className="tc-copy"><small>Virtual tour</small><b>Walk through this home</b><span>{p.panos ? '360° photos · ' : ''}3D walkthrough · dollhouse · floor plan</span></div><Icon n="chevR" s={24} /></button>
          {!a.mine && (<div className="live-cta"><span className="lc-ic"><Icon n="users" s={20} /></span><div><b>Walk it together with {a.name.split(' ')[0]}</b><span className="muted">Book a live 3D visit: you and the agent in the same home, talking, from anywhere. 30 minutes, no travel.</span></div><button type="button" className="btn primary sm" onClick={open('live')} disabled={off}>Book live visit</button></div>)}</>)
        : p.type !== 'Land' && (<div className="no-tour"><Icon n="video" /><div><b>No 3D walkthrough for this listing</b><span className="muted">Ask the {a.kind} for a live video viewing instead.</span></div><button type="button" className="btn ghost sm" onClick={open('video')} disabled={a.mine}>Request video viewing</button></div>)}
        <section className="transp"><div className="sec-h"><div><h2>Listing transparency</h2><p className="muted">What has been checked, by whom and when</p></div><button type="button" className="link sm" onClick={() => go('trust')}>How this works<Icon n="chevR" s={16} /></button></div>
          <div className="transp-grid">
            <div className="tp-card"><QualityRing score={q.score} /><div><b>{q.grade} listing</b><small>{q.checks.filter(c => c.ok).length} of {q.checks.length} quality checks met</small>{q.checks.filter(c => !c.ok).length > 0 && (<small className="muted">Missing: {q.checks.filter(c => !c.ok).map(c => c.label.toLowerCase()).join(', ')}</small>)}</div></div>
            <div className="tp-card"><span className={cx('big-dot', fr.cls)}></span><div><b>{fr.label}</b><small>Availability must be reconfirmed every 14 days. Expires {fmtDate(dayDate(-p.expires))} unless renewed.</small></div></div>
            <div className="tp-card"><Avatar name={a.name} tone={a.tone} size={40} /><div><b>{a.kind === 'owner' ? 'Listed by the owner' : 'Listed by an agent'}</b><small>{a.kind === 'owner' ? a.name + ' · private owner' : a.name + ' · ' + a.agency}</small></div></div>
          </div>
          <VerificationList p={p} />
          <p className="tiny muted">Atrium verification describes the checks listed above only. It is not a legal title search and does not guarantee ownership, title validity, property safety or legal compliance. Verification data on sample listings is simulated.</p>
        </section>
        <section><h2>About this {p.type === 'Land' ? 'plot' : p.type === 'Commercial' ? 'space' : 'home'}</h2><p className="lead">{p.desc}</p></section>
        <section><h2>Features & amenities</h2><ul className="amen">{[...(furn && p.type !== 'Land' && p.furnished !== 'unfurnished' ? [furn] : []), ...p.amenities].map(m => (<li key={m}><Icon n={AMEN_ICON[m] || (m.includes('urnished') ? 'sofa' : 'check')} s={19} />{m}</li>))}</ul></section>
        <section><h2>Property details</h2><dl className="facts">{facts.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}</dl></section>
        <LebanonFacts p={p} />
        <StaticPlan p={p} />
        {stats && (<section><h2>Price context</h2><div className="pctx"><div className="pctx-row"><span>This {p.deal === 'rent' ? 'rental' : 'property'}</span><b>{fmtUSD(stats.mine)}/m²{p.deal === 'rent' ? ' /mo' : ''}</b></div><div className="pctx-bar"><i style={{ width: Math.min(100, stats.mine / Math.max(stats.mine, stats.avg) * 100) + '%' }} className="me"></i></div>
          <div className="pctx-row"><span>Average in {stats.area} ({plural(stats.n, 'listing')})</span><b>{fmtUSD(stats.avg)}/m²</b></div><div className="pctx-bar"><i style={{ width: Math.min(100, stats.avg / Math.max(stats.mine, stats.avg) * 100) + '%' }}></i></div>
          <p className={cx('pctx-sum', stats.diff > 10 ? 'hi' : stats.diff < -10 ? 'lo' : '')}>{Math.abs(stats.diff) <= 5 ? 'In line with comparable listings.' : `${Math.abs(stats.diff)}% ${stats.diff > 0 ? 'above' : 'below'} the area average.`}</p></div><p className="tiny muted">Based on asking prices of comparable sample listings on Atrium, not on completed sales.</p></section>)}
        <section><h2>Location & nearby</h2><p className="muted">{p.hood}, {p.city} · {p.district} district · {p.region}</p><MapView items={[p]} focus={p} height={300} />
          <Nearby p={p} />
          <ul className="dists">{dists.map(([l, d]) => (<li key={l}><span>{l}</span><b>{fmtKm(d)}</b></li>))}</ul></section>
        <PriceTrend p={p} />
        <CostCalculator p={p} />
        <DueDiligence p={p} />
        <section><h2>Listing history</h2><HistoryList p={p} /></section>
        {p.deal === 'buy' && p.currency === 'USD' && (<section><details className="mort-d"><summary><h2>If financing is available</h2><Icon n="chevD" s={18} /></summary><Mortgage price={p.price} /><p className="tiny muted">Illustrative only — housing loans are currently limited in Lebanon. Not financial advice.</p></details></section>)}
      </div>
      <aside className="d-side"><AdvertiserCard p={p} onContact={open('contact')} onVisit={open('visit')} onWA={open('wa')} /></aside>
    </div>
    <section className="band tight"><div className="sec-h"><div><h2>Similar {p.deal === 'rent' ? 'rentals' : 'homes'}</h2></div></div><Carousel label="Similar properties" items={similar} render={x => (<PropertyCard p={x} dist={x.dist} />)} /></section>
    {!a.mine && (<div className="d-sticky"><div><b>{priceLabel(p)}</b><small>{p.hood}, {p.city}</small></div><button type="button" className="btn wa-btn sm sq" aria-label="WhatsApp" onClick={open('wa')}><Icon n="whatsapp" s={18} /></button><button type="button" className="btn ghost sm" onClick={open('visit')} disabled={off}>Meet agent</button><button type="button" className="btn primary sm" onClick={open('contact')}>Contact</button></div>)}
    {lb !== null && (<Lightbox images={images} start={lb} onClose={() => setLb(null)} />)}
    {modal === 'contact' && (<ContactModal p={p} onClose={() => setModal(null)} />)}
    {modal === 'video' && (<ContactModal p={p} onClose={() => setModal(null)} preset={`Hi ${a.name.split(' ')[0]}, could we set up a live video viewing of ${p.title}? Evenings work best for me.`} />)}
    {modal === 'wa' && (<WhatsAppModal p={p} onClose={() => setModal(null)} />)}
    {(modal === 'visit' || modal === 'live') && (<BookMeeting listing={p} kind={modal === 'live' || p.tour ? 'live_3d' : 'in_person'} onClose={() => setModal(null)} />)}
    {modal === 'report' && (<ReportModal p={p} onClose={() => setModal(null)} />)}
    {modal === 'share' && (<ShareModal p={p} onClose={() => setModal(null)} />)}
  </main>);
}
