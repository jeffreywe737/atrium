import type { Advertiser } from './types';
import { AGENTS, OWNERS, PROPS } from '../data/seed';
import { ago, usd } from './format';
import { ART } from '../engine/art';

export const byId = id => PROPS.find(p => p.id === id);
export const PEOPLE: any[] = [...AGENTS, ...OWNERS];
export const personById = (id: string): Advertiser | null => {
  if (id && id.startsWith('ul:')) { // advertiser of a listing created by another account on this device
    const p = byId(id.slice(3)); if (!p) return null; const c = p.contact || {};
    return { id, kind: c.kind || 'owner', name: c.name || 'Advertiser', agency: c.agency, phone: c.phone, email: c.email, whatsapp: c.whatsapp, langs: ['Arabic', 'English'], tone: '#5d6a62', verified: false, respRate: null, respHrs: null, lastActive: 1, joined: new Date(p.createdAt || Date.now()).getFullYear() };
  }
  return PEOPLE.find(a => a.id === id);
};
/* The advertiser of a listing: an agency agent, a private owner, or (for user-created listings) the user. */
export function personOf(p: any): Advertiser | null {
  if (!p) return null;
  if (p.mine) { const c = p.contact || {}; return { id: 'me', kind: c.kind || 'owner', name: c.name || 'You', agency: c.agency, phone: c.phone, email: c.email, whatsapp: c.whatsapp, langs: [], tone: '#3346ff', verified: false, respRate: null, respHrs: null, lastActive: 0, joined: new Date().getFullYear(), mine: true }; }
  return personById(p.advertiser || p.agent);
}
export const agentOf = personOf;
/* Photos: user uploads → illustrative Unsplash photos → procedural drawing. Any photo that fails to load
   is swapped for the procedural drawing by the global image-error handler below. */
export const FALLBACK = new Map();
export const unsplash = (u, w) => `https://images.unsplash.com/photo-${u}?auto=format&fit=crop&w=${w}&q=72`;
export const photoCount = p => p.photos && p.photos.length ? p.photos.length : p.gallery ? p.gallery.length : 3;
export function photoOf(p, i, w = 900) {
  if (p.photos && p.photos.length) return p.photos[i % p.photos.length];
  if (p.gallery && p.gallery.length) { const g = p.gallery[i % p.gallery.length], url = unsplash(g.u, w); if (!FALLBACK.has(url)) FALLBACK.set(url, ART.photo(p, i % 3)); return url; }
  return ART.photo(p, i % 3);
}
export const photoLabel = (p, i) => p.gallery && !(p.photos && p.photos.length) ? p.gallery[i % p.gallery.length].label : 'Photo ' + (i + 1);
export const HERO_PHOTOS: any[] = ['1613490493576-7fde63acd811', '1600210492486-724fe5c67fb0', '1512917774080-9991f1c4c750', '1616594039964-ae9021a400a0'];
/* ---------- listing intelligence ---------- */
export const STATUS: Record<string, any> = {
  available: { label: 'Available', cls: 'st-ok' }, 'under-offer': { label: 'Under offer', cls: 'st-warn' },
  rented: { label: 'Rented', cls: 'st-off' }, sold: { label: 'Sold', cls: 'st-off' }, draft: { label: 'Draft', cls: 'st-off' },
};
export const VERIFY: any[] = [
  { k: 'identity', label: 'Identity verified', short: 'Identity', icon: 'userCheck', what: 'The advertiser’s government ID and phone number were checked against each other.', not: 'It does not confirm who owns the property.' },
  { k: 'visited', label: 'Property visited', short: 'Visited', icon: 'pinCheck', what: 'An Atrium field reviewer visited the address and recorded that the property exists and matches the listing photos and size.', not: 'It is not a structural, safety or legal inspection.' },
  { k: 'availability', label: 'Availability confirmed', short: 'Available', icon: 'circleCheck', what: 'The advertiser confirmed in the app that the property is still on the market.', not: 'It is self-declared and expires after 14 days without a new confirmation.' },
  { k: 'documents', label: 'Documents reviewed', short: 'Documents', icon: 'doc', what: 'Atrium reviewed a copy of a title deed or lease authorisation that names the advertiser or their client.', not: 'It is not a legal title search and does not guarantee ownership, title validity or legal compliance.' },
];
export const verifyCount = p => VERIFY.filter(v => p.verify && p.verify[v.k] != null).length;
export const isVerified = p => !!(p.verify && p.verify.identity != null && (p.verify.visited != null || p.verify.documents != null));
export function freshness(p) {
  const c = p.confirmed;
  if (c == null) return { label: 'Not yet confirmed', cls: 'fr-stale', short: 'Unconfirmed' };
  if (c <= 7) return { label: c === 0 ? 'Confirmed today' : `Confirmed ${ago(c)}`, cls: 'fr-fresh', short: c === 0 ? 'Today' : c + 'd ago' };
  if (c <= 30) return { label: `Confirmed ${ago(c)}`, cls: 'fr-ok', short: Math.round(c / 7) + 'w ago' };
  return { label: `Last confirmed ${ago(c)}`, cls: 'fr-stale', short: 'Stale' };
}
export function priceDrop(p) {
  const h = (p.history || []).filter(e => e.kind === 'price' && e.to < e.from && e.d <= 45).sort((a, b) => a.d - b.d)[0];
  return h ? { pct: Math.round((1 - h.to / h.from) * 100), from: h.from, d: h.d } : null;
}
/* Average price per m² for comparable listings (same deal, same city, else district), excluding land. */
export function areaStats(p) {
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
export function duplicatesOf(p) {
  return PROPS.filter(x => x.id !== p.id && x.hood === p.hood && x.city === p.city && x.type === p.type && x.deal === p.deal && x.beds === p.beds &&
    Math.abs(x.size - p.size) / p.size <= .06 && Math.abs(usd(x) - usd(p)) / usd(p) <= .1);
}
/* Listing quality: every check is used for validation in the listing wizard and shown on details. */
export function quality(p) {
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

/** Swap any listing photo that fails to load for its procedural drawing. Call once on the client. */
export function installImageFallback(): () => void {
  const h = (e: Event) => { const t = e.target as HTMLImageElement | null; if (t && t.tagName === 'IMG' && FALLBACK.has(t.src)) { t.src = FALLBACK.get(t.src); t.classList.add('is-fallback'); } };
  document.addEventListener('error', h, true);
  return () => document.removeEventListener('error', h, true);
}
