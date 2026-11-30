'use client';
import { useApp } from './context';
import { cx, plural } from '../domain/format';
import { byId, photoOf } from '../domain/listing';
import { NotificationList } from '../features/notifications/Notifications';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../ui/icons';
import { Avatar, useOutside } from '../ui/primitives';

/* ---------- navigation shell ---------- */
export const NAV: any[] = [['explore', 'Explore', 'home'], ['search', 'Search', 'search'], ['saved', 'Saved', 'heart'], ['messages', 'Messages', 'chat'], ['profile', 'Profile', 'user']];
export function TopNav() {
  const { route, go, favs, user, unread, signOut, unreadNotifs, compare } = useApp(); const [menu, setMenu] = useState(false); const [bell, setBell] = useState(false);
  const mref = useRef<any>(null), bref = useRef<any>(null); useOutside(mref, menu, () => setMenu(false)); useOutside(bref, bell, () => setBell(false));
  const base = route.split('-')[0];
  return (<header className="topnav"><div className="topnav-in">
    <button type="button" className="brand" onClick={() => go('explore')} aria-label="Atrium home"><span className="logo"></span>Atrium</button>
    <nav aria-label="Main">{NAV.slice(0, 4).map(([id, t]) => (<button type="button" key={id} className={cx('navlink', (base === id || (id === 'saved' && base === 'collection')) && 'on')} aria-current={base === id ? 'page' : null} onClick={() => go(id)}>{t}{id === 'saved' && favs.length > 0 && (<span className="count">{favs.length}</span>)}{id === 'messages' && unread > 0 && (<span className="count">{unread}</span>)}</button>))}
      <button type="button" className={cx('navlink', base === 'compare' && 'on')} onClick={() => go('compare')}>Compare{compare.length > 0 && (<span className="count">{compare.length}</span>)}</button></nav>
    <div className="nav-r">
      <button type="button" className="btn ghost sm list-btn" onClick={() => go('sell')}><Icon n="plus" s={16} /><span>List a property</span></button>
      <div className="menu-wrap" ref={bref}><button type="button" className="icon-btn bell" aria-label={`Notifications${unreadNotifs ? `, ${unreadNotifs} unread` : ''}`} aria-expanded={bell} onClick={() => window.innerWidth < 640 ? go('notifications') : setBell(!bell)}><Icon n="bell" />{unreadNotifs > 0 && (<i className="dot">{unreadNotifs}</i>)}</button>
        {bell && (<div className="menu notif-pop"><NotificationList compact onPick={() => setBell(false)} /></div>)}</div>
      <div className="menu-wrap" ref={mref}><button type="button" className="me" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Avatar name={user.name} photo={user.photo} size={34} /><span className="me-name">{user.name.split(' ')[0]}</span><Icon n="chevD" s={16} /></button>
        {menu && (<div className="menu" role="menu">{[['profile', 'user', 'Profile'], ['my-listings', 'building', 'My listings'], ['visits', 'calendar', 'Visits'], ['saved', 'heart', 'Saved & collections'], ['compare', 'compare', 'Compare']].map(([r, ic, t]) => (<button key={r} role="menuitem" type="button" onClick={() => { setMenu(false); go(r); }}><Icon n={ic} s={18} />{t}</button>))}<hr /><button role="menuitem" type="button" onClick={() => { setMenu(false); signOut(); }}><Icon n="logout" s={18} />Log out</button></div>)}</div>
    </div>
  </div></header>);
}
export function BottomNav() {
  const { route, go, favs, unread } = useApp(); const base = route.split('-')[0];
  return (<nav className="bottomnav" aria-label="Main">{NAV.map(([id, t, ic]) => (<button type="button" key={id} className={base === id || (id === 'saved' && base === 'collection') ? 'on' : ''} aria-current={base === id ? 'page' : null} onClick={() => go(id)}><span className="bn-ic"><Icon n={ic} s={22} />{id === 'saved' && favs.length > 0 && (<i>{favs.length}</i>)}{id === 'messages' && unread > 0 && (<i>{unread}</i>)}</span>{t}</button>))}</nav>);
}
export function CompareTray() {
  const { compare, go, route, setCompare } = useApp();
  const show = compare.length > 0 && !/^(compare|tour|sell)/.test(route);
  useEffect(() => { document.body.classList.toggle('has-tray', show); return () => document.body.classList.remove('has-tray'); }, [show]);
  if (!show) return null;
  const ps = compare.map(byId).filter(Boolean);
  return (<div className={cx('cmp-tray', route.startsWith('listing') && 'on-detail')} role="region" aria-label="Comparison tray"><div className="cmp-thumbs">{ps.map(p => (<img key={p.id} src={photoOf(p, 0)} alt={p.title} title={p.title} />))}</div>
    <span><b>{plural(ps.length, 'home')}</b> to compare</span><button type="button" className="btn primary sm" onClick={() => go('compare')} disabled={ps.length < 2}>{ps.length < 2 ? 'Add one more' : 'Compare'}</button><button type="button" className="icon-btn" aria-label="Clear comparison" onClick={() => setCompare([])}><Icon n="x" s={18} /></button></div>);
}
export function Footer() {
  const { go } = useApp();
  return (<footer className="foot"><div className="foot-in"><div className="brand"><span className="logo"></span>Atrium</div><p className="muted tiny">Explore. Verify. Compare. Walk through.</p>
    <p className="muted tiny foot-note"><Icon n="info" s={14} />Prototype. Every listing, advertiser, price, verification, metric and 3D tour shown here is simulated sample data, not a real offer.</p>
    <div className="foot-links"><button type="button" className="link sm" onClick={() => go('sell')}>List a property</button><button type="button" className="link sm" onClick={() => go('trust')}>How verification works</button><button type="button" className="link sm" onClick={() => go('profile')}>Account</button></div></div></footer>);
}
