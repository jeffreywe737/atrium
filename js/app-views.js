/* Atrium — views: listing details & transparency, contact / WhatsApp / visits / report, 3D tour UI,
   messages and the trust explainer. */

/* ---------- gallery + lightbox ---------- */
function Gallery({ images, pending, onOpen, generated, illustrative }) {
  const ref = useRef(); const [i, setI] = useState(0);
  const total = images.length + pending;
  const to = k => { const el = ref.current; if (!el) return; const n = Math.max(0, Math.min(total - 1, k)); el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' }); };
  return html`<div class="gallery">
    <div class="g-main">
      <div class="g-track" ref=${ref} tabIndex="0" aria-label="Photo gallery, use arrow keys" onScroll=${e => setI(Math.round(e.target.scrollLeft / e.target.clientWidth))} onKeyDown=${e => { if (e.key === 'ArrowRight') to(i + 1); if (e.key === 'ArrowLeft') to(i - 1); if (e.key === 'Enter') onOpen(Math.min(i, images.length - 1)); }}>
        ${images.map((im, k) => html`<figure class="g-slide" key=${k} onClick=${() => onOpen(k)}><${Img} src=${im.src} alt=${im.label} eager=${k < 2} /><figcaption>${im.label}</figcaption></figure>`)}
        ${Array.from({ length: pending }, (_, k) => html`<figure class="g-slide" key=${'p' + k}><div class="shimmer"><span>Rendering interior…</span></div></figure>`)}
      </div>
      <button type="button" class="g-arrow l" aria-label="Previous photo" onClick=${() => to(i - 1)} disabled=${i === 0}><${Icon} n="chevL" /></button>
      <button type="button" class="g-arrow r" aria-label="Next photo" onClick=${() => to(i + 1)} disabled=${i >= total - 1}><${Icon} n="chevR" /></button>
      <span class="g-count">${i + 1} / ${total}</span>
      ${generated && html`<span class="g-gen" title="Sample listings use computer-generated imagery">Generated imagery</span>`}${illustrative && html`<span class="g-gen" title="Free-licence photos from Unsplash used to illustrate this sample listing">Illustrative photos · not this property</span>`}
      <button type="button" class="g-expand" onClick=${() => onOpen(Math.min(i, images.length - 1))}><${Icon} n="fs" s=${16} />Full screen</button>
    </div>
    <div class="g-thumbs">${images.map((im, k) => html`<button type="button" key=${k} class=${k === i ? 'on' : ''} aria-label=${'Show ' + im.label} onClick=${() => to(k)}><${Img} src=${im.thumb || im.src} alt="" /></button>`)}${Array.from({ length: pending }, (_, k) => html`<span class="shimmer t" key=${'t' + k}></span>`)}</div>
  </div>`;
}
function Lightbox({ images, start, onClose }) {
  const ref = useRef(); const [i, setI] = useState(start);
  const to = k => { const el = ref.current; if (!el) return; const n = Math.max(0, Math.min(images.length - 1, k)); el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' }); };
  const iRef = useRef(i); iRef.current = i;
  useEffect(() => { const el = ref.current; el.scrollTo({ left: start * el.clientWidth }); el.focus(); document.body.classList.add('modal-open');
    const k = e => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') to(iRef.current + 1); if (e.key === 'ArrowLeft') to(iRef.current - 1); }; window.addEventListener('keydown', k); return () => { window.removeEventListener('keydown', k); document.body.classList.remove('modal-open'); }; }, []);
  return html`<div class="lightbox" role="dialog" aria-modal="true" aria-label="Photos">
    <header><span>${images[i] && images[i].label} · ${i + 1} / ${images.length}</span><button type="button" class="icon-btn" aria-label="Close photos" onClick=${onClose}><${Icon} n="x" /></button></header>
    <div class="lb-track" ref=${ref} tabIndex="0" onScroll=${e => setI(Math.round(e.target.scrollLeft / e.target.clientWidth))}>${images.map((im, k) => html`<div class="lb-slide" key=${k}><img src=${im.src} alt=${im.label} /></div>`)}</div>
    <div class="lb-thumbs">${images.map((im, k) => html`<button type="button" key=${k} class=${k === i ? 'on' : ''} aria-label=${'Show ' + im.label} onClick=${() => to(k)}><img src=${im.thumb || im.src} alt="" /></button>`)}</div>
    <button type="button" class="g-arrow l" aria-label="Previous photo" onClick=${() => to(i - 1)} disabled=${i === 0}><${Icon} n="chevL" /></button><button type="button" class="g-arrow r" aria-label="Next photo" onClick=${() => to(i + 1)} disabled=${i >= images.length - 1}><${Icon} n="chevR" /></button>
  </div>`;
}

/* ---------- contact, WhatsApp, visits, report, share ---------- */
const respText = a => a.respHrs == null ? 'New advertiser' : a.respHrs < 1 ? 'Usually replies within an hour' : `Usually replies within ${Math.round(a.respHrs)} hours`;
function ContactModal({ p, onClose, preset }) {
  const { user, prefs, sendMessage, go, LANG_MSG } = useApp(); const a = personOf(p); const tmpl = LANG_MSG && LANG_MSG[prefs.commLang];
  const [f, setF] = useState({ name: user.name, email: user.email, phone: prefs.sharePhone ? (user.phone || '') : '', text: preset || (tmpl ? tmpl(a.name.split(' ')[0], p) : `Hi ${a.name.split(' ')[0]}, I’m interested in ${p.title} (ATR-${p.id.replace(/\D/g, '').padStart(4, '0')}). Is it still available, and could you share more details?`), via: 'message' });
  const [err, setErr] = useState({}), [done, setDone] = useState(false);
  const set = k => e => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: '' }); };
  const send = e => {
    e.preventDefault(); const E = {};
    if (!f.name.trim()) E.name = 'Enter your name.'; if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) E.email = 'Check this email address.';
    if (!f.email && !f.phone) E.email = 'Add an email or a phone number so they can reply.'; if (f.via === 'call' && !f.phone) E.phone = 'Add a phone number for a call back.';
    if (f.text.trim().length < 10) E.text = 'Write a short message (10+ characters).';
    if (Object.keys(E).length) return setErr(E);
    sendMessage(a.id, p.id, f.text.trim() + (f.via === 'call' ? `\n\nPlease call me back on ${f.phone}.` : ''), 'atrium'); setDone(true);
  };
  const e = k => err[k] && html`<span class="ferr" role="alert">${err[k]}</span>`;
  return html`<${Modal} title=${done ? 'Message sent' : 'Contact ' + (a.kind === 'owner' ? 'the owner' : 'the agent')} onClose=${onClose}>
    ${done ? html`<div class="modal-b center"><span class="ok-dot"><${Icon} n="check" /></span><p>Your message is in your conversation with <b>${a.name}</b>. ${respText(a)} (simulated — replies in this prototype arrive within seconds).</p><div class="modal-f"><button type="button" class="btn ghost" onClick=${onClose}>Keep browsing</button><button type="button" class="btn primary" onClick=${() => { onClose(); go('messages'); }}>Open messages</button></div></div>` : html`
    <form class="modal-b" onSubmit=${send} noValidate>
      <div class="agent-mini"><${Avatar} name=${a.name} tone=${a.tone} /><div><b>${a.name}</b><small>${a.kind === 'owner' ? 'Private owner' : a.agency} · ${respText(a)}</small></div></div>
      <div class="two"><label class="field sm"><span>Your name</span><input id="c-name" value=${f.name} onInput=${set('name')} autocomplete="name" />${e('name')}</label><label class="field sm"><span>Email</span><input id="c-email" type="email" value=${f.email} onInput=${set('email')} autocomplete="email" />${e('email')}</label></div>
      <label class="field sm"><span>Phone (optional)</span><input id="c-phone" type="tel" value=${f.phone} onInput=${set('phone')} placeholder="+961 …" autocomplete="tel" />${e('phone')}</label>
      <${Seg} small label="How should they reply?" value=${f.via} onChange=${v => setF({ ...f, via: v })} options=${[['message', 'Reply by message'], ['call', 'Call me back']]} />
      <label class="field"><span>Message</span><textarea id="c-msg" rows="5" value=${f.text} onInput=${set('text')}></textarea>${e('text')}</label>
      <div class="modal-f"><button type="button" class="btn ghost" onClick=${onClose}>Cancel</button><button type="submit" class="btn primary"><${Icon} n="send" s=${16} />Send message</button></div>
    </form>`}
  <//>`;
}
function WhatsAppModal({ p, onClose }) {
  const { sendMessage, go } = useApp(); const a = personOf(p);
  const [text, setText] = useState(`Hello ${a.name.split(' ')[0]}, I found ${p.title} on Atrium (ATR-${p.id.replace(/\D/g, '').padStart(4, '0')}). Is it still available?`); const [done, setDone] = useState(false);
  return html`<${Modal} title=${done ? 'Sent (simulated)' : 'WhatsApp ' + a.name.split(' ')[0]} onClose=${onClose}>
    <div class="modal-b">
      <div class="wa"><div class="wa-h"><${Avatar} name=${a.name} tone=${a.tone} size=${36} /><div><b>${a.name}</b><small>${a.whatsapp || a.phone}</small></div><${Icon} n="whatsapp" s=${22} /></div>
        <div class="wa-body">${done ? html`<div class="wa-msg me">${text}<small>✓✓</small></div>` : html`<div class="wa-sys">Messages to this number would open in WhatsApp</div>`}</div>
        ${!done && html`<div class="wa-compose"><textarea id="wa-text" rows="3" value=${text} onInput=${e => setText(e.target.value)} aria-label="WhatsApp message"></textarea></div>`}</div>
      <p class="tiny muted"><${Icon} n="info" s=${13} /> Simulation: nothing is sent to WhatsApp. The message is added to your Atrium conversation so you can follow it up.</p>
      <div class="modal-f">${done ? html`<button type="button" class="btn ghost" onClick=${onClose}>Close</button><button type="button" class="btn primary" onClick=${() => { onClose(); go('messages'); }}>Open conversation</button>`
        : html`<button type="button" class="btn ghost" onClick=${onClose}>Cancel</button><button type="button" class="btn wa-btn" disabled=${!text.trim()} onClick=${() => { sendMessage(a.id, p.id, text.trim(), 'whatsapp'); setDone(true); }}><${Icon} n="whatsapp" s=${18} />Send on WhatsApp</button>`}</div>
    </div><//>`;
}
const SLOTS = ['09:30', '11:00', '12:30', '14:00', '15:30', '17:00', '18:30'];
function ScheduleModal({ p, onClose }) {
  const { addVisit, visits, user, prefs, go } = useApp(); const a = personOf(p);
  const days = useMemo(() => Array.from({ length: 14 }, (_, k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k + 1); return d; }).filter(d => d.getDay() !== 0), []);
  const [step, setStep] = useState(1), [day, setDay] = useState(0), [time, setTime] = useState(''), [mode, setMode] = useState('person'), [done, setDone] = useState(null);
  const [c, setC] = useState({ name: user.name, phone: user.phone || '', note: '' }), [err, setErr] = useState('');
  const mine = visits.filter(v => v.prop === p.id && v.status !== 'cancelled');
  const booked = s => mine.some(v => new Date(v.date).toDateString() === days[day].toDateString() && v.time === s);
  const taken = s => (SLOTS.indexOf(s) * 3 + day * 2 + p.seed) % 7 === 0;
  const dayStr = d => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const confirm = e => { e.preventDefault(); if (!c.name.trim()) return setErr('Enter your name.'); if (!/^[+\d][\d\s-]{6,}$/.test(c.phone.trim())) return setErr('Enter a phone number so the advertiser can confirm, e.g. +961 70 123 456.');
    const v = { id: uid('v'), prop: p.id, date: days[day].toISOString(), time, mode, agent: a.id, name: c.name.trim(), phone: c.phone.trim(), note: c.note.trim(), status: 'requested', created: Date.now() }; addVisit(v); setDone(v); };
  return html`<${Modal} title=${done ? 'Visit requested' : 'Schedule a visit'} onClose=${onClose} sub=${done ? null : `Step ${step} of 2 · ${p.title}`}>
    ${done ? html`<div class="modal-b center"><span class="ok-dot"><${Icon} n="calendar" /></span><h3>${dayStr(new Date(done.date))} at ${done.time}</h3><p class="muted">${done.mode === 'video' ? 'Live video viewing' : 'In-person viewing'} with ${a.name}. Status: <b>awaiting confirmation</b>. You’ll get a notification when ${a.name.split(' ')[0]} confirms (simulated).</p><div class="modal-f"><button type="button" class="btn ghost" onClick=${onClose}>Done</button><button type="button" class="btn primary" onClick=${() => { onClose(); go('appointments'); }}>View my visits</button></div></div>`
    : step === 1 ? html`<div class="modal-b">
      ${mine.length > 0 && html`<div class="callout"><${Icon} n="calendar" s=${18} /><span>You already have ${plural(mine.length, 'visit')} for this property: ${mine.map(v => new Date(v.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' ' + v.time).join(', ')}.</span></div>`}
      <${Seg} label="Visit type" value=${mode} onChange=${setMode} options=${[['person', html`<${Icon} n="walk" s=${16} /> In person`], ['video', html`<${Icon} n="video" s=${16} /> Video call`]]} />
      <h3 class="sub">Choose a day</h3>
      <div class="days" role="radiogroup" aria-label="Day">${days.map((d, k) => html`<button type="button" key=${k} role="radio" aria-checked=${day === k} class=${cx('day', day === k && 'on')} onClick=${() => { setDay(k); setTime(''); }}><small>${d.toLocaleDateString('en-GB', { weekday: 'short' })}</small><b>${d.getDate()}</b><small>${d.toLocaleDateString('en-GB', { month: 'short' })}</small></button>`)}</div>
      <h3 class="sub">Choose a time</h3>
      <div class="slots" role="radiogroup" aria-label="Time">${SLOTS.map(s => html`<button type="button" key=${s} role="radio" aria-checked=${time === s} disabled=${taken(s) || booked(s)} class=${cx('slot', time === s && 'on')} onClick=${() => setTime(s)} title=${booked(s) ? 'You already booked this slot' : taken(s) ? 'Already booked' : ''}>${s}</button>`)}</div>
      <p class="tiny muted">Crossed-out times are already booked (simulated availability).</p>
      <div class="modal-f"><button type="button" class="btn ghost" onClick=${onClose}>Cancel</button><button type="button" class="btn primary" disabled=${!time} onClick=${() => setStep(2)}>${time ? `Continue · ${days[day].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${time}` : 'Pick a time'}</button></div>
    </div>` : html`<form class="modal-b" onSubmit=${confirm} noValidate>
      <div class="visit-sum"><${Icon} n="calendar" /><div><b>${dayStr(days[day])} · ${time}</b><small>${mode === 'video' ? 'Video call' : 'In person'} with ${a.name}</small></div><button type="button" class="link sm" onClick=${() => setStep(1)}>Change</button></div>
      <div class="two"><label class="field sm"><span>Your name</span><input id="v-name" value=${c.name} onInput=${e => { setC({ ...c, name: e.target.value }); setErr(''); }} autocomplete="name" /></label><label class="field sm"><span>Phone</span><input id="v-phone" type="tel" value=${c.phone} onInput=${e => { setC({ ...c, phone: e.target.value }); setErr(''); }} placeholder="+961 70 123 456" autocomplete="tel" /></label></div>
      <label class="field sm"><span>Note for ${a.name.split(' ')[0]} (optional)</span><textarea id="v-note" rows="2" value=${c.note} onInput=${e => setC({ ...c, note: e.target.value })} placeholder="e.g. I’ll come with my partner; we’d like to see the parking."></textarea></label>
      ${err && html`<p class="err" role="alert">${err}</p>`}
      <div class="modal-f"><button type="button" class="btn ghost" onClick=${() => setStep(1)}>Back</button><button type="submit" class="btn primary">Request visit</button></div>
    </form>`}
  <//>`;
}
const REPORT_REASONS = [['unavailable', 'No longer available'], ['price', 'Price is wrong'], ['misleading', 'Misleading photos or description'], ['duplicate', 'Duplicate of another listing'], ['scam', 'Suspected scam or fraud'], ['other', 'Something else']];
function ReportModal({ p, onClose }) {
  const { reports, reportListing } = useApp(); const prev = reports.find(r => r.prop === p.id);
  const [reason, setReason] = useState(''), [note, setNote] = useState(''), [done, setDone] = useState(!!prev);
  return html`<${Modal} title=${done ? 'Report received' : 'Report this listing'} onClose=${onClose}>
    ${done ? html`<div class="modal-b center"><span class="ok-dot"><${Icon} n="flag" /></span><p>Thanks. You reported this listing as <b>${(REPORT_REASONS.find(r => r[0] === (prev || {}).reason || r[0] === reason) || [, 'an issue'])[1].toLowerCase()}</b>${prev ? ' on ' + new Date(prev.t).toLocaleDateString('en-GB') : ''}. Reports are reviewed within 48 hours and advertisers must reconfirm or correct the listing (simulated).</p><div class="modal-f"><button type="button" class="btn primary" onClick=${onClose}>Done</button></div></div>` : html`
    <form class="modal-b" onSubmit=${e => { e.preventDefault(); if (!reason) return; reportListing(p.id, reason, note.trim()); setDone(true); }}>
      <fieldset class="radios"><legend class="sr">Reason</legend>${REPORT_REASONS.map(([k, l]) => html`<label key=${k} class=${cx('radio', reason === k && 'on')}><input type="radio" name="reason" value=${k} checked=${reason === k} onChange=${() => setReason(k)} /><span>${l}</span></label>`)}</fieldset>
      <label class="field sm"><span>Details (optional)</span><textarea id="r-note" rows="3" value=${note} onInput=${e => setNote(e.target.value)} placeholder="What did you notice?"></textarea></label>
      <div class="modal-f"><button type="button" class="btn ghost" onClick=${onClose}>Cancel</button><button type="submit" class="btn primary" disabled=${!reason}>Send report</button></div>
    </form>`}<//>`;
}
function ShareModal({ p, onClose }) {
  const { toast, openCollect } = useApp(); const url = location.href.split('#')[0] + '#listing-' + p.id; const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); toast('Link copied'); } catch (e) { const el = document.getElementById('share-url'); el && el.select(); } };
  return html`<${Modal} title="Share this listing" onClose=${onClose}><div class="modal-b">
    <div class="share-prev"><img src=${photoOf(p, 0)} alt="" /><div><b>${p.title}</b><small>${priceText(p)} · ${p.hood}, ${p.city}</small></div></div>
    <div class="inline"><input id="share-url" class="copybox" readOnly value=${url} onFocus=${e => e.target.select()} aria-label="Listing link" /><button type="button" class="btn primary sm" onClick=${copy}><${Icon} n=${copied ? 'check' : 'copy'} s=${16} />${copied ? 'Copied' : 'Copy'}</button></div>
    <div class="share-opts">${navigator.share && html`<button type="button" class="btn ghost sm" onClick=${() => navigator.share({ title: p.title, url }).catch(() => { })}><${Icon} n="share" s=${16} />Share via device</button>`}<button type="button" class="btn ghost sm" onClick=${() => { onClose(); openCollect(p.id); }}><${Icon} n="folderPlus" s=${16} />Add to a shared collection</button></div>
  </div><//>`;
}


/* ---------- agent-grade listing sections (Lebanon) ---------- */
function LebanonFacts({ p }) {
  const rows = [
    p.deal === 'buy' ? ['Payment terms', p.payment || 'Ask the advertiser'] : ['Rent terms', p.rentTerms ? `${p.rentTerms.advance} months in advance + ${p.rentTerms.deposit} month deposit · minimum ${p.rentTerms.minLease} months` : 'Ask the advertiser'],
    ['Price', p.negotiable ? 'Negotiable' : 'Fixed'],
    ['Completion', p.completion === 'under-construction' ? `Under construction · delivery ${p.delivery}` : 'Ready to move in'],
    ['Title deed', p.titleDeed],
    p.type !== 'Land' && ['Electricity', `EDL ~${p.edlHours} h/day${p.genAmps ? ` + 24/7 generator (${p.genAmps} A, ~$${p.genCost}/month)` : ' · no generator subscription'}`],
    p.water && ['Water', p.water], p.heating && ['Heating & cooling', p.heating],
    p.buildingFees > 0 && ['Building fees', `~$${p.buildingFees}/month (concierge, elevator, common areas)`],
    p.floors && p.type !== 'Villa' && p.type !== 'House' && ['Building', `${p.floors} floors${p.aptPerFloor ? ` · ${p.aptPerFloor} apartment${p.aptPerFloor > 1 ? 's' : ''} per floor` : ''}`],
    ['View', p.view], ['Orientation', p.orientation],
  ].filter(Boolean);
  return html`<section><h2>Key facts for Lebanon</h2><dl class="facts lb-facts">${rows.map(([k, v]) => html`<div key=${k}><dt>${k}</dt><dd>${v}</dd></div>`)}</dl><p class="tiny muted">As declared by the advertiser. Electricity hours and generator costs are typical estimates for the area. Sample data.</p></section>`;
}
function CostCalculator({ p }) {
  const a = personOf(p); const P = usd(p);
  const [law, setLaw] = useState(1.5), [agency, setAgency] = useState(a && a.kind === 'agent' ? 2 : 0), [adv, setAdv] = useState(p.rentTerms ? p.rentTerms.advance : 3), [fee, setFee] = useState(a && a.kind === 'agent' ? 50 : 0);
  if (p.deal === 'rent') {
    const total = p.price * adv + p.price * (p.rentTerms ? p.rentTerms.deposit : 1) + p.price * fee / 100;
    return html`<section><h2>Move-in cost</h2><div class="calc"><div class="calc-out"><small>Due before moving in</small><b>${fmtUSD(total)}</b><small class="muted">then ${fmtUSD(p.price + (p.buildingFees || 0) + (p.genCost || 0))}/month incl. building fees & generator</small></div>
      <div class="calc-rows"><div><span>Rent paid in advance</span><select value=${adv} onChange=${e => setAdv(+e.target.value)} aria-label="Months in advance">${[1, 3, 6, 12].map(m => html`<option key=${m} value=${m}>${m} month${m > 1 ? 's' : ''}</option>`)}</select><b>${fmtUSD(p.price * adv)}</b></div>
        <div><span>Security deposit</span><span></span><b>${fmtUSD(p.price * (p.rentTerms ? p.rentTerms.deposit : 1))}</b></div>
        <div><span>Agency fee</span><select value=${fee} onChange=${e => setFee(+e.target.value)} aria-label="Agency fee">${[0, 50, 100].map(v => html`<option key=${v} value=${v}>${v ? v + '% of a month' : 'None'}</option>`)}</select><b>${fmtUSD(p.price * fee / 100)}</b></div></div></div>
      <p class="tiny muted">Illustrative. Terms are agreed with the landlord; some landlords ask for a Lebanese guarantor.</p></section>`;
  }
  const items = [['Registration (transfer) fee', 5, null], ['Stamp duty', .3, null], ['Bar association fee', .1, null], ['Lawyer & notary', law, setLaw, [1, 1.5, 2, 3]], ['Agency commission', agency, setAgency, [0, 1, 2, 3]]];
  const extra = items.reduce((s, [, r]) => s + P * r / 100, 0);
  return html`<section><h2>Total buying cost</h2><div class="calc"><div class="calc-out"><small>Price + purchase costs</small><b>${fmtUSD(P + extra)}</b><small class="muted">${fmtUSD(extra)} in fees and taxes on top of ${fmtUSD(P)}</small>${(p.buildingFees || p.genCost) ? html`<small class="muted">Running costs ~${fmtUSD((p.buildingFees || 0) + (p.genCost || 0))}/month (building fees + generator)</small>` : null}</div>
    <div class="calc-rows">${items.map(([l, r, set, opts]) => html`<div key=${l}><span>${l}</span>${set ? html`<select value=${r} onChange=${e => set(+e.target.value)} aria-label=${l}>${opts.map(v => html`<option key=${v} value=${v}>${v}%</option>`)}</select>` : html`<span class="muted">${r}%</span>`}<b>${fmtUSD(P * r / 100)}</b></div>`)}</div></div>
    <p class="tiny muted">Indicative rates paid by the buyer in Lebanon; confirm with your lawyer. Most purchases today are paid in cash or by bank transfer, as housing loans are limited. Not legal or financial advice.</p></section>`;
}
function PriceTrend({ p }) {
  const { TREND } = window.ATRIUM_DATA; const series = TREND[p.district]; const [yrs, setYrs] = useState(5);
  if (!series || p.type === 'Land' || p.deal !== 'buy' || !p.size) return null;
  const pts = series.slice(-(yrs * 4 + 1)), mine = usd(p) / p.size, lo = Math.min(...pts, mine) * .92, hi = Math.max(...pts, mine) * 1.05;
  const W = 600, H = 180, x = i => 8 + i / (pts.length - 1) * (W - 16), y = v => H - 22 - (v - lo) / (hi - lo) * (H - 40);
  const chg = Math.round((pts[pts.length - 1] / pts[0] - 1) * 100), yNow = new Date().getFullYear();
  return html`<section><div class="sec-h"><div><h2>Price trend in ${p.district}</h2><p class="muted">Average asking price per m² for apartments and houses · ${chg >= 0 ? '+' : ''}${chg}% over ${yrs} year${yrs > 1 ? 's' : ''}</p></div><${Seg} small label="Period" value=${yrs} onChange=${setYrs} options=${[[1, '1Y'], [2, '2Y'], [5, '5Y']]} /></div>
    <div class="trend"><svg viewBox=${`0 0 ${W} ${H}`} role="img" aria-label=${`Price trend chart for ${p.district}`}>
      <defs><linearGradient id="tg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--brand)" stop-opacity=".22" /><stop offset="1" stop-color="var(--brand)" stop-opacity="0" /></linearGradient></defs>
      <path d=${'M' + pts.map((v, i) => `${x(i)} ${y(v)}`).join(' L') + ` L${x(pts.length - 1)} ${H - 22} L${x(0)} ${H - 22}Z`} fill="url(#tg)" />
      <path d=${'M' + pts.map((v, i) => `${x(i)} ${y(v)}`).join(' L')} fill="none" stroke="var(--brand)" stroke-width="2.5" stroke-linejoin="round" />
      <line x1="8" x2=${W - 8} y1=${y(mine)} y2=${y(mine)} stroke="var(--ink)" stroke-dasharray="5 5" stroke-width="1.2" /><text x=${W - 10} y=${y(mine) - 6} text-anchor="end" font-size="12" fill="var(--ink)">This listing ${fmtUSD(mine)}/m²</text>
      <text x="8" y=${H - 4} font-size="11" fill="var(--muted)">${yNow - yrs}</text><text x=${W - 8} y=${H - 4} font-size="11" text-anchor="end" fill="var(--muted)">${yNow}</text>
      <text x=${x(pts.length - 1)} y=${y(pts[pts.length - 1]) - 8} text-anchor="end" font-size="12" font-weight="600" fill="var(--brand)">${fmtUSD(pts[pts.length - 1])}/m²</text></svg></div>
    <p class="tiny muted">Simulated index for this prototype, based on asking prices, not completed sales.</p></section>`;
}
function StaticPlan({ p }) {
  const L = window.ATRIUM_TOUR && ATRIUM_TOUR.LAYOUTS[p.layout]; if (!L || !p.tour) return null;
  const xs = L.rooms.flatMap(r => [r.x0, r.x1]), zs = L.rooms.flatMap(r => [r.z0, r.z1]); const x0 = Math.min(...xs) - .4, z0 = Math.min(...zs) - .4, w = Math.max(...xs) - x0 + .4, h = Math.max(...zs) - z0 + .4;
  const { go } = useApp();
  return html`<section><div class="sec-h"><div><h2>Floor plan</h2><p class="muted">Indicative layout · tap a room to open it in the virtual tour</p></div></div>
    <div class="splan"><svg viewBox=${`${x0} ${z0} ${w} ${h}`} role="group" aria-label="Floor plan">${L.rooms.map(r => html`<g key=${r.id} class=${cx('sp-room', r.outdoor && 'out')} onClick=${() => go('tour-' + p.id)} role="button" tabIndex="0" aria-label=${r.name}><rect x=${r.x0} y=${r.z0} width=${r.x1 - r.x0} height=${r.z1 - r.z0} /><text x=${(r.x0 + r.x1) / 2} y=${(r.z0 + r.z1) / 2} text-anchor="middle">${r.name}</text><text class="sp-a" x=${(r.x0 + r.x1) / 2} y=${(r.z0 + r.z1) / 2 + .6} text-anchor="middle">${roomDims(r).w.toFixed(1)} × ${roomDims(r).d.toFixed(1)} m</text></g>`)}
      ${L.doors.map((d, k) => d.axis === 'z' ? html`<line key=${k} class="sp-door" x1=${d.from} x2=${d.to} y1=${d.c} y2=${d.c} />` : html`<line key=${k} class="sp-door" y1=${d.from} y2=${d.to} x1=${d.c} x2=${d.c} />`)}</svg></div>
    <p class="tiny muted">Generated from a standard plan for this property type; not a surveyed drawing.</p></section>`;
}
const NEAR_IC = { school: 'building', hospital: 'plus', shop: 'box', uni: 'layers', beach: 'sea' };
function Nearby({ p }) { if (!p.nearby) return null; return html`<ul class="nearby">${p.nearby.map(n => html`<li key=${n.k}><span class="nb-ic"><${Icon} n=${NEAR_IC[n.k] || 'pin'} s=${17} /></span><span>${n.l}</span><b>${n.d} km</b></li>`)}</ul>`; }
const DUE = [['deed', 'Copy of the title deed (sanad) in the seller’s name'], ['cert', 'Real-estate certificate (ifadeh aakariyeh): no mortgage, no seizure'], ['permit', 'Building permit & occupancy for the apartment'], ['fees', 'Building fees and generator bills paid up to date'], ['lawyer', 'Lawyer reviews the sale contract before any deposit'], ['visit', 'Visit in person, at different times of day']];
function DueDiligence({ p }) {
  const key = 'dd.' + p.id; const [done, setDone] = useState(() => store.get(key, []));
  if (p.deal !== 'buy') return null;
  const toggle = k => { const n = done.includes(k) ? done.filter(x => x !== k) : [...done, k]; setDone(n); store.set(key, n); };
  return html`<section><div class="sec-h"><div><h2>Buyer checklist</h2><p class="muted">What a good agent will help you check before paying · ${done.length}/${DUE.length} done</p></div></div>
    <ul class="dd">${DUE.map(([k, l]) => html`<li key=${k}><label class="check"><input type="checkbox" checked=${done.includes(k)} onChange=${() => toggle(k)} /><span>${l}</span></label></li>`)}</ul></section>`;
}

/* ---------- listing details ---------- */
function Mortgage({ price }) {
  const [down, setDown] = useState(30), [years, setYears] = useState(20), [rate, setRate] = useState(7.5);
  const P = price * (1 - down / 100), r = rate / 1200, n = years * 12, m = P * r / (1 - Math.pow(1 + r, -n));
  return html`<div class="mortgage"><div class="mort-out"><small>Estimated monthly payment</small><b>${fmtUSD(m)}</b><small class="muted">${rate}% fixed · ${fmtUSD(P)} loan · ${years} years</small></div>
    <div class="mort-in"><label class="field sm"><span>Down payment</span><select id="m-down" value=${down} onChange=${e => setDown(+e.target.value)}>${[20, 30, 40, 50].map(v => html`<option key=${v} value=${v}>${v}% · ${fmtShort(price * v / 100)}</option>`)}</select></label>
    <label class="field sm"><span>Term</span><select id="m-years" value=${years} onChange=${e => setYears(+e.target.value)}>${[10, 15, 20, 25].map(v => html`<option key=${v} value=${v}>${v} years</option>`)}</select></label>
    <label class="field sm"><span>Rate</span><select id="m-rate" value=${rate} onChange=${e => setRate(+e.target.value)}>${[5.5, 6.5, 7.5, 8.5, 9.5].map(v => html`<option key=${v} value=${v}>${v}%</option>`)}</select></label></div></div>`;
}
function QualityRing({ score, size = 64 }) {
  const r = (size - 8) / 2, c = 2 * Math.PI * r, tone = score >= 85 ? 'var(--ok)' : score >= 70 ? 'var(--accent)' : score >= 50 ? 'var(--warn)' : 'var(--danger)';
  return html`<svg class="qring" width=${size} height=${size} viewBox=${`0 0 ${size} ${size}`} role="img" aria-label=${`Listing completeness ${score} out of 100`}><circle cx=${size / 2} cy=${size / 2} r=${r} fill="none" stroke="var(--line)" stroke-width="6" /><circle cx=${size / 2} cy=${size / 2} r=${r} fill="none" stroke=${tone} stroke-width="6" stroke-linecap="round" stroke-dasharray=${`${c * score / 100} ${c}`} transform=${`rotate(-90 ${size / 2} ${size / 2})`} /><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-size=${size * .28} font-weight="600" fill="currentColor">${score}</text></svg>`;
}
function VerificationList({ p }) {
  return html`<ul class="verlist">${VERIFY.map(v => { const d = p.verify && p.verify[v.k]; const on = d != null; return html`<li key=${v.k} class=${on ? 'on' : ''}>
    <span class="v-ic"><${Icon} n=${v.icon} s=${20} /></span>
    <details><summary><span><b>${v.label}</b><small>${on ? (v.k === 'availability' ? 'Confirmed ' + ago(d) : 'Checked ' + fmtDate(dayDate(d))) : 'Not checked'}</small></span><${Icon} n="chevD" s=${16} /></summary>
      <p>${v.what}</p><p class="muted">${v.not}</p></details></li>`; })}</ul>`;
}
function HistoryList({ p }) {
  const ev = [...(p.history || [])].sort((a, b) => a.d - b.d);
  const txt = e => e.kind === 'price' ? html`Price ${e.to < e.from ? 'reduced' : 'changed'} from ${fmtMoney(e.from, p.currency)} to <b>${fmtMoney(e.to, p.currency)}</b>` : e.text;
  const ic = { price: 'tag', listed: 'plus', confirmed: 'circleCheck', status: 'flag', photos: 'image', edited: 'edit' };
  return html`<ol class="timeline">${ev.map((e, k) => html`<li key=${k}><span class="tl-ic"><${Icon} n=${ic[e.kind] || 'history'} s=${15} /></span><div><span>${txt(e)}</span><small>${fmtDate(dayDate(e.d))} · ${ago(e.d)}</small></div></li>`)}</ol>`;
}
function AdvertiserCard({ p, onContact, onVisit, onWA, sticky }) {
  const { go, threads, visits } = useApp(); const a = personOf(p); const [reveal, setReveal] = useState(false);
  if (a.mine) return html`<div class="agent-card"><div class="agent-top"><${Avatar} name=${a.name} tone=${a.tone} size=${56} /><div><b>Your listing</b><small>${a.kind === 'agent' ? 'Listed as agent' : 'Listed as owner'}</small></div></div><p class="tiny muted">Keep it fresh: confirm availability every 14 days so buyers see it near the top.</p><button type="button" class="btn primary block" onClick=${() => go('my-listings')}><${Icon} n="edit" s=${18} />Manage listing</button>${p.tour && html`<button type="button" class="btn accent-soft block" onClick=${() => go('tour-' + p.id)}><${Icon} n="tour" s=${18} />Preview 3D walkthrough</button>`}</div>`;
  const active = PROPS.filter(x => (x.advertiser || x.agent) === a.id && (x.status === 'available' || x.status === 'under-offer')).length;
  const myMsgs = threads.filter(t => t.agent === a.id).reduce((s, t) => s + t.msgs.filter(m => m.me).length, 0), myVisits = visits.filter(v => v.agent === a.id && v.status !== 'cancelled').length;
  const off = p.status === 'sold' || p.status === 'rented';
  return html`<div class="agent-card">
    <div class="agent-top"><${Avatar} name=${a.name} tone=${a.tone} size=${56} /><div><button type="button" class="link-plain agent-name" onClick=${() => go('agent-' + a.id)}><b>${a.name}</b></button><small>${a.kind === 'owner' ? 'Private owner' : a.agency}</small>
      <span class=${cx('idv', a.verified && 'on')}><${Icon} n=${a.verified ? 'userCheck' : 'user'} s=${14} />${a.verified ? 'Identity verified' : 'Identity not verified'}</span></div></div>
    <dl class="metrics">
      <div><dt>Response rate</dt><dd class=${a.respRate < 80 ? 'warn' : ''}>${a.respRate}%</dd></div><div><dt>Response time</dt><dd>${a.respHrs < 1 ? '< 1 h' : '~' + Math.round(a.respHrs) + ' h'}</dd></div>
      <div><dt>Active listings</dt><dd>${active}</dd></div><div><dt>Last active</dt><dd>${a.lastActive < 24 ? a.lastActive + ' h ago' : Math.round(a.lastActive / 24) + ' d ago'}</dd></div>
    </dl>
    ${(myMsgs > 0 || myVisits > 0) && html`<p class="contact-hist"><${Icon} n="history" s=${15} />You’ve sent ${plural(myMsgs, 'message')}${myVisits ? ` and booked ${plural(myVisits, 'visit')}` : ''} with ${a.name.split(' ')[0]}.</p>`}
    ${off ? html`<div class="callout"><${Icon} n="info" s=${18} /><span>This property is ${STATUS[p.status].label.toLowerCase()}. You can still message the ${a.kind} about similar homes.</span></div>` : null}
    <button type="button" class="btn primary block" onClick=${onContact}><${Icon} n="chat" s=${18} />Contact ${a.kind === 'owner' ? 'owner' : 'agent'}</button>
    <div class="two"><button type="button" class="btn wa-btn" onClick=${onWA}><${Icon} n="whatsapp" s=${18} />WhatsApp</button><button type="button" class="btn ghost" onClick=${onVisit} disabled=${off}><${Icon} n="calendar" s=${18} />Visit</button></div>
    ${p.tour && html`<button type="button" class="btn accent-soft block" onClick=${() => go('tour-' + p.id)}><${Icon} n="tour" s=${18} />Start 3D walkthrough</button>`}
    <div class="agent-lines">${reveal ? html`<span><${Icon} n="phone" s=${16} />${a.phone}</span><span><${Icon} n="mail" s=${16} />${a.email}</span>` : html`<button type="button" class="link sm" onClick=${() => setReveal(true)}><${Icon} n="phone" s=${16} />Show phone & email</button>`}<span class="tiny">Speaks ${a.langs.join(', ')} · on Atrium since ${a.joined}</span></div>
    <${SimNote}>Advertiser metrics are simulated for this prototype.<//>
  </div>`;
}
function Details({ id }) {
  const { go, back, addRecent, toast, filters, openCollect } = useApp(); const p = byId(id);
  const [stills, setStills] = useState(null), [lb, setLb] = useState(null), [modal, setModal] = useState(null);
  const canRender = p && !p.photos && !p.gallery && window.ATRIUM_TOUR && ATRIUM_TOUR.supported() && p.type !== 'Land' && p.type !== 'Commercial';
  useEffect(() => { if (!p) return; addRecent(p.id); window.scrollTo(0, 0); setStills(null); if (!canRender) { setStills([]); return; } let live = true; ATRIUM_TOUR.renderStills(p).then(s => live && setStills(s)); return () => { live = false; }; }, [id]);
  if (!p) return html`<${NotFound} />`;
  const a = personOf(p), origin = originOf(filters), q = quality(p), fr = freshness(p), drop = priceDrop(p), stats = areaStats(p), dups = duplicatesOf(p);
  const images = p.photos ? p.photos.map((src, k) => ({ src, label: 'Photo ' + (k + 1) })) : p.gallery ? p.gallery.map((g, k) => ({ src: photoOf(p, k, 1800), thumb: photoOf(p, k, 320), label: g.label })) : [{ src: ART.photo(p, 0), label: 'Exterior' }, { src: ART.photo(p, 1), label: 'Exterior at dusk' }, ...(stills || []), { src: ART.photo(p, 2), label: p.type === 'Land' ? 'Plot detail' : 'Façade detail' }];
  const pending = stills === null && canRender ? 5 : 0;
  const similar = PROPS.filter(x => x.id !== p.id && x.deal === p.deal && x.status !== 'draft' && (x.status === 'available' || x.status === 'under-offer')).map(x => ({ x, s: (x.type === p.type ? 3 : 0) + (x.district === p.district ? 2 : 0) - Math.abs(Math.log(usd(x) / usd(p))) * 2 })).sort((m, n) => n.s - m.s).slice(0, 6).map(o => ({ ...o.x, dist: haversine(origin, o.x) }));
  const furn = { furnished: 'Furnished', semi: 'Partly furnished', unfurnished: 'Unfurnished' }[p.furnished];
  const facts = [['Listing ID', 'ATR-' + p.id.replace(/\D/g, '').padStart(4, '0')], ['Type', p.type], ['Listing', p.deal === 'rent' ? 'For rent' : 'For sale'], ['Status', STATUS[p.status].label], ['Price', priceText(p)], p.type !== 'Land' && ['Living area', p.size + ' m²'], p.plot > 0 && ['Plot area', p.plot.toLocaleString() + ' m²'], p.year > 0 && ['Year built', p.year], p.type !== 'Land' && ['Floor', p.floor > 0 ? p.floor : 'Ground'], p.type !== 'Land' && ['Parking', p.parking ? plural(p.parking, 'space') : 'None'], p.type !== 'Land' && furn && ['Furnishing', furn], p.type !== 'Land' && ['Generator', p.generator ? '24/7 coverage' : 'Not included'], ['District', p.district], ['Listed', fmtDate(dayDate(p.added))]].filter(Boolean);
  const dists = ORIGINS.slice(0, 5).map(o => [o.label, haversine(o, p)]).sort((m, n) => m[1] - n[1]);
  const open = k => () => setModal(k);
  const off = p.status === 'sold' || p.status === 'rented';
  return html`<main class="page details">
    <div class="d-bar"><button type="button" class="btn ghost sm" onClick=${back} aria-label="Back"><${Icon} n="arrowL" s=${18} /><span>Back</span></button>
      <div class="d-bar-r"><${CompareToggle} id=${p.id} label /><button type="button" class="btn ghost sm" onClick=${() => openCollect(p.id)} title="Add to collection"><${Icon} n="folderPlus" s=${18} /><span class="hide-sm">Collect</span></button><button type="button" class="btn ghost sm" onClick=${open('share')}><${Icon} n="share" s=${18} /><span class="hide-sm">Share</span></button><button type="button" class="btn ghost sm sq" onClick=${open('report')} aria-label="Report listing" title="Report listing"><${Icon} n="flag" s=${18} /></button><${FavButton} id=${p.id} big /></div></div>
    <${Gallery} images=${images} pending=${pending} onOpen=${k => setLb(k)} generated=${!p.photos && !p.gallery} illustrative=${!!p.gallery && !p.photos} />
    <div class="d-grid">
      <div class="d-main">
        <div class="d-head">
          <div class="badges static"><${StatusPill} p=${p} /><span class="badge">${p.type}</span><span class="badge">${p.deal === 'rent' ? 'For rent' : 'For sale'}</span>${p.tour && html`<span class="badge tour"><${Icon} n="tour" s=${14} w=${2} />3D walkthrough</span>`}${p.sample && html`<span class="badge sample" title="Sample data for this prototype">Sample listing</span>`}${p.mine && html`<span class="badge tour">Your listing</span>`}</div>
          <h1>${p.title}</h1>
          <p class="addr"><${Icon} n="pin" s=${17} />${[p.street, ...new Set([p.hood, p.city, p.district !== p.city ? p.district + ' district' : null, p.region !== p.city ? p.region : null].filter(Boolean))].join(', ')} · ${fmtKm(haversine(origin, p))} from ${origin.label}</p>
          <div class="d-price">${priceLabel(p)}${p.deal === 'buy' && p.type !== 'Land' && p.size > 0 && html`<small>${fmtUSD(usd(p) / p.size)} per m²</small>`}${drop && html`<span class="drop-tag"><${Icon} n="trendDown" s=${14} />Reduced ${drop.pct}% ${ago(drop.d)}</span>`}${p.negotiable && html`<span class="neg-tag">Negotiable</span>`}${p.completion === 'under-construction' && html`<span class="uc-tag">Under construction · ${p.delivery}</span>`}</div>
          <div class="fresh-row"><${Fresh} p=${p} long /><span class="muted tiny">· Listed ${fmtDate(dayDate(p.added))} · Expires ${fmtDate(dayDate(-p.expires))}</span></div>
          <div class="keyfacts">${p.type === 'Land' ? html`<div><${Icon} n="area" /><b>${p.size.toLocaleString()} m²</b><small>Plot</small></div><div><${Icon} n="sea" /><b>${p.seaView ? 'Sea view' : 'Valley view'}</b><small>Outlook</small></div><div><${Icon} n="car" /><b>Yes</b><small>Road access</small></div>` : html`
            ${p.type !== 'Commercial' && html`<div><${Icon} n="bed" /><b>${p.beds}</b><small>Bedrooms</small></div>`}<div><${Icon} n="bath" /><b>${p.baths}</b><small>Bathrooms</small></div><div><${Icon} n="area" /><b>${p.size} m²</b><small>Living area</small></div>${p.plot > 0 && html`<div><${Icon} n="leaf" /><b>${p.plot.toLocaleString()} m²</b><small>Plot</small></div>`}<div><${Icon} n="car" /><b>${p.parking || '—'}</b><small>Parking</small></div>${p.year > 0 && html`<div><${Icon} n="calendar" /><b>${p.year}</b><small>Built</small></div>`}`}</div>
        </div>
        ${p.status !== 'available' && html`<div class=${cx('callout', off ? '' : 'warn')}><${Icon} n="info" s=${18} /><span>${p.status === 'under-offer' ? 'An offer has been accepted on this property. It stays listed until the sale completes, so you can still enquire as a back-up.' : `This property was marked ${STATUS[p.status].label.toLowerCase()} ${ago((p.history.find(e => e.kind === 'status') || { d: p.confirmed }).d)}. It’s shown for reference only.`}</span></div>`}
        ${dups.length > 0 && html`<div class="callout warn"><${Icon} n="copy" s=${18} /><span><b>Possible duplicate.</b> ${dups.map(d => d.title).join(', ')} looks like the same property (same building area, size within 6%, price within 10%). Duplicate detection is automated and simulated. <button type="button" class="link sm" onClick=${() => go('listing-' + dups[0].id)}>View the other listing</button></span></div>`}
        ${p.tour ? html`<button type="button" class="tour-cta" onClick=${() => go('tour-' + p.id)}>
            <div class="tc-img">${stills && stills[0] ? html`<img src=${stills[0].src} alt="" />` : html`<${Img} src=${photoOf(p, 1)} alt="" />`}<span class="tc-play"><${Icon} n="tour" s=${30} w=${1.8} /></span></div>
            <div class="tc-copy"><small>Virtual tour</small><b>Walk through this home</b><span>${p.panos ? '360° photos · ' : ''}3D walkthrough · dollhouse · floor plan</span></div><${Icon} n="chevR" s=${24} /></button>`
        : p.type !== 'Land' && html`<div class="no-tour"><${Icon} n="video" /><div><b>No 3D walkthrough for this listing</b><span class="muted">Ask the ${a.kind} for a live video viewing instead.</span></div><button type="button" class="btn ghost sm" onClick=${open('video')} disabled=${a.mine}>Request video viewing</button></div>`}
        <section class="transp"><div class="sec-h"><div><h2>Listing transparency</h2><p class="muted">What has been checked, by whom and when</p></div><button type="button" class="link sm" onClick=${() => go('trust')}>How this works<${Icon} n="chevR" s=${16} /></button></div>
          <div class="transp-grid">
            <div class="tp-card"><${QualityRing} score=${q.score} /><div><b>${q.grade} listing</b><small>${q.checks.filter(c => c.ok).length} of ${q.checks.length} quality checks met</small>${q.checks.filter(c => !c.ok).length > 0 && html`<small class="muted">Missing: ${q.checks.filter(c => !c.ok).map(c => c.label.toLowerCase()).join(', ')}</small>`}</div></div>
            <div class="tp-card"><span class=${cx('big-dot', fr.cls)}></span><div><b>${fr.label}</b><small>Availability must be reconfirmed every 14 days. Expires ${fmtDate(dayDate(-p.expires))} unless renewed.</small></div></div>
            <div class="tp-card"><${Avatar} name=${a.name} tone=${a.tone} size=${40} /><div><b>${a.kind === 'owner' ? 'Listed by the owner' : 'Listed by an agent'}</b><small>${a.kind === 'owner' ? a.name + ' · private owner' : a.name + ' · ' + a.agency}</small></div></div>
          </div>
          <${VerificationList} p=${p} />
          <p class="tiny muted">Atrium verification describes the checks listed above only. It is not a legal title search and does not guarantee ownership, title validity, property safety or legal compliance. Verification data on sample listings is simulated.</p>
        </section>
        <section><h2>About this ${p.type === 'Land' ? 'plot' : p.type === 'Commercial' ? 'space' : 'home'}</h2><p class="lead">${p.desc}</p></section>
        <section><h2>Features & amenities</h2><ul class="amen">${[...(furn && p.type !== 'Land' && p.furnished !== 'unfurnished' ? [furn] : []), ...p.amenities].map(m => html`<li key=${m}><${Icon} n=${AMEN_ICON[m] || (m.includes('urnished') ? 'sofa' : 'check')} s=${19} />${m}</li>`)}</ul></section>
        <section><h2>Property details</h2><dl class="facts">${facts.map(([k, v]) => html`<div key=${k}><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></section>
        <${LebanonFacts} p=${p} />
        <${StaticPlan} p=${p} />
        ${stats && html`<section><h2>Price context</h2><div class="pctx"><div class="pctx-row"><span>This ${p.deal === 'rent' ? 'rental' : 'property'}</span><b>${fmtUSD(stats.mine)}/m²${p.deal === 'rent' ? ' /mo' : ''}</b></div><div class="pctx-bar"><i style=${{ width: Math.min(100, stats.mine / Math.max(stats.mine, stats.avg) * 100) + '%' }} class="me"></i></div>
          <div class="pctx-row"><span>Average in ${stats.area} (${plural(stats.n, 'listing')})</span><b>${fmtUSD(stats.avg)}/m²</b></div><div class="pctx-bar"><i style=${{ width: Math.min(100, stats.avg / Math.max(stats.mine, stats.avg) * 100) + '%' }}></i></div>
          <p class=${cx('pctx-sum', stats.diff > 10 ? 'hi' : stats.diff < -10 ? 'lo' : '')}>${Math.abs(stats.diff) <= 5 ? 'In line with comparable listings.' : `${Math.abs(stats.diff)}% ${stats.diff > 0 ? 'above' : 'below'} the area average.`}</p></div><p class="tiny muted">Based on asking prices of comparable sample listings on Atrium, not on completed sales.</p></section>`}
        <section><h2>Location & nearby</h2><p class="muted">${p.hood}, ${p.city} · ${p.district} district · ${p.region}</p><${MapView} items=${[p]} focus=${p} height=${300} />
          <${Nearby} p=${p} />
          <ul class="dists">${dists.map(([l, d]) => html`<li key=${l}><span>${l}</span><b>${fmtKm(d)}</b></li>`)}</ul></section>
        <${PriceTrend} p=${p} />
        <${CostCalculator} p=${p} />
        <${DueDiligence} p=${p} />
        <section><h2>Listing history</h2><${HistoryList} p=${p} /></section>
        ${p.deal === 'buy' && p.currency === 'USD' && html`<section><details class="mort-d"><summary><h2>If financing is available</h2><${Icon} n="chevD" s=${18} /></summary><${Mortgage} price=${p.price} /><p class="tiny muted">Illustrative only — housing loans are currently limited in Lebanon. Not financial advice.</p></details></section>`}
      </div>
      <aside class="d-side"><${AdvertiserCard} p=${p} onContact=${open('contact')} onVisit=${open('visit')} onWA=${open('wa')} /></aside>
    </div>
    <section class="band tight"><div class="sec-h"><div><h2>Similar ${p.deal === 'rent' ? 'rentals' : 'homes'}</h2></div></div><${Carousel} label="Similar properties" items=${similar} render=${x => html`<${PropertyCard} p=${x} dist=${x.dist} />`} /></section>
    ${!a.mine && html`<div class="d-sticky"><div><b>${priceLabel(p)}</b><small>${p.hood}, ${p.city}</small></div><button type="button" class="btn wa-btn sm sq" aria-label="WhatsApp" onClick=${open('wa')}><${Icon} n="whatsapp" s=${18} /></button><button type="button" class="btn ghost sm" onClick=${open('visit')} disabled=${off}>Visit</button><button type="button" class="btn primary sm" onClick=${open('contact')}>Contact</button></div>`}
    ${lb !== null && html`<${Lightbox} images=${images} start=${lb} onClose=${() => setLb(null)} />`}
    ${modal === 'contact' && html`<${ContactModal} p=${p} onClose=${() => setModal(null)} />`}
    ${modal === 'video' && html`<${ContactModal} p=${p} onClose=${() => setModal(null)} preset=${`Hi ${a.name.split(' ')[0]}, could we set up a live video viewing of ${p.title}? Evenings work best for me.`} />`}
    ${modal === 'wa' && html`<${WhatsAppModal} p=${p} onClose=${() => setModal(null)} />`}
    ${modal === 'visit' && html`<${ScheduleModal} p=${p} onClose=${() => setModal(null)} />`}
    ${modal === 'report' && html`<${ReportModal} p=${p} onClose=${() => setModal(null)} />`}
    ${modal === 'share' && html`<${ShareModal} p=${p} onClose=${() => setModal(null)} />`}
  </main>`;
}

/* ---------- 3D walkthrough ---------- */
const SHORT = { 'Entrance hall': 'Entry', 'Main bedroom': 'Bedroom', 'Main suite': 'Suite', 'Main bathroom': 'Bath', 'Bathroom': 'Bath', 'Kitchen & dining': 'Kitchen', 'Gallery hall': 'Gallery', 'Pool terrace': 'Terrace', 'Guest bedroom': 'Guest', 'Living room': 'Living' };
const roomDims = r => { const w = r.x1 - r.x0, d = r.z1 - r.z0; return { w, d, area: Math.round(w * d) }; };
function FloorPlan({ layout, room, onPick, poseRef, seen }) {
  const xs = layout.rooms.flatMap(r => [r.x0, r.x1]), zs = layout.rooms.flatMap(r => [r.z0, r.z1]);
  const x0 = Math.min(...xs) - .6, z0 = Math.min(...zs) - .6, w = Math.max(...xs) - x0 + .6, h = Math.max(...zs) - z0 + .6;
  return html`<svg class="plan" viewBox=${`${x0} ${z0} ${w} ${h}`} role="group" aria-label="Floor plan — select a room to walk there">
    ${layout.rooms.map((r, i) => html`<g key=${r.id} class=${cx('p-room', r.id === room && 'on', r.outdoor && 'out', seen.has(r.id) && 'seen')} onClick=${() => onPick(r.id)} onKeyDown=${e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick(r.id))} role="button" tabIndex="0" aria-label=${`${r.name}, ${roomDims(r).area} square metres${r.id === room ? ', you are here' : ''}`}>
      <title>${r.name} · ${roomDims(r).w.toFixed(1)} × ${roomDims(r).d.toFixed(1)} m</title>
      <rect x=${r.x0} y=${r.z0} width=${r.x1 - r.x0} height=${r.z1 - r.z0} /><text x=${(r.x0 + r.x1) / 2} y=${(r.z0 + r.z1) / 2} text-anchor="middle">${SHORT[r.name] || r.name}</text><text class="p-num" x=${(r.x0 + r.x1) / 2} y=${(r.z0 + r.z1) / 2 + .6} text-anchor="middle">${roomDims(r).area} m²</text></g>`)}
    ${layout.doors.map((d, k) => d.axis === 'z' ? html`<line key=${k} class="p-door" x1=${d.from} x2=${d.to} y1=${d.c} y2=${d.c} />` : html`<line key=${k} class="p-door" y1=${d.from} y2=${d.to} x1=${d.c} x2=${d.c} />`)}
    <path ref=${el => poseRef.current.cone = el} class="p-cone" d="" />
    <circle ref=${el => poseRef.current.dot = el} class="p-dot" r=".32" cx="0" cy="0" />
  </svg>`;
}
function WalkPad({ call, mode, disabled }) {
  const hold = (down, up) => ({ onPointerDown: e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); down(); }, onPointerUp: up, onPointerCancel: up, onPointerLeave: e => e.buttons && up() });
  const photo = mode === 'photo';
  const mv = (f, sd) => hold(() => call('setMove', f, sd), () => !photo && call('setMove', 0, 0));
  const tn = t => hold(() => call('setTurn', t), () => call('setTurn', 0));
  return html`<div class=${cx('walkpad', disabled && 'off')} role="group" aria-label="Walk controls">
    <span></span><button type="button" aria-label=${photo ? 'Go forward to the next room' : 'Walk forward'} ...${mv(1, 0)}><${Icon} n="chevU" s=${22} w=${2.4} /></button><span></span>
    <button type="button" aria-label="Turn left" ...${tn(1)}><${Icon} n="chevL" s=${22} w=${2.4} /></button><button type="button" aria-label=${photo ? 'Go back' : 'Walk backward'} ...${mv(-1, 0)}><${Icon} n="chevD" s=${22} w=${2.4} /></button><button type="button" aria-label="Turn right" ...${tn(-1)}><${Icon} n="chevR" s=${22} w=${2.4} /></button>
  </div>`;
}
function Joystick({ call }) {
  const [k, setK] = useState(null); const base = useRef();
  const move = e => { const r = base.current.getBoundingClientRect(), cxp = r.left + r.width / 2, cyp = r.top + r.height / 2, R = r.width / 2; let dx = (e.clientX - cxp) / R, dy = (e.clientY - cyp) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } setK([dx, dy]); call('setMove', Math.abs(dy) > .18 ? -dy : 0, Math.abs(dx) > .25 ? dx * .8 : 0); };
  const end = () => { setK(null); call('setMove', 0, 0); };
  return html`<div class="joystick" ref=${base} onPointerDown=${e => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove=${e => k && move(e)} onPointerUp=${end} onPointerCancel=${end} role="application" aria-label="Walk joystick: drag to move"><i style=${k ? { transform: `translate(${k[0] * 34}px, ${k[1] * 34}px)` } : null}></i><span>Move</span></div>`;
}
function TourHelp({ onClose }) {
  const rows = [['Walk', 'W / ↑ forward · S / ↓ back · A / D step sideways · ← → or Q / E turn · or hold the on-screen arrows · on phones use the Move joystick'], ['Tap to walk', 'Tap any spot on the floor to walk there, or a floor arrow to go through a door'], ['Modes', '360° Photos: real photographed rooms · 3D Walk: walk through a 3D model · Dollhouse: see the whole home from above'], ['Look around', 'Drag with mouse or finger · arrow keys'], ['Zoom', 'Scroll, pinch, or + / − keys and buttons'], ['Move to a room', 'Tap a floor ring or room label, the room bar, or the floor plan · keys 1–9'], ['Auto tour', 'Plays through every room; any drag pauses it'], ['Full screen', 'Full-screen button or F key · Esc to exit']];
  return html`<div class="tour-help" role="dialog" aria-modal="true" aria-label="How to use the walkthrough"><div class="th-h"><b>How to explore</b><button type="button" class="tbtn sq" aria-label="Close help" onClick=${onClose}><${Icon} n="x" s=${18} /></button></div>
    <dl>${rows.map(([k, v]) => html`<div key=${k}><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>
    <p class="th-note"><${Icon} n="info" s=${14} />The 360° photos are free-licence sample panoramas (Poly Haven, CC0) and the 3D model is generated from a standard floor plan. Neither is a capture of this property — confirm details during a visit.</p></div>`;
}
function TourView({ id }) {
  const { go, toast } = useApp(); const p = byId(id);
  const host = useRef(), wrap = useRef(), viewer = useRef(null), pose = useRef({});
  const hasPhotos = !!(p && p.panos && Object.keys(p.panos).length);
  const [mode, setMode] = useState(hasPhotos ? 'photo' : '3d'); // photo | 3d | doll
  const engine = mode === 'photo' ? 'pano' : '3d';
  const [room, setRoom] = useState(null), [auto, setAuto] = useState(false), [fs, setFs] = useState(false), [hint, setHint] = useState(true), [failed, setFailed] = useState(false), [walking, setWalking] = useState(null), [plan, setPlan] = useState(() => window.innerWidth > 640), [zoom, setZoom] = useState(72), [ready, setReady] = useState(false), [help, setHelp] = useState(false), [seen, setSeen] = useState(() => new Set()), [attempt, setAttempt] = useState(0), [loadingRoom, setLoadingRoom] = useState(null);
  const modeRef = useRef(mode); modeRef.current = mode;
  const touch = useMemo(() => window.matchMedia && matchMedia('(pointer: coarse)').matches, []);
  useEffect(() => {
    if (!p || !p.tour) return;
    if (!window.ATRIUM_TOUR || !ATRIUM_TOUR.supported()) { setFailed(true); return; }
    setReady(false); setFailed(false); setWalking(null);
    let readyT = 0; const start = room;
    const common = { start, onRoom: r => { setRoom(r); setWalking(null); setSeen(s => new Set([...s, r])); }, onWalk: (r, n) => setWalking(n), onAuto: setAuto, onZoom: setZoom, onInteract: () => setHint(false),
      onReady: () => { setReady(true); clearTimeout(readyT); if (modeRef.current === 'doll') viewer.current && viewer.current.setDollhouse && viewer.current.setDollhouse(true); },
      onDoll: on => { if (!on && modeRef.current === 'doll') setMode('3d'); },
      onPose: (x, z, yaw) => { const P = pose.current; if (!P.dot) return; P.dot.setAttribute('cx', x.toFixed(2)); P.dot.setAttribute('cy', z.toFixed(2)); const R = 2.4, a = .62, f = (t) => [x - Math.sin(yaw + t) * R, z - Math.cos(yaw + t) * R]; const [l, r] = [f(a), f(-a)]; P.cone && P.cone.setAttribute('d', `M${x.toFixed(2)} ${z.toFixed(2)} L${l[0].toFixed(2)} ${l[1].toFixed(2)} A${R} ${R} 0 0 1 ${r[0].toFixed(2)} ${r[1].toFixed(2)}Z`); } };
    const startT = setTimeout(() => {
      try {
        viewer.current = engine === 'pano' ? ATRIUM_TOUR.createPanoViewer(host.current, p, { ...common, onLoading: (on, name) => setLoadingRoom(on ? name : null), onError: () => { toast('360° photos couldn’t load here — switched to the 3D walkthrough'); setMode('3d'); } })
          : ATRIUM_TOUR.createViewer(host.current, p, common);
        setTimeout(() => viewer.current && viewer.current.focus(), 100);
      } catch (e) { console.error(e); if (engine === 'pano') setMode('3d'); else setFailed(true); }
    }, 60);
    readyT = setTimeout(() => { if (!viewer.current) setFailed(true); }, 20000);
    return () => { clearTimeout(startT); clearTimeout(readyT); viewer.current && viewer.current.dispose(); viewer.current = null; setLoadingRoom(null); };
  }, [id, attempt, engine]);
  useEffect(() => { // switching between 3D walk and dollhouse reuses the same 3D scene
    const v = viewer.current; if (!v || !v.setDollhouse || !ready) return;
    if (mode === 'doll' && !v.isDoll()) v.setDollhouse(true); if (mode === '3d' && v.isDoll()) v.setDollhouse(false);
  }, [mode, ready]);
  useEffect(() => {
    const t = setTimeout(() => setHint(false), 7000);
    const onFs = () => setFs(!!document.fullscreenElement);
    const key = e => { if (e.target.tagName === 'INPUT') return; if (e.key === 'f' || e.key === 'F') toggleFs(); if (e.key === '?' || e.key === 'h') setHelp(h => !h); if (e.key === 'Escape') setHelp(false); };
    document.addEventListener('fullscreenchange', onFs); window.addEventListener('keydown', key);
    return () => { clearTimeout(t); document.removeEventListener('fullscreenchange', onFs); window.removeEventListener('keydown', key); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); };
  }, [id]);
  if (!p) return html`<${NotFound} />`;
  if (!p.tour) return html`<main class="page"><div class="empty"><${Icon} n="tour" s=${36} /><h3>This listing doesn’t have a virtual tour</h3><button type="button" class="btn primary" onClick=${() => go('listing-' + p.id)}>Back to listing</button></div></main>`;
  const layout = ATRIUM_TOUR.LAYOUTS[p.layout];
  const tourRooms = mode === 'photo' ? layout.rooms.filter(r => p.panos[r.id]) : layout.rooms;
  const cur = layout.rooms.find(r => r.id === room), idx = tourRooms.findIndex(r => r.id === room);
  async function toggleFs() { const el = wrap.current; try { if (document.fullscreenElement) await document.exitFullscreen(); else if (el && el.requestFullscreen) await el.requestFullscreen(); else throw 0; } catch (e) { setFs(f => !f); toast('Full screen isn’t available here — using the expanded view'); } }
  const exit = () => go('listing-' + p.id);
  const call = (fn, ...a) => viewer.current && viewer.current[fn] && viewer.current[fn](...a);
  const dims = cur && roomDims(cur);
  const modes = [hasPhotos && ['photo', 'image', '360° Photos'], ['3d', 'tour', '3D Walk'], ['doll', 'layers', 'Dollhouse']].filter(Boolean);
  return html`<main class=${cx('tourview', fs && 'tour-fs')} ref=${wrap}>
    <div class="tour-stage" ref=${host} key=${engine + attempt}></div>
    ${!ready && !failed && html`<div class="tour-loading" role="status"><span class="spin lg"></span><b>${engine === 'pano' ? 'Loading 360° photos…' : 'Building the 3D interior…'}</b><span>${p.title}</span></div>`}
    ${loadingRoom && ready && html`<div class="walking" role="status">Loading ${loadingRoom}…</div>`}
    ${failed && html`<div class="tour-fail"><${Icon} n="tour" s=${36} /><h3>The virtual tour couldn’t start</h3><p>Your browser or device couldn’t start the viewer (it needs WebGL). The listing photos are still available.</p><div class="modal-f" style=${{ justifyContent: 'center' }}><button type="button" class="btn ghost" onClick=${() => setAttempt(a => a + 1)}>Try again</button><button type="button" class="btn primary" onClick=${exit}>Back to listing</button></div></div>`}
    <header class="tour-top">
      <button type="button" class="tbtn" onClick=${exit}><${Icon} n="arrowL" s=${18} /><span class="hide-sm">Back to listing</span></button>
      <div class="tour-title"><b>${mode === 'doll' ? 'Dollhouse view' : cur ? cur.name : 'Loading…'}</b><small>${mode === 'doll' ? html`<span>Drag to orbit · scroll to zoom · click a room to step inside</span>` : cur && html`<span>${dims.w.toFixed(1)} × ${dims.d.toFixed(1)} m · ${dims.area} m² · room ${idx + 1} of ${tourRooms.length}</span>`}<span class="sim"> · ${mode === 'photo' ? 'Sample 360° photos' : 'Simulated model'}</span></small></div>
      <div class="tour-actions">
        <button type="button" class=${cx('tbtn', auto && 'on')} onClick=${() => call('setAuto', !auto)} aria-pressed=${auto} disabled=${!ready || mode === 'doll'}><${Icon} n=${auto ? 'pause' : 'play'} s=${17} /><span class="hide-sm">${auto ? 'Pause' : 'Auto tour'}</span></button>
        <button type="button" class=${cx('tbtn sq', help && 'on')} onClick=${() => setHelp(!help)} aria-label="How to explore" aria-pressed=${help}><${Icon} n="help" s=${18} /></button>
        <button type="button" class="tbtn sq" onClick=${toggleFs} aria-label=${fs ? 'Exit full screen' : 'Full screen'}><${Icon} n=${fs ? 'fsx' : 'fs'} s=${18} /></button>
        <button type="button" class="tbtn sq" onClick=${exit} aria-label="Close tour"><${Icon} n="x" s=${18} /></button>
      </div>
    </header>
    <div class="tour-modes" role="radiogroup" aria-label="Tour mode">${modes.map(([k, ic, l]) => html`<button type="button" key=${k} role="radio" aria-checked=${mode === k} class=${mode === k ? 'on' : ''} onClick=${() => setMode(k)}><${Icon} n=${ic} s=${16} />${l}</button>`)}</div>
    <div class="tour-progress" aria-hidden="true"><i style=${{ width: Math.min(1, seen.size / tourRooms.length) * 100 + '%' }}></i></div>
    ${walking && mode !== 'photo' && html`<div class="walking" role="status">Walking to ${walking}…</div>`}
    ${hint && ready && !failed && !help && mode !== 'doll' && html`<button type="button" class="tour-hint" onClick=${() => setHint(false)}><span class="drag-ic"></span><span><b>${mode === 'photo' ? 'Drag to look around' : 'Walk with the arrows or W A S D'}</b><span>${mode === 'photo' ? 'Tap the circles on the floor or ▲ to move to the next room' : touch ? 'Use the Move joystick, tap the floor to walk there, drag to look' : 'Drag to look · tap the floor to walk there · floor arrows lead through doors'}</span></span></button>`}
    ${help && html`<${TourHelp} onClose=${() => setHelp(false)} />`}
    ${mode === 'photo' && ready && html`<p class="pano-credit">360° photography: Poly Haven (CC0). Illustrative rooms, not this property.</p>`}
    <div class="tour-side">
      <button type="button" class="tbtn sq" aria-label="Zoom in" onClick=${() => call('zoomBy', -8)} disabled=${mode === 'doll'}><${Icon} n="plus" s=${18} /></button>
      <span class="zoomv" aria-live="polite">${Math.round(72 / zoom * 100)}%</span>
      <button type="button" class="tbtn sq" aria-label="Zoom out" onClick=${() => call('zoomBy', 8)} disabled=${mode === 'doll'}><${Icon} n="minus" s=${18} /></button>
      <button type="button" class="tbtn sq" aria-label="Reset view" onClick=${() => call('resetView')} disabled=${mode === 'doll'}><${Icon} n="compass" s=${18} /></button>
    </div>
    ${mode !== 'doll' && ready && html`<${WalkPad} call=${call} mode=${mode} />`}
    ${mode === '3d' && ready && touch && html`<${Joystick} call=${call} />`}
    <div class=${cx('tour-plan', !plan && 'min')}>
      <button type="button" class="plan-h" onClick=${() => setPlan(!plan)} aria-expanded=${plan}><${Icon} n="plan" s=${16} />Floor plan<span class="plan-seen">${[...seen].filter(r => tourRooms.some(x => x.id === r)).length}/${tourRooms.length} seen</span><${Icon} n="chevD" s=${16} className=${plan ? '' : 'flip'} /></button>
      ${plan && html`<${FloorPlan} layout=${layout} room=${room} poseRef=${pose} seen=${seen} onPick=${r => { if (mode === 'photo' && !p.panos[r]) { toast('No 360° photo for this room — try 3D Walk'); return; } if (mode === 'doll') setMode('3d'); call('goTo', r); }} />`}
    </div>
    <nav class="tour-rooms" aria-label="Rooms">${tourRooms.map((r, i) => html`<button type="button" key=${r.id} class=${cx(r.id === room && mode !== 'doll' && 'on', seen.has(r.id) && 'seen')} aria-current=${r.id === room} onClick=${() => { if (mode === 'doll') setMode('3d'); call('goTo', r.id); }} disabled=${!ready}><span class="rn">${i + 1}</span>${r.name}</button>`)}</nav>
  </main>`;
}

/* ---------- messages ---------- */
function Messages() {
  const { threads, sendMessage, markRead, go } = useApp();
  const [open, setOpen] = useState(null); const [text, setText] = useState(''); const end = useRef();
  const sorted = [...threads].sort((a, b) => b.msgs[b.msgs.length - 1].t - a.msgs[a.msgs.length - 1].t);
  const wide = window.innerWidth > 860;
  const cur = open === '__none' ? null : threads.find(t => t.id === open) || (wide ? sorted[0] : null);
  useEffect(() => { if (cur) markRead(cur.id); end.current && end.current.scrollIntoView({ block: 'end' }); }, [cur && cur.id, cur && cur.msgs.length, cur && cur.typing]);
  const send = e => { e.preventDefault(); if (!text.trim() || !cur) return; sendMessage(cur.agent, cur.prop, text.trim(), 'atrium'); setText(''); };
  const time = t => { const d = new Date(t); return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
  return html`<main class="page band msgs-page">
    <div class="sec-h page-h"><div><h1>Messages</h1><p class="muted">Conversations with agents and owners · replies in this prototype are automatic</p></div></div>
    ${!threads.length ? html`<div class="empty"><${Icon} n="chat" s=${36} /><h3>No conversations yet</h3><p class="muted">Use “Contact” or “WhatsApp” on any listing to start one.</p><button type="button" class="btn primary" onClick=${() => go('search')}>Browse homes</button></div>` : html`
    <div class=${cx('msgs', cur && 'has-open')}>
      <ul class="threads" aria-label="Conversations">${sorted.map(t => { const a = personById(t.agent) || { name: 'Advertiser' }, p = byId(t.prop), last = t.msgs[t.msgs.length - 1]; return html`<li key=${t.id}><button type="button" class=${cx('thread', cur && cur.id === t.id && 'on')} onClick=${() => setOpen(t.id)}><${Avatar} name=${a.name} tone=${a.tone} /><span class="th-body"><span class="th-top"><b>${a.name}</b><small>${time(last.t)}</small></span><small class="th-prop">${p ? p.title : 'Listing removed'}${a.kind === 'owner' ? ' · Owner' : ''}</small><span class="th-last">${last.me ? 'You: ' : ''}${last.ch === 'whatsapp' ? '(WhatsApp) ' : ''}${last.text}</span></span>${t.unread > 0 && html`<i class="unread" aria-label=${t.unread + ' unread'}>${t.unread}</i>`}</button></li>`; })}</ul>
      ${cur ? (() => { const a = personById(cur.agent) || { name: 'Advertiser', langs: [] }, p = byId(cur.prop); return html`<section class="chat" aria-label=${'Conversation with ' + a.name}>
        <header class="chat-h"><button type="button" class="icon-btn back-sm" aria-label="Back to conversations" onClick=${() => setOpen('__none')}><${Icon} n="arrowL" /></button><${Avatar} name=${a.name} tone=${a.tone} size=${38} /><div><b>${a.name}</b><small>${a.kind === 'owner' ? 'Private owner' : a.agency} · ${respText(a)}</small></div>
          ${p && html`<button type="button" class="prop-pill" onClick=${() => go('listing-' + p.id)}><img src=${photoOf(p, 0)} alt="" /><span>${p.title}</span></button>`}</header>
        <div class="chat-body" aria-live="polite">${cur.msgs.map((m, k) => html`<div key=${k} class=${cx('bubble', m.me && 'me', m.ch === 'whatsapp' && 'wa-b')}>${m.ch === 'whatsapp' && html`<span class="ch-tag"><${Icon} n="whatsapp" s=${12} />WhatsApp (simulated)</span>`}<p>${m.text}</p><small>${time(m.t)}${m.me ? ' · Sent' : ''}</small></div>`)}${cur.typing && html`<div class="bubble typing" aria-label="Typing"><i></i><i></i><i></i></div>`}<div ref=${end}></div></div>
        <form class="composer" onSubmit=${send}><input id="chat-input" value=${text} onInput=${e => setText(e.target.value)} placeholder=${'Message ' + a.name.split(' ')[0]} aria-label="Message" autocomplete="off" /><button type="submit" class="btn primary sq" aria-label="Send" disabled=${!text.trim()}><${Icon} n="send" s=${18} /></button></form>
      </section>`; })() : null}
    </div>`}
  </main>`;
}

/* ---------- trust explainer ---------- */
function TrustPage() {
  const { go } = useApp();
  return html`<main class="page band trust">
    <div class="page-h"><p class="eyebrow dark">How Atrium works</p><h1>Transparent listings, explained</h1><p class="muted lead">Atrium shows exactly what was checked about each listing — and what wasn’t — so you can decide which homes deserve a visit.</p></div>
    <section><h2>Four separate verification checks</h2><div class="trust-grid">${VERIFY.map(v => html`<div class="trust-card" key=${v.k}><span class="v-ic on"><${Icon} n=${v.icon} s=${22} /></span><b>${v.label}</b><p>${v.what}</p><p class="muted">${v.not}</p></div>`)}</div>
      <p class="muted">A listing is labelled <b>Verified</b> only when the advertiser’s identity is verified <i>and</i> the property was visited or its documents were reviewed.</p></section>
    <section><h2>Freshness and expiry</h2><ul class="trust-list"><li><span class="fresh fr-fresh"><i></i>Confirmed within 7 days</span> The advertiser confirmed the property is still available this week.</li><li><span class="fresh fr-ok"><i></i>Confirmed 1–4 weeks ago</span> Probably available — ask before visiting.</li><li><span class="fresh fr-stale"><i></i>Stale</span> Not confirmed for over 30 days. Listings expire after 90 days unless renewed.</li></ul></section>
    <section><h2>Owner or agent, always labelled</h2><p>Every listing shows whether it is advertised by a private owner or an agency agent, with their response rate, typical reply time and recent activity.</p></section>
    <section><h2>Listing quality score</h2><p>Each listing gets a completeness score out of 100 from eight checks: title, description, photos, full location, price, property details, features and contact details. Advertisers see what’s missing while they create the listing.</p></section>
    <section><h2>Reports and duplicates</h2><p>Anyone can report a listing as unavailable, wrongly priced, misleading, duplicated or suspicious. Likely duplicates (same area and type, size within 6%, price within 10%) are flagged on the listing.</p></section>
    <div class="callout"><${Icon} n="info" s=${18} /><span><b>About this prototype.</b> All listings, advertisers, verification records, metrics and 3D walkthroughs are simulated sample data. Atrium verification is never a legal title search and does not guarantee ownership, title validity, property safety or legal compliance.</span></div>
    <button type="button" class="btn primary" onClick=${() => go('search')}>Start searching</button>
  </main>`;
}
function NotFound() { const { go } = useApp(); return html`<main class="page"><div class="empty"><${Icon} n="building" s=${36} /><h3>We couldn’t find that page</h3><p class="muted">The listing may have been removed or the link is incomplete.</p><button type="button" class="btn primary" onClick=${() => go('explore')}>Go to Explore</button></div></main>`; }
