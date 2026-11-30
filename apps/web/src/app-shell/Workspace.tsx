'use client';
import type { AnyProps } from '../ui/types';
import { installImageFallback } from '../domain/listing';
import { currentRoute, goBack, navigate, onRouteChange } from './router';
import { BottomNav, CompareTray, TopNav } from './Nav';
import { Ctx } from './context';
import { NotFound, TrustPage } from './pages';
import { PROPS } from '../data/seed';
import { store } from '../data/store';
import { applyFilters, defaultFilters, withDefaults } from '../domain/filters';
import { ago, daysSince, plural, priceText, uid } from '../domain/format';
import { STATUS, byId, personById, priceDrop } from '../domain/listing';
import { Profile } from '../features/account/Profile';
import { AgentPage } from '../features/agents/AgentPage';
import { AuthScreen } from '../features/auth/AuthScreen';
import { ComparePage } from '../features/compare/ComparePage';
import { Details } from '../features/listings/Details';
import { MeetingsPage } from '../features/meetings/MeetingsPage';
import { meetingsRepo, type BookingInput } from '../data/meetings';
import { MEETING_KINDS, type Meeting } from '../domain/scheduling';
import { Messages } from '../features/messages/Messages';
import { NotificationsPage } from '../features/notifications/Notifications';
import { CollectionPicker, CollectionView, Saved } from '../features/saved/Saved';
import { Explore } from '../features/search/Explore';
import { SearchView } from '../features/search/SearchView';
import { ListingWizard, MyListings, toRuntime } from '../features/sell/ListingWizard';
import { TourView } from '../features/tour/TourView';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toasts } from '../ui/primitives';

/* Atrium — app root: authentication gate, per-account workspace state (persisted in localStorage),
   simulated replies / collaboration / notifications, hash routing and boot. */

export const REPLIES: any[] = [
  [/visit|view|see it|tour|saturday|sunday|tomorrow|visite/i, 'Happy to show you around. I have openings most weekdays after 2 pm and Saturday mornings — you can also book a slot directly with “Schedule a visit” on the listing.'],
  [/price|negotia|offer|discount|lower|prix/i, 'The owner is open to serious offers. Comparable homes nearby have closed within 5–8% of asking. Shall I prepare a short market comparison for you?'],
  [/video|call|zoom|whatsapp/i, 'Of course — I can do a live video walkthrough. Which evening suits you?'],
  [/generator|electric|power|edl/i, 'The building has a 24/7 generator subscription; the monthly fee depends on the amperage you choose. I can share last month’s bill.'],
  [/parking|car/i, 'Parking is as listed in the details. I can send photos of the spaces if helpful.'],
  [/avail|still|dispon/i, 'Yes, it’s still available — I confirmed it this week. Would you like to arrange a visit?'],
];
export const MEMBER_REPLIES: any[] = ['I like this one — the layout works for us.', 'Looks good, but can we check the generator situation?', 'Too far from work for me, honestly.', 'The price per m² seems fair for the area.', 'Let’s add it to the visit list for Saturday.', 'The 3D walkthrough sold me on the living room.'];
export const SEED_THREADS = () => [{ id: 't-a1-p02', agent: 'a1', prop: 'p02', unread: 1, msgs: [{ me: false, text: 'Hi! Thanks for your interest in Achrafieh. Sursock Garden Residence was just reduced to $640,000 — let me know if you’d like the floor plans.', t: Date.now() - 36e5 * 5 }] }];
export const SEED_COLLECTIONS = () => { const now = Date.now(); return [{ id: 'cfam', name: 'Family shortlist (example)', created: now - 864e5 * 6, updated: now - 36e5 * 3, members: [{ id: 'me', name: 'You', tone: '#3346ff' }, { id: 'm1', name: 'Rami', role: 'Partner', tone: '#2f7f86', sim: true }, { id: 'm2', name: 'Mona', role: 'Mother', tone: '#a0506a', sim: true }],
  items: [
    { pid: 'p02', by: 'm1', t: now - 864e5 * 5, status: 'shortlisted', votes: { m1: 1, m2: 1 }, comments: [{ by: 'm2', text: 'Love the balcony over the gardens. Is the generator included?', t: now - 864e5 * 4 }, { by: 'm1', text: 'Agent says 24/7 coverage. Let’s visit this weekend.', t: now - 864e5 * 3 }] },
    { pid: 'p21', by: 'm1', t: now - 864e5 * 3, status: 'considering', votes: { m1: 1 }, comments: [{ by: 'm1', text: 'Closer to my office than Achrafieh. Two parking spaces too.', t: now - 864e5 * 2 }] },
    { pid: 'p11', by: 'm2', t: now - 864e5 * 2, status: 'considering', votes: { m2: 1, m1: -1 }, comments: [{ by: 'm1', text: 'Beautiful view but the commute from Kaslik would be long.', t: now - 36e5 * 20 }] },
  ] }]; };
export const SEED_NOTIFS = () => { const now = Date.now(); return [
  { id: 'n3', kind: 'welcome', title: 'Welcome to Atrium', body: 'Save homes, compare them side by side and walk through them in 3D. Start with a search.', t: now - 6e4, link: 'search', read: false },
  { id: 'n2', kind: 'price', title: 'Price reduced: Sursock Garden Residence', body: 'Now $640,000 (−6%). Market update · simulated.', t: now - 36e5 * 6, link: 'listing-p02', read: false },
  { id: 'n1', kind: 'listing', title: 'New in Gemmayzeh: Heritage Duplex', body: '3 beds · 180 m² · $485,000 · 3D walkthrough. Market update · simulated.', t: now - 36e5 * 30, link: 'listing-p30', read: true },
]; };
export const DEFAULT_PREFS: Record<string, any> = { deal: 'any', origin: 'downtown', commLang: 'English', sharePhone: true, showName: true, keepHistory: true, notif: { drops: true, searches: true, visits: true, messages: true, collab: true, digest: false } };
export const LANG_MSG: Record<string, any> = {
  French: (a, p) => `Bonjour ${a}, je suis intéressé(e) par « ${p.title} » (ATR-${p.id.replace(/\D/g, '').padStart(4, '0')}). Est-il toujours disponible ? Pourriez-vous m’envoyer plus de détails ?`,
  Arabic: (a, p) => `مرحباً ${a}، أنا مهتم/ة بالعقار «${p.title}» (ATR-${p.id.replace(/\D/g, '').padStart(4, '0')}). هل ما زال متوفراً؟ وهل يمكنك إرسال المزيد من التفاصيل؟`,
};
/* User-created listings are stored globally (so every account on this device can see published ones)
   and merged into the shared PROPS array, which search, map, compare and details all read from. */
export function syncUserListings(list, email) {
  for (let i = PROPS.length - 1; i >= 0; i--) if (PROPS[i].userListing) PROPS.splice(i, 1);
  for (const l of list) {
    const rt = toRuntime(l.draft, l.rt); const evs = l.events || [];
    PROPS.push({ ...rt, id: l.id, userListing: true, sample: false, mine: l.owner === email, advertiser: l.owner === email ? 'me' : 'ul:' + l.id, createdAt: l.createdAt,
      status: l.status, added: daysSince(l.createdAt), confirmed: daysSince(l.confirmedAt || l.createdAt), expires: Math.max(0, 90 - daysSince(l.renewedAt || l.createdAt)),
      verify: {}, history: evs.map(e => ({ ...e, d: daysSince(e.t) })) });
  }
}
export function useStored(ns, key, init) {
  const [v, setV] = useState<any>(() => { const s = store.get(ns + key, undefined); return s === undefined ? (typeof init === 'function' ? init() : init) : s; });
  const ok = useRef(true);
  useEffect(() => { const r = store.set(ns + key, v); if (!r && ok.current) { ok.current = false; console.warn('Storage full for', key); } if (r) ok.current = true; }, [v]);
  return [v, setV];
}
export function Workspace({ user, setUser, signOut, toasts, toast, dismiss }: AnyProps) {
  const ns = 'u.' + user.email + '.';
  const [route, setRoute] = useState<any>(() => currentRoute());
  const [favs, setFavs] = useStored(ns, 'favs', []);
  const [compare, setCompareS] = useStored(ns, 'compare', []);
  const [prefs, setPrefsS] = useStored(ns, 'prefs', DEFAULT_PREFS);
  const [filters, setFiltersS] = useStored(ns, 'filters', () => ({ ...defaultFilters(DEFAULT_PREFS.deal), origin: DEFAULT_PREFS.origin }));
  const [recent, setRecent] = useStored(ns, 'recent', []);
  const [threads, setThreads] = useStored(ns, 'threads', SEED_THREADS);
  const [meetingsAll, setMeetingsAll] = useState<Meeting[]>(() => meetingsRepo.all());
  const meetings = meetingsAll.filter(m => m.buyerEmail === user.email);
  const [collections, setCollections] = useStored(ns, 'collections', SEED_COLLECTIONS);
  const [savedSearches, setSaved] = useStored(ns, 'searches', []);
  const [notifications, setNotifs] = useStored(ns, 'notifs', SEED_NOTIFS);
  const [reports, setReports] = useStored(ns, 'reports', []);
  const [udraft, setUdraft] = useStored(ns, 'draft', null);
  const [allListings, setAllListings] = useState<any>(() => store.get('listings', []));
  const [picker, setPicker] = useState<any>(null);
  const prefsRef = useRef(prefs); prefsRef.current = { ...DEFAULT_PREFS, ...prefs, notif: { ...DEFAULT_PREFS.notif, ...(prefs.notif || {}) } };
  const P = prefsRef.current;
  const filtersFull = useMemo(() => withDefaults(filters), [filters]);
  useMemo(() => syncUserListings(allListings, user.email), [allListings, user.email]);
  const myListings = allListings.filter(l => l.owner === user.email);
  const writeListings = list => { if (!store.set('listings', list)) { toast('Browser storage is full — remove some photos and try again'); return false; } setAllListings(list); return true; };

  useEffect(() => onRouteChange(() => setRoute(currentRoute())), []);
  const prevRoute = useRef(route);
  useEffect(() => { if (!route.startsWith('tour') && !prevRoute.current.startsWith('tour')) window.scrollTo(0, 0); prevRoute.current = route; document.body.classList.toggle('in-tour', route.startsWith('tour')); const t = { explore: 'Explore', search: 'Search', saved: 'Saved', messages: 'Messages', profile: 'Profile', compare: 'Compare', sell: 'List a property', appointments: 'Visits', notifications: 'Notifications', trust: 'How verification works' }[route.split('-')[0]]; const p = /^(listing|tour)-/.test(route) && byId(route.split('-').slice(1).join('-')); document.title = (p ? p.title : t || 'Atrium') + ' — Atrium'; }, [route]);
  // drop references to listings that no longer exist (e.g. a deleted user listing)
  useEffect(() => { const ok = id => !!byId(id); if (favs.some(id => !ok(id))) setFavs(f => f.filter(ok)); if (compare.some(id => !ok(id))) setCompareS(c => c.filter(ok)); if (recent.some(id => !ok(id))) setRecent(r => r.filter(ok)); }, [allListings]);

  const go = useCallback(r => { if (!navigate(r)) setRoute(r); }, []);
  const back = () => goBack('explore');
  const notify = (kind, title, body, link, gate?) => { if (gate && !prefsRef.current.notif[gate]) return; setNotifs(n => [{ id: uid('n'), kind, title, body, link, t: Date.now(), read: false }, ...n].slice(0, 60)); };

  const toggleFav = id => {
    const on = favs.includes(id), p = byId(id); if (!p) return;
    if (on) { setFavs(f => f.filter(x => x !== id)); toast('Removed from saved', { label: 'Undo', run: () => setFavs(x => x.includes(id) ? x : [id, ...x]) }); return; }
    setFavs(f => [id, ...f.filter(x => x !== id)]); toast(`Saved ${p.title}`, { label: 'Add to collection', run: () => setPicker(id) });
    const d = priceDrop(p); if (d) notify('price', `Price history: ${p.title}`, `Reduced ${d.pct}% ${ago(d.d)} — now ${priceText(p)}.`, 'listing-' + id, 'drops');
  };
  const setCompare = ids => setCompareS(ids.slice(0, 4));
  const toggleCompare = id => { if (compare.includes(id)) { setCompareS(c => c.filter(x => x !== id)); return; } if (compare.length >= 4) { toast('You can compare up to 4 homes. Remove one first.', { label: 'Open compare', run: () => go('compare') }); return; } setCompareS(c => [...c, id]); toast(compare.length ? `Added to compare (${compare.length + 1})` : 'Added to compare — add another home to see them side by side', compare.length ? { label: 'Compare now', run: () => go('compare') } : null); };
  const setFilters = f => setFiltersS(withDefaults(f));
  const addRecent = id => { if (!prefsRef.current.keepHistory) return; setRecent(r => [id, ...r.filter(x => x !== id)].slice(0, 12)); };
  const clearRecent = () => setRecent([]);

  /* messages (with simulated replies) */
  const sendMessage = (agent, prop, text, ch) => {
    const msg = { me: true, text, t: Date.now(), ch: ch || 'atrium' };
    setThreads(ts => { const ex = ts.find(t => t.agent === agent && t.prop === prop); return ex ? ts.map(t => t === ex ? { ...t, msgs: [...t.msgs, msg], typing: true } : t) : [...ts, { id: 't-' + agent + '-' + prop, agent, prop, unread: 0, msgs: [msg], typing: true }]; });
    const a = personById(agent) || { name: 'Advertiser' }, p = byId(prop);
    const reply = (REPLIES.find(([re]) => re.test(text)) || [0, `Thanks for reaching out about ${p ? p.title : 'the property'}! I’ll send the floor plan and recent photos shortly. Is there a good time to call you?`])[1];
    setTimeout(() => {
      setThreads(ts => ts.map(t => t.agent === agent && t.prop === prop ? { ...t, typing: false, unread: currentRoute() === 'messages' ? 0 : (t.unread || 0) + 1, msgs: [...t.msgs, { me: false, text: reply, t: Date.now(), ch: ch === 'whatsapp' ? 'whatsapp' : 'atrium' }] } : t));
      if (currentRoute() !== 'messages') { toast(`${a.name} replied`, { label: 'Open', run: () => go('messages') }); notify('message', `${a.name} replied`, reply.slice(0, 90) + (reply.length > 90 ? '…' : ''), 'messages', 'messages'); }
    }, 2200);
  };
  const markRead = id => setThreads(ts => ts.some(t => t.id === id && t.unread) ? ts.map(t => t.id === id ? { ...t, unread: 0 } : t) : ts);

  /* meetings: live 3D visits, video calls, in-person visits (repository: data/meetings.ts) */
  const refreshMeetings = () => setMeetingsAll(meetingsRepo.all());
  const meetingText = (m: Meeting) => `${MEETING_KINDS[m.kind].label} · ${new Date(m.start).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`;
  const bookMeeting = (input: BookingInput): Meeting => {
    const m = meetingsRepo.book(input); refreshMeetings(); const p = byId(m.listingId);
    sendMessage(m.agentId, m.listingId, `Booked: ${meetingText(m)} for ${p ? p.title : 'this home'}.${m.note ? ' Note: ' + m.note : ''}`, 'atrium');
    if (m.status === 'requested') setTimeout(() => { meetingsRepo.setStatus(m.id, 'confirmed'); refreshMeetings(); notify('visit', 'Visit confirmed', `${(personById(m.agentId) || {} as any).name || 'The agent'} confirmed ${meetingText(m)}.`, 'visits', 'visits'); toast('Visit confirmed', { label: 'View', run: () => go('visits') }); }, 5200);
    else notify('visit', 'Meeting booked', `${meetingText(m)} — ${p ? p.title : ''}`, 'visits', 'visits');
    return m;
  };
  const rescheduleMeeting = (id: string, start: Date): Meeting => { const m = meetingsRepo.reschedule(id, start); refreshMeetings(); notify('visit', 'Meeting moved', meetingText(m), 'visits', 'visits'); return m; };
  const cancelMeeting = (id: string) => { const m = meetingsRepo.setStatus(id, 'cancelled'); refreshMeetings(); if (m) { notify('visit', 'Meeting cancelled', meetingText(m), 'visits', 'visits'); toast('Meeting cancelled'); } };

  /* collections & simulated collaboration */
  const touch = (cid, fn) => setCollections(cs => cs.map(c => c.id === cid ? { ...fn(c), updated: Date.now() } : c));
  const createCollection = (name, pid) => { const id = uid('c'); setCollections(cs => [...cs, { id, name, created: Date.now(), updated: Date.now(), members: [{ id: 'me', name: 'You', tone: '#3346ff' }], items: pid ? [{ pid, by: 'me', t: Date.now(), status: 'considering', votes: {}, comments: [] }] : [] }]); toast(`Created “${name}”`); return id; };
  const renameCollection = (cid, name) => { touch(cid, c => ({ ...c, name })); toast('Collection renamed'); };
  const deleteCollection = cid => { setCollections(cs => cs.filter(c => c.id !== cid)); toast('Collection deleted'); };
  const addToCollection = (cid, pid) => { const c = collections.find(x => x.id === cid); touch(cid, c => c.items.some(i => i.pid === pid) ? c : { ...c, items: [{ pid, by: 'me', t: Date.now(), status: 'considering', votes: {}, comments: [] }, ...c.items] }); toast(`Added to “${c ? c.name : 'collection'}”`); };
  const removeFromCollection = (cid, pid) => { const c = collections.find(x => x.id === cid), item = c && c.items.find(i => i.pid === pid); touch(cid, c => ({ ...c, items: c.items.filter(i => i.pid !== pid) })); toast('Removed from collection', item ? { label: 'Undo', run: () => touch(cid, c => ({ ...c, items: [item, ...c.items] })) } : null); };
  const setItem = (cid, pid, fn) => touch(cid, c => ({ ...c, items: c.items.map(i => i.pid === pid ? fn(i) : i) }));
  const vote = (cid, pid, v) => setItem(cid, pid, i => ({ ...i, votes: { ...(i.votes || {}), me: v } }));
  const setItemStatus = (cid, pid, s) => setItem(cid, pid, i => ({ ...i, status: s }));
  const comment = (cid, pid, text) => {
    setItem(cid, pid, i => ({ ...i, comments: [...(i.comments || []), { by: 'me', text, t: Date.now() }] }));
    const c = collections.find(x => x.id === cid); const others = c ? c.members.filter(m => m.id !== 'me') : [];
    if (!others.length) return;
    const m = others[Math.floor(Math.random() * others.length)], p = byId(pid);
    setTimeout(() => setItem(cid, pid, i => ({ ...i, typing: m.id })), 900);
    setTimeout(() => {
      const r = MEMBER_REPLIES[Math.floor(Math.random() * MEMBER_REPLIES.length)];
      setItem(cid, pid, i => ({ ...i, typing: null, comments: [...(i.comments || []), { by: m.id, text: r, t: Date.now() }], votes: { ...(i.votes || {}), [m.id]: /Too far|honestly/.test(r) ? -1 : 1 } }));
      notify('collab', `${m.name} replied in “${c.name}”`, `On ${p ? p.title : 'a home'}: “${r}” · simulated member`, 'collection-' + cid, 'collab');
    }, 3200);
  };
  const inviteMember = (cid, who) => { const name = who.includes('@') ? who.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, s => s.toUpperCase()) : who; touch(cid, c => ({ ...c, members: [...c.members, { id: uid('m'), name, role: 'Invited', tone: ['#6d7480', '#8b5a9b', '#b5643c', '#3c6b4a'][c.members.length % 4], sim: true, pending: true }] })); toast(`Invited ${name} (simulated)`); };
  const openCollect = pid => setPicker(pid);

  /* saved searches */
  const saveSearch = (name, f, alerts) => { const s = { id: uid('s'), name, filters: withDefaults(f), alerts, created: Date.now() }; setSaved(x => [s, ...x]); const n = applyFilters(f).length; toast(`Saved “${name}”`, { label: 'Manage', run: () => go('profile-searches') }); notify('search', `Saved search “${name}”`, `${plural(n, 'home')} match now.${alerts ? ' We’ll notify you about new matches here.' : ''}`, 'profile-searches', 'searches'); };
  const deleteSavedSearch = id => { setSaved(x => x.filter(s => s.id !== id)); toast('Saved search deleted'); };
  const toggleSearchAlert = id => setSaved(x => x.map(s => s.id === id ? { ...s, alerts: !s.alerts } : s));
  const runSavedSearch = id => { const s = savedSearches.find(x => x.id === id); if (!s) return; setFilters(s.filters); go('search'); };

  /* notifications */
  const markNotif = id => setNotifs(n => n.map(x => x.id === id ? { ...x, read: true } : x));
  const markAllNotifs = () => setNotifs(n => n.map(x => ({ ...x, read: true })));
  const clearNotifs = () => setNotifs([]);

  /* reports */
  const reportListing = (pid, reason, note) => { setReports(r => [...r.filter(x => x.prop !== pid), { prop: pid, reason, note, t: Date.now() }]); notify('report', 'Report received', `We’ll review ${byId(pid) ? byId(pid).title : 'the listing'} within 48 hours (simulated).`, 'listing-' + pid); };

  /* my listings */
  const saveListing = (draft, editId, asDraft) => {
    const now = Date.now(); let list = store.get('listings', []); let id = editId;
    if (editId) list = list.map(l => l.id === editId ? { ...l, draft, status: asDraft ? 'draft' : l.status === 'draft' ? 'available' : l.status, createdAt: l.status === 'draft' && !asDraft ? now : l.createdAt, confirmedAt: l.status === 'draft' && !asDraft ? now : l.confirmedAt, renewedAt: l.status === 'draft' && !asDraft ? now : l.renewedAt, events: [...(l.events || []), ...(l.status === 'draft' && !asDraft ? [{ t: now, kind: 'listed', text: 'Listed on Atrium' }] : l.status === 'draft' ? [] : [{ t: now, kind: 'edited', text: 'Listing details updated' }, ...(Number(String(draft.price).replace(/\D/g, '')) !== Number(String(l.draft.price).replace(/\D/g, '')) ? [{ t: now, kind: 'price', from: Number(String(l.draft.price).replace(/\D/g, '')), to: Number(String(draft.price).replace(/\D/g, '')) }] : [])])] } : l);
    else { id = 'u' + now.toString(36); const rt = toRuntime(draft); list = [...list, { id, owner: user.email, draft, rt: { lat: rt.lat, lng: rt.lng, palette: rt.palette, seed: rt.seed }, status: asDraft ? 'draft' : 'available', createdAt: now, confirmedAt: now, renewedAt: now, events: asDraft ? [] : [{ t: now, kind: 'listed', text: 'Listed on Atrium' }] }]; }
    if (!writeListings(list)) return null;
    if (!asDraft) {
      const rt = toRuntime(draft);
      notify('listing', editId ? 'Listing updated' : 'Your listing is live', `${rt.title} · ${priceText(rt)}`, 'listing-' + id);
      setTimeout(() => savedSearches.filter(s => s.alerts).forEach(s => { if (applyFilters(s.filters).some(p => p.id === id)) notify('search', `New match for “${s.name}”`, `${rt.title} · ${priceText(rt)} · ${rt.hood}`, 'listing-' + id, 'searches'); }), 400);
    }
    return id;
  };
  const updateListing = (id, patch) => {
    const now = Date.now(); const list = store.get('listings', []).map(l => { if (l.id !== id) return l; const ev = [...(l.events || [])]; const n = { ...l };
      if (patch.status && patch.status !== l.status) { n.status = patch.status; ev.push({ t: now, kind: 'status', text: 'Marked ' + STATUS[patch.status].label.toLowerCase() }); }
      if (patch.confirm) { n.confirmedAt = now; ev.push({ t: now, kind: 'confirmed', text: 'Availability confirmed by the advertiser' }); }
      if (patch.renew) { n.renewedAt = now; n.confirmedAt = now; ev.push({ t: now, kind: 'confirmed', text: 'Listing renewed for 90 days' }); }
      n.events = ev; return n; });
    writeListings(list); if (patch.status) notify('update', 'Listing status updated', `${(byId(id) || {}).title} is now ${STATUS[patch.status].label.toLowerCase()}.`, 'listing-' + id);
  };
  const deleteListing = id => writeListings(store.get('listings', []).filter(l => l.id !== id));

  const setPrefs = p => { const old = prefsRef.current; setPrefsS(p); if (p.origin !== old.origin) setFiltersS(f => ({ ...f, origin: p.origin })); if (p.deal !== old.deal) setFiltersS(f => ({ ...defaultFilters(p.deal), origin: p.origin })); };
  const updateUser = patch => setUser({ ...user, ...patch });
  const resetDemo = () => { setFavs([]); setCompareS([]); setThreads(SEED_THREADS()); setRecent([]); setCollections(SEED_COLLECTIONS()); setSaved([]); setNotifs(SEED_NOTIFS()); setReports([]); setFiltersS({ ...defaultFilters(P.deal), origin: P.origin }); toast('Activity reset'); };
  const unread = threads.reduce((s, t) => s + (t.unread || 0), 0), unreadNotifs = notifications.filter(n => !n.read).length;

  const ctx = { user, updateUser, route, go, back, favs, toggleFav, compare, setCompare, toggleCompare, filters: filtersFull, setFilters, recent, addRecent, clearRecent, threads, sendMessage, markRead, meetings, meetingsAll, bookMeeting, rescheduleMeeting, cancelMeeting,
    collections, createCollection, renameCollection, deleteCollection, addToCollection, removeFromCollection, vote, comment, setItemStatus, inviteMember, openCollect,
    savedSearches, saveSearch, deleteSavedSearch, toggleSearchAlert, runSavedSearch, notifications, markNotif, markAllNotifs, clearNotifs, unreadNotifs, reports, reportListing,
    myListings, saveListing, updateListing, deleteListing, udraft, setUdraft, toasts, toast, dismiss, signOut, prefs: P, setPrefs, resetDemo, unread, LANG_MSG };

  const [base, ...rest] = route.split('-'); const arg = rest.join('-');
  let view;
  if (route === 'my-listings') view = (<MyListings />);
  else switch (base) {
    case 'explore': case '': view = (<Explore />); break;
    case 'search': view = (<SearchView />); break;
    case 'saved': view = (<Saved key={arg} tab={arg === 'collections' ? 'collections' : 'homes'} />); break;
    case 'collection': view = (<CollectionView id={arg.split('?')[0]} />); break;
    case 'compare': view = (<ComparePage />); break;
    case 'messages': view = (<Messages />); break;
    case 'profile': view = (<Profile section={arg} />); break;
    case 'visits': case 'appointments': view = (<MeetingsPage />); break;
    case 'notifications': view = (<NotificationsPage />); break;
    case 'sell': view = (<ListingWizard key={arg || 'new'} editId={arg || null} />); break;
    case 'listing': view = (<Details key={arg} id={arg} />); break;
    case 'tour': { const [tid, tq = ''] = arg.split('?'); view = (<TourView key={arg} id={tid} live={new URLSearchParams(tq).get('live')} />); break; }
    case 'trust': view = (<TrustPage />); break;
    case 'agent': view = (<AgentPage key={arg} id={arg} />); break;
    default: view = (<NotFound />);
  }
  const inTour = route.startsWith('tour');
  return (<Ctx.Provider value={ctx}>
    {!inTour && (<a className="skip" href="#main-view" onClick={e => { e.preventDefault(); const m = document.querySelector<HTMLElement>('.view main'); m && (m.tabIndex = -1, m.focus()); }}>Skip to content</a>)}
    {!inTour && (<TopNav />)}
    <div className="view" id="main-view" key={base + (route.includes('-') ? route : '')}>{view}</div>
    {!inTour && (<CompareTray />)}
    {!inTour && (<BottomNav />)}
    {picker && (<CollectionPicker pid={picker} onClose={() => setPicker(null)} />)}
    <Toasts />
  </Ctx.Provider>);
}
export function App() {
  const [user, setUserS] = useState<any>(() => { const u = store.get('auth', null) || store.get('auth', null, true); return u && u.email && !u.kind ? u : (u && u.kind === 'member' ? { name: u.name, email: u.email } : null); });
  const [toasts, setToasts] = useState<any>([]);
  useEffect(() => installImageFallback(), []);
  const toast = useCallback((text, action?) => { const id = Math.random().toString(36).slice(2); setToasts(t => [...t.slice(-2), { id, text, action }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), action ? 5200 : 3200); }, []);
  const dismiss = id => setToasts(t => t.filter(x => x.id !== id));
  const persist = u => { const ses = !store.get('auth', null); store.set('auth', u, ses); };
  const signIn = (u, remember) => { const { isNew, ...clean } = u; const profile = store.get('u.' + u.email + '.profile', {}); const full = { ...clean, ...profile }; store.del('auth'); store.set('auth', full, !remember); setUserS(full); toast(isNew ? `Welcome to Atrium, ${u.name.split(' ')[0]}` : `Welcome back, ${u.name.split(' ')[0]}`); if (!location.hash || /^#(signin)?$/.test(location.hash)) location.hash = 'explore'; };
  const signOut = () => { store.del('auth'); setUserS(null); toast('You’ve been logged out'); navigate('explore', { replace: true }); };
  const setUser = u => { persist(u); store.set('u.' + u.email + '.profile', { name: u.name, phone: u.phone, city: u.city, photo: u.photo }); const users = store.get('users', []); store.set('users', users.map(x => x.email === u.email ? { ...x, name: u.name } : x)); setUserS(u); };
  useEffect(() => { document.body.classList.remove('in-tour'); }, [user]);
  if (!user) return (<Ctx.Provider value={{ signIn, toasts, toast, dismiss }}><div className="view" key="auth"><AuthScreen /></div><Toasts /></Ctx.Provider>);
  return (<Workspace key={user.email} user={user} setUser={setUser} signOut={signOut} toasts={toasts} toast={toast} dismiss={dismiss} />);
}
