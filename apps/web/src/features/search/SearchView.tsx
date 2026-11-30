'use client';
import type { AnyProps } from '../../ui/types';
import { useApp } from '../../app-shell/context';
import { ORIGINS, PLACES, PROPS, TYPES } from '../../data/seed';
import { store } from '../../data/store';
import { BOUNDS, DEALS, FEATURE_FILTERS, activeCount, applyFilters, dealWord, defaultFilters, describeFilters, filterChips, originOf, switchDeal } from '../../domain/filters';
import { cx, plural, priceText, usd } from '../../domain/format';
import { photoOf } from '../../domain/listing';
import { DealSelect, PropertyCard, SkeletonCard } from '../listings/components';
import { MapView } from './MapView';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../ui/icons';
import { Modal, Seg, Switch } from '../../ui/primitives';

/* ---------- search box with suggestions ---------- */
export function SearchBox({ value, onChange, onSubmit, big, autoFocus, id }: AnyProps) {
  const [open, setOpen] = useState(false), [hi, setHi] = useState(-1);
  const sugg = useMemo(() => {
    const q = value.trim().toLowerCase(); if (!q) return [];
    const seen = new Set(), out = [];
    for (const p of PLACES) for (const [k, kind, patch] of [[p.region, 'Region', { region: p.region }], [p.district, 'District', { district: p.district, region: p.region }], [p.city, 'City', { city: p.city, district: p.district, region: p.region }], [p.hood, 'Neighbourhood', { hood: p.hood, city: p.city, district: p.district, region: p.region }]])
      if (k.toLowerCase().includes(q) && !seen.has(k + kind)) { seen.add(k + kind); out.push({ text: k, kind, patch, sub: kind === 'Neighbourhood' ? p.city : kind === 'City' ? p.district + ' district' : kind === 'District' ? p.region : 'Lebanon' }); }
    for (const p of PROPS) if (p.title.toLowerCase().includes(q) && p.status !== 'draft') out.push({ text: p.title, kind: 'Listing', sub: p.hood + ', ' + p.city, id: p.id });
    return out.slice(0, 8);
  }, [value]);
  const { go } = useApp();
  const pick = s => { setOpen(false); if (s.id) return go('listing-' + s.id); onChange(''); onSubmit('', s.patch, s.text); };
  const lid = (id || 'q') + '-list';
  return (<form className={cx('searchbox', big && 'big')} role="search" onSubmit={e => { e.preventDefault(); setOpen(false); hi >= 0 && sugg[hi] ? pick(sugg[hi]) : onSubmit(value); }}>
    <Icon n="search" s={big ? 22 : 18} />
    <input id={id || (big ? 'hero-q' : 'q')} value={value} autoFocus={autoFocus} placeholder="City, district or neighbourhood — try “Byblos” or “Metn”" aria-label="Search by location or listing" autoComplete="off" role="combobox" aria-expanded={open && sugg.length > 0} aria-controls={lid} aria-autocomplete="list" aria-activedescendant={hi >= 0 ? lid + '-' + hi : null} onInput={e => { onChange(e.currentTarget.value); setOpen(true); setHi(-1); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setHi(Math.min(sugg.length - 1, hi + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setHi(Math.max(-1, hi - 1)); } if (e.key === 'Escape') setOpen(false); }} />
    {value && (<button type="button" className="icon-btn" aria-label="Clear search" onClick={() => { onChange(''); onSubmit(''); }}><Icon n="x" s={18} /></button>)}
    {big && (<button type="submit" className="btn primary">Search</button>)}
    {open && sugg.length > 0 && (<ul className="sugg" role="listbox" id={lid}>{sugg.map((s, i) => (<li key={s.text + s.kind} id={lid + '-' + i} role="option" aria-selected={i === hi} className={i === hi ? 'hi' : ''} onMouseDown={e => { e.preventDefault(); pick(s); }}><Icon n={s.id ? 'building' : 'pin'} s={16} /><span><b>{s.text}</b><small>{s.kind} · {s.sub}</small></span></li>))}</ul>)}
  </form>);
}
/* ---------- results (list / map) ---------- */
export function Results({ items, view, origin, radius, pickMode, onPick, empty, loading }: AnyProps) {
  const [sel, setSel] = useState<any>(null);
  if (view === 'map') return (<div className="map-split"><MapView items={items} origin={origin} radius={radius} pickMode={pickMode} onPick={onPick} height={'min(68vh, 640px)'} selected={sel} onSelect={setSel} />
    {items.length > 0 && (<div className="map-list" aria-label="Results on map">{items.map(p => (<button type="button" key={p.id} className={cx('ml-item', sel === p.id && 'on')} onClick={() => setSel(p.id)} onDoubleClick={() => location.hash = 'listing-' + p.id}><img src={photoOf(p, 0)} alt="" /><span><b>{priceText(p)}</b><small>{p.title}</small></span></button>))}</div>)}</div>);
  if (loading) return (<div className="grid">{[0, 1, 2, 3, 4, 5].map(i => (<SkeletonCard key={i} />))}</div>);
  if (!items.length) return empty;
  return (<div className="grid">{items.map(p => (<PropertyCard key={p.id} p={p} dist={p.dist} />))}</div>);
}
/* ---------- dual-handle price slider ---------- */
export function PriceRange({ f, set }: AnyProps) {
  if (f.deal === 'any') return (<div className="pr-any"><p className="muted sm">Sale prices and monthly rents use different ranges — choose one to set a price.</p><div className="chip-row">{[['buy', 'For sale'], ['rent', 'For rent']].map(([v, l]) => (<button type="button" key={v} className="chip" onClick={() => set({ deal: v, priceMin: BOUNDS[v].min, priceMax: BOUNDS[v].max })}>{l}</button>))}</div></div>);
  return (<PriceRangeInner f={f} set={set} />);
}
export function PriceRangeInner({ f, set }: AnyProps) {
  const b = BOUNDS[f.deal];
  const hist = useMemo(() => { const n = 24, bins = Array(n).fill(0); PROPS.filter(p => p.deal === f.deal).forEach(p => bins[Math.max(0, Math.min(n - 1, Math.floor((usd(p) - b.min) / (b.max - b.min) * n)))]++); const m = Math.max(1, ...bins); return bins.map(v => v / m); }, [f.deal, PROPS.length]);
  const lo = (f.priceMin - b.min) / (b.max - b.min) * 100, hi = (f.priceMax - b.min) / (b.max - b.min) * 100;
  const parse = s => { const t = String(s).toLowerCase().replace(/[$,\s+]/g, ''); const m = t.match(/^([\d.]+)(k|m)?$/); if (!m) return NaN; return Math.round(parseFloat(m[1]) * (m[2] === 'm' ? 1e6 : m[2] === 'k' ? 1e3 : 1)); };
  const [tMin, setTMin] = useState(''), [tMax, setTMax] = useState(''), [bad, setBad] = useState('');
  useEffect(() => { setTMin(f.priceMin.toLocaleString('en-US')); setTMax(f.priceMax >= b.max ? b.max.toLocaleString('en-US') + '+' : f.priceMax.toLocaleString('en-US')); setBad(''); }, [f.priceMin, f.priceMax, f.deal]);
  const commitMin = () => { const v = parse(tMin); if (isNaN(v)) { setBad('min'); return; } set({ priceMin: Math.max(b.min, Math.min(v, f.priceMax - b.step)) }); };
  const commitMax = () => { const v = parse(tMax); if (isNaN(v)) { setBad('max'); return; } set({ priceMax: Math.min(b.max, Math.max(v, f.priceMin + b.step)) }); };
  return (<div className="price-range">
    <div className="hist" aria-hidden="true">{hist.map((h, i) => (<i key={i} style={{ height: Math.max(4, h * 100) + '%' }} className={(i + .5) / hist.length * 100 >= lo && (i + .5) / hist.length * 100 <= hi ? 'in' : ''}></i>))}</div>
    <div className="dual"><div className="rail"></div><div className="fill" style={{ left: lo + '%', right: 100 - hi + '%' }}></div>
      <input type="range" id="pmin" aria-label="Minimum price" min={b.min} max={b.max} step={b.step} value={f.priceMin} onInput={e => set({ priceMin: Math.min(+e.currentTarget.value, f.priceMax - b.step) })} />
      <input type="range" id="pmax" aria-label="Maximum price" min={b.min} max={b.max} step={b.step} value={f.priceMax} onInput={e => set({ priceMax: Math.max(+e.currentTarget.value, f.priceMin + b.step) })} /></div>
    <div className="pr-fields"><label className="field sm"><span>Min (USD{f.deal === 'rent' ? '/mo' : ''})</span><div className="affix"><i>$</i><input id="pmin-t" inputMode="numeric" aria-invalid={bad === 'min'} value={tMin} onInput={e => setTMin(e.currentTarget.value)} onBlur={commitMin} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), commitMin())} /></div></label><span className="dash">–</span>
      <label className="field sm"><span>Max (USD{f.deal === 'rent' ? '/mo' : ''})</span><div className="affix"><i>$</i><input id="pmax-t" inputMode="numeric" aria-invalid={bad === 'max'} value={tMax} onInput={e => setTMax(e.currentTarget.value)} onBlur={commitMax} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), commitMax())} /></div></label></div>
    {bad && (<span className="ferr">Enter a number, e.g. 450000, 450k or 1.2m.</span>)}
  </div>);
}
/* ---------- location pickers (region → district → city → neighbourhood) ---------- */
export function LocationSelects({ v, set, idp = 'f', required }: AnyProps) {
  const regions = [...new Set(PLACES.map(p => p.region))];
  const districts = [...new Set(PLACES.filter(p => !v.region || p.region === v.region).map(p => p.district))];
  const cities = [...new Set(PLACES.filter(p => (!v.region || p.region === v.region) && (!v.district || p.district === v.district)).map(p => p.city))];
  const hoods = PLACES.filter(p => (!v.region || p.region === v.region) && (!v.district || p.district === v.district) && (!v.city || p.city === v.city)).map(p => p.hood);
  const any = required ? 'Select…' : null;
  return (<div className="loc-grid">
    <label className="field sm"><span>Region</span><select id={idp + '-region'} value={v.region} onChange={e => set({ region: e.currentTarget.value, district: '', city: '', hood: '' })}><option value="">{any || 'All regions'}</option>{regions.map(r => (<option key={r}>{r}</option>))}</select></label>
    <label className="field sm"><span>District</span><select id={idp + '-district'} value={v.district} onChange={e => { const d = e.currentTarget.value, pl = PLACES.find(p => p.district === d); set({ district: d, city: '', hood: '', region: pl ? pl.region : v.region }); }}><option value="">{any || 'Any district'}</option>{districts.map(c => (<option key={c}>{c}</option>))}</select></label>
    <label className="field sm"><span>City</span><select id={idp + '-city'} value={v.city} onChange={e => { const c = e.currentTarget.value, pl = PLACES.find(p => p.city === c); set({ city: c, hood: '', district: pl ? pl.district : v.district, region: pl ? pl.region : v.region }); }}><option value="">{any || 'Any city'}</option>{cities.map(c => (<option key={c}>{c}</option>))}</select></label>
    <label className="field sm"><span>Neighbourhood</span><select id={idp + '-hood'} value={v.hood} onChange={e => { const h = e.currentTarget.value, pl = PLACES.find(p => p.hood === h && (!v.city || p.city === v.city)); set({ hood: h, city: pl ? pl.city : v.city, district: pl ? pl.district : v.district, region: pl ? pl.region : v.region }); }}><option value="">{any || 'Any'}</option>{[...new Set(hoods)].map(h => (<option key={h}>{h}</option>))}</select></label>
  </div>);
}
/* ---------- filter panel ---------- */
export function FilterPanel({ draft, setDraft, onApply, onReset, count, onClose, onPickMap }: AnyProps) {
  const set = patch => setDraft({ ...draft, ...patch });
  const num = (k, max, lbl) => (<Seg small label={lbl} value={draft[k]} onChange={v => set({ [k]: v })} options={[[0, 'Any'], ...Array.from({ length: max }, (_, i) => [i + 1, i + 1 + '+'])]} />);
  const sizeOpts = [0, 50, 80, 100, 150, 200, 300, 500, 1000, 2000];
  return (<div className="filters">
    <div className="filters-h"><h2>Filters</h2>{onClose && (<button type="button" className="icon-btn" aria-label="Close filters" onClick={onClose}><Icon n="x" /></button>)}</div>
    <div className="filters-body">
      <div className="fgroup"><h3>Purpose</h3><div className="radio-list" role="radiogroup" aria-label="Purpose">{DEALS.map(([v, l]) => (<label key={v} className={'radio-opt' + (draft.deal === v ? ' on' : '')}><input type="radio" name="f-deal" value={v} checked={draft.deal === v} onChange={() => setDraft(switchDeal(draft, v))} /><span>{l}</span><small>{applyFilters(switchDeal(draft, v)).length}</small></label>))}</div></div>
      <div className="fgroup"><h3>Price</h3><PriceRange f={draft} set={set} /></div>
      <div className="fgroup"><h3>Location</h3><LocationSelects v={draft} set={set} /></div>
      <div className="fgroup"><h3>Distance</h3>
        <label className="field sm"><span>From</span><select id="f-origin" value={draft.origin} onChange={e => set({ origin: e.currentTarget.value })}>{ORIGINS.map(o => (<option key={o.id} value={o.id}>{o.label}</option>))}{draft.custom && (<option value="custom">{draft.custom.label}</option>)}</select></label>
        {onPickMap && (<button type="button" className="link sm" onClick={onPickMap}><Icon n="locate" s={16} />Pick a point on the map</button>)}
        <div className="range-row"><input type="range" id="f-dist" aria-label="Maximum distance" min="0" max="80" step="1" value={draft.maxDist} onInput={e => set({ maxDist: +e.currentTarget.value })} /><output>{draft.maxDist ? 'Within ' + draft.maxDist + ' km' : 'Any distance'}</output></div>
      </div>
      <div className="fgroup"><h3>Property type</h3><div className="chips">{TYPES.map(t => { const on = draft.types.includes(t); return (<button type="button" key={t} className={cx('chip sm', on && 'on')} aria-pressed={on} onClick={() => set({ types: on ? draft.types.filter(x => x !== t) : [...draft.types, t] })}>{on && (<Icon n="check" s={14} w={2.2} />)}{t}</button>); })}</div></div>
      <div className="fgroup"><h3>Bedrooms</h3>{num('beds', 5, 'Bedrooms')}</div>
      <div className="fgroup"><h3>Bathrooms</h3>{num('baths', 4, 'Bathrooms')}</div>
      <div className="fgroup"><h3>Size</h3><div className="two"><label className="field sm"><span>Min m²</span><select id="f-minsize" value={draft.minSize} onChange={e => set({ minSize: +e.currentTarget.value })}>{sizeOpts.map(v => (<option key={v} value={v} disabled={draft.maxSize && v > draft.maxSize}>{v ? v + ' m²' : 'No min'}</option>))}</select></label>
        <label className="field sm"><span>Max m²</span><select id="f-maxsize" value={draft.maxSize} onChange={e => set({ maxSize: +e.currentTarget.value })}>{sizeOpts.map(v => (<option key={v} value={v} disabled={v && v < draft.minSize}>{v ? v + ' m²' : 'No max'}</option>))}</select></label></div></div>
      <div className="fgroup"><h3>Furnishing</h3><Seg small label="Furnishing" value={draft.furnished} onChange={v => set({ furnished: v })} options={[['', 'Any'], ['furnished', 'Furnished'], ['unfurnished', 'Unfurnished']]} /></div>
      <div className="fgroup"><h3>Features</h3><div className="chips">{FEATURE_FILTERS.map(([k, l, ic]) => (<button type="button" key={k} className={cx('chip sm', draft[k] && 'on')} aria-pressed={!!draft[k]} onClick={() => set({ [k]: !draft[k] })}><Icon n={draft[k] ? 'check' : ic} s={14} />{l}</button>))}</div></div>
      <div className="fgroup"><h3>Advertiser</h3><Seg small label="Advertiser" value={draft.advertiser} onChange={v => set({ advertiser: v })} options={[['', 'Anyone'], ['owner', 'Owners'], ['agent', 'Agents']]} /></div>
      <div className="fgroup"><h3>Availability</h3><Seg small label="Availability" value={draft.availability} onChange={v => set({ availability: v })} options={[['active', 'On market'], ['available', 'Available only'], ['all', 'Include closed']]} />
        <p className="tiny muted">“On market” includes listings under offer. “Include closed” adds rented and sold homes.</p></div>
      <div className="fgroup">
        <Switch id="f-tour" on={draft.tourOnly} onChange={v => set({ tourOnly: v })} label="Has a 3D walkthrough" />
        <Switch id="f-ver" on={draft.verifiedOnly} onChange={v => set({ verifiedOnly: v })} label="Verified listings" sub="Identity verified and property visited or documents reviewed" />
        <Switch id="f-fresh" on={draft.fresh} onChange={v => set({ fresh: v })} label="Confirmed in the last 7 days" />
      </div>
      <div className="fgroup"><h3>Completion & payment</h3><Seg small label="Completion" value={draft.completion} onChange={v => set({ completion: v })} options={[['', 'Any'], ['ready', 'Ready'], ['under-construction', 'Under construction']]} />
        <Switch id="f-inst" on={draft.installments} onChange={v => set({ installments: v })} label="Payment in installments" /><Switch id="f-neg" on={draft.negotiable} onChange={v => set({ negotiable: v })} label="Price negotiable" /></div>
    </div>
    <div className="filters-f"><button type="button" className="btn ghost" onClick={onReset}>Reset</button><button type="button" className="btn primary grow" onClick={onApply}>{count === 0 ? 'No matches — adjust filters' : `Show ${plural(count, 'home')}`}</button></div>
  </div>);
}
/* ---------- search page ---------- */
export function SaveSearchModal({ filters, onClose }: AnyProps) {
  const { saveSearch } = useApp(); const [name, setName] = useState(describeFilters(filters).replace(/^(Buy|Rent) · /, '$1: ').slice(0, 48)); const [alerts, setAlerts] = useState(true);
  return (<Modal title="Save this search" onClose={onClose} sub={describeFilters(filters)}>
    <form className="modal-b" onSubmit={e => { e.preventDefault(); if (!name.trim()) return; saveSearch(name.trim(), filters, alerts); onClose(); }}>
      <label className="field"><span>Name</span><input id="ss-name" value={name} onInput={e => setName(e.currentTarget.value)} maxLength={60} required /></label>
      <Switch id="ss-alert" on={alerts} onChange={setAlerts} label="Notify me about new matches" sub="Shown in your notifications (simulated)" />
      <div className="modal-f"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn primary" disabled={!name.trim()}>Save search</button></div>
    </form></Modal>);
}
export function SearchView() {
  const { filters, setFilters, toast } = useApp();
  const [draft, setDraft] = useState(filters); const [sheet, setSheet] = useState(false); const [view, setView] = useState(store.get('view', 'list')); const [pick, setPick] = useState(false);
  const [loading, setLoading] = useState(false); const [saveOpen, setSaveOpen] = useState(false); const first = useRef(true);
  useEffect(() => setDraft(filters), [filters]);
  useEffect(() => { store.set('view', view); }, [view]);
  useEffect(() => { if (first.current) { first.current = false; return; } setLoading(true); const t = setTimeout(() => setLoading(false), 320); return () => clearTimeout(t); }, [filters]);
  useEffect(() => { if (!sheet) return; document.body.classList.add('modal-open'); const k = e => e.key === 'Escape' && setSheet(false); window.addEventListener('keydown', k); return () => { document.body.classList.remove('modal-open'); window.removeEventListener('keydown', k); }; }, [sheet]);
  const results = useMemo(() => applyFilters(filters), [filters, PROPS.length]);
  const draftCount = useMemo(() => applyFilters(draft).length, [draft]);
  const origin = originOf(filters);
  const apply = () => { setFilters(draft); setSheet(false); };
  const reset = () => { const d = { ...defaultFilters(filters.deal), sort: filters.sort, origin: filters.origin }; setDraft(d); setFilters(d); toast('Filters reset'); };
  const chips = filterChips(filters);
  const onPick = ll => { const custom = { ...ll, label: 'Pinned point', id: 'custom' }; const f = { ...filters, origin: 'custom', custom, sort: 'near', maxDist: filters.maxDist || 15 }; setFilters(f); setPick(false); toast('Search point set — nearest first, within ' + f.maxDist + ' km'); };
  const empty = (<div className="empty"><Icon n="search" s={36} /><h3>No homes match all of these filters</h3><p className="muted">Try widening the price range, removing a filter, or searching a nearby area.</p>
    {chips.length > 0 && (<div className="chips center-chips">{chips.slice(0, 4).map(([t, patch]) => (<button type="button" key={t} className="chip sm" onClick={() => setFilters({ ...filters, ...patch })}>Remove “{t}”</button>))}</div>)}
    <button type="button" className="btn primary" onClick={reset}>Reset all filters</button></div>);
  const panelProps = { draft, setDraft, onApply: apply, onReset: reset, count: draftCount, onPickMap: () => { setView('map'); setPick(true); setSheet(false); } };
  return (<main className="page search">
    <aside className="side-filters" aria-label="Filters"><FilterPanel {...panelProps} /></aside>
    <section className="results">
      <div className="results-top">
        <h1 className="sr">Search properties</h1>
        <SearchBox value={draft.q} onChange={v => setDraft({ ...draft, q: v })} onSubmit={(v, patch) => setFilters({ ...filters, ...(patch || {}), q: patch ? '' : v })} />
        <div className="toolbar">
          <button type="button" className="btn ghost filters-btn" onClick={() => setSheet(true)}><Icon n="sliders" s={18} />Filters{activeCount(filters) > 0 && (<span className="count">{activeCount(filters)}</span>)}</button>
          <DealSelect id="deal" cls="sort" value={filters.deal} onChange={d => setFilters(switchDeal(filters, d))} />
          <label className="sort"><span className="sr">Sort</span><select id="sort" value={filters.sort} onChange={e => setFilters({ ...filters, sort: e.currentTarget.value })}><option value="recent">Recently added</option><option value="confirmed">Recently confirmed</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="size-asc">Size: small to large</option><option value="size-desc">Size: large to small</option><option value="near">Nearest to {origin.label}</option></select></label>
          <Seg small cls="view-seg" label="View" value={view} onChange={v => { setView(v); setPick(false); }} options={[['list', <><Icon n="list" s={16} /><span className="hide-sm"> List</span></>], ['map', <><Icon n="map" s={16} /><span className="hide-sm"> Map</span></>]]} />
        </div>
        <div className="result-line"><span aria-live="polite"><b>{results.length}</b> {results.length === 1 ? 'home' : 'homes'} {dealWord(filters.deal, 'in')}{filters.sort === 'near' ? ' · nearest to ' + origin.label : ''}</span>
          <button type="button" className="link sm" onClick={() => setSaveOpen(true)}><Icon n="bell" s={16} />Save search</button>
          {view === 'map' && (<button type="button" className={cx('link sm', pick && 'on')} onClick={() => setPick(!pick)}><Icon n="locate" s={16} />{pick ? 'Cancel' : 'Set search point'}</button>)}</div>
        {chips.length > 0 && (<div className="active-chips">{chips.map(([t, patch]) => (<button type="button" key={t} className="chip on sm" onClick={() => setFilters({ ...filters, ...patch })} aria-label={'Remove filter ' + t}>{t}<Icon n="x" s={14} /></button>))}<button type="button" className="link sm" onClick={reset}>Clear all</button></div>)}
      </div>
      <Results items={results} view={view} origin={origin} radius={filters.maxDist} pickMode={pick} onPick={onPick} empty={empty} loading={loading} />
      {view === 'map' && results.length === 0 && empty}
    </section>
    {sheet && (<div className="scrim sheet-scrim" onMouseDown={e => e.target === e.currentTarget && setSheet(false)}><div className="sheet" role="dialog" aria-modal="true" aria-label="Filters"><FilterPanel {...panelProps} onClose={() => setSheet(false)} /></div></div>)}
    {saveOpen && (<SaveSearchModal filters={filters} onClose={() => setSaveOpen(false)} />)}
  </main>);
}
