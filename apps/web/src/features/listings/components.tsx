'use client';
import type { AnyProps } from '../../ui/types';
import { useApp } from '../../app-shell/context';
import { DEALS } from '../../domain/filters';
import { cx, fmtKm, fmtMoney, priceText } from '../../domain/format';
import { STATUS, VERIFY, freshness, isVerified, personOf, photoCount, photoLabel, photoOf, priceDrop, verifyCount } from '../../domain/listing';
import { useRef, useState } from 'react';
import { IC, Icon } from '../../ui/icons';
import { Img } from '../../ui/primitives';

export const priceLabel = p => p.deal === 'rent' ? <>{fmtMoney(p.price, p.currency)}<span className="per"> /mo</span></> : fmtMoney(p.price, p.currency);
export function DealSelect({ value, onChange, cls, id }: AnyProps) { return (<label className={'deal-sel ' + (cls || '')}><span className="sr">Purpose</span><select id={id} value={value} onChange={e => onChange(e.currentTarget.value)}>{DEALS.map(([v, l]) => (<option key={v} value={v}>{l}</option>))}</select></label>); }
export function FavButton({ id, big }: AnyProps) {
  const { favs, toggleFav } = useApp(); const on = favs.includes(id); const [pop, setPop] = useState(false);
  return (<button type="button" className={cx('fav', on && 'on', pop && 'pop', big && 'big')} aria-pressed={on} aria-label={on ? 'Remove from saved' : 'Save property'} title={on ? 'Saved' : 'Save'} onClick={e => { e.stopPropagation(); e.preventDefault(); toggleFav(id); setPop(true); setTimeout(() => setPop(false), 400); }}>
    <svg width={big ? 22 : 20} height={big ? 22 : 20} viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d={IC.heart} /></svg></button>);
}
export function CompareToggle({ id, label }: AnyProps) {
  const { compare, toggleCompare } = useApp(); const on = compare.includes(id);
  return (<button type="button" className={cx('cmp-btn', on && 'on', label && 'lbl')} aria-pressed={on} title={on ? 'Remove from comparison' : 'Add to comparison'} aria-label={on ? 'Remove from comparison' : 'Add to comparison'} onClick={e => { e.stopPropagation(); toggleCompare(id); }}><Icon n={on ? 'check' : 'compare'} s={16} w={on ? 2.2 : 1.7} />{label && (<span>{on ? 'Comparing' : 'Compare'}</span>)}</button>);
}
export function Specs({ p }: AnyProps) {
  if (p.type === 'Land') return (<div className="specs"><span><Icon n="area" s={16} />{p.size.toLocaleString()} m² plot</span><span><Icon n="leaf" s={16} />Buildable</span></div>);
  if (p.type === 'Commercial') return (<div className="specs"><span title="Size"><Icon n="area" s={16} />{p.size} m²</span><span><Icon n="store" s={16} />{p.floor > 0 ? 'Floor ' + p.floor : 'Street level'}</span>{p.parking > 0 && (<span><Icon n="car" s={16} />{p.parking}</span>)}</div>);
  return (<div className="specs"><span title="Bedrooms"><Icon n="bed" s={16} />{p.beds} bd</span><span title="Bathrooms"><Icon n="bath" s={16} />{p.baths} ba</span><span title="Size"><Icon n="area" s={16} />{p.size} m²</span></div>);
}
export function StatusPill({ p, onImage }: AnyProps) {
  const s = STATUS[p.status] || STATUS.available;
  return (<span className={cx('status', s.cls, onImage && 'on-img')}><i></i>{s.label}</span>);
}
export function VerifyMini({ p }: AnyProps) {
  const n = verifyCount(p); if (!n) return (<span className="vmini none" title="No verification checks yet">Unverified</span>);
  return (<span className="vmini" title={VERIFY.filter(v => p.verify[v.k] != null).map(v => v.label).join(' · ')}>{VERIFY.map(v => (<span key={v.k} className={p.verify[v.k] != null ? 'on' : ''}><Icon n={v.icon} s={14} w={1.9} /></span>))}<b>{isVerified(p) ? 'Verified' : n + '/4'}</b></span>);
}
export function TrustLine({ p }: AnyProps) {
  if (isVerified(p)) return (<span className="trust-l on" title={VERIFY.filter(v => p.verify[v.k] != null).map(v => v.label).join(' · ')}><Icon n="shieldCheck" s={14} w={1.9} />Verified</span>);
  return null;
}
export function Fresh({ p, long, compact }: AnyProps) { const f = freshness(p); return (<span className={cx('fresh', f.cls)} title={f.label}><i></i>{long ? f.label : compact ? (f.cls === 'fr-stale' ? 'Stale' : 'Confirmed ' + (p.confirmed === 0 ? 'today' : p.confirmed + 'd ago')) : f.label.replace('Last confirmed', 'Confirmed')}</span>); }
export function AdvTag({ p }: AnyProps) { const a = personOf(p); if (!a) return null; return (<span className={cx('adv', a.kind)}>{a.kind === 'owner' ? 'Owner' : 'Agent'}</span>); }
export function PropertyCard({ p, dist, compact }: AnyProps) {
  const { go } = useApp(); const drop = priceDrop(p); const off = p.status === 'sold' || p.status === 'rented';
  return (<article className={cx('card', off && 'off')} onClick={() => go('listing-' + p.id)} onKeyDown={e => e.key === 'Enter' && e.target === e.currentTarget && go('listing-' + p.id)} tabIndex={0} aria-label={`${p.title}, ${priceText(p)}`}>
    <div className="card-media">
      <CardPhotos p={p} />
      <div className="badges">{p.status !== 'available' ? (<StatusPill p={p} onImage />) : p.completion === 'under-construction' ? (<span className="badge uc">Off-plan · {p.delivery}</span>) : drop ? (<span className="badge drop"><Icon n="trendDown" s={13} w={2} />Reduced {drop.pct}%</span>) : p.added <= 3 ? (<span className="badge new">New</span>) : null}</div>
      {p.tour && (<span className="tour-mark" title="3D walkthrough available"><Icon n="tour" s={14} w={2} />3D tour</span>)}
      <FavButton id={p.id} />
      {!compact && (<CompareToggle id={p.id} />)}
    </div>
    <div className="card-body">
      <div className="card-eyebrow"><span className={'deal-tag ' + p.deal}>{p.deal === 'rent' ? 'For rent' : 'For sale'}</span>{p.type} · {p.hood}, {p.city}{dist != null ? ' · ' + fmtKm(dist) : ''}</div>
      <h3>{p.title}</h3>
      <div className="price">{priceLabel(p)}</div>
      <Specs p={p} />
      <div className="card-meta"><TrustLine p={p} /><Fresh p={p} compact /><AdvTag p={p} /></div>
    </div>
  </article>);
}
export function CardPhotos({ p }: AnyProps) {
  const n = Math.min(5, photoCount(p)); const [i, setI] = useState(0); const t0 = useRef<any>(null);
  const step = (e, d) => { e.stopPropagation(); e.preventDefault(); setI(k => (k + d + n) % n); };
  return (<div className="cph" onTouchStart={e => { t0.current = e.touches[0].clientX; }} onTouchEnd={e => { if (t0.current == null) return; const dx = e.changedTouches[0].clientX - t0.current; t0.current = null; if (Math.abs(dx) > 40) { e.stopPropagation(); setI(k => (k + (dx < 0 ? 1 : -1) + n) % n); } }}>
    <Img key={i} className="cph-img" src={photoOf(p, i)} alt={`${p.title} — ${photoLabel(p, i)}`} />
    {n > 1 && <><button type="button" className="cph-a l" aria-label="Previous photo" onClick={e => step(e, -1)}><Icon n="chevL" s={16} w={2.2} /></button><button type="button" className="cph-a r" aria-label="Next photo" onClick={e => step(e, 1)}><Icon n="chevR" s={16} w={2.2} /></button>
      <div className="cph-dots" aria-hidden="true">{Array.from({ length: n }, (_, k) => (<i key={k} className={k === i ? 'on' : ''}></i>))}</div></>}
  </div>);
}
export function SkeletonCard() { return (<div className="card sk" aria-hidden="true"><div className="card-media shimmer"></div><div className="card-body"><i className="sk-l w40"></i><i className="sk-l w80"></i><i className="sk-l w60"></i></div></div>); }
