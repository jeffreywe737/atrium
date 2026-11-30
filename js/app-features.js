/* Atrium — user features: saved homes & collections (with simulated collaboration), comparison,
   notifications, appointments, profile & settings, listing creation and listing management. */

/* ---------- confirm dialog ---------- */
function Confirm({ title, body, ok = 'Confirm', danger, onOk, onClose }) {
  return html`<${Modal} title=${title} onClose=${onClose}><div class="modal-b"><p>${body}</p><div class="modal-f"><button type="button" class="btn ghost" onClick=${onClose}>Cancel</button><button type="button" class=${cx('btn', danger ? 'danger' : 'primary')} onClick=${() => { onOk(); onClose(); }}>${ok}</button></div></div><//>`;
}

/* ---------- saved homes & collections ---------- */
const ITEM_STATUS = [['considering', 'Considering'], ['shortlisted', 'Shortlisted'], ['visited', 'Visited'], ['rejected', 'Ruled out']];
function CollectionPicker({ pid, onClose }) {
  const { collections, addToCollection, removeFromCollection, createCollection, favs, toggleFav } = useApp(); const p = byId(pid);
  const [name, setName] = useState('');
  if (!p) return null;
  return html`<${Modal} title="Save to a collection" onClose=${onClose} sub=${p.title}><div class="modal-b">
    <ul class="pick-list">
      <li><label class="check"><input type="checkbox" checked=${favs.includes(pid)} onChange=${() => toggleFav(pid)} /><span><b>Saved homes</b><small>Your personal favourites</small></span></label></li>
      ${collections.map(c => { const on = c.items.some(i => i.pid === pid); return html`<li key=${c.id}><label class="check"><input type="checkbox" checked=${on} onChange=${() => on ? removeFromCollection(c.id, pid) : addToCollection(c.id, pid)} /><span><b>${c.name}</b><small>${plural(c.items.length, 'home')} · ${c.members.length > 1 ? plural(c.members.length, 'member') : 'Only you'}</small></span></label></li>`; })}
    </ul>
    <form class="inline" onSubmit=${e => { e.preventDefault(); if (!name.trim()) return; createCollection(name.trim(), pid); setName(''); }}><input id="new-coll" value=${name} onInput=${e => setName(e.target.value)} placeholder="New collection, e.g. “Summer rental”" maxLength="40" aria-label="New collection name" /><button type="submit" class="btn ghost sm" disabled=${!name.trim()}><${Icon} n="plus" s=${16} />Create</button></form>
    <div class="modal-f"><button type="button" class="btn primary" onClick=${onClose}>Done</button></div>
  </div><//>`;
}
function Saved({ tab: initial }) {
  const { favs, go, filters, collections, createCollection, setCompare, toast } = useApp(); const origin = originOf(filters);
  const [tab, setTab] = useState(initial || 'homes'); const [sort, setSort] = useState('saved'); const [newOpen, setNewOpen] = useState(false); const [name, setName] = useState('');
  let items = favs.map(byId).filter(Boolean).map(p => ({ ...p, dist: haversine(origin, p) }));
  if (sort === 'price') items.sort((a, b) => usd(a) - usd(b)); if (sort === 'price-desc') items.sort((a, b) => usd(b) - usd(a)); if (sort === 'near') items.sort((a, b) => a.dist - b.dist); if (sort === 'size') items.sort((a, b) => b.size - a.size); if (sort === 'fresh') items.sort((a, b) => (a.confirmed ?? 999) - (b.confirmed ?? 999));
  return html`<main class="page band">
    <div class="sec-h page-h"><div><h1>Saved</h1><p class="muted">Your favourites and shared collections, kept in this browser</p></div>
      <${Seg} label="Saved view" value=${tab} onChange=${setTab} options=${[['homes', html`<${Icon} n="heart" s=${16} /> Homes · ${favs.length}`], ['collections', html`<${Icon} n="folder" s=${16} /> Collections · ${collections.length}`]]} /></div>
    ${tab === 'homes' ? html`
      ${items.length > 0 && html`<div class="toolbar saved-tb"><label class="sort"><span class="sr">Sort saved</span><select id="saved-sort" value=${sort} onChange=${e => setSort(e.target.value)}><option value="saved">Recently saved</option><option value="price">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="size">Largest first</option><option value="near">Nearest</option><option value="fresh">Recently confirmed</option></select></label>
        ${items.length > 1 && html`<button type="button" class="btn ghost sm" onClick=${() => { setCompare(items.slice(0, 4).map(p => p.id)); go('compare'); }}><${Icon} n="compare" s=${16} />Compare ${Math.min(4, items.length)}</button>`}</div>`}
      ${items.length ? html`<div class="grid">${items.map(p => html`<${PropertyCard} key=${p.id} p=${p} dist=${p.dist} />`)}</div>` : html`<div class="empty"><${Icon} n="heart" s=${36} /><h3>No saved homes yet</h3><p class="muted">Tap the heart on any listing to keep it here, then compare or share them.</p><button type="button" class="btn primary" onClick=${() => go('search')}>Start searching</button></div>`}`
    : html`<div class="coll-grid">
        ${collections.map(c => { const ps = c.items.map(i => byId(i.pid)).filter(Boolean); return html`<button type="button" key=${c.id} class="coll-card" onClick=${() => go('collection-' + c.id)}>
          <div class="coll-mosaic">${[0, 1, 2].map(k => ps[k] ? html`<img key=${k} src=${photoOf(ps[k], 0)} alt="" />` : html`<span key=${k}></span>`)}</div>
          <div class="coll-meta"><b>${c.name}</b><small>${plural(ps.length, 'home')} · updated ${ago(daysSince(c.updated || c.created))}</small><span class="members">${c.members.slice(0, 4).map(m => html`<${Avatar} key=${m.id} name=${m.name} tone=${m.tone} size=${24} />`)}${c.members.length > 1 && html`<small>Shared with ${c.members.length - 1}</small>`}</span></div></button>`; })}
        <button type="button" class="coll-card new" onClick=${() => setNewOpen(true)}><${Icon} n="folderPlus" s=${28} /><b>New collection</b><small>Group homes for a search you share with family or friends</small></button>
      </div>`}
    ${newOpen && html`<${Modal} title="New collection" onClose=${() => setNewOpen(false)}><form class="modal-b" onSubmit=${e => { e.preventDefault(); if (!name.trim()) return; const id = createCollection(name.trim()); setNewOpen(false); setName(''); go('collection-' + id); }}>
      <label class="field"><span>Name</span><input id="coll-name" value=${name} onInput=${e => setName(e.target.value)} placeholder="e.g. Family home in Metn" maxLength="40" /></label>
      <div class="modal-f"><button type="button" class="btn ghost" onClick=${() => setNewOpen(false)}>Cancel</button><button type="submit" class="btn primary" disabled=${!name.trim()}>Create</button></div></form><//>`}
  </main>`;
}
function CollectionView({ id }) {
  const { collections, go, renameCollection, deleteCollection, removeFromCollection, vote, comment, setItemStatus, inviteMember, setCompare, toast, user, prefs } = useApp();
  const c = collections.find(x => x.id === id);
  const [modal, setModal] = useState(null), [rename, setRename] = useState(''), [invite, setInvite] = useState(''), [sort, setSort] = useState('votes'), [filter, setFilter] = useState('all'), [drafts, setDrafts] = useState({}), [openC, setOpenC] = useState({});
  if (!c) return html`<${NotFound} />`;
  const memberOf = mid => c.members.find(m => m.id === mid) || { name: 'Member', tone: '#888' };
  const score = i => Object.values(i.votes || {}).reduce((s, v) => s + v, 0);
  let items = c.items.map(i => ({ ...i, p: byId(i.pid) })).filter(i => i.p);
  if (filter !== 'all') items = items.filter(i => i.status === filter);
  items.sort(sort === 'votes' ? (a, b) => score(b) - score(a) : sort === 'price' ? (a, b) => usd(a.p) - usd(b.p) : (a, b) => b.t - a.t);
  const shareUrl = location.href.split('#')[0] + '#collection-' + c.id + '?invite=' + c.id.slice(-5);
  const copy = async () => { try { await navigator.clipboard.writeText(shareUrl); toast('Invite link copied'); } catch (e) { toast('Copy the link from the box'); } };
  const sim = c.members.some(m => m.sim);
  return html`<main class="page band coll-page">
    <button type="button" class="btn ghost sm" onClick=${() => go('saved-collections')}><${Icon} n="arrowL" s=${18} />All collections</button>
    <div class="sec-h page-h coll-h"><div><h1>${c.name}</h1><p class="muted">${plural(items.length, 'home')} · created ${fmtDate(new Date(c.created))}</p>
      <div class="members">${c.members.map(m => html`<span key=${m.id} class="member" title=${m.role || ''}><${Avatar} name=${m.name} tone=${m.tone} photo=${m.id === 'me' ? user.photo : null} size=${28} /><span>${m.id === 'me' ? 'You' : m.name}${m.role ? html`<small> · ${m.role}</small>` : ''}</span></span>`)}</div></div>
      <div class="coll-actions"><button type="button" class="btn primary sm" onClick=${() => setModal('share')}><${Icon} n="users" s=${16} />Share</button>
        <button type="button" class="btn ghost sm" disabled=${items.length < 2} onClick=${() => { setCompare(items.slice(0, 4).map(i => i.pid)); go('compare'); }}><${Icon} n="compare" s=${16} />Compare</button>
        <button type="button" class="btn ghost sm" onClick=${() => { setRename(c.name); setModal('rename'); }}><${Icon} n="edit" s=${16} />Rename</button>
        <button type="button" class="btn ghost sm sq" aria-label="Delete collection" onClick=${() => setModal('delete')}><${Icon} n="trash" s=${16} /></button></div></div>
    ${sim && html`<${SimNote}>Collaboration is simulated: other members and their votes or replies are generated locally in this browser.<//>`}
    <div class="toolbar coll-tb"><${Seg} small label="Filter by status" value=${filter} onChange=${setFilter} options=${[['all', 'All'], ...ITEM_STATUS]} />
      <label class="sort"><span class="sr">Sort</span><select id="coll-sort" value=${sort} onChange=${e => setSort(e.target.value)}><option value="votes">Most votes</option><option value="added">Recently added</option><option value="price">Price</option></select></label></div>
    ${!items.length ? html`<div class="empty"><${Icon} n="folder" s=${36} /><h3>${c.items.length ? 'No homes with this status' : 'This collection is empty'}</h3><p class="muted">Use the folder button on any listing to add it here.</p><button type="button" class="btn primary" onClick=${() => go('search')}>Find homes</button></div>`
    : html`<div class="coll-items">${items.map(i => { const p = i.p, my = (i.votes || {}).me || 0, s = score(i); const show = openC[i.pid]; return html`<article key=${i.pid} class=${cx('ci', i.status === 'rejected' && 'off')}>
        <div class="ci-main"><button type="button" class="ci-img" onClick=${() => go('listing-' + p.id)} aria-label=${'Open ' + p.title}><img src=${photoOf(p, 0)} alt="" /></button>
          <div class="ci-body"><div class="ci-top"><div><div class="price">${priceLabel(p)}</div><b class="ci-title">${p.title}</b><small class="muted">${p.hood}, ${p.city} · added by ${i.by === 'me' ? 'you' : memberOf(i.by).name}</small></div>
              <div class="votes" role="group" aria-label="Vote"><button type="button" class=${cx('vote', my > 0 && 'on')} aria-pressed=${my > 0} aria-label="Vote for" onClick=${() => vote(c.id, p.id, my > 0 ? 0 : 1)}><${Icon} n="arrowUp" s=${16} /></button><b aria-label=${s + ' points'}>${s > 0 ? '+' + s : s}</b><button type="button" class=${cx('vote down', my < 0 && 'on')} aria-pressed=${my < 0} aria-label="Vote against" onClick=${() => vote(c.id, p.id, my < 0 ? 0 : -1)}><${Icon} n="arrowDown" s=${16} /></button></div></div>
            <${Specs} p=${p} />
            <div class="ci-foot"><label class="ci-status"><span class="sr">Status</span><select value=${i.status} onChange=${e => setItemStatus(c.id, p.id, e.target.value)}>${ITEM_STATUS.map(([k, l]) => html`<option key=${k} value=${k}>${l}</option>`)}</select></label>
              <span class="who-voted">${Object.entries(i.votes || {}).filter(([, v]) => v).map(([m, v]) => html`<span key=${m} class=${v > 0 ? 'up' : 'dn'} title=${(m === 'me' ? 'You' : memberOf(m).name) + (v > 0 ? ' voted for' : ' voted against')}><${Avatar} name=${m === 'me' ? user.name : memberOf(m).name} tone=${memberOf(m).tone} size=${20} /></span>`)}</span>
              <button type="button" class="link sm" onClick=${() => setOpenC({ ...openC, [p.id]: !show })} aria-expanded=${!!show}><${Icon} n="chat" s=${15} />${plural((i.comments || []).length, 'comment')}</button>
              <${CompareToggle} id=${p.id} label /><button type="button" class="icon-btn" aria-label=${'Remove ' + p.title + ' from collection'} onClick=${() => { removeFromCollection(c.id, p.id); }}><${Icon} n="trash" s=${16} /></button></div></div></div>
        ${show && html`<div class="ci-comments"><ul>${(i.comments || []).map((m, k) => html`<li key=${k}><${Avatar} name=${m.by === 'me' ? user.name : memberOf(m.by).name} tone=${memberOf(m.by).tone} size=${28} /><div><b>${m.by === 'me' ? (prefs.showName ? user.name.split(' ')[0] + ' (you)' : 'You') : memberOf(m.by).name}</b><small>${new Date(m.t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small><p>${m.text}</p></div></li>`)}${i.typing && html`<li class="muted tiny">${memberOf(i.typing).name} is typing…</li>`}</ul>
          <form class="composer" onSubmit=${e => { e.preventDefault(); const t = (drafts[p.id] || '').trim(); if (!t) return; comment(c.id, p.id, t); setDrafts({ ...drafts, [p.id]: '' }); }}><input value=${drafts[p.id] || ''} onInput=${e => setDrafts({ ...drafts, [p.id]: e.target.value })} placeholder="Add a comment for the group" aria-label=${'Comment on ' + p.title} /><button type="submit" class="btn primary sq sm" aria-label="Post comment" disabled=${!(drafts[p.id] || '').trim()}><${Icon} n="send" s=${16} /></button></form></div>`}
      </article>`; })}</div>`}
    ${modal === 'rename' && html`<${Modal} title="Rename collection" onClose=${() => setModal(null)}><form class="modal-b" onSubmit=${e => { e.preventDefault(); if (!rename.trim()) return; renameCollection(c.id, rename.trim()); setModal(null); }}><label class="field"><span>Name</span><input id="rn" value=${rename} onInput=${e => setRename(e.target.value)} maxLength="40" /></label><div class="modal-f"><button type="button" class="btn ghost" onClick=${() => setModal(null)}>Cancel</button><button type="submit" class="btn primary" disabled=${!rename.trim()}>Save</button></div></form><//>`}
    ${modal === 'delete' && html`<${Confirm} title="Delete this collection?" body=${`“${c.name}” and its votes and comments will be removed from this browser. The homes themselves stay on Atrium.`} ok="Delete" danger onOk=${() => { deleteCollection(c.id); go('saved-collections'); }} onClose=${() => setModal(null)} />`}
    ${modal === 'share' && html`<${Modal} title="Share collection" onClose=${() => setModal(null)} sub="Invite family or friends to vote and comment"><div class="modal-b">
      <div class="inline"><input class="copybox" readOnly value=${shareUrl} onFocus=${e => e.target.select()} aria-label="Invite link" /><button type="button" class="btn primary sm" onClick=${copy}><${Icon} n="copy" s=${16} />Copy</button></div>
      <form class="inline" onSubmit=${e => { e.preventDefault(); const v = invite.trim(); if (!v) return; inviteMember(c.id, v); setInvite(''); }}><input id="invite" value=${invite} onInput=${e => setInvite(e.target.value)} placeholder="Name or email to invite" aria-label="Invite by name or email" /><button type="submit" class="btn ghost sm" disabled=${!invite.trim()}>Invite</button></form>
      <ul class="pick-list">${c.members.map(m => html`<li key=${m.id}><span class="check"><${Avatar} name=${m.name} tone=${m.tone} size=${28} /><span><b>${m.id === 'me' ? user.name + ' (you)' : m.name}</b><small>${m.id === 'me' ? 'Owner' : m.pending ? 'Invited · simulated' : (m.role || 'Member') + (m.sim ? ' · simulated' : '')}</small></span></span></li>`)}</ul>
      <p class="tiny muted">Simulation: no invitation is sent. Invited people appear as members locally so you can try the flow.</p></div><//>`}
  </main>`;
}

/* ---------- comparison ---------- */
function ComparePage() {
  const { compare, setCompare, toggleCompare, go, favs, recent } = useApp();
  const [diff, setDiff] = useState(false), [adding, setAdding] = useState(false);
  const ps = compare.map(byId).filter(Boolean);
  if (!ps.length) return html`<main class="page band"><div class="sec-h page-h"><div><h1>Compare homes</h1><p class="muted">See up to four homes side by side</p></div></div>
    <div class="empty"><${Icon} n="compare" s=${36} /><h3>Nothing to compare yet</h3><p class="muted">Use the compare button on listing cards or details pages, or start from your saved homes.</p><div class="modal-f" style=${{ justifyContent: 'center' }}>${favs.length > 1 && html`<button type="button" class="btn ghost" onClick=${() => setCompare(favs.slice(0, 4))}>Compare saved homes</button>`}<button type="button" class="btn primary" onClick=${() => go('search')}>Browse homes</button></div></div></main>`;
  const yes = b => b ? html`<span class="yes"><${Icon} n="check" s=${16} w=${2.2} />Yes</span>` : html`<span class="no">—</span>`;
  const best = (vals, dir) => { const n = vals.filter(v => typeof v === 'number' && !isNaN(v)); if (n.length < 2) return -1; const t = dir === 'min' ? Math.min(...n) : Math.max(...n); return n.filter(v => v === t).length === n.length ? -1 : vals.indexOf(t); };
  const furn = { furnished: 'Furnished', semi: 'Partly', unfurnished: 'Unfurnished' };
  const rows = [
    ['Price', p => priceText(p), p => usd(p), 'min'],
    ['Price per m²', p => p.size ? fmtUSD(usd(p) / p.size) + (p.deal === 'rent' ? '/mo' : '') : '—', p => p.size ? usd(p) / p.size : NaN, 'min'],
    ['vs. area average', p => { const s = areaStats(p); return s ? (Math.abs(s.diff) <= 5 ? 'In line' : `${Math.abs(s.diff)}% ${s.diff > 0 ? 'above' : 'below'}`) : '—'; }, p => { const s = areaStats(p); return s ? s.diff : NaN; }, 'min'],
    ['Location', p => `${p.hood}, ${p.city}`], ['District', p => p.district], ['Type', p => `${p.type} · ${p.deal === 'rent' ? 'rent' : 'sale'}`], ['Status', p => STATUS[p.status].label],
    ['Living area', p => p.size + ' m²', p => p.size, 'max'], ['Plot', p => p.plot ? p.plot.toLocaleString() + ' m²' : '—'],
    ['Bedrooms', p => p.beds || '—', p => p.beds, 'max'], ['Bathrooms', p => p.baths || '—', p => p.baths, 'max'], ['Parking', p => p.parking || '—', p => p.parking, 'max'],
    ['Furnishing', p => p.type === 'Land' ? '—' : furn[p.furnished]], ['Floor', p => p.type === 'Land' ? '—' : p.floor > 0 ? p.floor : 'Ground'], ['Year built', p => p.year || '—'],
    ['Balcony', p => yes(p.balcony), p => +p.balcony, 'max'], ['Garden', p => yes(p.garden), p => +p.garden, 'max'], ['Pool', p => yes(p.pool), p => +p.pool, 'max'], ['Sea view', p => yes(p.seaView), p => +p.seaView, 'max'], ['24/7 generator', p => yes(p.generator), p => +p.generator, 'max'],
    ['3D walkthrough', p => yes(p.tour), p => +p.tour, 'max'],
    ['Verification', p => html`<${VerifyMini} p=${p} />`, p => verifyCount(p), 'max'],
    ['Last confirmed', p => html`<${Fresh} p=${p} />`, p => -(p.confirmed ?? 999), 'max'],
    ['Advertiser', p => { const a = personOf(p); return a ? `${a.kind === 'owner' ? 'Owner' : 'Agent'} · ${a.name}` : '—'; }],
    ['Response rate', p => { const a = personOf(p); return a && a.respRate != null ? a.respRate + '%' : '—'; }, p => { const a = personOf(p); return a && a.respRate != null ? a.respRate : NaN; }, 'max'],
    ['Listing quality', p => quality(p).score + '/100', p => quality(p).score, 'max'],
  ];
  const shown = rows.filter(r => !diff || new Set(ps.map(p => { const v = r[1](p); return typeof v === 'object' ? JSON.stringify(r[2] ? r[2](p) : '') : String(v); })).size > 1);
  const pool = [...new Set([...favs, ...recent])].filter(id => !compare.includes(id)).map(byId).filter(Boolean);
  return html`<main class="page band compare-page">
    <div class="sec-h page-h"><div><h1>Compare homes</h1><p class="muted">${plural(ps.length, 'home')} side by side · best value in each row is highlighted</p></div>
      <div class="coll-actions"><${Switch} id="cmp-diff" on=${diff} onChange=${setDiff} label="Only differences" /><button type="button" class="btn ghost sm" onClick=${() => setCompare([])}>Clear</button></div></div>
    <div class="cmp-wrap" tabIndex="0" aria-label="Comparison table, scroll sideways on small screens"><table class="cmp" style=${{ '--n': ps.length + (ps.length < 4 ? 1 : 0) }}>
      <thead><tr><th scope="col" class="rh"><span class="sr">Attribute</span></th>${ps.map(p => html`<th scope="col" key=${p.id}><div class="cmp-head"><button type="button" class="cmp-img" onClick=${() => go('listing-' + p.id)}><img src=${photoOf(p, 0)} alt="" /></button><button type="button" class="icon-btn cmp-x" aria-label=${'Remove ' + p.title} onClick=${() => toggleCompare(p.id)}><${Icon} n="x" s=${16} /></button><b>${p.title}</b><div class="cmp-btns"><button type="button" class="link sm" onClick=${() => go('listing-' + p.id)}>Details</button>${p.tour && html`<button type="button" class="link sm" onClick=${() => go('tour-' + p.id)}>3D tour</button>`}</div></div></th>`)}
        ${ps.length < 4 && html`<th scope="col" class="cmp-add"><button type="button" class="add-col" onClick=${() => setAdding(true)}><${Icon} n="plus" s=${22} /><span>Add a home</span></button></th>`}</tr></thead>
      <tbody>${shown.map(([label, fmt, val, dir]) => { const b = val ? best(ps.map(val), dir) : -1; return html`<tr key=${label}><th scope="row" class="rh">${label}</th>${ps.map((p, k) => html`<td key=${p.id} class=${k === b ? 'best' : ''}>${fmt(p)}</td>`)}${ps.length < 4 && html`<td class="cmp-add"></td>`}</tr>`; })}</tbody>
    </table></div>
    ${diff && shown.length === 0 && html`<p class="muted">These homes are identical on every compared attribute.</p>`}
    ${adding && html`<${Modal} title="Add a home to compare" onClose=${() => setAdding(false)}><div class="modal-b">${pool.length ? html`<ul class="pick-list">${pool.slice(0, 10).map(p => html`<li key=${p.id}><button type="button" class="pick-row" onClick=${() => { toggleCompare(p.id); setAdding(false); }}><img src=${photoOf(p, 0)} alt="" /><span><b>${p.title}</b><small>${priceText(p)} · ${p.hood}</small></span><${Icon} n="plus" s=${18} /></button></li>`)}</ul>` : html`<p class="muted">Save or view a few homes first — they’ll appear here.</p>`}<div class="modal-f"><button type="button" class="btn ghost" onClick=${() => { setAdding(false); go('search'); }}>Browse all homes</button></div></div><//>`}
  </main>`;
}

/* ---------- notifications ---------- */
const NOTIF_IC = { search: 'bell', listing: 'plus', price: 'trendDown', visit: 'calendar', message: 'chat', update: 'refresh', collab: 'users', welcome: 'home', report: 'flag' };
function NotificationList({ compact, onPick }) {
  const { notifications, markNotif, markAllNotifs, clearNotifs, go } = useApp();
  const list = compact ? notifications.slice(0, 6) : notifications;
  const t = ts => { const m = Math.round((Date.now() - ts) / 6e4); return m < 1 ? 'now' : m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' d'; };
  return html`<div class="notifs">
    <div class="nf-h"><b>Notifications</b><span>${notifications.some(n => !n.read) && html`<button type="button" class="link sm" onClick=${markAllNotifs}>Mark all read</button>`}${!compact && notifications.length > 0 && html`<button type="button" class="link sm" onClick=${clearNotifs}>Clear all</button>`}</span></div>
    ${!list.length ? html`<p class="muted nf-empty">You’re all caught up.</p>` : html`<ul>${list.map(n => html`<li key=${n.id}><button type="button" class=${cx('nf', !n.read && 'unread')} onClick=${() => { markNotif(n.id); onPick && onPick(); n.link && go(n.link); }}><span class="nf-ic"><${Icon} n=${NOTIF_IC[n.kind] || 'bell'} s=${17} /></span><span class="nf-b"><b>${n.title}</b><small>${n.body}</small></span><small class="nf-t">${t(n.t)}</small></button></li>`)}</ul>`}
    ${compact && html`<button type="button" class="link sm nf-all" onClick=${() => { onPick && onPick(); go('notifications'); }}>See all notifications</button>`}
  </div>`;
}
function NotificationsPage() { return html`<main class="page band narrow"><div class="page-h"><h1>Notifications</h1><p class="muted">Saved-search matches, price changes, visits and messages. Market updates in this prototype are simulated.</p></div><div class="panel"><${NotificationList} /></div></main>`; }

/* ---------- appointments ---------- */
function icsFor(v, p, a) {
  const d = new Date(v.date); const [h, m] = v.time.split(':').map(Number); d.setHours(h, m, 0, 0); const e = new Date(d.getTime() + 45 * 6e4);
  const f = x => x.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Atrium//Prototype//EN', 'BEGIN:VEVENT', 'UID:' + v.id + '@atrium.example', 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(d), 'DTEND:' + f(e), 'SUMMARY:Viewing: ' + p.title, 'LOCATION:' + (v.mode === 'video' ? 'Video call' : p.address), 'DESCRIPTION:With ' + a.name + ' (' + a.phone + ')', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
function AppointmentsPage() {
  const { visits, cancelVisit, go } = useApp(); const [tab, setTab] = useState('up'); const [ask, setAsk] = useState(null), [resched, setResched] = useState(null);
  const today = new Date(new Date().toDateString());
  const isPast = v => new Date(v.date) < today;
  const up = visits.filter(v => v.status !== 'cancelled' && !isPast(v)).sort((a, b) => new Date(a.date) - new Date(b.date) || a.time.localeCompare(b.time));
  const hist = visits.filter(v => v.status === 'cancelled' || isPast(v)).sort((a, b) => new Date(b.date) - new Date(a.date));
  const list = tab === 'up' ? up : hist;
  const dl = (v, p, a) => { const b = new Blob([icsFor(v, p, a)], { type: 'text/calendar' }); const u = URL.createObjectURL(b); const el = document.createElement('a'); el.href = u; el.download = 'atrium-visit.ics'; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
  const stLabel = v => v.status === 'cancelled' ? ['Cancelled', 'st-off'] : isPast(v) ? [v.status === 'confirmed' ? 'Completed' : 'Expired', 'st-off'] : v.status === 'confirmed' ? ['Confirmed', 'st-ok'] : ['Awaiting confirmation', 'st-warn'];
  return html`<main class="page band narrow">
    <div class="sec-h page-h"><div><h1>Visits</h1><p class="muted">Requested, confirmed and past property viewings</p></div><${Seg} label="Visits" value=${tab} onChange=${setTab} options=${[['up', 'Upcoming · ' + up.length], ['past', 'History · ' + hist.length]]} /></div>
    ${!list.length ? html`<div class="empty"><${Icon} n="calendar" s=${36} /><h3>${tab === 'up' ? 'No upcoming visits' : 'No past or cancelled visits'}</h3><p class="muted">Use “Schedule a visit” on any listing to book an in-person or video viewing.</p><button type="button" class="btn primary" onClick=${() => go('search')}>Find a home</button></div>`
    : html`<ul class="visits">${list.map(v => { const p = byId(v.prop), a = personById(v.agent) || personOf(p) || {}, d = new Date(v.date), [sl, sc] = stLabel(v); if (!p) return null; return html`<li key=${v.id}>
      <div class="v-date"><small>${d.toLocaleDateString('en-GB', { month: 'short' })}</small><b>${d.getDate()}</b><small>${v.time}</small></div>
      <div class="v-body"><button type="button" class="link-plain" onClick=${() => go('listing-' + p.id)}><b>${p.title}</b></button><small>${d.toLocaleDateString('en-GB', { weekday: 'long' })} · ${v.mode === 'video' ? 'Video call' : 'In person at ' + p.hood} · with ${a.name}</small><span class=${cx('status', sc)}><i></i>${sl}</span>${v.note && html`<small class="muted">Note: ${v.note}</small>`}</div>
      <div class="v-act">${tab === 'up' ? html`<button type="button" class="btn ghost sm" onClick=${() => dl(v, p, a)} title="Download calendar file"><${Icon} n="calendar" s=${16} /><span class="hide-sm">Add to calendar</span></button><button type="button" class="btn ghost sm" onClick=${() => setResched(p)}>Reschedule</button><button type="button" class="btn ghost sm" onClick=${() => setAsk(v)}>Cancel</button>` : html`<button type="button" class="btn ghost sm" onClick=${() => setResched(p)}>Book again</button>`}</div></li>`; })}</ul>`}
    ${ask && html`<${Confirm} title="Cancel this visit?" body=${`Your ${new Date(ask.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} ${ask.time} visit will be cancelled and the advertiser notified (simulated).`} ok="Cancel visit" danger onOk=${() => cancelVisit(ask.id)} onClose=${() => setAsk(null)} />`}
    ${resched && html`<${ScheduleModal} p=${resched} onClose=${() => setResched(null)} />`}
  </main>`;
}

/* ---------- profile & settings ---------- */
function resizeImage(file, max, q = .82) {
  return new Promise((res, rej) => { if (!/^image\//.test(file.type)) return rej(new Error('Not an image')); const r = new FileReader(); r.onerror = () => rej(new Error('Unreadable file')); r.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('Unsupported image')); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', q)); }; im.src = r.result; }; r.readAsDataURL(file); });
}
function Profile({ section }) {
  const { user, updateUser, favs, visits, threads, signOut, prefs, setPrefs, go, resetDemo, recent, clearRecent, toast, savedSearches, deleteSavedSearch, toggleSearchAlert, runSavedSearch, collections, myListings } = useApp();
  const [edit, setEdit] = useState(false), [f, setF] = useState({ name: user.name, phone: user.phone || '', city: user.city || '' }), [err, setErr] = useState(''), [confirm, setConfirm] = useState(null);
  useEffect(() => { if (section) { const el = document.getElementById('pf-' + section); el && setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); } }, [section]);
  const up = visits.filter(v => v.status !== 'cancelled' && new Date(v.date) >= new Date(new Date().toDateString()));
  const save = e => { e.preventDefault(); if (f.name.trim().length < 2) return setErr('Enter your full name.'); if (f.phone && !/^[+\d][\d\s-]{6,}$/.test(f.phone.trim())) return setErr('Check the phone number, e.g. +961 70 123 456.'); updateUser({ name: f.name.trim(), phone: f.phone.trim(), city: f.city }); setEdit(false); setErr(''); toast('Profile updated'); };
  const photo = async e => { const file = e.target.files[0]; e.target.value = ''; if (!file) return; try { const d = await resizeImage(file, 256, .85); updateUser({ photo: d }); toast('Profile photo updated'); } catch (x) { toast('That file isn’t a supported image'); } };
  const setN = (k, v) => { setPrefs({ ...prefs, notif: { ...prefs.notif, [k]: v } }); };
  const stats = [['saved', favs.length, 'Saved homes'], ['saved-collections', collections.length, 'Collections'], ['appointments', up.length, 'Upcoming visits'], ['messages', threads.length, 'Conversations'], ['my-listings', myListings.length, 'My listings']];
  return html`<main class="page band profile">
    <section class="p-head">
      <div class="p-photo"><${Avatar} name=${user.name} photo=${user.photo} size=${88} /><label class="p-photo-btn" title="Change photo"><${Icon} n="camera" s=${16} /><span class="sr">Change profile photo</span><input type="file" accept="image/*" onChange=${photo} /></label></div>
      <div class="p-id"><h1>${user.name}</h1><p class="muted">${user.email}${user.phone ? ' · ' + user.phone : ''}${user.city ? ' · ' + user.city : ''}</p><p class="tiny muted">Member since ${fmtDate(new Date(user.created || Date.now()), { month: 'long', year: 'numeric' })}</p>
        <div class="p-actions"><button type="button" class="btn ghost sm" onClick=${() => { setF({ name: user.name, phone: user.phone || '', city: user.city || '' }); setEdit(true); }}><${Icon} n="edit" s=${16} />Edit details</button>${user.photo && html`<button type="button" class="btn ghost sm" onClick=${() => updateUser({ photo: null })}>Remove photo</button>`}<button type="button" class="btn ghost sm" onClick=${signOut}><${Icon} n="logout" s=${16} />Log out</button></div></div></section>
    <section class="stats">${stats.map(([r, n, l]) => html`<button type="button" key=${r} onClick=${() => go(r)}><b>${n}</b><span>${l}</span></button>`)}</section>
    <section id="pf-searches"><div class="sec-h"><div><h2>Saved searches</h2><p class="muted">Re-run a search or get notified about new matches</p></div><button type="button" class="btn ghost sm" onClick=${() => go('search')}><${Icon} n="plus" s=${16} />New search</button></div>
      ${savedSearches.length ? html`<ul class="ss-list">${savedSearches.map(s => html`<li key=${s.id}><div><b>${s.name}</b><small>${describeFilters(s.filters)} · ${plural(applyFilters(s.filters).length, 'match', 'matches')}</small></div>
        <${Switch} id=${'ssa-' + s.id} on=${s.alerts} onChange=${() => toggleSearchAlert(s.id)} label="Alerts" /><button type="button" class="btn ghost sm" onClick=${() => runSavedSearch(s.id)}>Run</button><button type="button" class="icon-btn" aria-label=${'Delete saved search ' + s.name} onClick=${() => deleteSavedSearch(s.id)}><${Icon} n="trash" s=${16} /></button></li>`)}</ul>`
      : html`<p class="muted">No saved searches. On the search page, set your filters and choose “Save search”.</p>`}</section>
    <section id="pf-notifications"><h2>Notifications</h2><div class="prefs">
      ${[['drops', 'Price changes on saved homes'], ['searches', 'New matches for saved searches'], ['visits', 'Visit confirmations and changes'], ['messages', 'Replies from agents and owners'], ['collab', 'Activity in shared collections'], ['digest', 'Weekly digest of new homes']].map(([k, l]) => html`<div class="pref" key=${k}><${Switch} id=${'n-' + k} on=${prefs.notif[k]} onChange=${v => { setN(k, v); toast(l + (v ? ' on' : ' off')); }} label=${l} /></div>`)}
    </div><p class="tiny muted">Notifications appear in the bell menu. Email and push delivery aren’t part of this prototype.</p></section>
    <section id="pf-language"><h2>Language & search defaults</h2><div class="prefs">
      <div class="pref"><div><b>App language</b><small>Arabic and French interfaces are planned</small></div><select id="pref-ui" value="en" onChange=${() => { }}><option value="en">English</option><option disabled>العربية — coming soon</option><option disabled>Français — bientôt</option></select></div>
      <div class="pref"><div><b>Language for messages to advertisers</b><small>Used for the pre-written message when you contact someone</small></div><select id="pref-lang" value=${prefs.commLang} onChange=${e => { setPrefs({ ...prefs, commLang: e.target.value }); toast('Message language: ' + e.target.value); }}>${['English', 'French', 'Arabic'].map(l => html`<option key=${l}>${l}</option>`)}</select></div>
      <div class="pref"><div><b>Default search</b><small>What Explore and Search open with</small></div><${Seg} small label="Default search" value=${prefs.deal} onChange=${d => { setPrefs({ ...prefs, deal: d }); toast('Default set to ' + DEALS.find(x => x[0] === d)[1]); }} options=${DEALS.map(([v, l]) => [v, v === 'any' ? 'All' : l])} /></div>
      <div class="pref"><div><b>Home base</b><small>Distances are measured from here</small></div><select id="pref-origin" value=${prefs.origin} onChange=${e => { setPrefs({ ...prefs, origin: e.target.value }); toast('Distances now from ' + ORIGINS.find(o => o.id === e.target.value).label); }}>${ORIGINS.map(o => html`<option key=${o.id} value=${o.id}>${o.label}</option>`)}</select></div>
    </div></section>
    <section id="pf-privacy"><h2>Privacy</h2><div class="prefs">
      <div class="pref"><${Switch} id="pv-phone" on=${prefs.sharePhone} onChange=${v => setPrefs({ ...prefs, sharePhone: v })} label="Include my phone number when I contact advertisers" sub="Off: advertisers only see your email until you add a number yourself" /></div>
      <div class="pref"><${Switch} id="pv-name" on=${prefs.showName} onChange=${v => setPrefs({ ...prefs, showName: v })} label="Show my name on comments in shared collections" /></div>
      <div class="pref"><${Switch} id="pv-hist" on=${prefs.keepHistory} onChange=${v => { setPrefs({ ...prefs, keepHistory: v }); if (!v) clearRecent(); toast(v ? 'Viewing history on' : 'Viewing history off and cleared'); }} label="Keep a history of homes I view" sub="Used for “Recently viewed” and recommendations" /></div>
    </div></section>
    ${recent.length > 0 && html`<section><div class="sec-h"><div><h2>Recently viewed</h2></div><button type="button" class="link sm" onClick=${() => { clearRecent(); toast('History cleared'); }}>Clear history</button></div><div class="grid compact">${recent.slice(0, 4).map(id => byId(id)).filter(Boolean).map(p => html`<${PropertyCard} key=${p.id} p=${p} compact />`)}</div></section>`}
    <section><h2>Data on this device</h2><p class="muted">Your account, saved homes, collections, visits, messages and listings are stored only in this browser.</p><div class="p-actions"><button type="button" class="btn ghost sm" onClick=${() => setConfirm('reset')}><${Icon} n="refresh" s=${16} />Reset my activity</button><button type="button" class="btn ghost sm" onClick=${signOut}><${Icon} n="logout" s=${16} />Log out</button></div></section>
    ${edit && html`<${Modal} title="Edit details" onClose=${() => setEdit(false)}><form class="modal-b" onSubmit=${save} noValidate>
      <label class="field"><span>Full name</span><input id="p-name" value=${f.name} onInput=${e => setF({ ...f, name: e.target.value })} autocomplete="name" /></label>
      <label class="field"><span>Phone</span><input id="p-phone" type="tel" value=${f.phone} onInput=${e => setF({ ...f, phone: e.target.value })} placeholder="+961 70 123 456" autocomplete="tel" /></label>
      <label class="field"><span>City</span><select id="p-city" value=${f.city} onChange=${e => setF({ ...f, city: e.target.value })}><option value="">Prefer not to say</option>${[...new Set(PLACES.map(p => p.city))].map(c => html`<option key=${c}>${c}</option>`)}<option>Outside Lebanon</option></select></label>
      <label class="field"><span>Email</span><input value=${user.email} readOnly disabled /></label>
      ${err && html`<p class="err" role="alert">${err}</p>`}
      <div class="modal-f"><button type="button" class="btn ghost" onClick=${() => setEdit(false)}>Cancel</button><button type="submit" class="btn primary">Save</button></div></form><//>`}
    ${confirm === 'reset' && html`<${Confirm} title="Reset your activity?" body="Saved homes, collections, comparisons, saved searches, visits, messages and notifications will be reset to a fresh account. Your published listings are kept." ok="Reset" danger onOk=${resetDemo} onClose=${() => setConfirm(null)} />`}
  </main>`;
}

/* ---------- listing creation wizard ---------- */
const SELL_STEPS = ['Basics', 'Location', 'Details', 'Features', 'Photos & tour', 'Contact', 'Review'];
const FEATURE_OPTS = ['Balcony', 'Garden', 'Swimming pool', 'Sea view', '24/7 generator', 'Elevator', 'Air conditioning', 'Fibre internet', 'Storage room', 'Fireplace', 'Solar panels', 'Security system', 'Concierge', 'Gym', 'Street frontage', 'Road access'];
const blankListing = user => ({ title: '', desc: '', deal: 'buy', type: 'Apartment', price: '', currency: 'USD', region: '', district: '', city: '', hood: '', street: '', beds: 2, baths: 1, size: '', plot: '', floor: '', year: '', parking: 0, furnished: 'unfurnished', amenities: [], photos: [], genPhotos: false, tour: false, contact: { kind: 'owner', name: user.name, agency: '', phone: user.phone || '', email: user.email, whatsapp: '' } });
function toRuntime(d, base) { // wizard draft → listing record (same shape as sample data)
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
function stepErrors(d, step) {
  const E = {}; const n = v => Number(String(v).replace(/[^\d.]/g, ''));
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
function ListingWizard({ editId }) {
  const { user, myListings, saveListing, go, toast, udraft, setUdraft } = useApp();
  const existing = editId && myListings.find(l => l.id === editId);
  const [d, setD] = useState(() => existing ? existing.draft : (udraft || blankListing(user)));
  const [step, setStep] = useState(0), [errs, setErrs] = useState({}), [busy, setBusy] = useState(false), [published, setPublished] = useState(null);
  useEffect(() => { if (!existing && !published) setUdraft(d); }, [d]);
  useEffect(() => { window.scrollTo(0, 0); }, [step]);
  if (editId && !existing) return html`<${NotFound} />`;
  const set = patch => { setD(x => ({ ...x, ...patch })); setErrs({}); };
  const preview = { ...toRuntime(d, existing && existing.rt), id: 'preview', added: 0, confirmed: 0, expires: 90, status: 'available', verify: {}, history: [] };
  const q = quality(preview);
  const n = v => Number(String(v).replace(/[^\d.]/g, ''));
  const next = () => { const E = stepErrors(d, step); if (Object.keys(E).length) { setErrs(E); const el = document.querySelector('[aria-invalid="true"]'); el && el.focus(); return; } setStep(s => Math.min(SELL_STEPS.length - 1, s + 1)); };
  const jump = k => { for (let s = 0; s < k; s++) { const E = stepErrors(d, s); if (Object.keys(E).length) { setStep(s); setErrs(E); return; } } setStep(k); };
  const publish = asDraft => { for (let s = 0; s < 6; s++) { const E = stepErrors(d, s); if (Object.keys(E).length && !asDraft) { setStep(s); setErrs(E); toast('Complete the highlighted fields first'); return; } }
    setBusy(true); setTimeout(() => { const id = saveListing(d, existing && existing.id, asDraft); setBusy(false); if (!existing) setUdraft(null); if (asDraft) { toast('Draft saved'); go('my-listings'); } else setPublished(id); }, 700); };
  const addPhotos = async e => { const files = [...e.target.files].slice(0, 12 - d.photos.length); e.target.value = ''; const out = []; for (const f of files) { try { out.push(await resizeImage(f, 1280, .8)); } catch (x) { toast(f.name + ' isn’t a supported image'); } } if (out.length) set({ photos: [...d.photos, ...out], genPhotos: false }); };
  const err = k => errs[k] && html`<span class="ferr" role="alert">${errs[k]}</span>`;
  const inp = (k, label, props = {}) => html`<label class="field"><span>${label}</span><input id=${'w-' + k} value=${d[k]} onInput=${e => set({ [k]: e.target.value })} aria-invalid=${!!errs[k]} ...${props} />${err(k)}</label>`;
  const land = d.type === 'Land', comm = d.type === 'Commercial', tourable = ['Apartment', 'Penthouse', 'House', 'Villa'].includes(d.type);
  if (published) { const p = byId(published); return html`<main class="page band narrow"><div class="empty done-pub"><span class="ok-dot"><${Icon} n="check" /></span><h2>${existing ? 'Listing updated' : 'Your listing is live'}</h2><p class="muted">${p ? p.title : ''} is now visible in search, on the map and in comparisons on this device. Verification starts as “not checked” until Atrium’s team reviews it (simulated).</p><div class="modal-f" style=${{ justifyContent: 'center' }}><button type="button" class="btn ghost" onClick=${() => go('my-listings')}>Manage listings</button><button type="button" class="btn primary" onClick=${() => go('listing-' + published)}>View listing</button></div></div></main>`; }
  const S = [
    () => html`<div class="w-sec"><h2>The basics</h2>
      <div class="fgroup flat"><h3>Listing for</h3><${Seg} label="Sale or rent" value=${d.deal} onChange=${v => set({ deal: v })} options=${[['buy', 'Sale'], ['rent', 'Rent']]} /></div>
      <div class="fgroup flat"><h3>Property type</h3><div class="type-grid">${TYPES.map(t => html`<button type="button" key=${t} class=${cx('type-opt', d.type === t && 'on')} aria-pressed=${d.type === t} onClick=${() => set({ type: t, tour: tourable && d.tour })}><${Icon} n=${TYPE_ICON[t]} s=${22} /><span>${t}</span></button>`)}</div></div>
      ${inp('title', 'Title', { placeholder: 'e.g. Bright 3-bedroom apartment with balcony in Achrafieh', maxLength: 80 })}
      <label class="field"><span>Description</span><textarea id="w-desc" rows="6" value=${d.desc} onInput=${e => set({ desc: e.target.value })} aria-invalid=${!!errs.desc} placeholder="Layout, condition, light, building, neighbourhood, what’s included…"></textarea><small class=${cx('counter', d.desc.trim().length >= 160 && 'ok')}>${d.desc.trim().length} characters · 160+ recommended</small>${err('desc')}</label></div>`,
    () => html`<div class="w-sec"><h2>Location</h2><p class="muted">Buyers filter by region, district, city and neighbourhood, so all four are required.</p>
      <${LocationSelects} v=${d} set=${set} idp="w" required />
      ${['region', 'district', 'city', 'hood'].some(k => errs[k]) && html`<span class="ferr" role="alert">${errs.region || errs.district || errs.city || errs.hood}</span>`}
      ${inp('street', 'Street and building', { placeholder: 'e.g. Rue Abdel Wahab El Inglizi, Bldg 14' })}
      ${d.city && d.hood && html`<${MapView} items=${[{ ...preview, id: 'preview', lat: (PLACES.find(x => x.city === d.city && x.hood === d.hood) || PLACES[0]).lat, lng: (PLACES.find(x => x.city === d.city && x.hood === d.hood) || PLACES[0]).lng }]} focus=${{ id: 'preview', lat: (PLACES.find(x => x.city === d.city && x.hood === d.hood) || PLACES[0]).lat, lng: (PLACES.find(x => x.city === d.city && x.hood === d.hood) || PLACES[0]).lng }} height=${220} />`}</div>`,
    () => html`<div class="w-sec"><h2>Price and details</h2>
      <div class="price-in"><label class="field"><span>${d.deal === 'rent' ? 'Monthly rent' : 'Asking price'}</span><input id="w-price" inputMode="numeric" value=${d.price} onInput=${e => set({ price: e.target.value.replace(/[^\d,]/g, '') })} aria-invalid=${!!errs.price} placeholder=${d.deal === 'rent' ? '1,800' : '450,000'} />${err('price')}</label>
        <label class="field"><span>Currency</span><select id="w-cur" value=${d.currency} onChange=${e => set({ currency: e.target.value })}><option value="USD">USD ($)</option><option value="LBP">LBP</option></select></label></div>
      ${d.currency === 'LBP' && html`<p class="tiny muted">Most listings in Lebanon are priced in USD. LBP prices are compared using a fixed illustrative rate of ${LBP_RATE.toLocaleString()} LBP/$ in search filters.</p>`}
      <div class="two">${inp('size', land ? 'Plot size (m²)' : 'Living area (m²)', { inputMode: 'numeric' })}${!land && inp('plot', 'Plot / land area (m², optional)', { inputMode: 'numeric' })}</div>
      ${!land && html`<div class="two">${!comm && html`<label class="field"><span>Bedrooms</span><select id="w-beds" value=${d.beds} onChange=${e => set({ beds: +e.target.value })}>${[0, 1, 2, 3, 4, 5, 6, 7].map(v => html`<option key=${v} value=${v}>${v === 0 ? 'Studio' : v}</option>`)}</select></label>`}
        <label class="field"><span>Bathrooms</span><select id="w-baths" value=${d.baths} onChange=${e => set({ baths: +e.target.value })}>${[0, 1, 2, 3, 4, 5, 6].map(v => html`<option key=${v} value=${v}>${v}</option>`)}</select></label></div>
      <div class="two">${inp('floor', 'Floor (0 = ground)', { inputMode: 'numeric' })}${inp('year', 'Year built (optional)', { inputMode: 'numeric' })}</div>
      <div class="two"><label class="field"><span>Parking spaces</span><select id="w-park" value=${d.parking} onChange=${e => set({ parking: +e.target.value })}>${[0, 1, 2, 3, 4].map(v => html`<option key=${v} value=${v}>${v || 'None'}</option>`)}</select></label>
        <label class="field"><span>Furnishing</span><select id="w-furn" value=${d.furnished} onChange=${e => set({ furnished: e.target.value })}><option value="unfurnished">Unfurnished</option><option value="semi">Partly furnished</option><option value="furnished">Furnished</option></select></label></div>`}</div>`,
    () => html`<div class="w-sec"><h2>Features</h2><p class="muted">Pick everything that applies — buyers filter on these.</p><div class="chips">${FEATURE_OPTS.map(m => { const on = d.amenities.includes(m); return html`<button type="button" key=${m} class=${cx('chip', on && 'on')} aria-pressed=${on} onClick=${() => set({ amenities: on ? d.amenities.filter(x => x !== m) : [...d.amenities, m] })}>${on && html`<${Icon} n="check" s=${14} w=${2.2} />`}${m}</button>`; })}</div></div>`,
    () => html`<div class="w-sec"><h2>Photos & 3D walkthrough</h2>
      <label class="dropzone"><input type="file" accept="image/*" multiple onChange=${addPhotos} /><${Icon} n="upload" s=${28} /><b>Upload photos</b><span class="muted">JPG or PNG · up to 12 · resized in your browser</span></label>${err('photos')}
      ${d.photos.length > 0 && html`<ul class="w-photos">${d.photos.map((src, k) => html`<li key=${k}><img src=${src} alt=${'Photo ' + (k + 1)} />${k === 0 ? html`<span class="cover">Cover</span>` : html`<button type="button" class="mini" onClick=${() => set({ photos: [src, ...d.photos.filter((_, j) => j !== k)] })}>Make cover</button>`}<button type="button" class="icon-btn rm" aria-label=${'Remove photo ' + (k + 1)} onClick=${() => set({ photos: d.photos.filter((_, j) => j !== k) })}><${Icon} n="x" s=${16} /></button></li>`)}</ul>`}
      ${!d.photos.length && html`<label class="check gen"><input type="checkbox" checked=${d.genPhotos} onChange=${e => set({ genPhotos: e.target.checked })} /><span><b>Use generated sample images</b><small>For trying the prototype without real photos. They will be labelled as generated imagery.</small></span></label>`}
      <p class="tiny muted">${d.photos.length} photo${d.photos.length === 1 ? '' : 's'} · listings with 5+ photos get noticeably more enquiries.</p>
      <div class="tour-opt ${tourable ? '' : 'disabled'}"><${Switch} id="w-tour" on=${d.tour && tourable} onChange=${v => tourable && set({ tour: v })} label="Add a simulated 3D walkthrough" sub=${tourable ? `Generates a walkable 3D model from Atrium’s standard ${d.type === 'Villa' || d.type === 'House' ? 'villa' : 'apartment'} floor plan, styled with your listing. It will be clearly labelled as a simulated model, not a scan of your property.` : 'Available for apartments, penthouses, houses and villas.'} /></div></div>`,
    () => html`<div class="w-sec"><h2>Who should buyers contact?</h2>
      <${Seg} label="Advertiser type" value=${d.contact.kind} onChange=${v => setD({ ...d, contact: { ...d.contact, kind: v } })} options=${[['owner', 'I’m the owner'], ['agent', 'I’m an agent']]} />
      <p class="tiny muted">Listings always show whether they come from an owner or an agent.</p>
      <div class="two"><label class="field"><span>Contact name</span><input id="w-cname" value=${d.contact.name} onInput=${e => { setD({ ...d, contact: { ...d.contact, name: e.target.value } }); setErrs({}); }} aria-invalid=${!!errs.cname} />${err('cname')}</label>
        ${d.contact.kind === 'agent' && html`<label class="field"><span>Agency</span><input id="w-agency" value=${d.contact.agency} onInput=${e => { setD({ ...d, contact: { ...d.contact, agency: e.target.value } }); setErrs({}); }} aria-invalid=${!!errs.agency} />${err('agency')}</label>`}</div>
      <div class="two"><label class="field"><span>Phone</span><input id="w-cphone" type="tel" value=${d.contact.phone} onInput=${e => { setD({ ...d, contact: { ...d.contact, phone: e.target.value } }); setErrs({}); }} aria-invalid=${!!errs.cphone} placeholder="+961 70 123 456" />${err('cphone')}</label>
        <label class="field"><span>Email</span><input id="w-cemail" type="email" value=${d.contact.email} onInput=${e => { setD({ ...d, contact: { ...d.contact, email: e.target.value } }); setErrs({}); }} aria-invalid=${!!errs.cemail} />${err('cemail')}</label></div>
      <label class="field"><span>WhatsApp number (optional)</span><input id="w-wa" type="tel" value=${d.contact.whatsapp} onInput=${e => setD({ ...d, contact: { ...d.contact, whatsapp: e.target.value } })} placeholder="Same as phone if empty" /></label></div>`,
    () => html`<div class="w-sec"><h2>Review and publish</h2><p class="muted">This is how your listing will appear in search.</p>
      <div class="w-review"><div class="w-card"><${PropertyCard} p=${{ ...preview, photos: preview.photos, id: 'preview' }} compact /></div>
        <dl class="facts">${[['Type', `${d.type} for ${d.deal === 'rent' ? 'rent' : 'sale'}`], ['Price', preview.price ? priceText(preview) : '—'], ['Location', [d.hood, d.city, d.district, d.region].filter(Boolean).join(', ')], ['Address', d.street || '—'], !land && ['Rooms', comm ? plural(n(d.baths), 'bathroom') : `${d.beds} bed · ${d.baths} bath`], ['Size', (d.size || '—') + ' m²'], ['Features', d.amenities.length ? d.amenities.join(', ') : 'None selected'], ['Photos', d.photos.length ? plural(d.photos.length, 'photo') : d.genPhotos ? 'Generated sample images' : 'None'], ['3D walkthrough', preview.tour ? 'Simulated model' : 'No'], ['Contact', `${d.contact.name} (${d.contact.kind})`]].filter(Boolean).map(([k, v]) => html`<div key=${k}><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></div>
      <div class="callout"><${Icon} n="info" s=${18} /><span>By publishing you confirm the information is accurate and the property is available. You’ll be asked to reconfirm availability every 14 days; listings expire after 90 days unless renewed.</span></div></div>`,
  ];
  return html`<main class="page band wizard">
    <div class="sec-h page-h"><div><h1>${existing ? 'Edit listing' : 'List a property'}</h1><p class="muted">${existing ? existing.draft.title : 'Your progress is saved automatically on this device.'}</p></div>${!existing && (d.title || d.desc) && html`<button type="button" class="link sm" onClick=${() => { setD(blankListing(user)); setStep(0); setUdraft(null); toast('Started a new listing'); }}>Start over</button>`}</div>
    <ol class="steps" aria-label="Steps">${SELL_STEPS.map((s, k) => html`<li key=${s} class=${cx(k === step && 'on', k < step && 'done')}><button type="button" onClick=${() => jump(k)} aria-current=${k === step ? 'step' : null}><span>${k < step ? html`<${Icon} n="check" s=${14} w=${2.4} />` : k + 1}</span><em>${s}</em></button></li>`)}</ol>
    <div class="w-grid">
      <form class="w-main" onSubmit=${e => { e.preventDefault(); step < SELL_STEPS.length - 1 ? next() : publish(false); }} noValidate>${S[step]()}
        <div class="w-nav"><button type="button" class="btn ghost" onClick=${() => step ? setStep(step - 1) : go('my-listings')}>${step ? 'Back' : 'Cancel'}</button><span class="grow"></span>
          ${!existing && html`<button type="button" class="btn ghost hide-sm" onClick=${() => publish(true)} disabled=${busy || d.title.trim().length < 3}>Save draft</button>`}
          ${step < SELL_STEPS.length - 1 ? html`<button type="submit" class="btn primary">Continue<${Icon} n="arrowR" s=${18} /></button>` : html`<button type="submit" class="btn primary" disabled=${busy}>${busy ? html`<span class="spin"></span>` : existing ? 'Save changes' : 'Publish listing'}</button>`}</div></form>
      <aside class="w-side"><div class="panel q-panel"><div class="q-top"><${QualityRing} score=${q.score} size=${72} /><div><b>Listing quality: ${q.grade}</b><small class="muted">Higher scores rank better and get more enquiries</small></div></div>
        <ul class="q-list">${q.checks.map(c => html`<li key=${c.k} class=${c.ok ? 'ok' : ''}><${Icon} n=${c.ok ? 'circleCheck' : 'info'} s=${16} /><span><b>${c.label}</b>${!c.ok && html`<small>${c.tip}</small>`}</span></li>`)}</ul></div></aside>
    </div>
  </main>`;
}

/* ---------- my listings ---------- */
function MyListings() {
  const { myListings, updateListing, deleteListing, go, toast } = useApp(); const [ask, setAsk] = useState(null);
  const items = myListings.map(l => ({ l, p: byId(l.id) })).filter(x => x.p);
  return html`<main class="page band">
    <div class="sec-h page-h"><div><h1>My listings</h1><p class="muted">Keep listings fresh: confirm availability every 14 days and renew before they expire</p></div><button type="button" class="btn primary" onClick=${() => go('sell')}><${Icon} n="plus" s=${18} />New listing</button></div>
    ${!items.length ? html`<div class="empty"><${Icon} n="building" s=${36} /><h3>You haven’t listed a property yet</h3><p class="muted">Create a listing in a few steps. It appears in search, on the map and in comparisons right away.</p><button type="button" class="btn primary" onClick=${() => go('sell')}>List a property</button></div>`
    : html`<ul class="my-list">${items.map(({ l, p }) => { const q = quality(p), fr = freshness(p), draft = p.status === 'draft'; return html`<li key=${l.id} class="my-item">
      <button type="button" class="my-img" onClick=${() => go('listing-' + p.id)} disabled=${draft}><img src=${photoOf(p, 0)} alt="" /></button>
      <div class="my-body"><div class="my-top"><div><b>${p.title || 'Untitled draft'}</b><small class="muted">${p.price ? priceText(p) : 'No price'} · ${[p.hood, p.city].filter(Boolean).join(', ') || 'No location'}</small></div><${QualityRing} score=${q.score} size=${46} /></div>
        <div class="my-meta"><${StatusPill} p=${p} />${!draft && html`<${Fresh} p=${p} long />`}${!draft && html`<span class=${cx('tiny', p.expires <= 14 ? 'warn-t' : 'muted')}>Expires in ${plural(p.expires, 'day')}</span>`}${p.tour && html`<span class="tiny muted">· 3D walkthrough</span>`}</div>
        <div class="my-act">${draft ? html`<button type="button" class="btn primary sm" onClick=${() => go('sell-' + l.id)}>Finish & publish</button>` : html`
          <label class="sort"><span class="sr">Status</span><select value=${p.status} onChange=${e => updateListing(l.id, { status: e.target.value })}>${['available', 'under-offer', p.deal === 'rent' ? 'rented' : 'sold'].map(s => html`<option key=${s} value=${s}>${STATUS[s].label}</option>`)}</select></label>
          <button type="button" class="btn ghost sm" onClick=${() => { updateListing(l.id, { confirm: true }); toast('Availability confirmed'); }} disabled=${p.confirmed === 0}><${Icon} n="circleCheck" s=${16} />${p.confirmed === 0 ? 'Confirmed today' : 'Confirm available'}</button>
          <button type="button" class="btn ghost sm" onClick=${() => { updateListing(l.id, { renew: true }); toast('Renewed for 90 days'); }} disabled=${p.expires >= 89}><${Icon} n="refresh" s=${16} />Renew</button>`}
          <button type="button" class="btn ghost sm" onClick=${() => go('sell-' + l.id)}><${Icon} n="edit" s=${16} />Edit</button>
          <button type="button" class="icon-btn" aria-label=${'Delete ' + (p.title || 'draft')} onClick=${() => setAsk(l)}><${Icon} n="trash" s=${16} /></button></div>
        ${q.score < 70 && !draft && html`<p class="tiny warn-t"><${Icon} n="info" s=${13} /> Improve: ${q.checks.filter(c => !c.ok).map(c => c.label.toLowerCase()).join(', ')}.</p>`}
      </div></li>`; })}</ul>`}
    ${ask && html`<${Confirm} title="Delete this listing?" body=${`“${byId(ask.id).title || 'Untitled draft'}” will be removed from Atrium on this device. This can’t be undone.`} ok="Delete listing" danger onOk=${() => { deleteListing(ask.id); toast('Listing deleted'); }} onClose=${() => setAsk(null)} />`}
  </main>`;
}

/* ---------- advertiser profile (agency agent or private owner) ---------- */
function AgentPage({ id }) {
  const { go, filters } = useApp(); const a = personById(id); const origin = originOf(filters);
  const [modal, setModal] = useState(null);
  if (!a) return html`<${NotFound} />`;
  const all = PROPS.filter(p => (p.advertiser || p.agent) === id).map(p => ({ ...p, dist: haversine(origin, p) }));
  const active = all.filter(p => p.status === 'available' || p.status === 'under-offer'), closed = all.filter(p => p.status === 'sold' || p.status === 'rented');
  const first = active[0] || all[0];
  return html`<main class="page band agent-page">
    <button type="button" class="btn ghost sm" onClick=${() => history.back()}><${Icon} n="arrowL" s=${18} />Back</button>
    <section class="ap-head"><${Avatar} name=${a.name} tone=${a.tone} size=${96} /><div class="ap-id"><h1>${a.name}</h1><p class="muted">${a.kind === 'owner' ? 'Private owner' : a.agency} · on Atrium since ${a.joined}</p>
      <div class="ap-badges"><span class=${cx('idv', a.verified && 'on')}><${Icon} n=${a.verified ? 'userCheck' : 'user'} s=${15} />${a.verified ? 'Identity verified' : 'Not verified yet'}</span>${a.kind === 'agent' && a.verified && html`<span class="idv on"><${Icon} n="shieldCheck" s=${15} />Verified business</span>`}<span class="muted tiny">Speaks ${a.langs.join(', ')}</span></div>
      ${first && html`<div class="p-actions"><button type="button" class="btn primary sm" onClick=${() => setModal('contact')}><${Icon} n="chat" s=${16} />Message</button><button type="button" class="btn wa-btn sm" onClick=${() => setModal('wa')}><${Icon} n="whatsapp" s=${16} />WhatsApp</button><span class="tiny muted">${a.phone}</span></div>`}</div>
      <dl class="metrics ap-metrics"><div><dt>Response rate</dt><dd>${a.respRate != null ? a.respRate + '%' : '—'}</dd></div><div><dt>Replies within</dt><dd>${a.respHrs == null ? '—' : a.respHrs < 1 ? '1 h' : Math.round(a.respHrs) + ' h'}</dd></div><div><dt>Active listings</dt><dd>${active.length}</dd></div><div><dt>${a.kind === 'agent' ? 'Deals closed' : 'Closed on Atrium'}</dt><dd>${a.deals || closed.length}</dd></div></dl></section>
    <${SimNote}>Advertiser metrics are simulated for this prototype.<//>
    <section><h2>Active listings · ${active.length}</h2>${active.length ? html`<div class="grid">${active.map(p => html`<${PropertyCard} key=${p.id} p=${p} dist=${p.dist} />`)}</div>` : html`<p class="muted">No active listings.</p>`}</section>
    ${closed.length > 0 && html`<section><h2>Recently closed · ${closed.length}</h2><div class="grid">${closed.map(p => html`<${PropertyCard} key=${p.id} p=${p} />`)}</div></section>`}
    ${modal === 'contact' && first && html`<${ContactModal} p=${first} onClose=${() => setModal(null)} preset=${`Hi ${a.name.split(' ')[0]}, I found your profile on Atrium. I’m looking for a property — could we talk?`} />`}
    ${modal === 'wa' && first && html`<${WhatsAppModal} p=${first} onClose=${() => setModal(null)} />`}
  </main>`;
}
