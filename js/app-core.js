/* Atrium — core: state helpers, listing intelligence (freshness, verification, quality, duplicates),
   shared components, authentication, navigation shell, discovery, search & map. */
const { useState, useEffect, useRef, useMemo, useCallback, createContext, useContext, Fragment } = React;
const html = htm.bind(React.createElement);
const { PLACES, ORIGINS, AGENTS, OWNERS, PROPS, TYPES, AMEN, FLAG_LABEL, PALETTES } = window.ATRIUM_DATA;
const ART = window.ATRIUM_ART;
const byId = id => PROPS.find(p => p.id === id);
const PEOPLE = [...AGENTS, ...OWNERS];
const personById = id => {
  if (id && id.startsWith('ul:')) { // advertiser of a listing created by another account on this device
    const p = byId(id.slice(3)); if (!p) return null; const c = p.contact || {};
    return { id, kind: c.kind || 'owner', name: c.name || 'Advertiser', agency: c.agency, phone: c.phone, email: c.email, whatsapp: c.whatsapp, langs: ['Arabic', 'English'], tone: '#5d6a62', verified: false, respRate: null, respHrs: null, lastActive: 1, joined: new Date(p.createdAt || Date.now()).getFullYear() };
  }
  return PEOPLE.find(a => a.id === id);
};
/* The advertiser of a listing: an agency agent, a private owner, or (for user-created listings) the user. */
function personOf(p) {
  if (!p) return null;
  if (p.mine) { const c = p.contact || {}; return { id: 'me', kind: c.kind || 'owner', name: c.name || 'You', agency: c.agency, phone: c.phone, email: c.email, whatsapp: c.whatsapp, langs: [], tone: '#3346ff', verified: false, respRate: null, respHrs: null, lastActive: 0, joined: new Date().getFullYear(), mine: true }; }
  return personById(p.advertiser || p.agent);
}
const agentOf = personOf;
/* Photos: user uploads → illustrative Unsplash photos → procedural drawing. Any photo that fails to load
   is swapped for the procedural drawing by the global image-error handler below. */
const FALLBACK = new Map();
const unsplash = (u, w) => `https://images.unsplash.com/photo-${u}?auto=format&fit=crop&w=${w}&q=72`;
const photoCount = p => p.photos && p.photos.length ? p.photos.length : p.gallery ? p.gallery.length : 3;
function photoOf(p, i, w = 900) {
  if (p.photos && p.photos.length) return p.photos[i % p.photos.length];
  if (p.gallery && p.gallery.length) { const g = p.gallery[i % p.gallery.length], url = unsplash(g.u, w); if (!FALLBACK.has(url)) FALLBACK.set(url, ART.photo(p, i % 3)); return url; }
  return ART.photo(p, i % 3);
}
const photoLabel = (p, i) => p.gallery && !(p.photos && p.photos.length) ? p.gallery[i % p.gallery.length].label : 'Photo ' + (i + 1);
document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && FALLBACK.has(t.src)) { t.src = FALLBACK.get(t.src); t.classList.add('is-fallback'); } }, true);
const HERO_PHOTOS = ['1613490493576-7fde63acd811', '1600210492486-724fe5c67fb0', '1512917774080-9991f1c4c750', '1616594039964-ae9021a400a0'];

/* ---------- storage (every access guarded) ---------- */
const store = {
  get(k, d, ses) { try { const v = (ses ? sessionStorage : localStorage).getItem('atrium.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v, ses) { try { (ses ? sessionStorage : localStorage).setItem('atrium.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem('atrium.' + k); sessionStorage.removeItem('atrium.' + k); } catch (e) { } },
};
/* Not real security: a one-way hash so plain passwords never sit in localStorage of this prototype. */
async function hashPw(pw) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('atrium:' + pw)); return 'sha256:' + [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 2166136261; for (const c of 'atrium:' + pw) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return 'fnv:' + (h >>> 0).toString(16); }
}

/* ---------- formatting ---------- */
const LBP_RATE = 89500; // fixed illustrative rate used only to compare LBP-priced listings in filters
const usd = p => p.currency === 'LBP' ? p.price / LBP_RATE : p.price;
const fmtUSD = n => '$' + Math.round(n).toLocaleString('en-US');
const fmtMoney = (n, cur) => cur === 'LBP' ? 'LBP ' + Math.round(n).toLocaleString('en-US') : fmtUSD(n);
const fmtShort = n => n >= 1e6 ? '$' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 2).replace(/\.?0+$/, '') + 'M' : n >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + Math.round(n);
const priceLabel = p => p.deal === 'rent' ? html`${fmtMoney(p.price, p.currency)}<span class="per"> /mo</span>` : fmtMoney(p.price, p.currency);
const priceText = p => fmtMoney(p.price, p.currency) + (p.deal === 'rent' ? ' /mo' : '');
const pinLabel = p => p.currency === 'LBP' ? 'LBP' : p.deal === 'rent' ? fmtUSD(p.price) : fmtShort(p.price);
const fmtKm = d => d < 10 ? d.toFixed(1) + ' km' : Math.round(d) + ' km';
const ago = d => d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : d < 60 ? `${Math.round(d / 7)} weeks ago` : `${Math.round(d / 30)} months ago`;
const addedLabel = d => 'Added ' + ago(d);
const dayDate = d => { const t = new Date(); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() - d); return t; };
const fmtDate = (dt, o) => dt.toLocaleDateString('en-GB', o || { day: 'numeric', month: 'short', year: 'numeric' });
const daysSince = ts => Math.max(0, Math.floor((Date.now() - ts) / 864e5));
function haversine(a, b) { const R = 6371, t = x => x * Math.PI / 180; const dLat = t(b.lat - a.lat), dLng = t(b.lng - a.lng); const h = Math.sin(dLat / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
const cx = (...a) => a.filter(Boolean).join(' ');
const uid = p => (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const plural = (n, w, pl) => `${n} ${n === 1 ? w : (pl || w + 's')}`;

/* ---------- listing intelligence ---------- */
const STATUS = {
  available: { label: 'Available', cls: 'st-ok' }, 'under-offer': { label: 'Under offer', cls: 'st-warn' },
  rented: { label: 'Rented', cls: 'st-off' }, sold: { label: 'Sold', cls: 'st-off' }, draft: { label: 'Draft', cls: 'st-off' },
};
const VERIFY = [
  { k: 'identity', label: 'Identity verified', short: 'Identity', icon: 'userCheck', what: 'The advertiser’s government ID and phone number were checked against each other.', not: 'It does not confirm who owns the property.' },
  { k: 'visited', label: 'Property visited', short: 'Visited', icon: 'pinCheck', what: 'An Atrium field reviewer visited the address and recorded that the property exists and matches the listing photos and size.', not: 'It is not a structural, safety or legal inspection.' },
  { k: 'availability', label: 'Availability confirmed', short: 'Available', icon: 'circleCheck', what: 'The advertiser confirmed in the app that the property is still on the market.', not: 'It is self-declared and expires after 14 days without a new confirmation.' },
  { k: 'documents', label: 'Documents reviewed', short: 'Documents', icon: 'doc', what: 'Atrium reviewed a copy of a title deed or lease authorisation that names the advertiser or their client.', not: 'It is not a legal title search and does not guarantee ownership, title validity or legal compliance.' },
];
const verifyCount = p => VERIFY.filter(v => p.verify && p.verify[v.k] != null).length;
const isVerified = p => !!(p.verify && p.verify.identity != null && (p.verify.visited != null || p.verify.documents != null));
function freshness(p) {
  const c = p.confirmed;
  if (c == null) return { label: 'Not yet confirmed', cls: 'fr-stale', short: 'Unconfirmed' };
  if (c <= 7) return { label: c === 0 ? 'Confirmed today' : `Confirmed ${ago(c)}`, cls: 'fr-fresh', short: c === 0 ? 'Today' : c + 'd ago' };
  if (c <= 30) return { label: `Confirmed ${ago(c)}`, cls: 'fr-ok', short: Math.round(c / 7) + 'w ago' };
  return { label: `Last confirmed ${ago(c)}`, cls: 'fr-stale', short: 'Stale' };
}
function priceDrop(p) {
  const h = (p.history || []).filter(e => e.kind === 'price' && e.to < e.from && e.d <= 45).sort((a, b) => a.d - b.d)[0];
  return h ? { pct: Math.round((1 - h.to / h.from) * 100), from: h.from, d: h.d } : null;
}
/* Average price per m² for comparable listings (same deal, same city, else district), excluding land. */
function areaStats(p) {
  if (p.type === 'Land' || !p.size) return null;
  const pool = scope => PROPS.filter(x => x.id !== p.id && x.deal === p.deal && x.type !== 'Land' && x.size > 0 && scope(x));
  let comps = pool(x => x.city === p.city && x.hood === p.hood), area = p.hood;
  if (comps.length < 2) { comps = pool(x => x.city === p.city); area = p.city; }
  if (comps.length < 2) { comps = pool(x => x.district === p.district); area = p.district + ' district'; }
  if (comps.length < 2) return null;
  const avg = comps.reduce((s, x) => s + usd(x) / x.size, 0) / comps.length, mine = usd(p) / p.size;
  return { avg, mine, diff: Math.round((mine / avg - 1) * 100), n: comps.length, area };
}
/* Simulated duplicate detection: same neighbourhood & type, similar size, price and rooms. */
function duplicatesOf(p) {
  return PROPS.filter(x => x.id !== p.id && x.hood === p.hood && x.city === p.city && x.type === p.type && x.deal === p.deal && x.beds === p.beds &&
    Math.abs(x.size - p.size) / p.size <= .06 && Math.abs(usd(x) - usd(p)) / usd(p) <= .1);
}
/* Listing quality: every check is used for validation in the listing wizard and shown on details. */
function quality(p) {
  const nPhotos = p.photos ? p.photos.length : (p.mine && !p.genPhotos) ? 0 : (p.type === 'Land' || p.type === 'Commercial' ? 3 : 8); // generated: 3 exterior views (+5 rendered interiors)
  const loc = [p.region, p.district, p.city, p.hood, p.street].filter(Boolean).length;
  const land = p.type === 'Land', comm = p.type === 'Commercial';
  const c = [
    { k: 'title', label: 'Clear title', w: 10, ok: (p.title || '').trim().length >= 12, tip: 'Use at least 12 characters, e.g. “Bright 3-bed apartment in Achrafieh”.' },
    { k: 'desc', label: 'Detailed description', w: 18, ok: (p.desc || '').trim().length >= 160, part: Math.min(1, (p.desc || '').trim().length / 160), tip: 'Describe layout, condition, light, building and neighbourhood (160+ characters).' },
    { k: 'photos', label: 'At least 5 photos', w: 20, ok: nPhotos >= 5, part: Math.min(1, nPhotos / 5), tip: 'Add 5 or more recent photos, including every main room.' },
    { k: 'location', label: 'Complete location', w: 14, ok: loc === 5, part: loc / 5, tip: 'Region, district, city, neighbourhood and street address.' },
    { k: 'price', label: 'Price and currency', w: 12, ok: p.price > 0 && !!p.currency, tip: 'Enter the asking price and its currency.' },
    { k: 'details', label: 'Property details', w: 14, ok: land ? p.size > 0 : comm ? p.size > 0 && p.baths >= 0 : p.size > 0 && p.beds > 0 && p.baths > 0, tip: land ? 'Enter the plot size.' : 'Bedrooms, bathrooms and living area.' },
    { k: 'amenities', label: 'At least 3 features', w: 7, ok: (p.amenities || []).length >= 3, part: Math.min(1, (p.amenities || []).length / 3), tip: 'Tick features like parking, generator, balcony or sea view.' },
    { k: 'contact', label: 'Contact details', w: 5, ok: !p.mine || !!(p.contact && p.contact.name && (p.contact.phone || p.contact.email)), tip: 'Name plus a phone number or email.' },
  ];
  const score = Math.round(c.reduce((s, x) => s + x.w * (x.ok ? 1 : (x.part || 0)), 0));
  return { score, checks: c, grade: score >= 85 ? 'Excellent' : score >= 70 ? 'Good' : score >= 50 ? 'Fair' : 'Incomplete' };
}

/* ---------- filters ---------- */
const BOUNDS = { buy: { min: 0, max: 4000000, step: 10000 }, rent: { min: 0, max: 10000, step: 100 }, any: { min: 0, max: 4000000, step: 10000 } };
/* Purpose is a filter (like OLX): all listings, for sale, or for rent. */
const DEALS = [['any', 'All listings'], ['buy', 'For sale'], ['rent', 'For rent']];
const dealWord = (d, kind) => ({ any: { title: 'Homes for sale & rent', short: 'homes', in: 'for sale or rent' }, buy: { title: 'Homes for sale', short: 'homes for sale', in: 'for sale' }, rent: { title: 'Homes for rent', short: 'rentals', in: 'for rent' } }[d] || {})[kind];
const switchDeal = (f, d) => ({ ...f, deal: d, priceMin: BOUNDS[d].min, priceMax: BOUNDS[d].max });
function DealSelect({ value, onChange, cls, id }) { return html`<label class=${'deal-sel ' + (cls || '')}><span class="sr">Purpose</span><select id=${id} value=${value} onChange=${e => onChange(e.target.value)}>${DEALS.map(([v, l]) => html`<option key=${v} value=${v}>${l}</option>`)}</select></label>`; }
const defaultFilters = deal => ({ deal, q: '', priceMin: BOUNDS[deal].min, priceMax: BOUNDS[deal].max, region: '', district: '', city: '', hood: '', origin: 'downtown', custom: null, maxDist: 0, types: [], beds: 0, baths: 0, minSize: 0, maxSize: 0, furnished: '', parking: false, balcony: false, garden: false, pool: false, seaView: false, generator: false, tourOnly: false, verifiedOnly: false, advertiser: '', availability: 'active', fresh: false, completion: '', installments: false, negotiable: false, sort: 'recent' });
const withDefaults = f => ({ ...defaultFilters((f && BOUNDS[f.deal] && f.deal) || 'any'), ...(f || {}) });
function originOf(f) { return f.origin === 'custom' && f.custom ? f.custom : ORIGINS.find(o => o.id === f.origin) || ORIGINS[0]; }
const FEATURE_FILTERS = [['parking', 'Parking', 'car'], ['balcony', 'Balcony', 'sun'], ['garden', 'Garden', 'leaf'], ['pool', 'Pool', 'pool'], ['seaView', 'Sea view', 'sea'], ['generator', '24/7 generator', 'bolt']];
function matches(p, f, o, q) {
  const kind = (personOf(p) || {}).kind;
  return (f.deal === 'any' || p.deal === f.deal) && p.status !== 'draft' && usd(p) >= f.priceMin && (f.priceMax >= BOUNDS[f.deal].max || usd(p) <= f.priceMax) &&
    (!f.region || p.region === f.region) && (!f.district || p.district === f.district) && (!f.city || p.city === f.city) && (!f.hood || p.hood === f.hood) &&
    (!f.maxDist || p.dist <= f.maxDist) && (!f.types.length || f.types.includes(p.type)) &&
    (!f.beds || p.beds >= f.beds) && (!f.baths || p.baths >= f.baths) && (!f.minSize || p.size >= f.minSize) && (!f.maxSize || p.size <= f.maxSize) &&
    (!f.furnished || (f.furnished === 'furnished' ? p.furnished !== 'unfurnished' : p.furnished === 'unfurnished')) &&
    FEATURE_FILTERS.every(([k]) => !f[k] || (k === 'parking' ? p.parking > 0 : p[k])) &&
    (!f.tourOnly || p.tour) && (!f.verifiedOnly || isVerified(p)) && (!f.advertiser || kind === f.advertiser) &&
    (f.availability === 'all' || (f.availability === 'available' ? p.status === 'available' : p.status === 'available' || p.status === 'under-offer')) &&
    (!f.fresh || (p.confirmed != null && p.confirmed <= 7)) && (!f.completion || p.completion === f.completion) && (!f.installments || /nstallment/.test(p.payment || '')) && (!f.negotiable || p.negotiable) &&
    (!q || [p.title, p.city, p.hood, p.district, p.region, p.type, p.street].join(' ').toLowerCase().includes(q));
}
function applyFilters(f) {
  f = withDefaults(f); const o = originOf(f), q = f.q.trim().toLowerCase();
  const list = PROPS.map(p => ({ ...p, dist: haversine(o, p) })).filter(p => matches(p, f, o, q));
  const s = { 'price-asc': (a, b) => usd(a) - usd(b), 'price-desc': (a, b) => usd(b) - usd(a), 'size-asc': (a, b) => a.size - b.size, 'size-desc': (a, b) => b.size - a.size, near: (a, b) => a.dist - b.dist, recent: (a, b) => a.added - b.added, confirmed: (a, b) => (a.confirmed ?? 999) - (b.confirmed ?? 999) }[f.sort] || ((a, b) => a.added - b.added);
  return list.sort(s);
}
/* Human-readable chips for every active filter: [label, patch that clears it]. */
function filterChips(f) {
  f = withDefaults(f); const b = BOUNDS[f.deal], chips = [];
  if (f.deal !== 'any') chips.push([f.deal === 'rent' ? 'For rent' : 'For sale', { deal: 'any', priceMin: BOUNDS.any.min, priceMax: BOUNDS.any.max }]);
  if (f.q) chips.push(['“' + f.q + '”', { q: '' }]);
  if (f.priceMin > b.min || f.priceMax < b.max) chips.push([`${fmtShort(f.priceMin)} – ${f.priceMax >= b.max ? 'any' : fmtShort(f.priceMax)}`, { priceMin: b.min, priceMax: b.max }]);
  if (f.hood || f.city || f.district || f.region) chips.push([[f.hood, f.city !== f.hood && f.city, !f.city && f.district, !f.city && !f.district && f.region].filter(Boolean).join(', '), { region: '', district: '', city: '', hood: '' }]);
  if (f.maxDist) chips.push([`≤ ${f.maxDist} km from ${originOf(f).label}`, { maxDist: 0 }]);
  f.types.forEach(t => chips.push([t, { types: f.types.filter(x => x !== t) }]));
  if (f.beds) chips.push([f.beds + '+ beds', { beds: 0 }]); if (f.baths) chips.push([f.baths + '+ baths', { baths: 0 }]);
  if (f.minSize || f.maxSize) chips.push([f.minSize && f.maxSize ? `${f.minSize}–${f.maxSize} m²` : f.minSize ? f.minSize + ' m²+' : '≤ ' + f.maxSize + ' m²', { minSize: 0, maxSize: 0 }]);
  if (f.furnished) chips.push([f.furnished === 'furnished' ? 'Furnished' : 'Unfurnished', { furnished: '' }]);
  FEATURE_FILTERS.forEach(([k, l]) => f[k] && chips.push([l, { [k]: false }]));
  if (f.tourOnly) chips.push(['360° tour', { tourOnly: false }]); if (f.verifiedOnly) chips.push(['Verified', { verifiedOnly: false }]);
  if (f.advertiser) chips.push([f.advertiser === 'owner' ? 'Owner listings' : 'Agent listings', { advertiser: '' }]);
  if (f.availability !== 'active') chips.push([f.availability === 'available' ? 'Available only' : 'Incl. rented & sold', { availability: 'active' }]);
  if (f.fresh) chips.push(['Confirmed this week', { fresh: false }]);
  if (f.completion) chips.push([f.completion === 'ready' ? 'Ready to move in' : 'Under construction', { completion: '' }]); if (f.installments) chips.push(['Installments', { installments: false }]); if (f.negotiable) chips.push(['Negotiable', { negotiable: false }]);
  return chips;
}
const activeCount = f => filterChips({ ...withDefaults(f), q: '' }).length;
const describeFilters = f => { f = withDefaults(f); const c = filterChips(f).map(x => x[0]); return (c.length ? ' · ' + (f.deal === 'any' ? 'All listings · ' : '') + c.slice(0, 4).join(' · ') + (c.length > 4 ? ` +${c.length - 4}` : '') : 'All listings · all of Lebanon'); };

/* ---------- app context ---------- */
const Ctx = createContext(null);
const useApp = () => useContext(Ctx);

/* ---------- icons (one consistent 24px stroke set) ---------- */
const IC = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z',
  chat: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  bed: 'M3 18V6M3 13h18v5M21 13a3 3 0 0 0-3-3h-7v3M7 12a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z', bath: 'M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM6 12V6a2 2 0 0 1 3.6-1.2M7 19l-1 2M17 19l1 2',
  area: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  tour: 'M21 12c0 2.2-4 4-9 4s-9-1.8-9-4 4-4 9-4 9 1.8 9 4zM14 14l2 2-2 2M12 8V4', map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01', sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  x: 'M6 6l12 12M18 6 6 18', chevL: 'M15 6l-6 6 6 6', chevR: 'M9 6l6 6-6 6', chevD: 'M6 9l6 6 6-6', chevU: 'M6 15l6-6 6 6', arrowL: 'M19 12H5M11 18l-6-6 6-6', arrowR: 'M5 12h14M13 6l6 6-6 6',
  arrowUp: 'M12 19V5M5 12l7-7 7 7', arrowDown: 'M12 5v14M5 12l7 7 7-7',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', eyeOff: 'M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4', phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2', mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13', fs: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', fsx: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', play: 'M7 5l12 7-12 7z', pause: 'M8 5v14M16 5v14', logout: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z', check: 'M5 12l5 5 9-10', send: 'M4 12 20 4l-6 16-2-7z', locate: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3',
  car: 'M5 16h14M5 16v3M19 16v3M4 16l2-6h12l2 6M7.5 13h.01M16.5 13h.01', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  plan: 'M3 3h18v18H3zM3 12h8M11 3v6M15 12v9M15 16h6', building: 'M5 21V5l7-2v18M12 7h7v14M8 8h1M8 12h1M8 16h1M15 11h1M15 15h1M3 21h18', trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0', copy: 'M8 8h12v12H8zM4 16V4h12', video: 'M3 7h12v10H3zM15 10l6-3v10l-6-3', walk: 'M13 4a1.5 1.5 0 1 0 0-.01M10 21l2-6 3 3v3M9 12l2-4 4 2 2 3M8 9l-2 3',
  pool: 'M3 18c2 0 2-1 4.5-1s2.5 1 4.5 1 2-1 4.5-1 2.5 1 4.5 1M7 15V5a2 2 0 0 1 4 0M13 15V5a2 2 0 0 1 4 0M7 9h6', leaf: 'M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l7-7', fire: 'M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-3 5-3 8a6 6 0 0 0 6 6z',
  bolt: 'M13 3 5 14h6l-1 7 8-11h-6z', wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01', snow: 'M12 2v20M4 6l16 12M20 6 4 18', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', elevator: 'M5 3h14v18H5zM9 9l1.5-2L12 9M9 15l1.5 2 1.5-2M15 8v8',
  sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4', sea: 'M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M12 3v6M9 6l3-3 3 3',
  gym: 'M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12', box: 'M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10',
  shieldCheck: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5', userCheck: 'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 12.5-4.3M16 18l2 2 4-4',
  pinCheck: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM9 9.5l2 2 4-4', circleCheck: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 12l2.5 2.5 4.5-5',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2', doc: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5', flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  compare: 'M4 4h6v16H4zM14 4h6v16h-6M7 9v6M17 9v6', folder: 'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z', folderPlus: 'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM12 10.5v5M9.5 13h5',
  whatsapp: 'M20 12a8 8 0 0 1-11.8 7L4 20l1.1-4A8 8 0 1 1 20 12zM9.2 8.5c-.3 2.8 2.3 5.9 5.6 6.2l.9-1.4-1.9-1-.9.9c-1-.5-1.9-1.4-2.4-2.4l.9-.9-.9-1.9z',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3', edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9.5h.01',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5h.01', refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7', users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2', globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  camera: 'M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', store: 'M4 9l1.5-5h13L20 9M4 9h16v2a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0M5 12v8h14v-8M10 20v-5h4v5',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8h.01', trendDown: 'M3 7l7 7 4-4 7 7M21 11v6h-6', dots: 'M5 12h.01M12 12h.01M19 12h.01', help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01',
  ruler: 'M3 17 17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2', sofa: 'M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M3 11a2 2 0 0 1 2 2v2h14v-2a2 2 0 1 1 4 0v5H1v-5a2 2 0 0 1 2-2zM5 18v2M19 18v2',
  layers: 'M12 3 2 8l10 5 10-5zM2 13l10 5 10-5', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', door: 'M6 21V3h12v18M3 21h18M14 12h.01',
};
function Icon({ n, s = 20, w = 1.7, className, fill }) {
  return html`<svg class=${cx('ic', className)} width=${s} height=${s} viewBox="0 0 24 24" fill=${fill || 'none'} stroke="currentColor" stroke-width=${w} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${IC[n] || IC.check} /></svg>`;
}
const AMEN_ICON = { 'Swimming pool': 'pool', Pool: 'pool', Garden: 'leaf', Fireplace: 'fire', 'Solar panels': 'bolt', 'Solar water heating': 'sun', Garage: 'car', 'Covered parking': 'car', Parking: 'car', 'Fibre internet': 'wifi', 'Air conditioning': 'snow', 'Security system': 'shield', Elevator: 'elevator', 'Private elevator': 'elevator', '24/7 generator': 'bolt', 'Sea view': 'sea', Gym: 'gym', Storage: 'box', 'Storage room': 'box', 'Private terrace': 'sun', Terrace: 'sun', Balcony: 'sun', 'Smart home': 'wifi', 'Road access': 'car', 'Electricity at boundary': 'bolt', 'Street frontage': 'store', 'Accessible entrance': 'door', Furnished: 'sofa' };
const TYPE_ICON = { Apartment: 'building', House: 'home', Villa: 'leaf', Penthouse: 'layers', Land: 'area', Commercial: 'store' };

/* ---------- small shared pieces ---------- */
function Img({ src, alt, className, eager }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  if (bad || !src) return html`<div class=${cx('img-fallback', className)} role="img" aria-label=${alt || 'No image'}><${Icon} n="image" s=${28} /><span>Image unavailable</span></div>`;
  return html`<img class=${className} src=${src} alt=${alt} loading=${eager ? 'eager' : 'lazy'} decoding="async" onError=${() => { if (!FALLBACK.has(src)) setBad(true); }} />`;
}
function Avatar({ name, tone, size = 44, photo }) {
  const ini = (name || '?').split(' ').map(s => s[0]).slice(0, 2).join('');
  if (photo) return html`<img class="avatar" src=${photo} alt="" style=${{ width: size, height: size, objectFit: 'cover' }} />`;
  return html`<span class="avatar" aria-hidden="true" style=${{ width: size, height: size, background: tone || 'var(--accent)', fontSize: size * .38 }}>${ini}</span>`;
}
function FavButton({ id, big }) {
  const { favs, toggleFav } = useApp(); const on = favs.includes(id); const [pop, setPop] = useState(false);
  return html`<button type="button" class=${cx('fav', on && 'on', pop && 'pop', big && 'big')} aria-pressed=${on} aria-label=${on ? 'Remove from saved' : 'Save property'} title=${on ? 'Saved' : 'Save'}
    onClick=${e => { e.stopPropagation(); e.preventDefault(); toggleFav(id); setPop(true); setTimeout(() => setPop(false), 400); }}>
    <svg width=${big ? 22 : 20} height=${big ? 22 : 20} viewBox="0 0 24 24" fill=${on ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d=${IC.heart} /></svg></button>`;
}
function CompareToggle({ id, label }) {
  const { compare, toggleCompare } = useApp(); const on = compare.includes(id);
  return html`<button type="button" class=${cx('cmp-btn', on && 'on', label && 'lbl')} aria-pressed=${on} title=${on ? 'Remove from comparison' : 'Add to comparison'} aria-label=${on ? 'Remove from comparison' : 'Add to comparison'}
    onClick=${e => { e.stopPropagation(); toggleCompare(id); }}><${Icon} n=${on ? 'check' : 'compare'} s=${16} w=${on ? 2.2 : 1.7} />${label && html`<span>${on ? 'Comparing' : 'Compare'}</span>`}</button>`;
}
function Specs({ p }) {
  if (p.type === 'Land') return html`<div class="specs"><span><${Icon} n="area" s=${16} />${p.size.toLocaleString()} m² plot</span><span><${Icon} n="leaf" s=${16} />Buildable</span></div>`;
  if (p.type === 'Commercial') return html`<div class="specs"><span title="Size"><${Icon} n="area" s=${16} />${p.size} m²</span><span><${Icon} n="store" s=${16} />${p.floor > 0 ? 'Floor ' + p.floor : 'Street level'}</span>${p.parking > 0 && html`<span><${Icon} n="car" s=${16} />${p.parking}</span>`}</div>`;
  return html`<div class="specs"><span title="Bedrooms"><${Icon} n="bed" s=${16} />${p.beds} bd</span><span title="Bathrooms"><${Icon} n="bath" s=${16} />${p.baths} ba</span><span title="Size"><${Icon} n="area" s=${16} />${p.size} m²</span></div>`;
}
function StatusPill({ p, onImage }) {
  const s = STATUS[p.status] || STATUS.available;
  return html`<span class=${cx('status', s.cls, onImage && 'on-img')}><i></i>${s.label}</span>`;
}
function VerifyMini({ p }) {
  const n = verifyCount(p); if (!n) return html`<span class="vmini none" title="No verification checks yet">Unverified</span>`;
  return html`<span class="vmini" title=${VERIFY.filter(v => p.verify[v.k] != null).map(v => v.label).join(' · ')}>${VERIFY.map(v => html`<span key=${v.k} class=${p.verify[v.k] != null ? 'on' : ''}><${Icon} n=${v.icon} s=${14} w=${1.9} /></span>`)}<b>${isVerified(p) ? 'Verified' : n + '/4'}</b></span>`;
}
function TrustLine({ p }) {
  if (isVerified(p)) return html`<span class="trust-l on" title=${VERIFY.filter(v => p.verify[v.k] != null).map(v => v.label).join(' · ')}><${Icon} n="shieldCheck" s=${14} w=${1.9} />Verified</span>`;
  return null;
}
function Fresh({ p, long, compact }) { const f = freshness(p); return html`<span class=${cx('fresh', f.cls)} title=${f.label}><i></i>${long ? f.label : compact ? (f.cls === 'fr-stale' ? 'Stale' : 'Confirmed ' + (p.confirmed === 0 ? 'today' : p.confirmed + 'd ago')) : f.label.replace('Last confirmed', 'Confirmed')}</span>`; }
function AdvTag({ p }) { const a = personOf(p); if (!a) return null; return html`<span class=${cx('adv', a.kind)}>${a.kind === 'owner' ? 'Owner' : 'Agent'}</span>`; }
function PropertyCard({ p, dist, compact }) {
  const { go } = useApp(); const drop = priceDrop(p); const off = p.status === 'sold' || p.status === 'rented';
  return html`<article class=${cx('card', off && 'off')} onClick=${() => go('listing-' + p.id)} onKeyDown=${e => e.key === 'Enter' && e.target === e.currentTarget && go('listing-' + p.id)} tabIndex="0" aria-label=${`${p.title}, ${priceText(p)}`}>
    <div class="card-media">
      <${CardPhotos} p=${p} />
      <div class="badges">${p.status !== 'available' ? html`<${StatusPill} p=${p} onImage />` : p.completion === 'under-construction' ? html`<span class="badge uc">Off-plan · ${p.delivery}</span>` : drop ? html`<span class="badge drop"><${Icon} n="trendDown" s=${13} w=${2} />Reduced ${drop.pct}%</span>` : p.added <= 3 ? html`<span class="badge new">New</span>` : null}</div>
      ${p.tour && html`<span class="tour-mark" title="3D walkthrough available"><${Icon} n="tour" s=${14} w=${2} />3D tour</span>`}
      <${FavButton} id=${p.id} />
      ${!compact && html`<${CompareToggle} id=${p.id} />`}
    </div>
    <div class="card-body">
      <div class="card-eyebrow"><span class=${'deal-tag ' + p.deal}>${p.deal === 'rent' ? 'For rent' : 'For sale'}</span>${p.type} · ${p.hood}, ${p.city}${dist != null ? ' · ' + fmtKm(dist) : ''}</div>
      <h3>${p.title}</h3>
      <div class="price">${priceLabel(p)}</div>
      <${Specs} p=${p} />
      <div class="card-meta"><${TrustLine} p=${p} /><${Fresh} p=${p} compact /><${AdvTag} p=${p} /></div>
    </div>
  </article>`;
}
function CardPhotos({ p }) {
  const n = Math.min(5, photoCount(p)); const [i, setI] = useState(0); const t0 = useRef(null);
  const step = (e, d) => { e.stopPropagation(); e.preventDefault(); setI(k => (k + d + n) % n); };
  return html`<div class="cph" onTouchStart=${e => { t0.current = e.touches[0].clientX; }} onTouchEnd=${e => { if (t0.current == null) return; const dx = e.changedTouches[0].clientX - t0.current; t0.current = null; if (Math.abs(dx) > 40) { e.stopPropagation(); setI(k => (k + (dx < 0 ? 1 : -1) + n) % n); } }}>
    <${Img} key=${i} className="cph-img" src=${photoOf(p, i)} alt=${`${p.title} — ${photoLabel(p, i)}`} />
    ${n > 1 && html`<button type="button" class="cph-a l" aria-label="Previous photo" onClick=${e => step(e, -1)}><${Icon} n="chevL" s=${16} w=${2.2} /></button><button type="button" class="cph-a r" aria-label="Next photo" onClick=${e => step(e, 1)}><${Icon} n="chevR" s=${16} w=${2.2} /></button>
      <div class="cph-dots" aria-hidden="true">${Array.from({ length: n }, (_, k) => html`<i key=${k} class=${k === i ? 'on' : ''}></i>`)}</div>`}
  </div>`;
}
function SkeletonCard() { return html`<div class="card sk" aria-hidden="true"><div class="card-media shimmer"></div><div class="card-body"><i class="sk-l w40"></i><i class="sk-l w80"></i><i class="sk-l w60"></i></div></div>`; }
function Seg({ value, options, onChange, label, small, cls }) {
  return html`<div class=${cx('seg', small && 'small', cls)} role="radiogroup" aria-label=${label}>${options.map(([v, t]) => html`<button type="button" key=${String(v)} role="radio" aria-checked=${value === v} class=${value === v ? 'on' : ''} onClick=${() => onChange(v)}>${t}</button>`)}</div>`;
}
function Switch({ on, onChange, label, id, sub }) {
  return html`<label class="switch" for=${id}><input id=${id} type="checkbox" checked=${!!on} onChange=${e => onChange(e.target.checked)} /><span class="track"><span class="knob"></span></span><span class="sw-l">${label}${sub && html`<small>${sub}</small>`}</span></label>`;
}
function Modal({ title, onClose, children, wide, sub }) {
  const ref = useRef(); const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const prev = document.activeElement;
    const k = e => { if (e.key === 'Escape') close.current(); if (e.key === 'Tab' && ref.current) { const f = [...ref.current.querySelectorAll('button:not([disabled]),input,select,textarea,a[href]')]; if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } };
    window.addEventListener('keydown', k); const f = ref.current && ref.current.querySelector('input:not([type=checkbox]),textarea,select,button:not(.modal-x)'); f && f.focus();
    document.body.classList.add('modal-open');
    return () => { window.removeEventListener('keydown', k); document.body.classList.remove('modal-open'); prev && prev.focus && prev.focus(); };
  }, []);
  return html`<div class="scrim" onMouseDown=${e => e.target === e.currentTarget && onClose()}><div ref=${ref} class=${cx('modal', wide && 'wide')} role="dialog" aria-modal="true" aria-label=${title}>
    <header class="modal-h"><div><h2>${title}</h2>${sub && html`<p class="muted sub">${sub}</p>`}</div><button type="button" class="icon-btn modal-x" aria-label="Close" onClick=${onClose}><${Icon} n="x" /></button></header>${children}</div></div>`;
}
function Carousel({ items, render, label }) {
  const ref = useRef();
  const step = d => { const el = ref.current; if (!el) return; el.scrollBy({ left: d * el.clientWidth * .8, behavior: 'smooth' }); };
  if (!items.length) return html`<p class="muted empty-line">Nothing here yet.</p>`;
  return html`<div class="carousel" aria-label=${label}>
    <div class="carousel-nav"><button type="button" class="icon-btn" aria-label=${'Previous ' + label} onClick=${() => step(-1)}><${Icon} n="chevL" /></button><button type="button" class="icon-btn" aria-label=${'Next ' + label} onClick=${() => step(1)}><${Icon} n="chevR" /></button></div>
    <div class="track-x" ref=${ref} tabIndex="0" aria-label=${label} onKeyDown=${e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }}>${items.map(it => html`<div class="snap" key=${it.id}>${render(it)}</div>`)}</div>
  </div>`;
}
const SimNote = ({ children }) => html`<p class="simnote"><${Icon} n="info" s=${14} />${children || 'Simulated data for this prototype.'}</p>`;

/* ---------- authentication (simulated, stored in this browser only) ---------- */
function pwStrength(pw) {
  let s = 0; if (pw.length >= 8) s++; if (pw.length >= 12) s++; if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++; if (/\d/.test(pw)) s++; if (/[^A-Za-z0-9]/.test(pw)) s++;
  return [{ l: 'Too short', c: 0 }, { l: 'Weak', c: 1 }, { l: 'Fair', c: 2 }, { l: 'Good', c: 3 }, { l: 'Strong', c: 4 }, { l: 'Strong', c: 4 }][pw.length < 8 ? 0 : s];
}
function AuthScreen() {
  const { signIn } = useApp();
  const [mode, setMode] = useState('in'); // in | up | forgot | sent | reset
  const [f, setF] = useState({ name: '', email: store.get('lastEmail', ''), password: '', confirm: '', terms: false });
  const [show, setShow] = useState(false), [remember, setRemember] = useState(true), [errs, setErrs] = useState({}), [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const set = k => e => { setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); setErrs({ ...errs, [k]: '', form: '' }); };
  const validEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
  const switchMode = m => { setMode(m); setErrs({}); setNote(''); setShow(false); };
  async function submit(e) {
    e.preventDefault(); const email = f.email.trim().toLowerCase(); const E = {};
    const users = store.get('users', []);
    if (mode !== 'reset' && !validEmail(email)) E.email = 'Enter a valid email address, like name@example.com.';
    if (mode === 'forgot') { if (E.email) return setErrs(E); setBusy(true); return setTimeout(() => { setBusy(false); setMode('sent'); }, 600); }
    if (mode === 'up' || mode === 'reset') {
      if (mode === 'up' && f.name.trim().length < 2) E.name = 'Enter your full name.';
      if (f.password.length < 8) E.password = 'Use at least 8 characters.';
      if (f.confirm !== f.password) E.confirm = 'Passwords don’t match.';
      if (mode === 'up' && !f.terms) E.terms = 'Please accept the terms to continue.';
      if (mode === 'up' && !E.email && users.some(u => u.email === email)) E.email = 'An account with this email already exists on this device. Sign in instead.';
    } else if (!f.password) E.password = 'Enter your password.';
    if (Object.values(E).some(Boolean)) return setErrs(E);
    setBusy(true); const h = await hashPw(f.password);
    if (mode === 'reset') {
      const u = users.find(x => x.email === email);
      if (!u) { setBusy(false); return setErrs({ form: 'No account for this email exists in this browser.' }); }
      store.set('users', users.map(x => x.email === email ? { ...x, hash: h, password: undefined } : x));
      setBusy(false); setMode('in'); setF({ ...f, password: '', confirm: '' }); setNote('Password updated. Sign in with your new password.'); return;
    }
    if (mode === 'up') {
      store.set('users', [...users, { name: f.name.trim(), email, hash: h, created: Date.now() }]); store.set('lastEmail', email);
      return setTimeout(() => signIn({ name: f.name.trim(), email, created: Date.now(), isNew: true }, remember), 500);
    }
    const u = users.find(x => x.email === email);
    const ok = u && (u.hash ? u.hash === h : u.password === f.password);
    if (!ok) { setBusy(false); return setErrs({ form: 'That email and password don’t match an account in this browser.' }); }
    if (!u.hash) store.set('users', users.map(x => x === u ? { ...x, hash: h, password: undefined } : x)); // migrate v1 plain-text passwords
    store.set('lastEmail', email);
    setTimeout(() => signIn({ name: u.name, email: u.email, created: u.created }, remember), 450);
  }
  const strength = pwStrength(f.password);
  const err = k => errs[k] && html`<span class="ferr" id=${'e-' + k} role="alert">${errs[k]}</span>`;
  const pwField = (k, label, ac) => html`<label class="field"><span>${label}</span><div class="pw"><input id=${'au-' + k} type=${show ? 'text' : 'password'} autocomplete=${ac} value=${f[k]} onInput=${set(k)} aria-invalid=${!!errs[k]} aria-describedby=${errs[k] ? 'e-' + k : null} placeholder=${k === 'password' && mode !== 'in' ? 'At least 8 characters' : ''} />
    <button type="button" class="icon-btn" aria-label=${show ? 'Hide password' : 'Show password'} aria-pressed=${show} onClick=${() => setShow(!show)}><${Icon} n=${show ? 'eyeOff' : 'eye'} /></button></div>${err(k)}</label>`;
  const hero = unsplash('1613490493576-7fde63acd811', 1600); FALLBACK.set(hero, ART.photo(PROPS[6], 1));
  // TODO(backend): replace with Google Identity Services and Sign in with Apple JS; verify the ID token server-side.
  const provider = name => { setErrs({ form: '' }); setNote(''); setErrs({ form: `${name} sign-in isn’t connected yet — it will be enabled when the backend is ready. Use email for now.` }); };
  return html`<main class="auth page">
    <section class="auth-art" aria-hidden="true"><img src=${hero} alt="" /><div class="auth-art-copy"><div class="brand light"><span class="logo"></span>Atrium</div><p class="auth-quote">Explore. Verify. Compare. Walk through.</p><p class="auth-sub">Property discovery for Lebanon with transparent listings and walk-through 3D tours.</p></div></section>
    <section class="auth-panel">
      <div class="auth-card">
        <div class="brand"><span class="logo"></span>Atrium</div>
        ${mode === 'sent' ? html`<div class="sent"><span class="ok-dot"><${Icon} n="mail" /></span><h1>Check your inbox</h1><p>If an account exists for <b>${f.email.trim()}</b>, we’ve sent a link to reset your password. It expires in 30 minutes.</p>
            <div class="callout"><${Icon} n="info" s=${18} /><span>This prototype doesn’t send email. Use the button below to open the reset link it would contain.</span></div>
            <button class="btn primary block" type="button" onClick=${() => switchMode('reset')}>Open reset link</button><button class="btn ghost block" type="button" onClick=${() => switchMode('in')}>Back to sign in</button></div>` : html`
        <div><h1>${{ up: 'Create your account', forgot: 'Reset your password', reset: 'Choose a new password', in: 'Welcome back' }[mode]}</h1>
        <p class="muted auth-lede">${{ forgot: 'Enter the email you signed up with and we’ll send you a reset link.', reset: 'Set a new password for ' + (f.email || 'your account') + '.', up: 'Save homes, compare them with family and book visits.', in: 'Sign in to pick up your search where you left it.' }[mode]}</p></div>
        ${(mode === 'in' || mode === 'up') && html`<${Seg} label="Account" value=${mode} onChange=${switchMode} options=${[['in', 'Sign in'], ['up', 'Create account']]} />`}
        ${(mode === 'in' || mode === 'up') && html`<div class="oauth"><button type="button" class="btn oauth-btn" onClick=${() => provider('Google')}><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 38.2 44 33 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Continue with Google</button>
          <button type="button" class="btn oauth-btn apple" onClick=${() => provider('Apple')}><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.45-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.47.83-.72 0-1.82-.81-3-.79-1.54.02-2.96.9-3.76 2.27-1.6 2.78-.41 6.9 1.15 9.16.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.38-3.69zM14.1 5.86c.63-.77 1.06-1.83.94-2.9-.91.04-2.02.61-2.67 1.37-.58.67-1.1 1.76-.96 2.8 1.02.08 2.06-.52 2.69-1.27z"/></svg>Continue with Apple</button>
          <div class="or"><span>or with email</span></div></div>`}
        ${note && html`<div class="callout ok" role="status"><${Icon} n="check" s=${18} /><span>${note}</span></div>`}
        <form onSubmit=${submit} noValidate>
          ${mode === 'up' && html`<label class="field"><span>Full name</span><input id="au-name" autocomplete="name" value=${f.name} onInput=${set('name')} aria-invalid=${!!errs.name} placeholder="e.g. Maya Haddad" />${err('name')}</label>`}
          ${mode !== 'reset' && html`<label class="field"><span>Email</span><input id="au-email" type="email" inputMode="email" autocomplete="email" value=${f.email} onInput=${set('email')} aria-invalid=${!!errs.email} aria-describedby=${errs.email ? 'e-email' : null} placeholder="you@example.com" />${err('email')}</label>`}
          ${mode !== 'forgot' && pwField('password', mode === 'reset' ? 'New password' : 'Password', mode === 'in' ? 'current-password' : 'new-password')}
          ${(mode === 'up' || mode === 'reset') && f.password && html`<div class="pw-meter" aria-live="polite"><div class="bars">${[1, 2, 3, 4].map(i => html`<i key=${i} class=${i <= strength.c ? 'on s' + strength.c : ''}></i>`)}</div><small>${strength.l}</small></div>`}
          ${(mode === 'up' || mode === 'reset') && pwField('confirm', 'Confirm password', 'new-password')}
          ${mode === 'up' && html`<label class="check terms"><input type="checkbox" id="au-terms" checked=${f.terms} onChange=${set('terms')} /><span>I agree to the Terms and Privacy Policy</span></label>${err('terms')}`}
          ${mode === 'in' && html`<div class="row-between"><label class="check"><input type="checkbox" id="au-remember" checked=${remember} onChange=${e => setRemember(e.target.checked)} /><span>Remember me</span></label><button type="button" class="link" onClick=${() => switchMode('forgot')}>Forgot password?</button></div>`}
          ${errs.form && html`<p class="err" role="alert">${errs.form}</p>`}
          <button class="btn primary block" type="submit" disabled=${busy}>${busy ? html`<span class="spin" aria-label="Working"></span>` : { up: 'Create account', forgot: 'Send reset link', reset: 'Update password', in: 'Sign in' }[mode]}</button>
        </form>
        ${(mode === 'forgot' || mode === 'reset') && html`<button type="button" class="btn ghost block" onClick=${() => switchMode('in')}>Back to sign in</button>`}
        <p class="tiny muted center proto-note"><${Icon} n="lock" s=${13} /> Prototype: accounts are stored only in this browser.</p>`}
      </div>
    </section>
  </main>`;
}

/* ---------- navigation shell ---------- */
const NAV = [['explore', 'Explore', 'home'], ['search', 'Search', 'search'], ['saved', 'Saved', 'heart'], ['messages', 'Messages', 'chat'], ['profile', 'Profile', 'user']];
function useOutside(ref, on, close) { useEffect(() => { if (!on) return; const h = e => { if (ref.current && !ref.current.contains(e.target)) close(); }; const k = e => e.key === 'Escape' && close(); document.addEventListener('pointerdown', h); document.addEventListener('keydown', k); return () => { document.removeEventListener('pointerdown', h); document.removeEventListener('keydown', k); }; }, [on]); }
function TopNav() {
  const { route, go, favs, user, unread, signOut, unreadNotifs, compare } = useApp(); const [menu, setMenu] = useState(false); const [bell, setBell] = useState(false);
  const mref = useRef(), bref = useRef(); useOutside(mref, menu, () => setMenu(false)); useOutside(bref, bell, () => setBell(false));
  const base = route.split('-')[0];
  return html`<header class="topnav"><div class="topnav-in">
    <button type="button" class="brand" onClick=${() => go('explore')} aria-label="Atrium home"><span class="logo"></span>Atrium</button>
    <nav aria-label="Main">${NAV.slice(0, 4).map(([id, t]) => html`<button type="button" key=${id} class=${cx('navlink', (base === id || (id === 'saved' && base === 'collection')) && 'on')} aria-current=${base === id ? 'page' : null} onClick=${() => go(id)}>${t}${id === 'saved' && favs.length > 0 && html`<span class="count">${favs.length}</span>`}${id === 'messages' && unread > 0 && html`<span class="count">${unread}</span>`}</button>`)}
      <button type="button" class=${cx('navlink', base === 'compare' && 'on')} onClick=${() => go('compare')}>Compare${compare.length > 0 && html`<span class="count">${compare.length}</span>`}</button></nav>
    <div class="nav-r">
      <button type="button" class="btn ghost sm list-btn" onClick=${() => go('sell')}><${Icon} n="plus" s=${16} /><span>List a property</span></button>
      <div class="menu-wrap" ref=${bref}><button type="button" class="icon-btn bell" aria-label=${`Notifications${unreadNotifs ? `, ${unreadNotifs} unread` : ''}`} aria-expanded=${bell} onClick=${() => window.innerWidth < 640 ? go('notifications') : setBell(!bell)}><${Icon} n="bell" />${unreadNotifs > 0 && html`<i class="dot">${unreadNotifs}</i>`}</button>
        ${bell && html`<div class="menu notif-pop"><${NotificationList} compact onPick=${() => setBell(false)} /></div>`}</div>
      <div class="menu-wrap" ref=${mref}><button type="button" class="me" aria-haspopup="menu" aria-expanded=${menu} onClick=${() => setMenu(!menu)}><${Avatar} name=${user.name} photo=${user.photo} size=${34} /><span class="me-name">${user.name.split(' ')[0]}</span><${Icon} n="chevD" s=${16} /></button>
        ${menu && html`<div class="menu" role="menu">${[['profile', 'user', 'Profile'], ['my-listings', 'building', 'My listings'], ['appointments', 'calendar', 'Visits'], ['saved', 'heart', 'Saved & collections'], ['compare', 'compare', 'Compare']].map(([r, ic, t]) => html`<button key=${r} role="menuitem" type="button" onClick=${() => { setMenu(false); go(r); }}><${Icon} n=${ic} s=${18} />${t}</button>`)}<hr /><button role="menuitem" type="button" onClick=${() => { setMenu(false); signOut(); }}><${Icon} n="logout" s=${18} />Log out</button></div>`}</div>
    </div>
  </div></header>`;
}
function BottomNav() {
  const { route, go, favs, unread } = useApp(); const base = route.split('-')[0];
  return html`<nav class="bottomnav" aria-label="Main">${NAV.map(([id, t, ic]) => html`<button type="button" key=${id} class=${base === id || (id === 'saved' && base === 'collection') ? 'on' : ''} aria-current=${base === id ? 'page' : null} onClick=${() => go(id)}><span class="bn-ic"><${Icon} n=${ic} s=${22} />${id === 'saved' && favs.length > 0 && html`<i>${favs.length}</i>`}${id === 'messages' && unread > 0 && html`<i>${unread}</i>`}</span>${t}</button>`)}</nav>`;
}
function CompareTray() {
  const { compare, go, route, setCompare } = useApp();
  const show = compare.length > 0 && !/^(compare|tour|sell)/.test(route);
  useEffect(() => { document.body.classList.toggle('has-tray', show); return () => document.body.classList.remove('has-tray'); }, [show]);
  if (!show) return null;
  const ps = compare.map(byId).filter(Boolean);
  return html`<div class=${cx('cmp-tray', route.startsWith('listing') && 'on-detail')} role="region" aria-label="Comparison tray"><div class="cmp-thumbs">${ps.map(p => html`<img key=${p.id} src=${photoOf(p, 0)} alt=${p.title} title=${p.title} />`)}</div>
    <span><b>${plural(ps.length, 'home')}</b> to compare</span><button type="button" class="btn primary sm" onClick=${() => go('compare')} disabled=${ps.length < 2}>${ps.length < 2 ? 'Add one more' : 'Compare'}</button><button type="button" class="icon-btn" aria-label="Clear comparison" onClick=${() => setCompare([])}><${Icon} n="x" s=${18} /></button></div>`;
}
function Toasts() {
  const { toasts, dismiss } = useApp();
  return html`<div class="toasts" aria-live="polite">${toasts.map(t => html`<div class="toast" key=${t.id}><span>${t.text}</span>${t.action && html`<button type="button" onClick=${() => { t.action.run(); dismiss(t.id); }}>${t.action.label}</button>`}</div>`)}</div>`;
}
function Footer() {
  const { go } = useApp();
  return html`<footer class="foot"><div class="foot-in"><div class="brand"><span class="logo"></span>Atrium</div><p class="muted tiny">Explore. Verify. Compare. Walk through.</p>
    <p class="muted tiny foot-note"><${Icon} n="info" s=${14} />Prototype. Every listing, advertiser, price, verification, metric and 3D tour shown here is simulated sample data, not a real offer.</p>
    <div class="foot-links"><button type="button" class="link sm" onClick=${() => go('sell')}>List a property</button><button type="button" class="link sm" onClick=${() => go('trust')}>How verification works</button><button type="button" class="link sm" onClick=${() => go('profile')}>Account</button></div></div></footer>`;
}

/* ---------- search box with suggestions ---------- */
function SearchBox({ value, onChange, onSubmit, big, autoFocus, id }) {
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
  return html`<form class=${cx('searchbox', big && 'big')} role="search" onSubmit=${e => { e.preventDefault(); setOpen(false); hi >= 0 && sugg[hi] ? pick(sugg[hi]) : onSubmit(value); }}>
    <${Icon} n="search" s=${big ? 22 : 18} />
    <input id=${id || (big ? 'hero-q' : 'q')} value=${value} autoFocus=${autoFocus} placeholder="City, district or neighbourhood — try “Byblos” or “Metn”" aria-label="Search by location or listing" autocomplete="off" role="combobox" aria-expanded=${open && sugg.length > 0} aria-controls=${lid} aria-autocomplete="list" aria-activedescendant=${hi >= 0 ? lid + '-' + hi : null}
      onInput=${e => { onChange(e.target.value); setOpen(true); setHi(-1); }} onFocus=${() => setOpen(true)} onBlur=${() => setTimeout(() => setOpen(false), 150)}
      onKeyDown=${e => { if (e.key === 'ArrowDown') { e.preventDefault(); setHi(Math.min(sugg.length - 1, hi + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setHi(Math.max(-1, hi - 1)); } if (e.key === 'Escape') setOpen(false); }} />
    ${value && html`<button type="button" class="icon-btn" aria-label="Clear search" onClick=${() => { onChange(''); onSubmit(''); }}><${Icon} n="x" s=${18} /></button>`}
    ${big && html`<button type="submit" class="btn primary">Search</button>`}
    ${open && sugg.length > 0 && html`<ul class="sugg" role="listbox" id=${lid}>${sugg.map((s, i) => html`<li key=${s.text + s.kind} id=${lid + '-' + i} role="option" aria-selected=${i === hi} class=${i === hi ? 'hi' : ''} onMouseDown=${e => { e.preventDefault(); pick(s); }}><${Icon} n=${s.id ? 'building' : 'pin'} s=${16} /><span><b>${s.text}</b><small>${s.kind} · ${s.sub}</small></span></li>`)}</ul>`}
  </form>`;
}

/* ---------- simulated map ---------- */
const PROJ = { lng0: 35.25, lat0: 34.40, kx: 92.2, ky: 111.2 };
const toKm = (lat, lng) => [(lng - PROJ.lng0) * PROJ.kx, (PROJ.lat0 - lat) * PROJ.ky];
const fromKm = (x, y) => ({ lng: x / PROJ.kx + PROJ.lng0, lat: PROJ.lat0 - y / PROJ.ky });
const COAST = [[33.45, 35.31], [33.563, 35.364], [33.65, 35.40], [33.73, 35.445], [33.80, 35.468], [33.86, 35.474], [33.893, 35.466], [33.905, 35.474], [33.904, 35.50], [33.906, 35.52], [33.915, 35.545], [33.94, 35.585], [33.965, 35.604], [33.985, 35.616], [34.005, 35.638], [34.06, 35.638], [34.12, 35.640], [34.18, 35.646], [34.25, 35.652], [34.30, 35.668], [34.45, 35.74]];
const SEA = 'M' + COAST.map(([a, b]) => toKm(a, b).map(v => v.toFixed(2)).join(' ')).join(' L') + ` L-40 ${toKm(34.45, 0)[1]} L-40 ${toKm(33.45, 0)[1]}Z`;
const ROAD = 'M' + COAST.map(([a, b]) => { const [x, y] = toKm(a, b); return (x + 1.3).toFixed(2) + ' ' + y.toFixed(2); }).join(' L');
const TOWNS = [['Beirut', 33.893, 35.505], ['Jounieh', 33.98, 35.635], ['Byblos', 34.121, 35.66], ['Batroun', 34.255, 35.672], ['Saida', 33.563, 35.385], ['Broummana', 33.882, 35.632], ['Faqra', 34.0, 35.822], ['Baabda', 33.834, 35.556], ['Bikfaya', 33.922, 35.695]];

function MapView({ items, origin, radius, pickMode, onPick, height = 520, focus, selected, onSelect }) {
  const { go } = useApp();
  const box = useRef(); const [size, setSize] = useState({ w: 0, h: 0 });
  const fit = useCallback(() => {
    const pts = (focus ? [focus] : items.length ? items : PROPS).map(p => toKm(p.lat, p.lng));
    if (origin && !focus && radius) pts.push(toKm(origin.lat, origin.lng));
    let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
    const pad = focus ? 6 : 5; x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
    return { x0, x1, y0, y1 };
  }, [items.map(p => p.id).join(), focus && focus.id, origin && origin.lat, radius]);
  const [vb, setVb] = useState(null); const [selL, setSelL] = useState(null);
  const sel = selected !== undefined ? selected : selL, setSel = onSelect || setSelL;
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); return () => ro.disconnect(); }, []);
  const refit = () => { const b = fit(), ar = size.w / size.h; let w = b.x1 - b.x0, h = b.y1 - b.y0; if (w / h > ar) h = w / ar; else w = h * ar; setVb({ x: (b.x0 + b.x1) / 2 - w / 2, y: (b.y0 + b.y1) / 2 - h / 2, w, h }); };
  useEffect(() => { if (size.w && size.h) refit(); }, [fit, size.w, size.h]);
  const drag = useRef(null), pinch = useRef(new Map());
  if (!vb) return html`<div class="map" ref=${box} style=${{ height }}></div>`;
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
  return html`<div class=${cx('map', pickMode && 'picking')} ref=${box} style=${{ height }} onPointerDown=${down} onPointerMove=${move} onPointerUp=${upH} onPointerCancel=${upH} onWheel=${e => { e.preventDefault(); const r = box.current.getBoundingClientRect(); zoom(e.deltaY > 0 ? 1.15 : .87, e.clientX - r.left, e.clientY - r.top); }} role="application" aria-label="Map of listings">
    <svg viewBox=${`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs><pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="var(--map-grid)" stroke-width=".05" /></pattern>
        <radialGradient id="mtn"><stop offset="0" stop-color="var(--map-relief)" stop-opacity=".9" /><stop offset="1" stop-color="var(--map-relief)" stop-opacity="0" /></radialGradient></defs>
      <rect x="-60" y="-40" width="200" height="180" fill="var(--map-land)" />
      <ellipse cx="45" cy="45" rx="22" ry="48" fill="url(#mtn)" /><ellipse cx="55" cy="25" rx="16" ry="20" fill="url(#mtn)" />
      <rect x="-60" y="-40" width="200" height="180" fill="url(#grid)" />
      <path d=${SEA} fill="var(--map-sea)" />
      <path d=${ROAD} fill="none" stroke="var(--map-road)" stroke-width=${vb.w / 260} stroke-linejoin="round" />
      ${radius > 0 && o && html`<circle cx=${o[0]} cy=${o[1]} r=${radius} fill="var(--accent)" fill-opacity=".08" stroke="var(--accent)" stroke-width=${vb.w / 400} stroke-dasharray=${`${vb.w / 120} ${vb.w / 160}`} />`}
    </svg>
    ${TOWNS.map(([n, la, ln]) => { const [x, y] = px(...toKm(la, ln)); return html`<span class="town" key=${n} style=${{ left: x, top: y }}>${n}</span>`; })}
    <span class="sea-label" style=${{ left: px(15, 0)[0], top: px(0, 50)[1] }}>Mediterranean Sea</span>
    ${o && (radius || !focus) && (() => { const [x, y] = px(...o); return html`<span class="origin" style=${{ left: x, top: y }} title=${origin.label}><i></i><b>${origin.label}</b></span>`; })()}
    ${clusters.map(c => c.items.length === 1 ? (() => { const p = c.items[0]; return html`<button type="button" key=${p.id} class=${cx('pin', (sel === p.id || (focus && focus.id === p.id)) && 'on', p.tour && 'has-tour', p.status !== 'available' && 'dim')} style=${{ left: c.x, top: c.y }} onClick=${() => focus ? null : setSel(p.id)} aria-label=${p.title + ', ' + priceText(p)}>${focus ? html`<${Icon} n="home" s=${16} w=${2} />` : pinLabel(p)}</button>`; })()
      : html`<button type="button" key=${'c' + c.items.map(p => p.id).join()} class=${cx('pin cluster', c.items.some(p => p.id === sel) && 'on')} style=${{ left: c.x, top: c.y }} onClick=${() => zoomTo(c.items)} aria-label=${`${c.items.length} homes here — zoom in`}><b>${c.items.length}</b> homes</button>`)}
    <div class="map-ctl"><button type="button" aria-label="Zoom in" onClick=${() => zoom(.7)}><${Icon} n="plus" s=${18} /></button><button type="button" aria-label="Zoom out" onClick=${() => zoom(1.4)}><${Icon} n="minus" s=${18} /></button><button type="button" aria-label="Fit all results" onClick=${refit}><${Icon} n="locate" s=${18} /></button></div>
    <div class="map-scale"><i style=${{ width: size.w / vb.w * ticks }}></i>${ticks} km</div>
    ${pickMode && html`<div class="map-hint">Tap the map to set your search point</div>`}
    <span class="map-note">Simulated map</span>
    ${selP && html`<div class="map-card" onClick=${() => go('listing-' + selP.id)} role="link" tabIndex="0" onKeyDown=${e => e.key === 'Enter' && go('listing-' + selP.id)}><${Img} src=${photoOf(selP, 0)} alt="" /><div><div class="price">${priceLabel(selP)}</div><b>${selP.title}</b><small>${selP.hood}, ${selP.city}${selP.dist != null ? ' · ' + fmtKm(selP.dist) : ''}</small><${Specs} p=${selP} /><div class="card-meta"><${Fresh} p=${selP} /><${VerifyMini} p=${selP} /></div></div><button type="button" class="icon-btn" aria-label="Close preview" onClick=${e => { e.stopPropagation(); setSel(null); }}><${Icon} n="x" s=${18} /></button></div>`}
  </div>`;
}

/* ---------- results (list / map) ---------- */
function Results({ items, view, origin, radius, pickMode, onPick, empty, loading }) {
  const [sel, setSel] = useState(null);
  if (view === 'map') return html`<div class="map-split"><${MapView} items=${items} origin=${origin} radius=${radius} pickMode=${pickMode} onPick=${onPick} height=${'min(68vh, 640px)'} selected=${sel} onSelect=${setSel} />
    ${items.length > 0 && html`<div class="map-list" aria-label="Results on map">${items.map(p => html`<button type="button" key=${p.id} class=${cx('ml-item', sel === p.id && 'on')} onClick=${() => setSel(p.id)} onDoubleClick=${() => location.hash = 'listing-' + p.id}><img src=${photoOf(p, 0)} alt="" /><span><b>${priceText(p)}</b><small>${p.title}</small></span></button>`)}</div>`}</div>`;
  if (loading) return html`<div class="grid">${[0, 1, 2, 3, 4, 5].map(i => html`<${SkeletonCard} key=${i} />`)}</div>`;
  if (!items.length) return empty;
  return html`<div class="grid">${items.map(p => html`<${PropertyCard} key=${p.id} p=${p} dist=${p.dist} />`)}</div>`;
}

/* ---------- explore / home ---------- */
const CATS = [['all', 'All homes', 'home'], ['Apartment', 'Apartments', 'building'], ['Villa', 'Villas', 'pool'], ['House', 'Houses', 'leaf'], ['Penthouse', 'Penthouses', 'layers'], ['tour', '3D tours', 'tour'], ['sea', 'Sea view', 'sea'], ['pool', 'Pools', 'pool'], ['mountain', 'Mountain', 'sun'], ['owner', 'Owner direct', 'userCheck'], ['new', 'Off-plan', 'box'], ['Land', 'Land', 'area'], ['Commercial', 'Commercial', 'store']];
const CAT_PATCH = { Apartment: { types: ['Apartment'] }, Villa: { types: ['Villa'] }, House: { types: ['House'] }, Penthouse: { types: ['Penthouse'] }, Land: { types: ['Land'] }, Commercial: { types: ['Commercial'] }, tour: { tourOnly: true }, sea: { seaView: true }, pool: { pool: true }, mountain: { district: 'Metn', region: 'Mount Lebanon' }, owner: { advertiser: 'owner' }, new: { completion: 'under-construction' } };
const POPULAR = [
  ['Achrafieh', { hood: 'Achrafieh', city: 'Beirut', district: 'Beirut', region: 'Beirut' }, 'Beirut'], ['Gemmayzeh', { hood: 'Gemmayzeh', city: 'Beirut', district: 'Beirut', region: 'Beirut' }, 'Beirut'],
  ['Hamra', { hood: 'Hamra', city: 'Beirut', district: 'Beirut', region: 'Beirut' }, 'Beirut'], ['Ras Beirut', { hood: 'Ras Beirut', city: 'Beirut', district: 'Beirut', region: 'Beirut' }, 'Beirut'],
  ['Metn', { district: 'Metn', region: 'Mount Lebanon' }, 'Mount Lebanon'], ['Jounieh', { city: 'Jounieh', district: 'Keserwan', region: 'Keserwan-Jbeil' }, 'Keserwan'],
  ['Byblos', { city: 'Byblos', district: 'Jbeil', region: 'Keserwan-Jbeil' }, 'Jbeil'], ['Batroun', { district: 'Batroun', region: 'North' }, 'North'],
];
function Explore() {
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
  const pillars = [['search', 'Explore', 'Search by region, district, city or neighbourhood — on a list or a map.', () => go('search')], ['shieldCheck', 'Verify', 'Four distinct checks, each explained. See when a listing was last confirmed.', () => go('trust')], ['compare', 'Compare', 'Put up to four homes side by side and share the shortlist with family.', () => go('compare')], ['tour', 'Walk through', 'Move room to room in a 3D walkthrough before you book a visit.', () => searchFor({ tourOnly: true })]];
  const popCount = patch => applyFilters({ ...base, ...patch }).length;
  const catList = useMemo(() => applyFilters({ ...base, ...(CAT_PATCH[cat] || {}) }), [cat, deal, PROPS.length]);
  useEffect(() => { // gentle reveal of sections as they scroll into view
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const els = [...document.querySelectorAll('.explore > section.band')]; els.forEach(e => e.classList.add('rv'));
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(e => io.observe(e)); return () => io.disconnect();
  }, [deal]);
  return html`<main class="page explore">
    <section class="home-top">
      <h1>Find your place in Lebanon</h1>
      <p class="muted">Real photos, verified listings and 360° walkthroughs — from Batroun to Saida.</p>
      <div class="pill-search"><${DealSelect} id="home-deal" value=${deal} onChange=${setDeal} /><${SearchBox} big value=${q} onChange=${setQ} onSubmit=${submit} /></div>
    </section>
    <nav class="cats" aria-label="Browse by category">${CATS.map(([k, l, ic]) => html`<button type="button" key=${k} class=${cx('cat', cat === k && 'on')} aria-pressed=${cat === k} onClick=${() => setCat(k)}><${Icon} n=${ic} s=${24} w=${1.5} /><span>${l}</span></button>`)}</nav>
    <section class="band cat-band"><div class="sec-h"><div><h2>${(CATS.find(c => c[0] === cat) || CATS[0])[1] === 'All homes' ? dealWord(deal, 'title') : (CATS.find(c => c[0] === cat) || CATS[0])[1]}</h2><p class="muted">${plural(catList.length, 'listing')} in Lebanon</p></div><button type="button" class="link" onClick=${() => searchFor(CAT_PATCH[cat] || {})}>Show all<${Icon} n="chevR" s=${16} /></button></div>
      ${catList.length ? html`<div class="grid">${catList.slice(0, 8).map(p => html`<${PropertyCard} key=${p.id} p=${p} dist=${p.dist} />`)}</div>` : html`<p class="muted">No listings in this category ${dealWord(deal, 'in')} yet.</p>`}</section>
    ${savedSearches.length > 0 && html`<section class="band tight"><div class="sec-h"><div><h2>Your saved searches</h2></div><button type="button" class="link" onClick=${() => go('profile-searches')}>Manage<${Icon} n="chevR" s=${16} /></button></div>
      <div class="ss-row">${savedSearches.slice(0, 4).map(s => { const n = applyFilters(s.filters).length, fresh = applyFilters(s.filters).filter(p => p.added < daysSince(s.created) || p.mine && p.createdAt > s.created).length; return html`<button type="button" key=${s.id} class="ss-card" onClick=${() => runSavedSearch(s.id)}><b>${s.name}</b><small>${describeFilters(s.filters)}</small><span>${plural(n, 'home')}${fresh > 0 ? html` · <em>${fresh} new</em>` : ''}</span></button>`; })}</div></section>`}
    <section class="band">
      <div class="sec-h"><div><h2>Featured ${deal === 'rent' ? 'rentals' : 'homes'}</h2><p class="muted">Chosen for photo quality, completeness and verification</p></div><button type="button" class="link" onClick=${() => searchFor({})}>See all ${pool.length}<${Icon} n="chevR" s=${16} /></button></div>
      <${Carousel} label="Featured" items=${featured} render=${p => html`<${PropertyCard} p=${p} dist=${p.dist} />`} />
    </section>
    <section class="band pillars-band"><div class="sec-h"><div><h2>Why Atrium</h2></div></div><div class="pillars">${pillars.map(([ic, t, d, fn], k) => html`<button type="button" class="pillar" key=${t} onClick=${fn}><span class="pl-ic"><${Icon} n=${ic} s=${22} /></span><b>${t}</b><span>${d}</span></button>`)}</div></section>
    <section class="band">
      <div class="sec-h"><div><h2>Walk through before you visit</h2><p class="muted">Homes with a 3D walkthrough</p></div><button type="button" class="link" onClick=${() => searchFor({ tourOnly: true })}>All with tours<${Icon} n="chevR" s=${16} /></button></div>
      <${Carousel} label="Homes with tours" items=${tours} render=${p => html`<${PropertyCard} p=${p} dist=${p.dist} />`} />
    </section>
    <section class="band">
      <div class="sec-h"><div><h2>Popular locations</h2><p class="muted">${dealWord(deal, 'title')} by area</p></div></div>
      <div class="places">${POPULAR.map(([n, patch, sub]) => { const ex = PROPS.find(p => (patch.hood ? p.hood === patch.hood : patch.city ? p.city === patch.city : p.district === patch.district)); const c = popCount(patch); return html`<button type="button" key=${n} class="place" onClick=${() => searchFor(patch)} disabled=${!c}><img src=${ex ? photoOf(ex, 0, 700) : ''} alt="" loading="lazy" /><span><b>${n}</b><small>${sub} · ${plural(c, 'listing')}</small></span></button>`; })}</div>
    </section>
    <section class="band">
      <div class="sec-h"><div><h2>Verified and confirmed this week</h2><p class="muted">Identity verified, inspected or documented, and availability confirmed in the last 7 days</p></div><button type="button" class="link" onClick=${() => searchFor({ verifiedOnly: true, fresh: true })}>See all<${Icon} n="chevR" s=${16} /></button></div>
      <${Carousel} label="Verified listings" items=${verified} render=${p => html`<${PropertyCard} p=${p} dist=${p.dist} />`} />
    </section>
    <section class="band">
      <div class="sec-h"><div><h2>Recently added</h2><p class="muted">Newest on Atrium</p></div><button type="button" class="link" onClick=${() => searchFor({ sort: 'recent' })}>Newest first<${Icon} n="chevR" s=${16} /></button></div>
      <${Carousel} label="Recently added" items=${recentAdded} render=${p => html`<${PropertyCard} p=${p} dist=${p.dist} />`} />
    </section>
    <section class="band">
      <div class="sec-h"><div><h2>Recommended for you</h2><p class="muted">${favP.length ? `Based on the ${plural(favP.length, 'home')} you saved` : 'Save a few homes and this list adapts to your taste'}</p></div></div>
      <${Carousel} label="Recommended" items=${rec} render=${p => html`<${PropertyCard} p=${p} dist=${p.dist} />`} />
    </section>
    ${recent.length > 0 && html`<section class="band"><div class="sec-h"><div><h2>Recently viewed</h2></div></div><${Carousel} label="Recently viewed" items=${recent.map(byId).filter(Boolean)} render=${p => html`<${PropertyCard} p=${p} />`} /></section>`}
    <section class="band"><div class="sell-cta"><div><h2>Selling or renting out a property?</h2><p class="muted">Create a complete, transparent listing in a few steps. A live quality score tells you what buyers will be missing.</p></div><button type="button" class="btn primary" onClick=${() => go('sell')}><${Icon} n="plus" s=${18} />List a property</button></div></section>
    <section class="band">
      <div class="sec-h"><div><h2>All ${dealWord(deal, 'short')}</h2><p class="muted">${plural(pool.length, 'listing')} · distances from ${origin.label}</p></div><${Seg} small label="View" value=${view} onChange=${setView} options=${[['list', html`<${Icon} n="list" s=${16} /> List`], ['map', html`<${Icon} n="map" s=${16} /> Map`]]} /></div>
      <${Results} items=${pool} view=${view} origin=${origin} />
    </section>
    <${Footer} />
  </main>`;
}

/* ---------- dual-handle price slider ---------- */
function PriceRange({ f, set }) {
  if (f.deal === 'any') return html`<div class="pr-any"><p class="muted sm">Sale prices and monthly rents use different ranges — choose one to set a price.</p><div class="chip-row">${[['buy', 'For sale'], ['rent', 'For rent']].map(([v, l]) => html`<button type="button" key=${v} class="chip" onClick=${() => set({ deal: v, priceMin: BOUNDS[v].min, priceMax: BOUNDS[v].max })}>${l}</button>`)}</div></div>`;
  return html`<${PriceRangeInner} f=${f} set=${set} />`;
}
function PriceRangeInner({ f, set }) {
  const b = BOUNDS[f.deal];
  const hist = useMemo(() => { const n = 24, bins = Array(n).fill(0); PROPS.filter(p => p.deal === f.deal).forEach(p => bins[Math.max(0, Math.min(n - 1, Math.floor((usd(p) - b.min) / (b.max - b.min) * n)))]++); const m = Math.max(1, ...bins); return bins.map(v => v / m); }, [f.deal, PROPS.length]);
  const lo = (f.priceMin - b.min) / (b.max - b.min) * 100, hi = (f.priceMax - b.min) / (b.max - b.min) * 100;
  const parse = s => { const t = String(s).toLowerCase().replace(/[$,\s+]/g, ''); const m = t.match(/^([\d.]+)(k|m)?$/); if (!m) return NaN; return Math.round(parseFloat(m[1]) * (m[2] === 'm' ? 1e6 : m[2] === 'k' ? 1e3 : 1)); };
  const [tMin, setTMin] = useState(''), [tMax, setTMax] = useState(''), [bad, setBad] = useState('');
  useEffect(() => { setTMin(f.priceMin.toLocaleString('en-US')); setTMax(f.priceMax >= b.max ? b.max.toLocaleString('en-US') + '+' : f.priceMax.toLocaleString('en-US')); setBad(''); }, [f.priceMin, f.priceMax, f.deal]);
  const commitMin = () => { const v = parse(tMin); if (isNaN(v)) { setBad('min'); return; } set({ priceMin: Math.max(b.min, Math.min(v, f.priceMax - b.step)) }); };
  const commitMax = () => { const v = parse(tMax); if (isNaN(v)) { setBad('max'); return; } set({ priceMax: Math.min(b.max, Math.max(v, f.priceMin + b.step)) }); };
  return html`<div class="price-range">
    <div class="hist" aria-hidden="true">${hist.map((h, i) => html`<i key=${i} style=${{ height: Math.max(4, h * 100) + '%' }} class=${(i + .5) / hist.length * 100 >= lo && (i + .5) / hist.length * 100 <= hi ? 'in' : ''}></i>`)}</div>
    <div class="dual"><div class="rail"></div><div class="fill" style=${{ left: lo + '%', right: 100 - hi + '%' }}></div>
      <input type="range" id="pmin" aria-label="Minimum price" min=${b.min} max=${b.max} step=${b.step} value=${f.priceMin} onInput=${e => set({ priceMin: Math.min(+e.target.value, f.priceMax - b.step) })} />
      <input type="range" id="pmax" aria-label="Maximum price" min=${b.min} max=${b.max} step=${b.step} value=${f.priceMax} onInput=${e => set({ priceMax: Math.max(+e.target.value, f.priceMin + b.step) })} /></div>
    <div class="pr-fields"><label class="field sm"><span>Min (USD${f.deal === 'rent' ? '/mo' : ''})</span><div class="affix"><i>$</i><input id="pmin-t" inputMode="numeric" aria-invalid=${bad === 'min'} value=${tMin} onInput=${e => setTMin(e.target.value)} onBlur=${commitMin} onKeyDown=${e => e.key === 'Enter' && (e.preventDefault(), commitMin())} /></div></label><span class="dash">–</span>
      <label class="field sm"><span>Max (USD${f.deal === 'rent' ? '/mo' : ''})</span><div class="affix"><i>$</i><input id="pmax-t" inputMode="numeric" aria-invalid=${bad === 'max'} value=${tMax} onInput=${e => setTMax(e.target.value)} onBlur=${commitMax} onKeyDown=${e => e.key === 'Enter' && (e.preventDefault(), commitMax())} /></div></label></div>
    ${bad && html`<span class="ferr">Enter a number, e.g. 450000, 450k or 1.2m.</span>`}
  </div>`;
}

/* ---------- location pickers (region → district → city → neighbourhood) ---------- */
function LocationSelects({ v, set, idp = 'f', required }) {
  const regions = [...new Set(PLACES.map(p => p.region))];
  const districts = [...new Set(PLACES.filter(p => !v.region || p.region === v.region).map(p => p.district))];
  const cities = [...new Set(PLACES.filter(p => (!v.region || p.region === v.region) && (!v.district || p.district === v.district)).map(p => p.city))];
  const hoods = PLACES.filter(p => (!v.region || p.region === v.region) && (!v.district || p.district === v.district) && (!v.city || p.city === v.city)).map(p => p.hood);
  const any = required ? 'Select…' : null;
  return html`<div class="loc-grid">
    <label class="field sm"><span>Region</span><select id=${idp + '-region'} value=${v.region} onChange=${e => set({ region: e.target.value, district: '', city: '', hood: '' })}><option value="">${any || 'All regions'}</option>${regions.map(r => html`<option key=${r}>${r}</option>`)}</select></label>
    <label class="field sm"><span>District</span><select id=${idp + '-district'} value=${v.district} onChange=${e => { const d = e.target.value, pl = PLACES.find(p => p.district === d); set({ district: d, city: '', hood: '', region: pl ? pl.region : v.region }); }}><option value="">${any || 'Any district'}</option>${districts.map(c => html`<option key=${c}>${c}</option>`)}</select></label>
    <label class="field sm"><span>City</span><select id=${idp + '-city'} value=${v.city} onChange=${e => { const c = e.target.value, pl = PLACES.find(p => p.city === c); set({ city: c, hood: '', district: pl ? pl.district : v.district, region: pl ? pl.region : v.region }); }}><option value="">${any || 'Any city'}</option>${cities.map(c => html`<option key=${c}>${c}</option>`)}</select></label>
    <label class="field sm"><span>Neighbourhood</span><select id=${idp + '-hood'} value=${v.hood} onChange=${e => { const h = e.target.value, pl = PLACES.find(p => p.hood === h && (!v.city || p.city === v.city)); set({ hood: h, city: pl ? pl.city : v.city, district: pl ? pl.district : v.district, region: pl ? pl.region : v.region }); }}><option value="">${any || 'Any'}</option>${[...new Set(hoods)].map(h => html`<option key=${h}>${h}</option>`)}</select></label>
  </div>`;
}

/* ---------- filter panel ---------- */
function FilterPanel({ draft, setDraft, onApply, onReset, count, onClose, onPickMap }) {
  const set = patch => setDraft({ ...draft, ...patch });
  const num = (k, max, lbl) => html`<${Seg} small label=${lbl} value=${draft[k]} onChange=${v => set({ [k]: v })} options=${[[0, 'Any'], ...Array.from({ length: max }, (_, i) => [i + 1, i + 1 + '+'])]} />`;
  const sizeOpts = [0, 50, 80, 100, 150, 200, 300, 500, 1000, 2000];
  return html`<div class="filters">
    <div class="filters-h"><h2>Filters</h2>${onClose && html`<button type="button" class="icon-btn" aria-label="Close filters" onClick=${onClose}><${Icon} n="x" /></button>`}</div>
    <div class="filters-body">
      <div class="fgroup"><h3>Purpose</h3><div class="radio-list" role="radiogroup" aria-label="Purpose">${DEALS.map(([v, l]) => html`<label key=${v} class=${'radio-opt' + (draft.deal === v ? ' on' : '')}><input type="radio" name="f-deal" value=${v} checked=${draft.deal === v} onChange=${() => setDraft(switchDeal(draft, v))} /><span>${l}</span><small>${applyFilters(switchDeal(draft, v)).length}</small></label>`)}</div></div>
      <div class="fgroup"><h3>Price</h3><${PriceRange} f=${draft} set=${set} /></div>
      <div class="fgroup"><h3>Location</h3><${LocationSelects} v=${draft} set=${set} /></div>
      <div class="fgroup"><h3>Distance</h3>
        <label class="field sm"><span>From</span><select id="f-origin" value=${draft.origin} onChange=${e => set({ origin: e.target.value })}>${ORIGINS.map(o => html`<option key=${o.id} value=${o.id}>${o.label}</option>`)}${draft.custom && html`<option value="custom">${draft.custom.label}</option>`}</select></label>
        ${onPickMap && html`<button type="button" class="link sm" onClick=${onPickMap}><${Icon} n="locate" s=${16} />Pick a point on the map</button>`}
        <div class="range-row"><input type="range" id="f-dist" aria-label="Maximum distance" min="0" max="80" step="1" value=${draft.maxDist} onInput=${e => set({ maxDist: +e.target.value })} /><output>${draft.maxDist ? 'Within ' + draft.maxDist + ' km' : 'Any distance'}</output></div>
      </div>
      <div class="fgroup"><h3>Property type</h3><div class="chips">${TYPES.map(t => { const on = draft.types.includes(t); return html`<button type="button" key=${t} class=${cx('chip sm', on && 'on')} aria-pressed=${on} onClick=${() => set({ types: on ? draft.types.filter(x => x !== t) : [...draft.types, t] })}>${on && html`<${Icon} n="check" s=${14} w=${2.2} />`}${t}</button>`; })}</div></div>
      <div class="fgroup"><h3>Bedrooms</h3>${num('beds', 5, 'Bedrooms')}</div>
      <div class="fgroup"><h3>Bathrooms</h3>${num('baths', 4, 'Bathrooms')}</div>
      <div class="fgroup"><h3>Size</h3><div class="two"><label class="field sm"><span>Min m²</span><select id="f-minsize" value=${draft.minSize} onChange=${e => set({ minSize: +e.target.value })}>${sizeOpts.map(v => html`<option key=${v} value=${v} disabled=${draft.maxSize && v > draft.maxSize}>${v ? v + ' m²' : 'No min'}</option>`)}</select></label>
        <label class="field sm"><span>Max m²</span><select id="f-maxsize" value=${draft.maxSize} onChange=${e => set({ maxSize: +e.target.value })}>${sizeOpts.map(v => html`<option key=${v} value=${v} disabled=${v && v < draft.minSize}>${v ? v + ' m²' : 'No max'}</option>`)}</select></label></div></div>
      <div class="fgroup"><h3>Furnishing</h3><${Seg} small label="Furnishing" value=${draft.furnished} onChange=${v => set({ furnished: v })} options=${[['', 'Any'], ['furnished', 'Furnished'], ['unfurnished', 'Unfurnished']]} /></div>
      <div class="fgroup"><h3>Features</h3><div class="chips">${FEATURE_FILTERS.map(([k, l, ic]) => html`<button type="button" key=${k} class=${cx('chip sm', draft[k] && 'on')} aria-pressed=${!!draft[k]} onClick=${() => set({ [k]: !draft[k] })}><${Icon} n=${draft[k] ? 'check' : ic} s=${14} />${l}</button>`)}</div></div>
      <div class="fgroup"><h3>Advertiser</h3><${Seg} small label="Advertiser" value=${draft.advertiser} onChange=${v => set({ advertiser: v })} options=${[['', 'Anyone'], ['owner', 'Owners'], ['agent', 'Agents']]} /></div>
      <div class="fgroup"><h3>Availability</h3><${Seg} small label="Availability" value=${draft.availability} onChange=${v => set({ availability: v })} options=${[['active', 'On market'], ['available', 'Available only'], ['all', 'Include closed']]} />
        <p class="tiny muted">“On market” includes listings under offer. “Include closed” adds rented and sold homes.</p></div>
      <div class="fgroup">
        <${Switch} id="f-tour" on=${draft.tourOnly} onChange=${v => set({ tourOnly: v })} label="Has a 3D walkthrough" />
        <${Switch} id="f-ver" on=${draft.verifiedOnly} onChange=${v => set({ verifiedOnly: v })} label="Verified listings" sub="Identity verified and property visited or documents reviewed" />
        <${Switch} id="f-fresh" on=${draft.fresh} onChange=${v => set({ fresh: v })} label="Confirmed in the last 7 days" />
      </div>
      <div class="fgroup"><h3>Completion & payment</h3><${Seg} small label="Completion" value=${draft.completion} onChange=${v => set({ completion: v })} options=${[['', 'Any'], ['ready', 'Ready'], ['under-construction', 'Under construction']]} />
        <${Switch} id="f-inst" on=${draft.installments} onChange=${v => set({ installments: v })} label="Payment in installments" /><${Switch} id="f-neg" on=${draft.negotiable} onChange=${v => set({ negotiable: v })} label="Price negotiable" /></div>
    </div>
    <div class="filters-f"><button type="button" class="btn ghost" onClick=${onReset}>Reset</button><button type="button" class="btn primary grow" onClick=${onApply}>${count === 0 ? 'No matches — adjust filters' : `Show ${plural(count, 'home')}`}</button></div>
  </div>`;
}

/* ---------- search page ---------- */
function SaveSearchModal({ filters, onClose }) {
  const { saveSearch } = useApp(); const [name, setName] = useState(describeFilters(filters).replace(/^(Buy|Rent) · /, '$1: ').slice(0, 48)); const [alerts, setAlerts] = useState(true);
  return html`<${Modal} title="Save this search" onClose=${onClose} sub=${describeFilters(filters)}>
    <form class="modal-b" onSubmit=${e => { e.preventDefault(); if (!name.trim()) return; saveSearch(name.trim(), filters, alerts); onClose(); }}>
      <label class="field"><span>Name</span><input id="ss-name" value=${name} onInput=${e => setName(e.target.value)} maxLength="60" required /></label>
      <${Switch} id="ss-alert" on=${alerts} onChange=${setAlerts} label="Notify me about new matches" sub="Shown in your notifications (simulated)" />
      <div class="modal-f"><button type="button" class="btn ghost" onClick=${onClose}>Cancel</button><button type="submit" class="btn primary" disabled=${!name.trim()}>Save search</button></div>
    </form><//>`;
}
function SearchView() {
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
  const empty = html`<div class="empty"><${Icon} n="search" s=${36} /><h3>No homes match all of these filters</h3><p class="muted">Try widening the price range, removing a filter, or searching a nearby area.</p>
    ${chips.length > 0 && html`<div class="chips center-chips">${chips.slice(0, 4).map(([t, patch]) => html`<button type="button" key=${t} class="chip sm" onClick=${() => setFilters({ ...filters, ...patch })}>Remove “${t}”</button>`)}</div>`}
    <button type="button" class="btn primary" onClick=${reset}>Reset all filters</button></div>`;
  const panelProps = { draft, setDraft, onApply: apply, onReset: reset, count: draftCount, onPickMap: () => { setView('map'); setPick(true); setSheet(false); } };
  return html`<main class="page search">
    <aside class="side-filters" aria-label="Filters"><${FilterPanel} ...${panelProps} /></aside>
    <section class="results">
      <div class="results-top">
        <h1 class="sr">Search properties</h1>
        <${SearchBox} value=${draft.q} onChange=${v => setDraft({ ...draft, q: v })} onSubmit=${(v, patch) => setFilters({ ...filters, ...(patch || {}), q: patch ? '' : v })} />
        <div class="toolbar">
          <button type="button" class="btn ghost filters-btn" onClick=${() => setSheet(true)}><${Icon} n="sliders" s=${18} />Filters${activeCount(filters) > 0 && html`<span class="count">${activeCount(filters)}</span>`}</button>
          <${DealSelect} id="deal" cls="sort" value=${filters.deal} onChange=${d => setFilters(switchDeal(filters, d))} />
          <label class="sort"><span class="sr">Sort</span><select id="sort" value=${filters.sort} onChange=${e => setFilters({ ...filters, sort: e.target.value })}><option value="recent">Recently added</option><option value="confirmed">Recently confirmed</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="size-asc">Size: small to large</option><option value="size-desc">Size: large to small</option><option value="near">Nearest to ${origin.label}</option></select></label>
          <${Seg} small cls="view-seg" label="View" value=${view} onChange=${v => { setView(v); setPick(false); }} options=${[['list', html`<${Icon} n="list" s=${16} /><span class="hide-sm"> List</span>`], ['map', html`<${Icon} n="map" s=${16} /><span class="hide-sm"> Map</span>`]]} />
        </div>
        <div class="result-line"><span aria-live="polite"><b>${results.length}</b> ${results.length === 1 ? 'home' : 'homes'} ${dealWord(filters.deal, 'in')}${filters.sort === 'near' ? ' · nearest to ' + origin.label : ''}</span>
          <button type="button" class="link sm" onClick=${() => setSaveOpen(true)}><${Icon} n="bell" s=${16} />Save search</button>
          ${view === 'map' && html`<button type="button" class=${cx('link sm', pick && 'on')} onClick=${() => setPick(!pick)}><${Icon} n="locate" s=${16} />${pick ? 'Cancel' : 'Set search point'}</button>`}</div>
        ${chips.length > 0 && html`<div class="active-chips">${chips.map(([t, patch]) => html`<button type="button" key=${t} class="chip on sm" onClick=${() => setFilters({ ...filters, ...patch })} aria-label=${'Remove filter ' + t}>${t}<${Icon} n="x" s=${14} /></button>`)}<button type="button" class="link sm" onClick=${reset}>Clear all</button></div>`}
      </div>
      <${Results} items=${results} view=${view} origin=${origin} radius=${filters.maxDist} pickMode=${pick} onPick=${onPick} empty=${empty} loading=${loading} />
      ${view === 'map' && results.length === 0 && empty}
    </section>
    ${sheet && html`<div class="scrim sheet-scrim" onMouseDown=${e => e.target === e.currentTarget && setSheet(false)}><div class="sheet" role="dialog" aria-modal="true" aria-label="Filters"><${FilterPanel} ...${panelProps} onClose=${() => setSheet(false)} /></div></div>`}
    ${saveOpen && html`<${SaveSearchModal} filters=${filters} onClose=${() => setSaveOpen(false)} />`}
  </main>`;
}
