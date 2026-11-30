'use client';
import { useApp } from '../../app-shell/context';
import { cx } from '../../domain/format';
import { byId, personById, photoOf } from '../../domain/listing';
import { respText } from '../listings/actions';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../ui/icons';
import { Avatar } from '../../ui/primitives';

/* ---------- messages ---------- */
export function Messages() {
  const { threads, sendMessage, markRead, go } = useApp();
  const [open, setOpen] = useState<any>(null); const [text, setText] = useState(''); const end = useRef<any>(null);
  const sorted = [...threads].sort((a, b) => b.msgs[b.msgs.length - 1].t - a.msgs[a.msgs.length - 1].t);
  const wide = window.innerWidth > 860;
  const cur = open === '__none' ? null : threads.find(t => t.id === open) || (wide ? sorted[0] : null);
  useEffect(() => { if (cur) markRead(cur.id); end.current && end.current.scrollIntoView({ block: 'end' }); }, [cur && cur.id, cur && cur.msgs.length, cur && cur.typing]);
  const send = e => { e.preventDefault(); if (!text.trim() || !cur) return; sendMessage(cur.agent, cur.prop, text.trim(), 'atrium'); setText(''); };
  const time = t => { const d = new Date(t); return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
  return (<main className="page band msgs-page">
    <div className="sec-h page-h"><div><h1>Messages</h1><p className="muted">Conversations with agents and owners · replies in this prototype are automatic</p></div></div>
    {!threads.length ? (<div className="empty"><Icon n="chat" s={36} /><h3>No conversations yet</h3><p className="muted">Use “Contact” or “WhatsApp” on any listing to start one.</p><button type="button" className="btn primary" onClick={() => go('search')}>Browse homes</button></div>) : (<div className={cx('msgs', cur && 'has-open')}>
      <ul className="threads" aria-label="Conversations">{sorted.map(t => { const a: any = personById(t.agent) || { name: 'Advertiser' }, p = byId(t.prop), last = t.msgs[t.msgs.length - 1]; return (<li key={t.id}><button type="button" className={cx('thread', cur && cur.id === t.id && 'on')} onClick={() => setOpen(t.id)}><Avatar name={a.name} tone={a.tone} /><span className="th-body"><span className="th-top"><b>{a.name}</b><small>{time(last.t)}</small></span><small className="th-prop">{p ? p.title : 'Listing removed'}{a.kind === 'owner' ? ' · Owner' : ''}</small><span className="th-last">{last.me ? 'You: ' : ''}{last.ch === 'whatsapp' ? '(WhatsApp) ' : ''}{last.text}</span></span>{t.unread > 0 && (<i className="unread" aria-label={t.unread + ' unread'}>{t.unread}</i>)}</button></li>); })}</ul>
      {cur ? (() => { const a: any = personById(cur.agent) || { name: 'Advertiser', langs: [] }, p = byId(cur.prop); return (<section className="chat" aria-label={'Conversation with ' + a.name}>
        <header className="chat-h"><button type="button" className="icon-btn back-sm" aria-label="Back to conversations" onClick={() => setOpen('__none')}><Icon n="arrowL" /></button><Avatar name={a.name} tone={a.tone} size={38} /><div><b>{a.name}</b><small>{a.kind === 'owner' ? 'Private owner' : a.agency} · {respText(a)}</small></div>
          {p && (<button type="button" className="prop-pill" onClick={() => go('listing-' + p.id)}><img src={photoOf(p, 0)} alt="" /><span>{p.title}</span></button>)}</header>
        <div className="chat-body" aria-live="polite">{cur.msgs.map((m, k) => (<div key={k} className={cx('bubble', m.me && 'me', m.ch === 'whatsapp' && 'wa-b')}>{m.ch === 'whatsapp' && (<span className="ch-tag"><Icon n="whatsapp" s={12} />WhatsApp (simulated)</span>)}<p>{m.text}</p><small>{time(m.t)}{m.me ? ' · Sent' : ''}</small></div>))}{cur.typing && (<div className="bubble typing" aria-label="Typing"><i></i><i></i><i></i></div>)}<div ref={end}></div></div>
        <form className="composer" onSubmit={send}><input id="chat-input" value={text} onInput={e => setText(e.currentTarget.value)} placeholder={'Message ' + a.name.split(' ')[0]} aria-label="Message" autoComplete="off" /><button type="submit" className="btn primary sq" aria-label="Send" disabled={!text.trim()}><Icon n="send" s={18} /></button></form>
      </section>); })() : null}
    </div>)}
  </main>);
}
