'use client';
import { useApp } from '../../app-shell/context';
import { fmtUSD, plural, priceText, usd } from '../../domain/format';
import { STATUS, areaStats, byId, personOf, photoOf, quality, verifyCount } from '../../domain/listing';
import { Fresh, VerifyMini } from '../listings/components';
import { useState } from 'react';
import { Icon } from '../../ui/icons';
import { Modal, Switch } from '../../ui/primitives';

/* ---------- comparison ---------- */
export function ComparePage() {
  const { compare, setCompare, toggleCompare, go, favs, recent } = useApp();
  const [diff, setDiff] = useState(false), [adding, setAdding] = useState(false);
  const ps = compare.map(byId).filter(Boolean);
  if (!ps.length) return (<main className="page band"><div className="sec-h page-h"><div><h1>Compare homes</h1><p className="muted">See up to four homes side by side</p></div></div>
    <div className="empty"><Icon n="compare" s={36} /><h3>Nothing to compare yet</h3><p className="muted">Use the compare button on listing cards or details pages, or start from your saved homes.</p><div className="modal-f" style={{ justifyContent: 'center' }}>{favs.length > 1 && (<button type="button" className="btn ghost" onClick={() => setCompare(favs.slice(0, 4))}>Compare saved homes</button>)}<button type="button" className="btn primary" onClick={() => go('search')}>Browse homes</button></div></div></main>);
  const yes = b => b ? (<span className="yes"><Icon n="check" s={16} w={2.2} />Yes</span>) : (<span className="no">—</span>);
  const best = (vals, dir) => { const n = vals.filter(v => typeof v === 'number' && !isNaN(v)); if (n.length < 2) return -1; const t = dir === 'min' ? Math.min(...n) : Math.max(...n); return n.filter(v => v === t).length === n.length ? -1 : vals.indexOf(t); };
  const furn = { furnished: 'Furnished', semi: 'Partly', unfurnished: 'Unfurnished' };
  const rows: any[] = [
    ['Price', p => priceText(p), p => usd(p), 'min'],
    ['Price per m²', p => p.size ? fmtUSD(usd(p) / p.size) + (p.deal === 'rent' ? '/mo' : '') : '—', p => p.size ? usd(p) / p.size : NaN, 'min'],
    ['vs. area average', p => { const s = areaStats(p); return s ? (Math.abs(s.diff) <= 5 ? 'In line' : `${Math.abs(s.diff)}% ${s.diff > 0 ? 'above' : 'below'}`) : '—'; }, p => { const s = areaStats(p); return s ? s.diff : NaN; }, 'min'],
    ['Location', p => `${p.hood}, ${p.city}`], ['District', p => p.district], ['Type', p => `${p.type} · ${p.deal === 'rent' ? 'rent' : 'sale'}`], ['Status', p => STATUS[p.status].label],
    ['Living area', p => p.size + ' m²', p => p.size, 'max'], ['Plot', p => p.plot ? p.plot.toLocaleString() + ' m²' : '—'],
    ['Bedrooms', p => p.beds || '—', p => p.beds, 'max'], ['Bathrooms', p => p.baths || '—', p => p.baths, 'max'], ['Parking', p => p.parking || '—', p => p.parking, 'max'],
    ['Furnishing', p => p.type === 'Land' ? '—' : furn[p.furnished]], ['Floor', p => p.type === 'Land' ? '—' : p.floor > 0 ? p.floor : 'Ground'], ['Year built', p => p.year || '—'],
    ['Balcony', p => yes(p.balcony), p => +p.balcony, 'max'], ['Garden', p => yes(p.garden), p => +p.garden, 'max'], ['Pool', p => yes(p.pool), p => +p.pool, 'max'], ['Sea view', p => yes(p.seaView), p => +p.seaView, 'max'], ['24/7 generator', p => yes(p.generator), p => +p.generator, 'max'],
    ['3D walkthrough', p => yes(p.tour), p => +p.tour, 'max'],
    ['Verification', p => (<VerifyMini p={p} />), p => verifyCount(p), 'max'],
    ['Last confirmed', p => (<Fresh p={p} />), p => -(p.confirmed ?? 999), 'max'],
    ['Advertiser', p => { const a = personOf(p); return a ? `${a.kind === 'owner' ? 'Owner' : 'Agent'} · ${a.name}` : '—'; }],
    ['Response rate', p => { const a = personOf(p); return a && a.respRate != null ? a.respRate + '%' : '—'; }, p => { const a = personOf(p); return a && a.respRate != null ? a.respRate : NaN; }, 'max'],
    ['Listing quality', p => quality(p).score + '/100', p => quality(p).score, 'max'],
  ];
  const shown = rows.filter(r => !diff || new Set(ps.map(p => { const v = r[1](p); return typeof v === 'object' ? JSON.stringify(r[2] ? r[2](p) : '') : String(v); })).size > 1);
  const pool = [...new Set([...favs, ...recent])].filter(id => !compare.includes(id)).map(byId).filter(Boolean);
  return (<main className="page band compare-page">
    <div className="sec-h page-h"><div><h1>Compare homes</h1><p className="muted">{plural(ps.length, 'home')} side by side · best value in each row is highlighted</p></div>
      <div className="coll-actions"><Switch id="cmp-diff" on={diff} onChange={setDiff} label="Only differences" /><button type="button" className="btn ghost sm" onClick={() => setCompare([])}>Clear</button></div></div>
    <div className="cmp-wrap" tabIndex={0} aria-label="Comparison table, scroll sideways on small screens"><table className="cmp" style={{ '--n': ps.length + (ps.length < 4 ? 1 : 0) } as React.CSSProperties}>
      <thead><tr><th scope="col" className="rh"><span className="sr">Attribute</span></th>{ps.map(p => (<th scope="col" key={p.id}><div className="cmp-head"><button type="button" className="cmp-img" onClick={() => go('listing-' + p.id)}><img src={photoOf(p, 0)} alt="" /></button><button type="button" className="icon-btn cmp-x" aria-label={'Remove ' + p.title} onClick={() => toggleCompare(p.id)}><Icon n="x" s={16} /></button><b>{p.title}</b><div className="cmp-btns"><button type="button" className="link sm" onClick={() => go('listing-' + p.id)}>Details</button>{p.tour && (<button type="button" className="link sm" onClick={() => go('tour-' + p.id)}>3D tour</button>)}</div></div></th>))}
        {ps.length < 4 && (<th scope="col" className="cmp-add"><button type="button" className="add-col" onClick={() => setAdding(true)}><Icon n="plus" s={22} /><span>Add a home</span></button></th>)}</tr></thead>
      <tbody>{shown.map(([label, fmt, val, dir]) => { const b = val ? best(ps.map(val), dir) : -1; return (<tr key={label}><th scope="row" className="rh">{label}</th>{ps.map((p, k) => (<td key={p.id} className={k === b ? 'best' : ''}>{fmt(p)}</td>))}{ps.length < 4 && (<td className="cmp-add"></td>)}</tr>); })}</tbody>
    </table></div>
    {diff && shown.length === 0 && (<p className="muted">These homes are identical on every compared attribute.</p>)}
    {adding && (<Modal title="Add a home to compare" onClose={() => setAdding(false)}><div className="modal-b">{pool.length ? (<ul className="pick-list">{pool.slice(0, 10).map(p => (<li key={p.id}><button type="button" className="pick-row" onClick={() => { toggleCompare(p.id); setAdding(false); }}><img src={photoOf(p, 0)} alt="" /><span><b>{p.title}</b><small>{priceText(p)} · {p.hood}</small></span><Icon n="plus" s={18} /></button></li>))}</ul>) : (<p className="muted">Save or view a few homes first — they’ll appear here.</p>)}<div className="modal-f"><button type="button" className="btn ghost" onClick={() => { setAdding(false); go('search'); }}>Browse all homes</button></div></div></Modal>)}
  </main>);
}
