import type { Listing } from './types';
import { ORIGINS, PROPS } from '../data/seed';
import { fmtShort, haversine, usd } from './format';
import { isVerified, personOf } from './listing';

/* ---------- filters ---------- */
export const BOUNDS: Record<string, any> = { buy: { min: 0, max: 4000000, step: 10000 }, rent: { min: 0, max: 10000, step: 100 }, any: { min: 0, max: 4000000, step: 10000 } };
/* Purpose is a filter (like OLX): all listings, for sale, or for rent. */
export const DEALS: any[] = [['any', 'All listings'], ['buy', 'For sale'], ['rent', 'For rent']];
export const dealWord = (d, kind) => ({ any: { title: 'Homes for sale & rent', short: 'homes', in: 'for sale or rent' }, buy: { title: 'Homes for sale', short: 'homes for sale', in: 'for sale' }, rent: { title: 'Homes for rent', short: 'rentals', in: 'for rent' } }[d] || {})[kind];
export const switchDeal = (f, d) => ({ ...f, deal: d, priceMin: BOUNDS[d].min, priceMax: BOUNDS[d].max });
export const defaultFilters = deal => ({ deal, q: '', priceMin: BOUNDS[deal].min, priceMax: BOUNDS[deal].max, region: '', district: '', city: '', hood: '', origin: 'downtown', custom: null, maxDist: 0, types: [], beds: 0, baths: 0, minSize: 0, maxSize: 0, furnished: '', parking: false, balcony: false, garden: false, pool: false, seaView: false, generator: false, tourOnly: false, verifiedOnly: false, advertiser: '', availability: 'active', fresh: false, completion: '', installments: false, negotiable: false, sort: 'recent' });
export const withDefaults = f => ({ ...defaultFilters((f && BOUNDS[f.deal] && f.deal) || 'any'), ...(f || {}) });
export function originOf(f) { return f.origin === 'custom' && f.custom ? f.custom : ORIGINS.find(o => o.id === f.origin) || ORIGINS[0]; }
export const FEATURE_FILTERS: any[] = [['parking', 'Parking', 'car'], ['balcony', 'Balcony', 'sun'], ['garden', 'Garden', 'leaf'], ['pool', 'Pool', 'pool'], ['seaView', 'Sea view', 'sea'], ['generator', '24/7 generator', 'bolt']];
export function matches(p, f, o, q) {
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
export function applyFilters(f) {
  f = withDefaults(f); const o = originOf(f), q = f.q.trim().toLowerCase();
  const list = PROPS.map((p): Listing & { dist: number } => ({ ...p, dist: haversine(o, p) })).filter(p => matches(p, f, o, q));
  const s = { 'price-asc': (a, b) => usd(a) - usd(b), 'price-desc': (a, b) => usd(b) - usd(a), 'size-asc': (a, b) => a.size - b.size, 'size-desc': (a, b) => b.size - a.size, near: (a, b) => a.dist - b.dist, recent: (a, b) => a.added - b.added, confirmed: (a, b) => (a.confirmed ?? 999) - (b.confirmed ?? 999) }[f.sort] || ((a, b) => a.added - b.added);
  return list.sort(s);
}
/* Human-readable chips for every active filter: [label, patch that clears it]. */
export function filterChips(f) {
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
export const activeCount = f => filterChips({ ...withDefaults(f), q: '' }).length;
export const describeFilters = f => { f = withDefaults(f); const c = filterChips(f).map(x => x[0]); return (c.length ? ' · ' + (f.deal === 'any' ? 'All listings · ' : '') + c.slice(0, 4).join(' · ') + (c.length > 4 ? ` +${c.length - 4}` : '') : 'All listings · all of Lebanon'); };
