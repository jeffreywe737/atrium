'use client';
import type { AnyProps } from '../../ui/types';
import { goBack } from '../../app-shell/router';
import { useApp } from '../../app-shell/context';
import { NotFound } from '../../app-shell/pages';
import { PROPS } from '../../data/seed';
import { originOf } from '../../domain/filters';
import { cx, haversine } from '../../domain/format';
import { personById } from '../../domain/listing';
import { ContactModal, WhatsAppModal } from '../listings/actions';
import { PropertyCard } from '../listings/components';
import { useState } from 'react';
import { Icon } from '../../ui/icons';
import { Avatar, SimNote } from '../../ui/primitives';

/* ---------- advertiser profile (agency agent or private owner) ---------- */
export function AgentPage({ id }: AnyProps) {
  const { go, filters } = useApp(); const a = personById(id); const origin = originOf(filters);
  const [modal, setModal] = useState<any>(null);
  if (!a) return (<NotFound />);
  const all = PROPS.filter(p => (p.advertiser || p.agent) === id).map(p => ({ ...p, dist: haversine(origin, p) }));
  const active = all.filter(p => p.status === 'available' || p.status === 'under-offer'), closed = all.filter(p => p.status === 'sold' || p.status === 'rented');
  const first = active[0] || all[0];
  return (<main className="page band agent-page">
    <button type="button" className="btn ghost sm" onClick={() => goBack()}><Icon n="arrowL" s={18} />Back</button>
    <section className="ap-head"><Avatar name={a.name} tone={a.tone} size={96} /><div className="ap-id"><h1>{a.name}</h1><p className="muted">{a.kind === 'owner' ? 'Private owner' : a.agency} · on Atrium since {a.joined}</p>
      <div className="ap-badges"><span className={cx('idv', a.verified && 'on')}><Icon n={a.verified ? 'userCheck' : 'user'} s={15} />{a.verified ? 'Identity verified' : 'Not verified yet'}</span>{a.kind === 'agent' && a.verified && (<span className="idv on"><Icon n="shieldCheck" s={15} />Verified business</span>)}<span className="muted tiny">Speaks {a.langs.join(', ')}</span></div>
      {first && (<div className="p-actions"><button type="button" className="btn primary sm" onClick={() => setModal('contact')}><Icon n="chat" s={16} />Message</button><button type="button" className="btn wa-btn sm" onClick={() => setModal('wa')}><Icon n="whatsapp" s={16} />WhatsApp</button><span className="tiny muted">{a.phone}</span></div>)}</div>
      <dl className="metrics ap-metrics"><div><dt>Response rate</dt><dd>{a.respRate != null ? a.respRate + '%' : '—'}</dd></div><div><dt>Replies within</dt><dd>{a.respHrs == null ? '—' : a.respHrs < 1 ? '1 h' : Math.round(a.respHrs) + ' h'}</dd></div><div><dt>Active listings</dt><dd>{active.length}</dd></div><div><dt>{a.kind === 'agent' ? 'Deals closed' : 'Closed on Atrium'}</dt><dd>{a.deals || closed.length}</dd></div></dl></section>
    <SimNote>Advertiser metrics are simulated for this prototype.</SimNote>
    <section><h2>Active listings · {active.length}</h2>{active.length ? (<div className="grid">{active.map(p => (<PropertyCard key={p.id} p={p} dist={p.dist} />))}</div>) : (<p className="muted">No active listings.</p>)}</section>
    {closed.length > 0 && (<section><h2>Recently closed · {closed.length}</h2><div className="grid">{closed.map(p => (<PropertyCard key={p.id} p={p} />))}</div></section>)}
    {modal === 'contact' && first && (<ContactModal p={first} onClose={() => setModal(null)} preset={`Hi ${a.name.split(' ')[0]}, I found your profile on Atrium. I’m looking for a property — could we talk?`} />)}
    {modal === 'wa' && first && (<WhatsAppModal p={first} onClose={() => setModal(null)} />)}
  </main>);
}
