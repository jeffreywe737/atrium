'use client';
import type { AnyProps } from '../../ui/types';
import { shareLink } from '../../app-shell/router';
import { useApp } from '../../app-shell/context';
import { NotFound } from '../../app-shell/pages';
import { originOf } from '../../domain/filters';
import { ago, cx, daysSince, fmtDate, haversine, plural, usd } from '../../domain/format';
import { byId, photoOf } from '../../domain/listing';
import { CompareToggle, PropertyCard, Specs, priceLabel } from '../listings/components';
import { useState } from 'react';
import { Icon } from '../../ui/icons';
import { Avatar, Confirm, Modal, Seg, SimNote } from '../../ui/primitives';

/* ---------- saved homes & collections ---------- */
export const ITEM_STATUS: any[] = [['considering', 'Considering'], ['shortlisted', 'Shortlisted'], ['visited', 'Visited'], ['rejected', 'Ruled out']];
export function CollectionPicker({ pid, onClose }: AnyProps) {
  const { collections, addToCollection, removeFromCollection, createCollection, favs, toggleFav } = useApp(); const p = byId(pid);
  const [name, setName] = useState('');
  if (!p) return null;
  return (<Modal title="Save to a collection" onClose={onClose} sub={p.title}><div className="modal-b">
    <ul className="pick-list">
      <li><label className="check"><input type="checkbox" checked={favs.includes(pid)} onChange={() => toggleFav(pid)} /><span><b>Saved homes</b><small>Your personal favourites</small></span></label></li>
      {collections.map(c => { const on = c.items.some(i => i.pid === pid); return (<li key={c.id}><label className="check"><input type="checkbox" checked={on} onChange={() => on ? removeFromCollection(c.id, pid) : addToCollection(c.id, pid)} /><span><b>{c.name}</b><small>{plural(c.items.length, 'home')} · {c.members.length > 1 ? plural(c.members.length, 'member') : 'Only you'}</small></span></label></li>); })}
    </ul>
    <form className="inline" onSubmit={e => { e.preventDefault(); if (!name.trim()) return; createCollection(name.trim(), pid); setName(''); }}><input id="new-coll" value={name} onInput={e => setName(e.currentTarget.value)} placeholder="New collection, e.g. “Summer rental”" maxLength={40} aria-label="New collection name" /><button type="submit" className="btn ghost sm" disabled={!name.trim()}><Icon n="plus" s={16} />Create</button></form>
    <div className="modal-f"><button type="button" className="btn primary" onClick={onClose}>Done</button></div>
  </div></Modal>);
}
export function Saved({ tab: initial }: AnyProps) {
  const { favs, go, filters, collections, createCollection, setCompare, toast } = useApp(); const origin = originOf(filters);
  const [tab, setTab] = useState(initial || 'homes'); const [sort, setSort] = useState('saved'); const [newOpen, setNewOpen] = useState(false); const [name, setName] = useState('');
  let items = favs.map(byId).filter(Boolean).map(p => ({ ...p, dist: haversine(origin, p) }));
  if (sort === 'price') items.sort((a, b) => usd(a) - usd(b)); if (sort === 'price-desc') items.sort((a, b) => usd(b) - usd(a)); if (sort === 'near') items.sort((a, b) => a.dist - b.dist); if (sort === 'size') items.sort((a, b) => b.size - a.size); if (sort === 'fresh') items.sort((a, b) => (a.confirmed ?? 999) - (b.confirmed ?? 999));
  return (<main className="page band">
    <div className="sec-h page-h"><div><h1>Saved</h1><p className="muted">Your favourites and shared collections, kept in this browser</p></div>
      <Seg label="Saved view" value={tab} onChange={setTab} options={[['homes', <><Icon n="heart" s={16} /> Homes · {favs.length}</>], ['collections', <><Icon n="folder" s={16} /> Collections · {collections.length}</>]]} /></div>
    {tab === 'homes' ? <>
      {items.length > 0 && (<div className="toolbar saved-tb"><label className="sort"><span className="sr">Sort saved</span><select id="saved-sort" value={sort} onChange={e => setSort(e.currentTarget.value)}><option value="saved">Recently saved</option><option value="price">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="size">Largest first</option><option value="near">Nearest</option><option value="fresh">Recently confirmed</option></select></label>
        {items.length > 1 && (<button type="button" className="btn ghost sm" onClick={() => { setCompare(items.slice(0, 4).map(p => p.id)); go('compare'); }}><Icon n="compare" s={16} />Compare {Math.min(4, items.length)}</button>)}</div>)}
      {items.length ? (<div className="grid">{items.map(p => (<PropertyCard key={p.id} p={p} dist={p.dist} />))}</div>) : (<div className="empty"><Icon n="heart" s={36} /><h3>No saved homes yet</h3><p className="muted">Tap the heart on any listing to keep it here, then compare or share them.</p><button type="button" className="btn primary" onClick={() => go('search')}>Start searching</button></div>)}</>
    : (<div className="coll-grid">
        {collections.map(c => { const ps = c.items.map(i => byId(i.pid)).filter(Boolean); return (<button type="button" key={c.id} className="coll-card" onClick={() => go('collection-' + c.id)}>
          <div className="coll-mosaic">{[0, 1, 2].map(k => ps[k] ? (<img key={k} src={photoOf(ps[k], 0)} alt="" />) : (<span key={k}></span>))}</div>
          <div className="coll-meta"><b>{c.name}</b><small>{plural(ps.length, 'home')} · updated {ago(daysSince(c.updated || c.created))}</small><span className="members">{c.members.slice(0, 4).map(m => (<Avatar key={m.id} name={m.name} tone={m.tone} size={24} />))}{c.members.length > 1 && (<small>Shared with {c.members.length - 1}</small>)}</span></div></button>); })}
        <button type="button" className="coll-card new" onClick={() => setNewOpen(true)}><Icon n="folderPlus" s={28} /><b>New collection</b><small>Group homes for a search you share with family or friends</small></button>
      </div>)}
    {newOpen && (<Modal title="New collection" onClose={() => setNewOpen(false)}><form className="modal-b" onSubmit={e => { e.preventDefault(); if (!name.trim()) return; const id = createCollection(name.trim()); setNewOpen(false); setName(''); go('collection-' + id); }}>
      <label className="field"><span>Name</span><input id="coll-name" value={name} onInput={e => setName(e.currentTarget.value)} placeholder="e.g. Family home in Metn" maxLength={40} /></label>
      <div className="modal-f"><button type="button" className="btn ghost" onClick={() => setNewOpen(false)}>Cancel</button><button type="submit" className="btn primary" disabled={!name.trim()}>Create</button></div></form></Modal>)}
  </main>);
}
export function CollectionView({ id }: AnyProps) {
  const { collections, go, renameCollection, deleteCollection, removeFromCollection, vote, comment, setItemStatus, inviteMember, setCompare, toast, user, prefs } = useApp();
  const c = collections.find(x => x.id === id);
  const [modal, setModal] = useState<any>(null), [rename, setRename] = useState(''), [invite, setInvite] = useState(''), [sort, setSort] = useState('votes'), [filter, setFilter] = useState('all'), [drafts, setDrafts] = useState<any>({}), [openC, setOpenC] = useState<any>({});
  if (!c) return (<NotFound />);
  const memberOf = (mid): any => c.members.find(m => m.id === mid) || { name: 'Member', tone: '#888' };
  const score = (i): number => Object.values(i.votes || {}).reduce((s: number, v: any) => s + v, 0) as number;
  let items = c.items.map(i => ({ ...i, p: byId(i.pid) })).filter(i => i.p);
  if (filter !== 'all') items = items.filter(i => i.status === filter);
  items.sort(sort === 'votes' ? (a, b) => score(b) - score(a) : sort === 'price' ? (a, b) => usd(a.p) - usd(b.p) : (a, b) => b.t - a.t);
  const shareUrl = shareLink('collection-' + c.id + '?invite=' + c.id.slice(-5));
  const copy = async () => { try { await navigator.clipboard.writeText(shareUrl); toast('Invite link copied'); } catch (e) { toast('Copy the link from the box'); } };
  const sim = c.members.some(m => m.sim);
  return (<main className="page band coll-page">
    <button type="button" className="btn ghost sm" onClick={() => go('saved-collections')}><Icon n="arrowL" s={18} />All collections</button>
    <div className="sec-h page-h coll-h"><div><h1>{c.name}</h1><p className="muted">{plural(items.length, 'home')} · created {fmtDate(new Date(c.created))}</p>
      <div className="members">{c.members.map(m => (<span key={m.id} className="member" title={m.role || ''}><Avatar name={m.name} tone={m.tone} photo={m.id === 'me' ? user.photo : null} size={28} /><span>{m.id === 'me' ? 'You' : m.name}{m.role ? (<small> · {m.role}</small>) : ''}</span></span>))}</div></div>
      <div className="coll-actions"><button type="button" className="btn primary sm" onClick={() => setModal('share')}><Icon n="users" s={16} />Share</button>
        <button type="button" className="btn ghost sm" disabled={items.length < 2} onClick={() => { setCompare(items.slice(0, 4).map(i => i.pid)); go('compare'); }}><Icon n="compare" s={16} />Compare</button>
        <button type="button" className="btn ghost sm" onClick={() => { setRename(c.name); setModal('rename'); }}><Icon n="edit" s={16} />Rename</button>
        <button type="button" className="btn ghost sm sq" aria-label="Delete collection" onClick={() => setModal('delete')}><Icon n="trash" s={16} /></button></div></div>
    {sim && (<SimNote>Collaboration is simulated: other members and their votes or replies are generated locally in this browser.</SimNote>)}
    <div className="toolbar coll-tb"><Seg small label="Filter by status" value={filter} onChange={setFilter} options={[['all', 'All'], ...ITEM_STATUS]} />
      <label className="sort"><span className="sr">Sort</span><select id="coll-sort" value={sort} onChange={e => setSort(e.currentTarget.value)}><option value="votes">Most votes</option><option value="added">Recently added</option><option value="price">Price</option></select></label></div>
    {!items.length ? (<div className="empty"><Icon n="folder" s={36} /><h3>{c.items.length ? 'No homes with this status' : 'This collection is empty'}</h3><p className="muted">Use the folder button on any listing to add it here.</p><button type="button" className="btn primary" onClick={() => go('search')}>Find homes</button></div>)
    : (<div className="coll-items">{items.map(i => { const p = i.p, my = (i.votes || {}).me || 0, s = score(i); const show = openC[i.pid]; return (<article key={i.pid} className={cx('ci', i.status === 'rejected' && 'off')}>
        <div className="ci-main"><button type="button" className="ci-img" onClick={() => go('listing-' + p.id)} aria-label={'Open ' + p.title}><img src={photoOf(p, 0)} alt="" /></button>
          <div className="ci-body"><div className="ci-top"><div><div className="price">{priceLabel(p)}</div><b className="ci-title">{p.title}</b><small className="muted">{p.hood}, {p.city} · added by {i.by === 'me' ? 'you' : memberOf(i.by).name}</small></div>
              <div className="votes" role="group" aria-label="Vote"><button type="button" className={cx('vote', my > 0 && 'on')} aria-pressed={my > 0} aria-label="Vote for" onClick={() => vote(c.id, p.id, my > 0 ? 0 : 1)}><Icon n="arrowUp" s={16} /></button><b aria-label={s + ' points'}>{s > 0 ? '+' + s : s}</b><button type="button" className={cx('vote down', my < 0 && 'on')} aria-pressed={my < 0} aria-label="Vote against" onClick={() => vote(c.id, p.id, my < 0 ? 0 : -1)}><Icon n="arrowDown" s={16} /></button></div></div>
            <Specs p={p} />
            <div className="ci-foot"><label className="ci-status"><span className="sr">Status</span><select value={i.status} onChange={e => setItemStatus(c.id, p.id, e.currentTarget.value)}>{ITEM_STATUS.map(([k, l]) => (<option key={k} value={k}>{l}</option>))}</select></label>
              <span className="who-voted">{Object.entries<number>(i.votes || {}).filter(([, v]) => v).map(([m, v]) => (<span key={m} className={v > 0 ? 'up' : 'dn'} title={(m === 'me' ? 'You' : memberOf(m).name) + (v > 0 ? ' voted for' : ' voted against')}><Avatar name={m === 'me' ? user.name : memberOf(m).name} tone={memberOf(m).tone} size={20} /></span>))}</span>
              <button type="button" className="link sm" onClick={() => setOpenC({ ...openC, [p.id]: !show })} aria-expanded={!!show}><Icon n="chat" s={15} />{plural((i.comments || []).length, 'comment')}</button>
              <CompareToggle id={p.id} label /><button type="button" className="icon-btn" aria-label={'Remove ' + p.title + ' from collection'} onClick={() => { removeFromCollection(c.id, p.id); }}><Icon n="trash" s={16} /></button></div></div></div>
        {show && (<div className="ci-comments"><ul>{(i.comments || []).map((m, k) => (<li key={k}><Avatar name={m.by === 'me' ? user.name : memberOf(m.by).name} tone={memberOf(m.by).tone} size={28} /><div><b>{m.by === 'me' ? (prefs.showName ? user.name.split(' ')[0] + ' (you)' : 'You') : memberOf(m.by).name}</b><small>{new Date(m.t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small><p>{m.text}</p></div></li>))}{i.typing && (<li className="muted tiny">{memberOf(i.typing).name} is typing…</li>)}</ul>
          <form className="composer" onSubmit={e => { e.preventDefault(); const t = (drafts[p.id] || '').trim(); if (!t) return; comment(c.id, p.id, t); setDrafts({ ...drafts, [p.id]: '' }); }}><input value={drafts[p.id] || ''} onInput={e => setDrafts({ ...drafts, [p.id]: e.currentTarget.value })} placeholder="Add a comment for the group" aria-label={'Comment on ' + p.title} /><button type="submit" className="btn primary sq sm" aria-label="Post comment" disabled={!(drafts[p.id] || '').trim()}><Icon n="send" s={16} /></button></form></div>)}
      </article>); })}</div>)}
    {modal === 'rename' && (<Modal title="Rename collection" onClose={() => setModal(null)}><form className="modal-b" onSubmit={e => { e.preventDefault(); if (!rename.trim()) return; renameCollection(c.id, rename.trim()); setModal(null); }}><label className="field"><span>Name</span><input id="rn" value={rename} onInput={e => setRename(e.currentTarget.value)} maxLength={40} /></label><div className="modal-f"><button type="button" className="btn ghost" onClick={() => setModal(null)}>Cancel</button><button type="submit" className="btn primary" disabled={!rename.trim()}>Save</button></div></form></Modal>)}
    {modal === 'delete' && (<Confirm title="Delete this collection?" body={`“${c.name}” and its votes and comments will be removed from this browser. The homes themselves stay on Atrium.`} ok="Delete" danger onOk={() => { deleteCollection(c.id); go('saved-collections'); }} onClose={() => setModal(null)} />)}
    {modal === 'share' && (<Modal title="Share collection" onClose={() => setModal(null)} sub="Invite family or friends to vote and comment"><div className="modal-b">
      <div className="inline"><input className="copybox" readOnly value={shareUrl} onFocus={e => e.target.select()} aria-label="Invite link" /><button type="button" className="btn primary sm" onClick={copy}><Icon n="copy" s={16} />Copy</button></div>
      <form className="inline" onSubmit={e => { e.preventDefault(); const v = invite.trim(); if (!v) return; inviteMember(c.id, v); setInvite(''); }}><input id="invite" value={invite} onInput={e => setInvite(e.currentTarget.value)} placeholder="Name or email to invite" aria-label="Invite by name or email" /><button type="submit" className="btn ghost sm" disabled={!invite.trim()}>Invite</button></form>
      <ul className="pick-list">{c.members.map(m => (<li key={m.id}><span className="check"><Avatar name={m.name} tone={m.tone} size={28} /><span><b>{m.id === 'me' ? user.name + ' (you)' : m.name}</b><small>{m.id === 'me' ? 'Owner' : m.pending ? 'Invited · simulated' : (m.role || 'Member') + (m.sim ? ' · simulated' : '')}</small></span></span></li>))}</ul>
      <p className="tiny muted">Simulation: no invitation is sent. Invited people appear as members locally so you can try the flow.</p></div></Modal>)}
  </main>);
}
