import { PROPS } from '../data/seed';
import type { Listing } from './types';
import { priceText } from './format';

const photo = (u: string, w = 1200) => `https://images.unsplash.com/photo-${u}?auto=format&fit=crop&w=${w}&q=72`;

/** Title, description and preview image for a listing page (used for search engines and link previews). */
export function listingMeta(id: string): { title: string; description: string; image?: string } | null {
  const p = (PROPS as Listing[]).find(x => x.id === id);
  if (!p) return null;
  const where = [p.hood, p.city].filter(Boolean).join(', ');
  const rooms = p.type === 'Land' ? `${p.size || p.plot} m²` : `${p.beds} bed · ${p.baths} bath · ${p.size} m²`;
  return {
    title: `${p.title} — ${priceText(p)} · Atrium`,
    description: `${p.type} ${p.deal === 'rent' ? 'for rent' : 'for sale'} in ${where}. ${rooms}.${p.tour ? ' Walk through it in 3D.' : ''}`,
    image: p.gallery && p.gallery[0] ? photo(p.gallery[0].u) : undefined,
  };
}
