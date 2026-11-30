/**
 * Routing for the Atrium web app.
 *
 * Screens refer to places with short route keys ("explore", "listing-p01", "tour-p01",
 * "collection-abc?invite=x"). This module turns those keys into URLs and back.
 *
 * Two strategies, chosen at build time:
 *  - "path"  real URLs (/listing/p01). Used on Vercel: listing pages get server-rendered
 *            metadata so they show up on Google and preview nicely on WhatsApp.
 *  - "hash"  #/listing/p01. Used for the static prototype build, which is served from
 *            plain files with no server to answer deep links.
 */
export type RouteMode = 'hash' | 'path';

export const ROUTE_MODE: RouteMode = process.env.NEXT_PUBLIC_ROUTE_MODE === 'path' ? 'path' : 'hash';

/** Route keys whose name itself contains a dash (so it is not "base-argument"). */
const COMPOUND = new Set(['my-listings']);

/** "listing-p01?x=1" -> "/listing/p01?x=1" ; "explore" -> "/" */
export function routeToPath(route: string): string {
  const [key, query] = splitQuery(route);
  if (!key || key === 'explore') return '/' + (query ? '?' + query : '');
  let path: string;
  if (COMPOUND.has(key)) path = '/' + key;
  else {
    const i = key.indexOf('-');
    path = i < 0 ? '/' + key : '/' + key.slice(0, i) + '/' + encodeURIComponent(key.slice(i + 1));
  }
  return path + (query ? '?' + query : '');
}

/** "/listing/p01" + "?x=1" -> "listing-p01?x=1" ; "/" -> "explore" */
export function pathToRoute(pathname: string, search = ''): string {
  const parts = pathname.replace(/\/+$/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const q = search.replace(/^\?/, '');
  let key: string;
  if (!parts.length) key = 'explore';
  else if (parts.length === 1) key = parts[0];
  else key = parts[0] + '-' + parts.slice(1).join('-');
  return q ? key + '?' + q : key;
}

function splitQuery(route: string): [string, string] {
  const i = route.indexOf('?');
  return i < 0 ? [route, ''] : [route.slice(0, i), route.slice(i + 1)];
}

/** The URL a route lives at, in the current routing mode (relative to the site root). */
export function routeToUrl(route: string, mode: RouteMode = ROUTE_MODE): string {
  const p = routeToPath(route);
  return mode === 'path' ? p : '#' + p;
}

/** Read the current route from the browser location. */
export function currentRoute(mode: RouteMode = ROUTE_MODE): string {
  if (typeof window === 'undefined') return 'explore';
  if (mode === 'path') return pathToRoute(window.location.pathname, window.location.search);
  const h = window.location.hash.replace(/^#/, '');
  if (!h) return 'explore';
  if (h.startsWith('/')) { const [p, q = ''] = h.split('?'); return pathToRoute(p, q); }
  return h; // old-style links: #listing-p01
}

const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

/** Go to a route. Returns false if already there. */
export function navigate(route: string, opts: { replace?: boolean; mode?: RouteMode } = {}): boolean {
  const mode = opts.mode ?? ROUTE_MODE;
  if (currentRoute(mode) === route) return false;
  const url = routeToUrl(route, mode);
  if (mode === 'path') {
    window.history[opts.replace ? 'replaceState' : 'pushState'](null, '', url);
    emit();
  } else if (opts.replace) {
    window.history.replaceState(null, '', url);
    emit();
  } else {
    window.location.hash = url.slice(1); // fires hashchange
  }
  return true;
}

/** Subscribe to route changes (back/forward buttons and navigate()). */
export function onRouteChange(cb: () => void): () => void {
  listeners.add(cb);
  const ev = ROUTE_MODE === 'path' ? 'popstate' : 'hashchange';
  window.addEventListener(ev, cb);
  return () => { listeners.delete(cb); window.removeEventListener(ev, cb); };
}

/** Absolute link to a route, for sharing. */
export function shareLink(route: string): string {
  const origin = typeof window === 'undefined' ? '' : window.location.origin + (ROUTE_MODE === 'hash' ? window.location.pathname : '');
  return origin + routeToUrl(route);
}

/** Go back in history, or to Explore when there is nothing to go back to. */
export function goBack(fallback = 'explore'): void {
  if (typeof window !== 'undefined' && window.history.length > 1) window.history.back();
  else navigate(fallback);
}
