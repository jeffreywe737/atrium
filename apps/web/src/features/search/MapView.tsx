'use client';
import type { AnyProps } from '../../ui/types';
import { useApp } from '../../app-shell/context';
import { PROPS } from '../../data/seed';
import { cx, fmtKm, pinLabel, priceText } from '../../domain/format';
import { photoOf } from '../../domain/listing';
import { Fresh, Specs, VerifyMini, priceLabel } from '../listings/components';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '../../ui/icons';
import { Img } from '../../ui/primitives';

/* ---------- simulated map ---------- */
export const PROJ: Record<string, any> = { lng0: 35.25, lat0: 34.40, kx: 92.2, ky: 111.2 };
export const toKm = (lat: number, lng: number): [number, number] => [(lng - PROJ.lng0) * PROJ.kx, (PROJ.lat0 - lat) * PROJ.ky];
export const fromKm = (x, y) => ({ lng: x / PROJ.kx + PROJ.lng0, lat: PROJ.lat0 - y / PROJ.ky });
export const COAST: any[] = [[33.45, 35.31], [33.563, 35.364], [33.65, 35.40], [33.73, 35.445], [33.80, 35.468], [33.86, 35.474], [33.893, 35.466], [33.905, 35.474], [33.904, 35.50], [33.906, 35.52], [33.915, 35.545], [33.94, 35.585], [33.965, 35.604], [33.985, 35.616], [34.005, 35.638], [34.06, 35.638], [34.12, 35.640], [34.18, 35.646], [34.25, 35.652], [34.30, 35.668], [34.45, 35.74]];
export const SEA = 'M' + COAST.map(([a, b]) => toKm(a, b).map(v => v.toFixed(2)).join(' ')).join(' L') + ` L-40 ${toKm(34.45, 0)[1]} L-40 ${toKm(33.45, 0)[1]}Z`;
export const ROAD = 'M' + COAST.map(([a, b]) => { const [x, y] = toKm(a, b); return (x + 1.3).toFixed(2) + ' ' + y.toFixed(2); }).join(' L');
export const TOWNS: any[] = [['Beirut', 33.893, 35.505], ['Jounieh', 33.98, 35.635], ['Byblos', 34.121, 35.66], ['Batroun', 34.255, 35.672], ['Saida', 33.563, 35.385], ['Broummana', 33.882, 35.632], ['Faqra', 34.0, 35.822], ['Baabda', 33.834, 35.556], ['Bikfaya', 33.922, 35.695]];
export function MapView({ items, origin, radius, pickMode, onPick, height = 520, focus, selected, onSelect }: AnyProps) {
  const { go } = useApp();
  const box = useRef<any>(null); const [size, setSize] = useState<any>({ w: 0, h: 0 });
  const fit = useCallback(() => {
    const pts = (focus ? [focus] : items.length ? items : PROPS).map(p => toKm(p.lat, p.lng));
    if (origin && !focus && radius) pts.push(toKm(origin.lat, origin.lng));
    let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
    const pad = focus ? 6 : 5; x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
    return { x0, x1, y0, y1 };
  }, [items.map(p => p.id).join(), focus && focus.id, origin && origin.lat, radius]);
  const [vb, setVb] = useState<any>(null); const [selL, setSelL] = useState<any>(null);
  const sel = selected !== undefined ? selected : selL, setSel = onSelect || setSelL;
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); return () => ro.disconnect(); }, []);
  const refit = () => { const b = fit(), ar = size.w / size.h; let w = b.x1 - b.x0, h = b.y1 - b.y0; if (w / h > ar) h = w / ar; else w = h * ar; setVb({ x: (b.x0 + b.x1) / 2 - w / 2, y: (b.y0 + b.y1) / 2 - h / 2, w, h }); };
  useEffect(() => { if (size.w && size.h) refit(); }, [fit, size.w, size.h]);
  const drag = useRef<any>(null), pinch = useRef(new Map());
  if (!vb) return (<div className="map" ref={box} style={{ height }}></div>);
  const px = (x, y) => [(x - vb.x) / vb.w * size.w, (y - vb.y) / vb.h * size.h];
  const zoom = (f, cxp = size.w / 2, cyp = size.h / 2) => setVb(v => { const w = Math.max(1.2, Math.min(160, v.w * f)), h = w * size.h / size.w; const mx = v.x + cxp / size.w * v.w, my = v.y + cyp / size.h * v.h; return { x: mx - (mx - v.x) * w / v.w, y: my - (my - v.y) * h / v.h, w, h }; });
  const down = e => { if (e.target.closest('.pin,.map-ctl,.map-card')) return; pinch.current.set(e.pointerId, [e.clientX, e.clientY]); drag.current = { x: e.clientX, y: e.clientY, v: vb, moved: false, d0: null }; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = e => {
    const d = drag.current; if (!d) return; pinch.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch.current.size === 2) { const [a, b] = [...pinch.current.values()]; const dist = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d.d0) { const r = box.current.getBoundingClientRect(); zoom(d.d0 / dist, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); } d.d0 = dist; d.moved = true; return; }
    const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true; setVb({ ...d.v, x: d.v.x - dx / size.w * d.v.w, y: d.v.y - dy / size.h * d.v.h });
  };
  const upH = e => { pinch.current.delete(e.pointerId); const d = drag.current; if (pinch.current.size) return; drag.current = null; if (d && !d.moved) { if (pickMode && onPick) { const r = box.current.getBoundingClientRect(); const x = vb.x + (e.clientX - r.left) / size.w * vb.w, y = vb.y + (e.clientY - r.top) / size.h * vb.h; onPick(fromKm(x, y)); } else setSel(null); } };
  const selP = sel && items.find(p => p.id === sel);
  // Greedy screen-space clustering so overlapping pins stay clickable; a cluster zooms to its members.
  const clusters = [];
  for (const p of items) { const [x, y] = px(...toKm(p.lat, p.lng)); if (x < -40 || y < -20 || x > size.w + 40 || y > size.h + 20) continue; const c = !focus && clusters.find(k => Math.abs(k.x - x) < 58 && Math.abs(k.y - y) < 30); if (c) { c.items.push(p); c.x = (c.x * (c.items.length - 1) + x) / c.items.length; c.y = (c.y * (c.items.length - 1) + y) / c.items.length; } else clusters.push({ x, y, items: [p] }); }
  const zoomTo = ps => { const pts = ps.map(p => toKm(p.lat, p.lng)); let x0 = Math.min(...pts.map(p => p[0])) - .6, x1 = Math.max(...pts.map(p => p[0])) + .6, y0 = Math.min(...pts.map(p => p[1])) - .6, y1 = Math.max(...pts.map(p => p[1])) + .6; let w = Math.max(x1 - x0, 1.2), h = Math.max(y1 - y0, 1.2); const ar = size.w / size.h; if (w / h > ar) h = w / ar; else w = h * ar; w *= 1.5; h *= 1.5; setVb({ x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h }); };
  const o = origin && toKm(origin.lat, origin.lng);
  const ticks = Math.max(1, Math.round(vb.w / 6));
  return (<div className={cx('map', pickMode && 'picking')} ref={box} style={{ height }} onPointerDown={down} onPointerMove={move} onPointerUp={upH} onPointerCancel={upH} onWheel={e => { e.preventDefault(); const r = box.current.getBoundingClientRect(); zoom(e.deltaY > 0 ? 1.15 : .87, e.clientX - r.left, e.clientY - r.top); }} role="application" aria-label="Map of listings">
    <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs><pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="var(--map-grid)" stroke-width=".05" /></pattern>
        <radialGradient id="mtn"><stop offset="0" stop-color="var(--map-relief)" stop-opacity=".9" /><stop offset="1" stop-color="var(--map-relief)" stop-opacity="0" /></radialGradient></defs>
      <rect x="-60" y="-40" width="200" height="180" fill="var(--map-land)" />
      <ellipse cx="45" cy="45" rx="22" ry="48" fill="url(#mtn)" /><ellipse cx="55" cy="25" rx="16" ry="20" fill="url(#mtn)" />
      <rect x="-60" y="-40" width="200" height="180" fill="url(#grid)" />
      <path d={SEA} fill="var(--map-sea)" />
      <path d={ROAD} fill="none" stroke="var(--map-road)" stroke-width={vb.w / 260} stroke-linejoin="round" />
      {radius > 0 && o && (<circle cx={o[0]} cy={o[1]} r={radius} fill="var(--accent)" fill-opacity=".08" stroke="var(--accent)" stroke-width={vb.w / 400} stroke-dasharray={`${vb.w / 120} ${vb.w / 160}`} />)}
    </svg>
    {TOWNS.map(([n, la, ln]) => { const [x, y] = px(...toKm(la, ln)); return (<span className="town" key={n} style={{ left: x, top: y }}>{n}</span>); })}
    <span className="sea-label" style={{ left: px(15, 0)[0], top: px(0, 50)[1] }}>Mediterranean Sea</span>
    {o && (radius || !focus) && (() => { const [x, y] = px(...o); return (<span className="origin" style={{ left: x, top: y }} title={origin.label}><i></i><b>{origin.label}</b></span>); })()}
    {clusters.map(c => c.items.length === 1 ? (() => { const p = c.items[0]; return (<button type="button" key={p.id} className={cx('pin', (sel === p.id || (focus && focus.id === p.id)) && 'on', p.tour && 'has-tour', p.status !== 'available' && 'dim')} style={{ left: c.x, top: c.y }} onClick={() => focus ? null : setSel(p.id)} aria-label={p.title + ', ' + priceText(p)}>{focus ? (<Icon n="home" s={16} w={2} />) : pinLabel(p)}</button>); })()
      : (<button type="button" key={'c' + c.items.map(p => p.id).join()} className={cx('pin cluster', c.items.some(p => p.id === sel) && 'on')} style={{ left: c.x, top: c.y }} onClick={() => zoomTo(c.items)} aria-label={`${c.items.length} homes here — zoom in`}><b>{c.items.length}</b> homes</button>))}
    <div className="map-ctl"><button type="button" aria-label="Zoom in" onClick={() => zoom(.7)}><Icon n="plus" s={18} /></button><button type="button" aria-label="Zoom out" onClick={() => zoom(1.4)}><Icon n="minus" s={18} /></button><button type="button" aria-label="Fit all results" onClick={refit}><Icon n="locate" s={18} /></button></div>
    <div className="map-scale"><i style={{ width: size.w / vb.w * ticks }}></i>{ticks} km</div>
    {pickMode && (<div className="map-hint">Tap the map to set your search point</div>)}
    <span className="map-note">Simulated map</span>
    {selP && (<div className="map-card" onClick={() => go('listing-' + selP.id)} role="link" tabIndex={0} onKeyDown={e => e.key === 'Enter' && go('listing-' + selP.id)}><Img src={photoOf(selP, 0)} alt="" /><div><div className="price">{priceLabel(selP)}</div><b>{selP.title}</b><small>{selP.hood}, {selP.city}{selP.dist != null ? ' · ' + fmtKm(selP.dist) : ''}</small><Specs p={selP} /><div className="card-meta"><Fresh p={selP} /><VerifyMini p={selP} /></div></div><button type="button" className="icon-btn" aria-label="Close preview" onClick={e => { e.stopPropagation(); setSel(null); }}><Icon n="x" s={18} /></button></div>)}
  </div>);
}
