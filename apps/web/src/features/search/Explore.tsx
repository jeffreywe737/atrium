'use client';
import { Footer } from '../../app-shell/Nav';
import { useApp } from '../../app-shell/context';
import { PROPS } from '../../data/seed';
import { applyFilters, dealWord, defaultFilters, describeFilters, originOf, switchDeal } from '../../domain/filters';
import { cx, daysSince, plural } from '../../domain/format';
import { byId, isVerified, photoOf } from '../../domain/listing';
import { DealSelect, PropertyCard } from '../listings/components';
import { Results, SearchBox } from './SearchView';
import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../../ui/icons';
import { Carousel, Seg } from '../../ui/primitives';

/* ---------- explore / home ---------- */
export const CATS: any[] = [['all', 'All homes', 'home'], ['Apartment', 'Apartments', 'building'], ['Villa', 'Villas', 'pool'], ['House', 'Houses', 'leaf'], ['Penthouse', 'Penthouses', 'layers'], ['tour', '3D tours', 'tour'], ['sea', 'Sea view', 'sea'], ['pool', 'Pools', 'pool'], ['mountain', 'Mountain', 'sun'], ['owner', 'Owner direct', 'userCheck'], ['new', 'Off-plan', 'box'], ['Land', 'Land', 'area'], ['Commercial', 'Commercial', 'store']];
export const CAT_PATCH: Record<string, any> = { Apartment: { types: ['Apartment'] }, Villa: { types: ['Villa'] }, House: { types: ['House'] }, Penthouse: { types: ['Penthouse'] }, Land: { types: ['Land'] }, Commercial: { types: ['Commercial'] }, tour: { tourOnly: true }, sea: { seaView: true }, pool: { pool: true }, mountain: { district: 'Metn', region: 'Mount Lebanon' }, owner: { advertiser: 'owner' }, new: { completion: 'under-construction' } };
export const POPULAR: any[] = [
  ['Achrafieh', { hood: 'Achrafieh', city: 'Beirut', district: 'Beirut', region: 'Beirut' }, 'Beirut'], ['Gemmayzeh', { hood: 'Gemmayzeh', city: 'Beirut', district: 'Beirut', region: 'Beirut' }, 'Beirut'],
  ['Hamra', { hood: 'Hamra', city: 'Beirut', district: 'Beirut', region: 'Beirut' }, 'Beirut'], ['Ras Beirut', { hood: 'Ras Beirut', city: 'Beirut', district: 'Beirut', region: 'Beirut' }, 'Beirut'],
  ['Metn', { district: 'Metn', region: 'Mount Lebanon' }, 'Mount Lebanon'], ['Jounieh', { city: 'Jounieh', district: 'Keserwan', region: 'Keserwan-Jbeil' }, 'Keserwan'],
  ['Byblos', { city: 'Byblos', district: 'Jbeil', region: 'Keserwan-Jbeil' }, 'Jbeil'], ['Batroun', { district: 'Batroun', region: 'North' }, 'North'],
];
export function Explore() {
  const { filters, setFilters, go, favs, recent, savedSearches, runSavedSearch } = useApp();
  const [q, setQ] = useState(''); const [view, setView] = useState('list');
  const [cat, setCat] = useState('all');
  const deal = filters.deal;
  const setDeal = d => setFilters(switchDeal({ ...defaultFilters(d), origin: filters.origin }, d));
  const base = { ...defaultFilters(deal), origin: filters.origin };
  const pool = applyFilters(base);
  const origin = originOf(filters);
  const featured = pool.filter(p => p.featured);
  const tours = pool.filter(p => p.tour).slice(0, 10);
  const verified = pool.filter(p => isVerified(p) && p.confirmed <= 7).slice(0, 10);
  const recentAdded = [...pool].sort((a, b) => a.added - b.added).slice(0, 8);
  const favP = favs.map(byId).filter(Boolean);
  const rec = useMemo(() => {
    const tw = {}, rw = {}; favP.forEach(p => { tw[p.type] = (tw[p.type] || 0) + 2; rw[p.district] = (rw[p.district] || 0) + 1; });
    return pool.filter(p => !favs.includes(p.id)).map(p => ({ p, s: (tw[p.type] || 0) + (rw[p.district] || 0) + (p.tour ? .5 : 0) + (isVerified(p) ? .4 : 0) - p.dist / 100 })).sort((a, b) => b.s - a.s).slice(0, 8).map(x => x.p);
  }, [favs.join(), deal, PROPS.length]);
  const searchFor = patch => { setFilters({ ...base, ...(patch || {}) }); go('search'); };
  const submit = (text, patch) => { setFilters({ ...base, ...(patch || {}), q: patch ? '' : text }); go('search'); };
  const pillars: any[] = [['search', 'Explore', 'Search by region, district, city or neighbourhood — on a list or a map.', () => go('search')], ['shieldCheck', 'Verify', 'Four distinct checks, each explained. See when a listing was last confirmed.', () => go('trust')], ['compare', 'Compare', 'Put up to four homes side by side and share the shortlist with family.', () => go('compare')], ['tour', 'Walk through', 'Move room to room in a 3D walkthrough before you book a visit.', () => searchFor({ tourOnly: true })]];
  const popCount = patch => applyFilters({ ...base, ...patch }).length;
  const catList = useMemo(() => applyFilters({ ...base, ...(CAT_PATCH[cat] || {}) }), [cat, deal, PROPS.length]);
  useEffect(() => { // gentle reveal of sections as they scroll into view
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const els = [...document.querySelectorAll<HTMLElement>('.explore > section.band')]; els.forEach(e => e.classList.add('rv'));
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(e => io.observe(e)); return () => io.disconnect();
  }, [deal]);
  return (<main className="page explore">
    <section className="home-top">
      <h1>Find your place in Lebanon</h1>
      <p className="muted">Real photos, verified listings and 360° walkthroughs — from Batroun to Saida.</p>
      <div className="pill-search"><DealSelect id="home-deal" value={deal} onChange={setDeal} /><SearchBox big value={q} onChange={setQ} onSubmit={submit} /></div>
    </section>
    <nav className="cats" aria-label="Browse by category">{CATS.map(([k, l, ic]) => (<button type="button" key={k} className={cx('cat', cat === k && 'on')} aria-pressed={cat === k} onClick={() => setCat(k)}><Icon n={ic} s={24} w={1.5} /><span>{l}</span></button>))}</nav>
    <section className="band cat-band"><div className="sec-h"><div><h2>{(CATS.find(c => c[0] === cat) || CATS[0])[1] === 'All homes' ? dealWord(deal, 'title') : (CATS.find(c => c[0] === cat) || CATS[0])[1]}</h2><p className="muted">{plural(catList.length, 'listing')} in Lebanon</p></div><button type="button" className="link" onClick={() => searchFor(CAT_PATCH[cat] || {})}>Show all<Icon n="chevR" s={16} /></button></div>
      {catList.length ? (<div className="grid">{catList.slice(0, 8).map(p => (<PropertyCard key={p.id} p={p} dist={p.dist} />))}</div>) : (<p className="muted">No listings in this category {dealWord(deal, 'in')} yet.</p>)}</section>
    {savedSearches.length > 0 && (<section className="band tight"><div className="sec-h"><div><h2>Your saved searches</h2></div><button type="button" className="link" onClick={() => go('profile-searches')}>Manage<Icon n="chevR" s={16} /></button></div>
      <div className="ss-row">{savedSearches.slice(0, 4).map(s => { const n = applyFilters(s.filters).length, fresh = applyFilters(s.filters).filter(p => p.added < daysSince(s.created) || p.mine && p.createdAt > s.created).length; return (<button type="button" key={s.id} className="ss-card" onClick={() => runSavedSearch(s.id)}><b>{s.name}</b><small>{describeFilters(s.filters)}</small><span>{plural(n, 'home')}{fresh > 0 ? <> · <em>{fresh} new</em></> : ''}</span></button>); })}</div></section>)}
    <section className="band">
      <div className="sec-h"><div><h2>Featured {deal === 'rent' ? 'rentals' : 'homes'}</h2><p className="muted">Chosen for photo quality, completeness and verification</p></div><button type="button" className="link" onClick={() => searchFor({})}>See all {pool.length}<Icon n="chevR" s={16} /></button></div>
      <Carousel label="Featured" items={featured} render={p => (<PropertyCard p={p} dist={p.dist} />)} />
    </section>
    <section className="band pillars-band"><div className="sec-h"><div><h2>Why Atrium</h2></div></div><div className="pillars">{pillars.map(([ic, t, d, fn], k) => (<button type="button" className="pillar" key={t} onClick={fn}><span className="pl-ic"><Icon n={ic} s={22} /></span><b>{t}</b><span>{d}</span></button>))}</div></section>
    <section className="band">
      <div className="sec-h"><div><h2>Walk through before you visit</h2><p className="muted">Homes with a 3D walkthrough</p></div><button type="button" className="link" onClick={() => searchFor({ tourOnly: true })}>All with tours<Icon n="chevR" s={16} /></button></div>
      <Carousel label="Homes with tours" items={tours} render={p => (<PropertyCard p={p} dist={p.dist} />)} />
    </section>
    <section className="band">
      <div className="sec-h"><div><h2>Popular locations</h2><p className="muted">{dealWord(deal, 'title')} by area</p></div></div>
      <div className="places">{POPULAR.map(([n, patch, sub]) => { const ex = PROPS.find(p => (patch.hood ? p.hood === patch.hood : patch.city ? p.city === patch.city : p.district === patch.district)); const c = popCount(patch); return (<button type="button" key={n} className="place" onClick={() => searchFor(patch)} disabled={!c}><img src={ex ? photoOf(ex, 0, 700) : ''} alt="" loading="lazy" /><span><b>{n}</b><small>{sub} · {plural(c, 'listing')}</small></span></button>); })}</div>
    </section>
    <section className="band">
      <div className="sec-h"><div><h2>Verified and confirmed this week</h2><p className="muted">Identity verified, inspected or documented, and availability confirmed in the last 7 days</p></div><button type="button" className="link" onClick={() => searchFor({ verifiedOnly: true, fresh: true })}>See all<Icon n="chevR" s={16} /></button></div>
      <Carousel label="Verified listings" items={verified} render={p => (<PropertyCard p={p} dist={p.dist} />)} />
    </section>
    <section className="band">
      <div className="sec-h"><div><h2>Recently added</h2><p className="muted">Newest on Atrium</p></div><button type="button" className="link" onClick={() => searchFor({ sort: 'recent' })}>Newest first<Icon n="chevR" s={16} /></button></div>
      <Carousel label="Recently added" items={recentAdded} render={p => (<PropertyCard p={p} dist={p.dist} />)} />
    </section>
    <section className="band">
      <div className="sec-h"><div><h2>Recommended for you</h2><p className="muted">{favP.length ? `Based on the ${plural(favP.length, 'home')} you saved` : 'Save a few homes and this list adapts to your taste'}</p></div></div>
      <Carousel label="Recommended" items={rec} render={p => (<PropertyCard p={p} dist={p.dist} />)} />
    </section>
    {recent.length > 0 && (<section className="band"><div className="sec-h"><div><h2>Recently viewed</h2></div></div><Carousel label="Recently viewed" items={recent.map(byId).filter(Boolean)} render={p => (<PropertyCard p={p} />)} /></section>)}
    <section className="band"><div className="sell-cta"><div><h2>Selling or renting out a property?</h2><p className="muted">Create a complete, transparent listing in a few steps. A live quality score tells you what buyers will be missing.</p></div><button type="button" className="btn primary" onClick={() => go('sell')}><Icon n="plus" s={18} />List a property</button></div></section>
    <section className="band">
      <div className="sec-h"><div><h2>All {dealWord(deal, 'short')}</h2><p className="muted">{plural(pool.length, 'listing')} · distances from {origin.label}</p></div><Seg small label="View" value={view} onChange={setView} options={[['list', <><Icon n="list" s={16} /> List</>], ['map', <><Icon n="map" s={16} /> Map</>]]} /></div>
      <Results items={pool} view={view} origin={origin} />
    </section>
    <Footer />
  </main>);
}
