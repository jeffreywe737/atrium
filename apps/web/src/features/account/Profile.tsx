'use client';
import type { AnyProps } from '../../ui/types';
import { useApp } from '../../app-shell/context';
import { ORIGINS, PLACES } from '../../data/seed';
import { DEALS, applyFilters, describeFilters } from '../../domain/filters';
import { fmtDate, plural } from '../../domain/format';
import { byId } from '../../domain/listing';
import { PropertyCard } from '../listings/components';
import { useEffect, useState } from 'react';
import { Icon } from '../../ui/icons';
import { Avatar, Confirm, Modal, Seg, Switch } from '../../ui/primitives';

/* ---------- profile & settings ---------- */
export function resizeImage(file, max, q = .82) {
  return new Promise((res, rej) => { if (!/^image\//.test(file.type)) return rej(new Error('Not an image')); const r = new FileReader(); r.onerror = () => rej(new Error('Unreadable file')); r.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('Unsupported image')); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', q)); }; im.src = r.result as string; }; r.readAsDataURL(file); });
}
export function Profile({ section }: AnyProps) {
  const { user, updateUser, favs, meetings, threads, signOut, prefs, setPrefs, go, resetDemo, recent, clearRecent, toast, savedSearches, deleteSavedSearch, toggleSearchAlert, runSavedSearch, collections, myListings } = useApp();
  const [edit, setEdit] = useState(false), [f, setF] = useState<any>({ name: user.name, phone: user.phone || '', city: user.city || '' }), [err, setErr] = useState(''), [confirm, setConfirm] = useState<any>(null);
  useEffect(() => { if (section) { const el = document.getElementById('pf-' + section); el && setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); } }, [section]);
  const up = meetings.filter(m => (m.status === 'confirmed' || m.status === 'requested') && Date.parse(m.end) >= Date.now());
  const save = e => { e.preventDefault(); if (f.name.trim().length < 2) return setErr('Enter your full name.'); if (f.phone && !/^[+\d][\d\s-]{6,}$/.test(f.phone.trim())) return setErr('Check the phone number, e.g. +961 70 123 456.'); updateUser({ name: f.name.trim(), phone: f.phone.trim(), city: f.city }); setEdit(false); setErr(''); toast('Profile updated'); };
  const photo = async e => { const file = e.currentTarget.files[0]; e.currentTarget.value = ''; if (!file) return; try { const d = await resizeImage(file, 256, .85); updateUser({ photo: d }); toast('Profile photo updated'); } catch (x) { toast('That file isn’t a supported image'); } };
  const setN = (k, v) => { setPrefs({ ...prefs, notif: { ...prefs.notif, [k]: v } }); };
  const stats = [['saved', favs.length, 'Saved homes'], ['saved-collections', collections.length, 'Collections'], ['visits', up.length, 'Upcoming visits'], ['messages', threads.length, 'Conversations'], ['my-listings', myListings.length, 'My listings']];
  return (<main className="page band profile">
    <section className="p-head">
      <div className="p-photo"><Avatar name={user.name} photo={user.photo} size={88} /><label className="p-photo-btn" title="Change photo"><Icon n="camera" s={16} /><span className="sr">Change profile photo</span><input type="file" accept="image/*" onChange={photo} /></label></div>
      <div className="p-id"><h1>{user.name}</h1><p className="muted">{user.email}{user.phone ? ' · ' + user.phone : ''}{user.city ? ' · ' + user.city : ''}</p><p className="tiny muted">Member since {fmtDate(new Date(user.created || Date.now()), { month: 'long', year: 'numeric' })}</p>
        <div className="p-actions"><button type="button" className="btn ghost sm" onClick={() => { setF({ name: user.name, phone: user.phone || '', city: user.city || '' }); setEdit(true); }}><Icon n="edit" s={16} />Edit details</button>{user.photo && (<button type="button" className="btn ghost sm" onClick={() => updateUser({ photo: null })}>Remove photo</button>)}<button type="button" className="btn ghost sm" onClick={signOut}><Icon n="logout" s={16} />Log out</button></div></div></section>
    <section className="stats">{stats.map(([r, n, l]) => (<button type="button" key={r} onClick={() => go(r)}><b>{n}</b><span>{l}</span></button>))}</section>
    <section id="pf-searches"><div className="sec-h"><div><h2>Saved searches</h2><p className="muted">Re-run a search or get notified about new matches</p></div><button type="button" className="btn ghost sm" onClick={() => go('search')}><Icon n="plus" s={16} />New search</button></div>
      {savedSearches.length ? (<ul className="ss-list">{savedSearches.map(s => (<li key={s.id}><div><b>{s.name}</b><small>{describeFilters(s.filters)} · {plural(applyFilters(s.filters).length, 'match', 'matches')}</small></div>
        <Switch id={'ssa-' + s.id} on={s.alerts} onChange={() => toggleSearchAlert(s.id)} label="Alerts" /><button type="button" className="btn ghost sm" onClick={() => runSavedSearch(s.id)}>Run</button><button type="button" className="icon-btn" aria-label={'Delete saved search ' + s.name} onClick={() => deleteSavedSearch(s.id)}><Icon n="trash" s={16} /></button></li>))}</ul>)
      : (<p className="muted">No saved searches. On the search page, set your filters and choose “Save search”.</p>)}</section>
    <section id="pf-notifications"><h2>Notifications</h2><div className="prefs">
      {[['drops', 'Price changes on saved homes'], ['searches', 'New matches for saved searches'], ['visits', 'Visit confirmations and changes'], ['messages', 'Replies from agents and owners'], ['collab', 'Activity in shared collections'], ['digest', 'Weekly digest of new homes']].map(([k, l]) => (<div className="pref" key={k}><Switch id={'n-' + k} on={prefs.notif[k]} onChange={v => { setN(k, v); toast(l + (v ? ' on' : ' off')); }} label={l} /></div>))}
    </div><p className="tiny muted">Notifications appear in the bell menu. Email and push delivery aren’t part of this prototype.</p></section>
    <section id="pf-language"><h2>Language & search defaults</h2><div className="prefs">
      <div className="pref"><div><b>App language</b><small>Arabic and French interfaces are planned</small></div><select id="pref-ui" value="en" onChange={() => { }}><option value="en">English</option><option disabled>العربية — coming soon</option><option disabled>Français — bientôt</option></select></div>
      <div className="pref"><div><b>Language for messages to advertisers</b><small>Used for the pre-written message when you contact someone</small></div><select id="pref-lang" value={prefs.commLang} onChange={e => { setPrefs({ ...prefs, commLang: e.currentTarget.value }); toast('Message language: ' + e.currentTarget.value); }}>{['English', 'French', 'Arabic'].map(l => (<option key={l}>{l}</option>))}</select></div>
      <div className="pref"><div><b>Default search</b><small>What Explore and Search open with</small></div><Seg small label="Default search" value={prefs.deal} onChange={d => { setPrefs({ ...prefs, deal: d }); toast('Default set to ' + DEALS.find(x => x[0] === d)[1]); }} options={DEALS.map(([v, l]) => [v, v === 'any' ? 'All' : l])} /></div>
      <div className="pref"><div><b>Home base</b><small>Distances are measured from here</small></div><select id="pref-origin" value={prefs.origin} onChange={e => { setPrefs({ ...prefs, origin: e.currentTarget.value }); toast('Distances now from ' + ORIGINS.find(o => o.id === e.currentTarget.value).label); }}>{ORIGINS.map(o => (<option key={o.id} value={o.id}>{o.label}</option>))}</select></div>
    </div></section>
    <section id="pf-privacy"><h2>Privacy</h2><div className="prefs">
      <div className="pref"><Switch id="pv-phone" on={prefs.sharePhone} onChange={v => setPrefs({ ...prefs, sharePhone: v })} label="Include my phone number when I contact advertisers" sub="Off: advertisers only see your email until you add a number yourself" /></div>
      <div className="pref"><Switch id="pv-name" on={prefs.showName} onChange={v => setPrefs({ ...prefs, showName: v })} label="Show my name on comments in shared collections" /></div>
      <div className="pref"><Switch id="pv-hist" on={prefs.keepHistory} onChange={v => { setPrefs({ ...prefs, keepHistory: v }); if (!v) clearRecent(); toast(v ? 'Viewing history on' : 'Viewing history off and cleared'); }} label="Keep a history of homes I view" sub="Used for “Recently viewed” and recommendations" /></div>
    </div></section>
    {recent.length > 0 && (<section><div className="sec-h"><div><h2>Recently viewed</h2></div><button type="button" className="link sm" onClick={() => { clearRecent(); toast('History cleared'); }}>Clear history</button></div><div className="grid compact">{recent.slice(0, 4).map(id => byId(id)).filter(Boolean).map(p => (<PropertyCard key={p.id} p={p} compact />))}</div></section>)}
    <section><h2>Data on this device</h2><p className="muted">Your account, saved homes, collections, visits, messages and listings are stored only in this browser.</p><div className="p-actions"><button type="button" className="btn ghost sm" onClick={() => setConfirm('reset')}><Icon n="refresh" s={16} />Reset my activity</button><button type="button" className="btn ghost sm" onClick={signOut}><Icon n="logout" s={16} />Log out</button></div></section>
    {edit && (<Modal title="Edit details" onClose={() => setEdit(false)}><form className="modal-b" onSubmit={save} noValidate>
      <label className="field"><span>Full name</span><input id="p-name" value={f.name} onInput={e => setF({ ...f, name: e.currentTarget.value })} autoComplete="name" /></label>
      <label className="field"><span>Phone</span><input id="p-phone" type="tel" value={f.phone} onInput={e => setF({ ...f, phone: e.currentTarget.value })} placeholder="+961 70 123 456" autoComplete="tel" /></label>
      <label className="field"><span>City</span><select id="p-city" value={f.city} onChange={e => setF({ ...f, city: e.currentTarget.value })}><option value="">Prefer not to say</option>{[...new Set(PLACES.map(p => p.city))].map(c => (<option key={c}>{c}</option>))}<option>Outside Lebanon</option></select></label>
      <label className="field"><span>Email</span><input value={user.email} readOnly disabled /></label>
      {err && (<p className="err" role="alert">{err}</p>)}
      <div className="modal-f"><button type="button" className="btn ghost" onClick={() => setEdit(false)}>Cancel</button><button type="submit" className="btn primary">Save</button></div></form></Modal>)}
    {confirm === 'reset' && (<Confirm title="Reset your activity?" body="Saved homes, collections, comparisons, saved searches, visits, messages and notifications will be reset to a fresh account. Your published listings are kept." ok="Reset" danger onOk={resetDemo} onClose={() => setConfirm(null)} />)}
  </main>);
}
