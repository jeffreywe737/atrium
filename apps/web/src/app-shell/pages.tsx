'use client';
import { useApp } from './context';
import { VERIFY } from '../domain/listing';
import { Icon } from '../ui/icons';

/* ---------- trust explainer ---------- */
export function TrustPage() {
  const { go } = useApp();
  return (<main className="page band trust">
    <div className="page-h"><p className="eyebrow dark">How Atrium works</p><h1>Transparent listings, explained</h1><p className="muted lead">Atrium shows exactly what was checked about each listing — and what wasn’t — so you can decide which homes deserve a visit.</p></div>
    <section><h2>Four separate verification checks</h2><div className="trust-grid">{VERIFY.map(v => (<div className="trust-card" key={v.k}><span className="v-ic on"><Icon n={v.icon} s={22} /></span><b>{v.label}</b><p>{v.what}</p><p className="muted">{v.not}</p></div>))}</div>
      <p className="muted">A listing is labelled <b>Verified</b> only when the advertiser’s identity is verified <i>and</i> the property was visited or its documents were reviewed.</p></section>
    <section><h2>Freshness and expiry</h2><ul className="trust-list"><li><span className="fresh fr-fresh"><i></i>Confirmed within 7 days</span> The advertiser confirmed the property is still available this week.</li><li><span className="fresh fr-ok"><i></i>Confirmed 1–4 weeks ago</span> Probably available — ask before visiting.</li><li><span className="fresh fr-stale"><i></i>Stale</span> Not confirmed for over 30 days. Listings expire after 90 days unless renewed.</li></ul></section>
    <section><h2>Owner or agent, always labelled</h2><p>Every listing shows whether it is advertised by a private owner or an agency agent, with their response rate, typical reply time and recent activity.</p></section>
    <section><h2>Listing quality score</h2><p>Each listing gets a completeness score out of 100 from eight checks: title, description, photos, full location, price, property details, features and contact details. Advertisers see what’s missing while they create the listing.</p></section>
    <section><h2>Reports and duplicates</h2><p>Anyone can report a listing as unavailable, wrongly priced, misleading, duplicated or suspicious. Likely duplicates (same area and type, size within 6%, price within 10%) are flagged on the listing.</p></section>
    <div className="callout"><Icon n="info" s={18} /><span><b>About this prototype.</b> All listings, advertisers, verification records, metrics and 3D walkthroughs are simulated sample data. Atrium verification is never a legal title search and does not guarantee ownership, title validity, property safety or legal compliance.</span></div>
    <button type="button" className="btn primary" onClick={() => go('search')}>Start searching</button>
  </main>);
}
export function NotFound() { const { go } = useApp(); return (<main className="page"><div className="empty"><Icon n="building" s={36} /><h3>We couldn’t find that page</h3><p className="muted">The listing may have been removed or the link is incomplete.</p><button type="button" className="btn primary" onClick={() => go('explore')}>Go to Explore</button></div></main>); }
