'use client';
import type { AnyProps } from '../../ui/types';
import { shareLink } from '../../app-shell/router';
import { useApp } from '../../app-shell/context';
import { cx, priceText } from '../../domain/format';
import { personOf, photoOf } from '../../domain/listing';
import { useState } from 'react';
import { Icon } from '../../ui/icons';
import { Avatar, Modal, Seg } from '../../ui/primitives';

/* ---------- contact, WhatsApp, visits, report, share ---------- */
export const respText = a => a.respHrs == null ? 'New advertiser' : a.respHrs < 1 ? 'Usually replies within an hour' : `Usually replies within ${Math.round(a.respHrs)} hours`;
export function ContactModal({ p, onClose, preset }: AnyProps) {
  const { user, prefs, sendMessage, go, LANG_MSG } = useApp(); const a = personOf(p); const tmpl = LANG_MSG && LANG_MSG[prefs.commLang];
  const [f, setF] = useState<any>({ name: user.name, email: user.email, phone: prefs.sharePhone ? (user.phone || '') : '', text: preset || (tmpl ? tmpl(a.name.split(' ')[0], p) : `Hi ${a.name.split(' ')[0]}, I’m interested in ${p.title} (ATR-${p.id.replace(/\D/g, '').padStart(4, '0')}). Is it still available, and could you share more details?`), via: 'message' });
  const [err, setErr] = useState<any>({}), [done, setDone] = useState(false);
  const set = k => e => { setF({ ...f, [k]: e.currentTarget.value }); setErr({ ...err, [k]: '' }); };
  const send = e => {
    e.preventDefault(); const E: Record<string, any> = {};
    if (!f.name.trim()) E.name = 'Enter your name.'; if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) E.email = 'Check this email address.';
    if (!f.email && !f.phone) E.email = 'Add an email or a phone number so they can reply.'; if (f.via === 'call' && !f.phone) E.phone = 'Add a phone number for a call back.';
    if (f.text.trim().length < 10) E.text = 'Write a short message (10+ characters).';
    if (Object.keys(E).length) return setErr(E);
    sendMessage(a.id, p.id, f.text.trim() + (f.via === 'call' ? `\n\nPlease call me back on ${f.phone}.` : ''), 'atrium'); setDone(true);
  };
  const e = k => err[k] && (<span className="ferr" role="alert">{err[k]}</span>);
  return (<Modal title={done ? 'Message sent' : 'Contact ' + (a.kind === 'owner' ? 'the owner' : 'the agent')} onClose={onClose}>
    {done ? (<div className="modal-b center"><span className="ok-dot"><Icon n="check" /></span><p>Your message is in your conversation with <b>{a.name}</b>. {respText(a)} (simulated — replies in this prototype arrive within seconds).</p><div className="modal-f"><button type="button" className="btn ghost" onClick={onClose}>Keep browsing</button><button type="button" className="btn primary" onClick={() => { onClose(); go('messages'); }}>Open messages</button></div></div>) : (<form className="modal-b" onSubmit={send} noValidate>
      <div className="agent-mini"><Avatar name={a.name} tone={a.tone} /><div><b>{a.name}</b><small>{a.kind === 'owner' ? 'Private owner' : a.agency} · {respText(a)}</small></div></div>
      <div className="two"><label className="field sm"><span>Your name</span><input id="c-name" value={f.name} onInput={set('name')} autoComplete="name" />{e('name')}</label><label className="field sm"><span>Email</span><input id="c-email" type="email" value={f.email} onInput={set('email')} autoComplete="email" />{e('email')}</label></div>
      <label className="field sm"><span>Phone (optional)</span><input id="c-phone" type="tel" value={f.phone} onInput={set('phone')} placeholder="+961 …" autoComplete="tel" />{e('phone')}</label>
      <Seg small label="How should they reply?" value={f.via} onChange={v => setF({ ...f, via: v })} options={[['message', 'Reply by message'], ['call', 'Call me back']]} />
      <label className="field"><span>Message</span><textarea id="c-msg" rows={5} value={f.text} onInput={set('text')}></textarea>{e('text')}</label>
      <div className="modal-f"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn primary"><Icon n="send" s={16} />Send message</button></div>
    </form>)}
  </Modal>);
}
export function WhatsAppModal({ p, onClose }: AnyProps) {
  const { sendMessage, go } = useApp(); const a = personOf(p);
  const [text, setText] = useState(`Hello ${a.name.split(' ')[0]}, I found ${p.title} on Atrium (ATR-${p.id.replace(/\D/g, '').padStart(4, '0')}). Is it still available?`); const [done, setDone] = useState(false);
  return (<Modal title={done ? 'Sent (simulated)' : 'WhatsApp ' + a.name.split(' ')[0]} onClose={onClose}>
    <div className="modal-b">
      <div className="wa"><div className="wa-h"><Avatar name={a.name} tone={a.tone} size={36} /><div><b>{a.name}</b><small>{a.whatsapp || a.phone}</small></div><Icon n="whatsapp" s={22} /></div>
        <div className="wa-body">{done ? (<div className="wa-msg me">{text}<small>✓✓</small></div>) : (<div className="wa-sys">Messages to this number would open in WhatsApp</div>)}</div>
        {!done && (<div className="wa-compose"><textarea id="wa-text" rows={3} value={text} onInput={e => setText(e.currentTarget.value)} aria-label="WhatsApp message"></textarea></div>)}</div>
      <p className="tiny muted"><Icon n="info" s={13} /> Simulation: nothing is sent to WhatsApp. The message is added to your Atrium conversation so you can follow it up.</p>
      <div className="modal-f">{done ? <><button type="button" className="btn ghost" onClick={onClose}>Close</button><button type="button" className="btn primary" onClick={() => { onClose(); go('messages'); }}>Open conversation</button></>
        : <><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button type="button" className="btn wa-btn" disabled={!text.trim()} onClick={() => { sendMessage(a.id, p.id, text.trim(), 'whatsapp'); setDone(true); }}><Icon n="whatsapp" s={18} />Send on WhatsApp</button></>}</div>
    </div></Modal>);
}
export const REPORT_REASONS: any[] = [['unavailable', 'No longer available'], ['price', 'Price is wrong'], ['misleading', 'Misleading photos or description'], ['duplicate', 'Duplicate of another listing'], ['scam', 'Suspected scam or fraud'], ['other', 'Something else']];
export function ReportModal({ p, onClose }: AnyProps) {
  const { reports, reportListing } = useApp(); const prev = reports.find(r => r.prop === p.id);
  const [reason, setReason] = useState(''), [note, setNote] = useState(''), [done, setDone] = useState(!!prev);
  return (<Modal title={done ? 'Report received' : 'Report this listing'} onClose={onClose}>
    {done ? (<div className="modal-b center"><span className="ok-dot"><Icon n="flag" /></span><p>Thanks. You reported this listing as <b>{(REPORT_REASONS.find(r => r[0] === (prev || {}).reason || r[0] === reason) || [, 'an issue'])[1].toLowerCase()}</b>{prev ? ' on ' + new Date(prev.t).toLocaleDateString('en-GB') : ''}. Reports are reviewed within 48 hours and advertisers must reconfirm or correct the listing (simulated).</p><div className="modal-f"><button type="button" className="btn primary" onClick={onClose}>Done</button></div></div>) : (<form className="modal-b" onSubmit={e => { e.preventDefault(); if (!reason) return; reportListing(p.id, reason, note.trim()); setDone(true); }}>
      <fieldset className="radios"><legend className="sr">Reason</legend>{REPORT_REASONS.map(([k, l]) => (<label key={k} className={cx('radio', reason === k && 'on')}><input type="radio" name="reason" value={k} checked={reason === k} onChange={() => setReason(k)} /><span>{l}</span></label>))}</fieldset>
      <label className="field sm"><span>Details (optional)</span><textarea id="r-note" rows={3} value={note} onInput={e => setNote(e.currentTarget.value)} placeholder="What did you notice?"></textarea></label>
      <div className="modal-f"><button type="button" className="btn ghost" onClick={onClose}>Cancel</button><button type="submit" className="btn primary" disabled={!reason}>Send report</button></div>
    </form>)}</Modal>);
}
export function ShareModal({ p, onClose }: AnyProps) {
  const { toast, openCollect } = useApp(); const url = shareLink('listing-' + p.id); const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); toast('Link copied'); } catch (e) { const el = document.getElementById('share-url') as HTMLInputElement | null; el && el.select(); } };
  return (<Modal title="Share this listing" onClose={onClose}><div className="modal-b">
    <div className="share-prev"><img src={photoOf(p, 0)} alt="" /><div><b>{p.title}</b><small>{priceText(p)} · {p.hood}, {p.city}</small></div></div>
    <div className="inline"><input id="share-url" className="copybox" readOnly value={url} onFocus={e => e.currentTarget.select()} aria-label="Listing link" /><button type="button" className="btn primary sm" onClick={copy}><Icon n={copied ? 'check' : 'copy'} s={16} />{copied ? 'Copied' : 'Copy'}</button></div>
    <div className="share-opts">{navigator.share && (<button type="button" className="btn ghost sm" onClick={() => navigator.share({ title: p.title, url }).catch(() => { })}><Icon n="share" s={16} />Share via device</button>)}<button type="button" className="btn ghost sm" onClick={() => { onClose(); openCollect(p.id); }}><Icon n="folderPlus" s={16} />Add to a shared collection</button></div>
  </div></Modal>);
}
