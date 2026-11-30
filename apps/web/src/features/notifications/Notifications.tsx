'use client';
import type { AnyProps } from '../../ui/types';
import { useApp } from '../../app-shell/context';
import { cx } from '../../domain/format';
import { Icon, NOTIF_IC } from '../../ui/icons';

export function NotificationList({ compact, onPick }: AnyProps) {
  const { notifications, markNotif, markAllNotifs, clearNotifs, go } = useApp();
  const list = compact ? notifications.slice(0, 6) : notifications;
  const t = ts => { const m = Math.round((Date.now() - ts) / 6e4); return m < 1 ? 'now' : m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' d'; };
  return (<div className="notifs">
    <div className="nf-h"><b>Notifications</b><span>{notifications.some(n => !n.read) && (<button type="button" className="link sm" onClick={markAllNotifs}>Mark all read</button>)}{!compact && notifications.length > 0 && (<button type="button" className="link sm" onClick={clearNotifs}>Clear all</button>)}</span></div>
    {!list.length ? (<p className="muted nf-empty">You’re all caught up.</p>) : (<ul>{list.map(n => (<li key={n.id}><button type="button" className={cx('nf', !n.read && 'unread')} onClick={() => { markNotif(n.id); onPick && onPick(); n.link && go(n.link); }}><span className="nf-ic"><Icon n={NOTIF_IC[n.kind] || 'bell'} s={17} /></span><span className="nf-b"><b>{n.title}</b><small>{n.body}</small></span><small className="nf-t">{t(n.t)}</small></button></li>))}</ul>)}
    {compact && (<button type="button" className="link sm nf-all" onClick={() => { onPick && onPick(); go('notifications'); }}>See all notifications</button>)}
  </div>);
}
export function NotificationsPage() { return (<main className="page band narrow"><div className="page-h"><h1>Notifications</h1><p className="muted">Saved-search matches, price changes, visits and messages. Market updates in this prototype are simulated.</p></div><div className="panel"><NotificationList /></div></main>); }
