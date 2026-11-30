'use client';
import type { AnyProps } from './types';
import { cx } from '../domain/format';

/* ---------- icons (one consistent 24px stroke set) ---------- */
export const IC: Record<string, any> = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z',
  chat: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  bed: 'M3 18V6M3 13h18v5M21 13a3 3 0 0 0-3-3h-7v3M7 12a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z', bath: 'M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM6 12V6a2 2 0 0 1 3.6-1.2M7 19l-1 2M17 19l1 2',
  area: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  tour: 'M21 12c0 2.2-4 4-9 4s-9-1.8-9-4 4-4 9-4 9 1.8 9 4zM14 14l2 2-2 2M12 8V4', map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01', sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  x: 'M6 6l12 12M18 6 6 18', chevL: 'M15 6l-6 6 6 6', chevR: 'M9 6l6 6-6 6', chevD: 'M6 9l6 6 6-6', chevU: 'M6 15l6-6 6 6', arrowL: 'M19 12H5M11 18l-6-6 6-6', arrowR: 'M5 12h14M13 6l6 6-6 6',
  arrowUp: 'M12 19V5M5 12l7-7 7 7', arrowDown: 'M12 5v14M5 12l7 7 7-7',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', eyeOff: 'M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4', phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2', mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13', fs: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', fsx: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', play: 'M7 5l12 7-12 7z', pause: 'M8 5v14M16 5v14', logout: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z', check: 'M5 12l5 5 9-10', send: 'M4 12 20 4l-6 16-2-7z', locate: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3',
  car: 'M5 16h14M5 16v3M19 16v3M4 16l2-6h12l2 6M7.5 13h.01M16.5 13h.01', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  plan: 'M3 3h18v18H3zM3 12h8M11 3v6M15 12v9M15 16h6', building: 'M5 21V5l7-2v18M12 7h7v14M8 8h1M8 12h1M8 16h1M15 11h1M15 15h1M3 21h18', trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3M5 11a7 7 0 0 0 14 0M12 18v3', micOff: 'M3 3l18 18M9 9v3a3 3 0 0 0 5 2.2M15 9.3V6a3 3 0 0 0-5.8-1M5 11a7 7 0 0 0 11.9 5M19 11a7 7 0 0 1-.6 2.8M12 18v3', follow: 'M5 12h11M12 7l5 5-5 5M19 5v14',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0', copy: 'M8 8h12v12H8zM4 16V4h12', video: 'M3 7h12v10H3zM15 10l6-3v10l-6-3', walk: 'M13 4a1.5 1.5 0 1 0 0-.01M10 21l2-6 3 3v3M9 12l2-4 4 2 2 3M8 9l-2 3',
  pool: 'M3 18c2 0 2-1 4.5-1s2.5 1 4.5 1 2-1 4.5-1 2.5 1 4.5 1M7 15V5a2 2 0 0 1 4 0M13 15V5a2 2 0 0 1 4 0M7 9h6', leaf: 'M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l7-7', fire: 'M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-3 5-3 8a6 6 0 0 0 6 6z',
  bolt: 'M13 3 5 14h6l-1 7 8-11h-6z', wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01', snow: 'M12 2v20M4 6l16 12M20 6 4 18', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', elevator: 'M5 3h14v18H5zM9 9l1.5-2L12 9M9 15l1.5 2 1.5-2M15 8v8',
  sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4', sea: 'M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M12 3v6M9 6l3-3 3 3',
  gym: 'M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12', box: 'M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10',
  shieldCheck: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5', userCheck: 'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 12.5-4.3M16 18l2 2 4-4',
  pinCheck: 'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM9 9.5l2 2 4-4', circleCheck: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 12l2.5 2.5 4.5-5',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2', doc: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5', flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  compare: 'M4 4h6v16H4zM14 4h6v16h-6M7 9v6M17 9v6', folder: 'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z', folderPlus: 'M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM12 10.5v5M9.5 13h5',
  whatsapp: 'M20 12a8 8 0 0 1-11.8 7L4 20l1.1-4A8 8 0 1 1 20 12zM9.2 8.5c-.3 2.8 2.3 5.9 5.6 6.2l.9-1.4-1.9-1-.9.9c-1-.5-1.9-1.4-2.4-2.4l.9-.9-.9-1.9z',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3', edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9.5h.01',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5h.01', refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7', users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2', globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  camera: 'M4 7h3l2-3h6l2 3h3v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', store: 'M4 9l1.5-5h13L20 9M4 9h16v2a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0M5 12v8h14v-8M10 20v-5h4v5',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8h.01', trendDown: 'M3 7l7 7 4-4 7 7M21 11v6h-6', dots: 'M5 12h.01M12 12h.01M19 12h.01', help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01',
  ruler: 'M3 17 17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2', sofa: 'M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M3 11a2 2 0 0 1 2 2v2h14v-2a2 2 0 1 1 4 0v5H1v-5a2 2 0 0 1 2-2zM5 18v2M19 18v2',
  layers: 'M12 3 2 8l10 5 10-5zM2 13l10 5 10-5', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', door: 'M6 21V3h12v18M3 21h18M14 12h.01',
};
export function Icon({ n, s = 20, w = 1.7, className, fill }: AnyProps) {
  return (<svg className={cx('ic', className)} width={s} height={s} viewBox="0 0 24 24" fill={fill || 'none'} stroke="currentColor" stroke-width={w} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={IC[n] || IC.check} /></svg>);
}
export const AMEN_ICON: Record<string, any> = { 'Swimming pool': 'pool', Pool: 'pool', Garden: 'leaf', Fireplace: 'fire', 'Solar panels': 'bolt', 'Solar water heating': 'sun', Garage: 'car', 'Covered parking': 'car', Parking: 'car', 'Fibre internet': 'wifi', 'Air conditioning': 'snow', 'Security system': 'shield', Elevator: 'elevator', 'Private elevator': 'elevator', '24/7 generator': 'bolt', 'Sea view': 'sea', Gym: 'gym', Storage: 'box', 'Storage room': 'box', 'Private terrace': 'sun', Terrace: 'sun', Balcony: 'sun', 'Smart home': 'wifi', 'Road access': 'car', 'Electricity at boundary': 'bolt', 'Street frontage': 'store', 'Accessible entrance': 'door', Furnished: 'sofa' };
export const TYPE_ICON: Record<string, any> = { Apartment: 'building', House: 'home', Villa: 'leaf', Penthouse: 'layers', Land: 'area', Commercial: 'store' };
export const NEAR_IC: Record<string, any> = { school: 'building', hospital: 'plus', shop: 'box', uni: 'layers', beach: 'sea' };
/* ---------- notifications ---------- */
export const NOTIF_IC: Record<string, any> = { search: 'bell', listing: 'plus', price: 'trendDown', visit: 'calendar', message: 'chat', update: 'refresh', collab: 'users', welcome: 'home', report: 'flag' };
