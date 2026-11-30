'use client';
import type { AnyProps } from '../../ui/types';
import { useApp } from '../../app-shell/context';
import { NotFound } from '../../app-shell/pages';
import { PALETTES, PLACES, TYPES } from '../../data/seed';
import { LBP_RATE, cx, plural, priceText } from '../../domain/format';
import { STATUS, byId, freshness, photoOf, quality } from '../../domain/listing';
import { resizeImage } from '../account/Profile';
import { QualityRing } from '../listings/Details';
import { Fresh, PropertyCard, StatusPill } from '../listings/components';
import { MapView } from '../search/MapView';
import { LocationSelects } from '../search/SearchView';
import { useEffect, useState } from 'react';
import { Icon, TYPE_ICON } from '../../ui/icons';
import { Confirm, Seg, Switch } from '../../ui/primitives';

/* ---------- listing creation wizard ---------- */
export const SELL_STEPS: any[] = ['Basics', 'Location', 'Details', 'Features', 'Photos & tour', 'Contact', 'Review'];
export const FEATURE_OPTS: any[] = ['Balcony', 'Garden', 'Swimming pool', 'Sea view', '24/7 generator', 'Elevator', 'Air conditioning', 'Fibre internet', 'Storage room', 'Fireplace', 'Solar panels', 'Security system', 'Concierge', 'Gym', 'Street frontage', 'Road access'];
export const blankListing = user => ({ title: '', desc: '', deal: 'buy', type: 'Apartment', price: '', currency: 'USD', region: '', district: '', city: '', hood: '', street: '', beds: 2, baths: 1, size: '', plot: '', floor: '', year: '', parking: 0, furnished: 'unfurnished', amenities: [], photos: [], genPhotos: false, tour: false, contact: { kind: 'owner', name: user.name, agency: '', phone: user.phone || '', email: user.email, whatsapp: '' } });
export function toRuntime(d, base?) { // wizard draft → listing record (same shape as sample data)
  const pl = PLACES.find(x => x.city === d.city && x.hood === d.hood) || PLACES.find(x => x.city === d.city) || PLACES[0];
  const n = v => Number(String(v).replace(/[^\d.]/g, '')) || 0;
  const am = d.amenities;
  return {
    ...(base || {}), title: d.title.trim(), desc: d.desc.trim(), deal: d.deal, type: d.type, price: n(d.price), currency: d.currency,
    region: d.region, district: d.district, city: d.city, hood: d.hood, street: d.street.trim(), address: [d.street.trim(), d.hood, d.city].filter(Boolean).join(', '),
    lat: (base && base.lat) || pl.lat + (Math.random() - .5) * .004, lng: (base && base.lng) || pl.lng + (Math.random() - .5) * .004,
    beds: d.type === 'Land' || d.type === 'Commercial' ? 0 : n(d.beds), baths: d.type === 'Land' ? 0 : n(d.baths), size: n(d.size), plot: n(d.plot), floor: n(d.floor), year: n(d.year), parking: n(d.parking),
    furnished: d.furnished, amenities: am, balcony: am.includes('Balcony'), garden: am.includes('Garden'), pool: am.includes('Swimming pool'), seaView: am.includes('Sea view'), generator: am.includes('24/7 generator'), elevator: am.includes('Elevator'), coast: am.includes('Sea view'),
    photos: d.photos.length ? d.photos : null, genPhotos: !d.photos.length && d.genPhotos, tour: !!d.tour && ['Apartment', 'Penthouse', 'House', 'Villa'].includes(d.type),
    layout: d.type === 'Villa' || d.type === 'House' ? 'villa' : 'apartment', contact: d.contact, advertiser: 'me', mine: true,
    palette: (base && base.palette) || PALETTES[Math.floor(Math.random() * PALETTES.length)], seed: (base && base.seed) || Math.floor(Math.random() * 1e6),
  };
}
export function stepErrors(d, step) {
  const E: Record<string, any> = {}; const n = v => Number(String(v).replace(/[^\d.]/g, ''));
  if (step === 0) { if (d.title.trim().length < 8) E.title = 'Use at least 8 characters.'; if (d.desc.trim().length < 60) E.desc = `Write at least 60 characters (${d.desc.trim().length}/60). 160+ gives a better quality score.`; }
  if (step === 1) { if (!d.region) E.region = 'Select a region.'; if (!d.district) E.district = 'Select a district.'; if (!d.city) E.city = 'Select a city.'; if (!d.hood) E.hood = 'Select a neighbourhood.'; if (d.street.trim().length < 4) E.street = 'Enter the street and building.'; }
  if (step === 2) {
    if (!(n(d.price) > 0)) E.price = 'Enter the asking price.'; else if (d.currency === 'USD' && d.deal === 'rent' && n(d.price) > 100000) E.price = 'That looks like a sale price — rents are per month.';
    if (!(n(d.size) > 0)) E.size = d.type === 'Land' ? 'Enter the plot size.' : 'Enter the living area.'; else if (n(d.size) > 50000) E.size = 'Check the size — that seems too large.';
    if (d.type !== 'Land' && d.type !== 'Commercial' && !(n(d.beds) >= 0)) E.beds = 'Enter bedrooms.';
    if (d.year && (n(d.year) < 1850 || n(d.year) > new Date().getFullYear() + 3)) E.year = 'Enter a year between 1850 and ' + (new Date().getFullYear() + 3) + '.';
  }
  if (step === 4) { if (!d.photos.length && !d.genPhotos) E.photos = 'Add at least one photo, or use generated sample images for this demo.'; }
  if (step === 5) { const c = d.contact; if (c.name.trim().length < 2) E.cname = 'Enter a contact name.'; if (!c.phone.trim() && !c.email.trim()) E.cphone = 'Add a phone number or email.'; if (c.phone && !/^[+\d][\d\s-]{6,}$/.test(c.phone.trim())) E.cphone = 'Check the phone number, e.g. +961 70 123 456.'; if (c.email && !/^\S+@\S+\.\S+$/.test(c.email)) E.cemail = 'Check the email address.'; if (c.kind === 'agent' && !c.agency.trim()) E.agency = 'Enter the agency name.'; }
  return E;
}
export function ListingWizard({ editId }: AnyProps) {
  const { user, myListings, saveListing, go, toast, udraft, setUdraft } = useApp();
  const existing = editId && myListings.find(l => l.id === editId);
  const [d, setD] = useState<any>(() => existing ? existing.draft : (udraft || blankListing(user)));
  const [step, setStep] = useState(0), [errs, setErrs] = useState<any>({}), [busy, setBusy] = useState(false), [published, setPublished] = useState<any>(null);
  useEffect(() => { if (!existing && !published) setUdraft(d); }, [d]);
  useEffect(() => { window.scrollTo(0, 0); }, [step]);
  if (editId && !existing) return (<NotFound />);
  const set = patch => { setD(x => ({ ...x, ...patch })); setErrs({}); };
  const preview = { ...toRuntime(d, existing && existing.rt), id: 'preview', added: 0, confirmed: 0, expires: 90, status: 'available', verify: {}, history: [] };
  const q = quality(preview);
  const n = v => Number(String(v).replace(/[^\d.]/g, ''));
  const next = () => { const E = stepErrors(d, step); if (Object.keys(E).length) { setErrs(E); const el = document.querySelector<HTMLElement>('[aria-invalid="true"]'); el && el.focus(); return; } setStep(s => Math.min(SELL_STEPS.length - 1, s + 1)); };
  const jump = k => { for (let s = 0; s < k; s++) { const E = stepErrors(d, s); if (Object.keys(E).length) { setStep(s); setErrs(E); return; } } setStep(k); };
  const publish = asDraft => { for (let s = 0; s < 6; s++) { const E = stepErrors(d, s); if (Object.keys(E).length && !asDraft) { setStep(s); setErrs(E); toast('Complete the highlighted fields first'); return; } }
    setBusy(true); setTimeout(() => { const id = saveListing(d, existing && existing.id, asDraft); setBusy(false); if (!existing) setUdraft(null); if (asDraft) { toast('Draft saved'); go('my-listings'); } else setPublished(id); }, 700); };
  const addPhotos = async e => { const files = [...e.currentTarget.files].slice(0, 12 - d.photos.length); e.currentTarget.value = ''; const out = []; for (const f of files) { try { out.push(await resizeImage(f, 1280, .8)); } catch (x) { toast(f.name + ' isn’t a supported image'); } } if (out.length) set({ photos: [...d.photos, ...out], genPhotos: false }); };
  const err = k => errs[k] && (<span className="ferr" role="alert">{errs[k]}</span>);
  const inp = (k, label, props = {}) => (<label className="field"><span>{label}</span><input id={'w-' + k} value={d[k]} onInput={e => set({ [k]: e.currentTarget.value })} aria-invalid={!!errs[k]} {...props} />{err(k)}</label>);
  const land = d.type === 'Land', comm = d.type === 'Commercial', tourable = ['Apartment', 'Penthouse', 'House', 'Villa'].includes(d.type);
  if (published) { const p = byId(published); return (<main className="page band narrow"><div className="empty done-pub"><span className="ok-dot"><Icon n="check" /></span><h2>{existing ? 'Listing updated' : 'Your listing is live'}</h2><p className="muted">{p ? p.title : ''} is now visible in search, on the map and in comparisons on this device. Verification starts as “not checked” until Atrium’s team reviews it (simulated).</p><div className="modal-f" style={{ justifyContent: 'center' }}><button type="button" className="btn ghost" onClick={() => go('my-listings')}>Manage listings</button><button type="button" className="btn primary" onClick={() => go('listing-' + published)}>View listing</button></div></div></main>); }
  const S = [
    () => (<div className="w-sec"><h2>The basics</h2>
      <div className="fgroup flat"><h3>Listing for</h3><Seg label="Sale or rent" value={d.deal} onChange={v => set({ deal: v })} options={[['buy', 'Sale'], ['rent', 'Rent']]} /></div>
      <div className="fgroup flat"><h3>Property type</h3><div className="type-grid">{TYPES.map(t => (<button type="button" key={t} className={cx('type-opt', d.type === t && 'on')} aria-pressed={d.type === t} onClick={() => set({ type: t, tour: tourable && d.tour })}><Icon n={TYPE_ICON[t]} s={22} /><span>{t}</span></button>))}</div></div>
      {inp('title', 'Title', { placeholder: 'e.g. Bright 3-bedroom apartment with balcony in Achrafieh', maxLength: 80 })}
      <label className="field"><span>Description</span><textarea id="w-desc" rows={6} value={d.desc} onInput={e => set({ desc: e.currentTarget.value })} aria-invalid={!!errs.desc} placeholder="Layout, condition, light, building, neighbourhood, what’s included…"></textarea><small className={cx('counter', d.desc.trim().length >= 160 && 'ok')}>{d.desc.trim().length} characters · 160+ recommended</small>{err('desc')}</label></div>),
    () => (<div className="w-sec"><h2>Location</h2><p className="muted">Buyers filter by region, district, city and neighbourhood, so all four are required.</p>
      <LocationSelects v={d} set={set} idp="w" required />
      {['region', 'district', 'city', 'hood'].some(k => errs[k]) && (<span className="ferr" role="alert">{errs.region || errs.district || errs.city || errs.hood}</span>)}
      {inp('street', 'Street and building', { placeholder: 'e.g. Rue Abdel Wahab El Inglizi, Bldg 14' })}
      {d.city && d.hood && (<MapView items={[{ ...preview, id: 'preview', lat: (PLACES.find(x => x.city === d.city && x.hood === d.hood) || PLACES[0]).lat, lng: (PLACES.find(x => x.city === d.city && x.hood === d.hood) || PLACES[0]).lng }]} focus={{ id: 'preview', lat: (PLACES.find(x => x.city === d.city && x.hood === d.hood) || PLACES[0]).lat, lng: (PLACES.find(x => x.city === d.city && x.hood === d.hood) || PLACES[0]).lng }} height={220} />)}</div>),
    () => (<div className="w-sec"><h2>Price and details</h2>
      <div className="price-in"><label className="field"><span>{d.deal === 'rent' ? 'Monthly rent' : 'Asking price'}</span><input id="w-price" inputMode="numeric" value={d.price} onInput={e => set({ price: e.currentTarget.value.replace(/[^\d,]/g, '') })} aria-invalid={!!errs.price} placeholder={d.deal === 'rent' ? '1,800' : '450,000'} />{err('price')}</label>
        <label className="field"><span>Currency</span><select id="w-cur" value={d.currency} onChange={e => set({ currency: e.currentTarget.value })}><option value="USD">USD ($)</option><option value="LBP">LBP</option></select></label></div>
      {d.currency === 'LBP' && (<p className="tiny muted">Most listings in Lebanon are priced in USD. LBP prices are compared using a fixed illustrative rate of {LBP_RATE.toLocaleString()} LBP/$ in search filters.</p>)}
      <div className="two">{inp('size', land ? 'Plot size (m²)' : 'Living area (m²)', { inputMode: 'numeric' })}{!land && inp('plot', 'Plot / land area (m², optional)', { inputMode: 'numeric' })}</div>
      {!land && <><div className="two">{!comm && (<label className="field"><span>Bedrooms</span><select id="w-beds" value={d.beds} onChange={e => set({ beds: +e.currentTarget.value })}>{[0, 1, 2, 3, 4, 5, 6, 7].map(v => (<option key={v} value={v}>{v === 0 ? 'Studio' : v}</option>))}</select></label>)}
        <label className="field"><span>Bathrooms</span><select id="w-baths" value={d.baths} onChange={e => set({ baths: +e.currentTarget.value })}>{[0, 1, 2, 3, 4, 5, 6].map(v => (<option key={v} value={v}>{v}</option>))}</select></label></div>
      <div className="two">{inp('floor', 'Floor (0 = ground)', { inputMode: 'numeric' })}{inp('year', 'Year built (optional)', { inputMode: 'numeric' })}</div>
      <div className="two"><label className="field"><span>Parking spaces</span><select id="w-park" value={d.parking} onChange={e => set({ parking: +e.currentTarget.value })}>{[0, 1, 2, 3, 4].map(v => (<option key={v} value={v}>{v || 'None'}</option>))}</select></label>
        <label className="field"><span>Furnishing</span><select id="w-furn" value={d.furnished} onChange={e => set({ furnished: e.currentTarget.value })}><option value="unfurnished">Unfurnished</option><option value="semi">Partly furnished</option><option value="furnished">Furnished</option></select></label></div></>}</div>),
    () => (<div className="w-sec"><h2>Features</h2><p className="muted">Pick everything that applies — buyers filter on these.</p><div className="chips">{FEATURE_OPTS.map(m => { const on = d.amenities.includes(m); return (<button type="button" key={m} className={cx('chip', on && 'on')} aria-pressed={on} onClick={() => set({ amenities: on ? d.amenities.filter(x => x !== m) : [...d.amenities, m] })}>{on && (<Icon n="check" s={14} w={2.2} />)}{m}</button>); })}</div></div>),
    () => (<div className="w-sec"><h2>Photos & 3D walkthrough</h2>
      <label className="dropzone"><input type="file" accept="image/*" multiple onChange={addPhotos} /><Icon n="upload" s={28} /><b>Upload photos</b><span className="muted">JPG or PNG · up to 12 · resized in your browser</span></label>{err('photos')}
      {d.photos.length > 0 && (<ul className="w-photos">{d.photos.map((src, k) => (<li key={k}><img src={src} alt={'Photo ' + (k + 1)} />{k === 0 ? (<span className="cover">Cover</span>) : (<button type="button" className="mini" onClick={() => set({ photos: [src, ...d.photos.filter((_, j) => j !== k)] })}>Make cover</button>)}<button type="button" className="icon-btn rm" aria-label={'Remove photo ' + (k + 1)} onClick={() => set({ photos: d.photos.filter((_, j) => j !== k) })}><Icon n="x" s={16} /></button></li>))}</ul>)}
      {!d.photos.length && (<label className="check gen"><input type="checkbox" checked={d.genPhotos} onChange={e => set({ genPhotos: e.currentTarget.checked })} /><span><b>Use generated sample images</b><small>For trying the prototype without real photos. They will be labelled as generated imagery.</small></span></label>)}
      <p className="tiny muted">{d.photos.length} photo{d.photos.length === 1 ? '' : 's'} · listings with 5+ photos get noticeably more enquiries.</p>
      <div className={`tour-opt ${tourable ? '' : 'disabled'}`}><Switch id="w-tour" on={d.tour && tourable} onChange={v => tourable && set({ tour: v })} label="Add a simulated 3D walkthrough" sub={tourable ? `Generates a walkable 3D model from Atrium’s standard ${d.type === 'Villa' || d.type === 'House' ? 'villa' : 'apartment'} floor plan, styled with your listing. It will be clearly labelled as a simulated model, not a scan of your property.` : 'Available for apartments, penthouses, houses and villas.'} /></div></div>),
    () => (<div className="w-sec"><h2>Who should buyers contact?</h2>
      <Seg label="Advertiser type" value={d.contact.kind} onChange={v => setD({ ...d, contact: { ...d.contact, kind: v } })} options={[['owner', 'I’m the owner'], ['agent', 'I’m an agent']]} />
      <p className="tiny muted">Listings always show whether they come from an owner or an agent.</p>
      <div className="two"><label className="field"><span>Contact name</span><input id="w-cname" value={d.contact.name} onInput={e => { setD({ ...d, contact: { ...d.contact, name: e.currentTarget.value } }); setErrs({}); }} aria-invalid={!!errs.cname} />{err('cname')}</label>
        {d.contact.kind === 'agent' && (<label className="field"><span>Agency</span><input id="w-agency" value={d.contact.agency} onInput={e => { setD({ ...d, contact: { ...d.contact, agency: e.currentTarget.value } }); setErrs({}); }} aria-invalid={!!errs.agency} />{err('agency')}</label>)}</div>
      <div className="two"><label className="field"><span>Phone</span><input id="w-cphone" type="tel" value={d.contact.phone} onInput={e => { setD({ ...d, contact: { ...d.contact, phone: e.currentTarget.value } }); setErrs({}); }} aria-invalid={!!errs.cphone} placeholder="+961 70 123 456" />{err('cphone')}</label>
        <label className="field"><span>Email</span><input id="w-cemail" type="email" value={d.contact.email} onInput={e => { setD({ ...d, contact: { ...d.contact, email: e.currentTarget.value } }); setErrs({}); }} aria-invalid={!!errs.cemail} />{err('cemail')}</label></div>
      <label className="field"><span>WhatsApp number (optional)</span><input id="w-wa" type="tel" value={d.contact.whatsapp} onInput={e => setD({ ...d, contact: { ...d.contact, whatsapp: e.currentTarget.value } })} placeholder="Same as phone if empty" /></label></div>),
    () => (<div className="w-sec"><h2>Review and publish</h2><p className="muted">This is how your listing will appear in search.</p>
      <div className="w-review"><div className="w-card"><PropertyCard p={{ ...preview, photos: preview.photos, id: 'preview' }} compact /></div>
        <dl className="facts">{[['Type', `${d.type} for ${d.deal === 'rent' ? 'rent' : 'sale'}`], ['Price', preview.price ? priceText(preview) : '—'], ['Location', [d.hood, d.city, d.district, d.region].filter(Boolean).join(', ')], ['Address', d.street || '—'], !land && ['Rooms', comm ? plural(n(d.baths), 'bathroom') : `${d.beds} bed · ${d.baths} bath`], ['Size', (d.size || '—') + ' m²'], ['Features', d.amenities.length ? d.amenities.join(', ') : 'None selected'], ['Photos', d.photos.length ? plural(d.photos.length, 'photo') : d.genPhotos ? 'Generated sample images' : 'None'], ['3D walkthrough', preview.tour ? 'Simulated model' : 'No'], ['Contact', `${d.contact.name} (${d.contact.kind})`]].filter(Boolean).map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}</dl></div>
      <div className="callout"><Icon n="info" s={18} /><span>By publishing you confirm the information is accurate and the property is available. You’ll be asked to reconfirm availability every 14 days; listings expire after 90 days unless renewed.</span></div></div>),
  ];
  return (<main className="page band wizard">
    <div className="sec-h page-h"><div><h1>{existing ? 'Edit listing' : 'List a property'}</h1><p className="muted">{existing ? existing.draft.title : 'Your progress is saved automatically on this device.'}</p></div>{!existing && (d.title || d.desc) && (<button type="button" className="link sm" onClick={() => { setD(blankListing(user)); setStep(0); setUdraft(null); toast('Started a new listing'); }}>Start over</button>)}</div>
    <ol className="steps" aria-label="Steps">{SELL_STEPS.map((s, k) => (<li key={s} className={cx(k === step && 'on', k < step && 'done')}><button type="button" onClick={() => jump(k)} aria-current={k === step ? 'step' : null}><span>{k < step ? (<Icon n="check" s={14} w={2.4} />) : k + 1}</span><em>{s}</em></button></li>))}</ol>
    <div className="w-grid">
      <form className="w-main" onSubmit={e => { e.preventDefault(); step < SELL_STEPS.length - 1 ? next() : publish(false); }} noValidate>{S[step]()}
        <div className="w-nav"><button type="button" className="btn ghost" onClick={() => step ? setStep(step - 1) : go('my-listings')}>{step ? 'Back' : 'Cancel'}</button><span className="grow"></span>
          {!existing && (<button type="button" className="btn ghost hide-sm" onClick={() => publish(true)} disabled={busy || d.title.trim().length < 3}>Save draft</button>)}
          {step < SELL_STEPS.length - 1 ? (<button type="submit" className="btn primary">Continue<Icon n="arrowR" s={18} /></button>) : (<button type="submit" className="btn primary" disabled={busy}>{busy ? (<span className="spin"></span>) : existing ? 'Save changes' : 'Publish listing'}</button>)}</div></form>
      <aside className="w-side"><div className="panel q-panel"><div className="q-top"><QualityRing score={q.score} size={72} /><div><b>Listing quality: {q.grade}</b><small className="muted">Higher scores rank better and get more enquiries</small></div></div>
        <ul className="q-list">{q.checks.map(c => (<li key={c.k} className={c.ok ? 'ok' : ''}><Icon n={c.ok ? 'circleCheck' : 'info'} s={16} /><span><b>{c.label}</b>{!c.ok && (<small>{c.tip}</small>)}</span></li>))}</ul></div></aside>
    </div>
  </main>);
}
/* ---------- my listings ---------- */
export function MyListings() {
  const { myListings, updateListing, deleteListing, go, toast } = useApp(); const [ask, setAsk] = useState<any>(null);
  const items = myListings.map(l => ({ l, p: byId(l.id) })).filter(x => x.p);
  return (<main className="page band">
    <div className="sec-h page-h"><div><h1>My listings</h1><p className="muted">Keep listings fresh: confirm availability every 14 days and renew before they expire</p></div><button type="button" className="btn primary" onClick={() => go('sell')}><Icon n="plus" s={18} />New listing</button></div>
    {!items.length ? (<div className="empty"><Icon n="building" s={36} /><h3>You haven’t listed a property yet</h3><p className="muted">Create a listing in a few steps. It appears in search, on the map and in comparisons right away.</p><button type="button" className="btn primary" onClick={() => go('sell')}>List a property</button></div>)
    : (<ul className="my-list">{items.map(({ l, p }) => { const q = quality(p), fr = freshness(p), draft = p.status === 'draft'; return (<li key={l.id} className="my-item">
      <button type="button" className="my-img" onClick={() => go('listing-' + p.id)} disabled={draft}><img src={photoOf(p, 0)} alt="" /></button>
      <div className="my-body"><div className="my-top"><div><b>{p.title || 'Untitled draft'}</b><small className="muted">{p.price ? priceText(p) : 'No price'} · {[p.hood, p.city].filter(Boolean).join(', ') || 'No location'}</small></div><QualityRing score={q.score} size={46} /></div>
        <div className="my-meta"><StatusPill p={p} />{!draft && (<Fresh p={p} long />)}{!draft && (<span className={cx('tiny', p.expires <= 14 ? 'warn-t' : 'muted')}>Expires in {plural(p.expires, 'day')}</span>)}{p.tour && (<span className="tiny muted">· 3D walkthrough</span>)}</div>
        <div className="my-act">{draft ? (<button type="button" className="btn primary sm" onClick={() => go('sell-' + l.id)}>Finish & publish</button>) : <>
          <label className="sort"><span className="sr">Status</span><select value={p.status} onChange={e => updateListing(l.id, { status: e.currentTarget.value })}>{['available', 'under-offer', p.deal === 'rent' ? 'rented' : 'sold'].map(s => (<option key={s} value={s}>{STATUS[s].label}</option>))}</select></label>
          <button type="button" className="btn ghost sm" onClick={() => { updateListing(l.id, { confirm: true }); toast('Availability confirmed'); }} disabled={p.confirmed === 0}><Icon n="circleCheck" s={16} />{p.confirmed === 0 ? 'Confirmed today' : 'Confirm available'}</button>
          <button type="button" className="btn ghost sm" onClick={() => { updateListing(l.id, { renew: true }); toast('Renewed for 90 days'); }} disabled={p.expires >= 89}><Icon n="refresh" s={16} />Renew</button></>}
          <button type="button" className="btn ghost sm" onClick={() => go('sell-' + l.id)}><Icon n="edit" s={16} />Edit</button>
          <button type="button" className="icon-btn" aria-label={'Delete ' + (p.title || 'draft')} onClick={() => setAsk(l)}><Icon n="trash" s={16} /></button></div>
        {q.score < 70 && !draft && (<p className="tiny warn-t"><Icon n="info" s={13} /> Improve: {q.checks.filter(c => !c.ok).map(c => c.label.toLowerCase()).join(', ')}.</p>)}
      </div></li>); })}</ul>)}
    {ask && (<Confirm title="Delete this listing?" body={`“${byId(ask.id).title || 'Untitled draft'}” will be removed from Atrium on this device. This can’t be undone.`} ok="Delete listing" danger onOk={() => { deleteListing(ask.id); toast('Listing deleted'); }} onClose={() => setAsk(null)} />)}
  </main>);
}
