

/* ---------- formatting ---------- */
export const LBP_RATE = 89500;
// fixed illustrative rate used only to compare LBP-priced listings in filters
export const usd = p => p.currency === 'LBP' ? p.price / LBP_RATE : p.price;
export const fmtUSD = n => '$' + Math.round(n).toLocaleString('en-US');
export const fmtMoney = (n, cur) => cur === 'LBP' ? 'LBP ' + Math.round(n).toLocaleString('en-US') : fmtUSD(n);
export const fmtShort = n => n >= 1e6 ? '$' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 2).replace(/\.?0+$/, '') + 'M' : n >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + Math.round(n);
export const priceText = p => fmtMoney(p.price, p.currency) + (p.deal === 'rent' ? ' /mo' : '');
export const pinLabel = p => p.currency === 'LBP' ? 'LBP' : p.deal === 'rent' ? fmtUSD(p.price) : fmtShort(p.price);
export const fmtKm = d => d < 10 ? d.toFixed(1) + ' km' : Math.round(d) + ' km';
export const ago = d => d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 14 ? `${d} days ago` : d < 60 ? `${Math.round(d / 7)} weeks ago` : `${Math.round(d / 30)} months ago`;
export const addedLabel = d => 'Added ' + ago(d);
export const dayDate = d => { const t = new Date(); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() - d); return t; };
export const fmtDate = (dt, o?) => dt.toLocaleDateString('en-GB', o || { day: 'numeric', month: 'short', year: 'numeric' });
export const daysSince = ts => Math.max(0, Math.floor((Date.now() - ts) / 864e5));
export function haversine(a, b) { const R = 6371, t = x => x * Math.PI / 180; const dLat = t(b.lat - a.lat), dLng = t(b.lng - a.lng); const h = Math.sin(dLat / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
export const cx = (...a) => a.filter(Boolean).join(' ');
export const uid = p => (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const plural = (n, w, pl?) => `${n} ${n === 1 ? w : (pl || w + 's')}`;
