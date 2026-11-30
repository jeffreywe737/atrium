import { describe, expect, it } from 'vitest';
import { applyFilters, defaultFilters, filterChips, switchDeal } from '../src/domain/filters';
import { routeToPath, pathToRoute } from '../src/app-shell/router';

describe('search filters', () => {
  it('purpose filter: all, for sale, for rent', () => {
    const all = applyFilters(defaultFilters('any')), buy = applyFilters(defaultFilters('buy')), rent = applyFilters(defaultFilters('rent'));
    expect(buy.every(p => p.deal === 'buy')).toBe(true);
    expect(rent.every(p => p.deal === 'rent')).toBe(true);
    expect(all.length).toBe(buy.length + rent.length);
  });
  it('switching purpose resets the price range to that purpose', () => {
    const f = switchDeal({ ...defaultFilters('buy'), priceMax: 300000 }, 'rent');
    expect(f.deal).toBe('rent'); expect(f.priceMax).toBe(10000);
  });
  it('combines filters', () => {
    const r = applyFilters({ ...defaultFilters('buy'), types: ['Villa'], beds: 3 });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every(p => p.type === 'Villa' && p.beds >= 3 && p.deal === 'buy')).toBe(true);
  });
  it('shows a removable chip for each active filter', () => {
    const chips = filterChips({ ...defaultFilters('rent'), pool: true }).map(c => c[0]);
    expect(chips).toEqual(expect.arrayContaining(['For rent', 'Pool']));
  });
});

describe('routes', () => {
  it('map route keys to real URLs and back', () => {
    for (const r of ['explore', 'search', 'listing-p01', 'tour-p01?live=m1', 'my-listings', 'collection-c1?invite=abc']) expect(pathToRoute(...(routeToPath(r).split('?') as [string, string]))).toBe(r);
    expect(routeToPath('listing-p01')).toBe('/listing/p01');
    expect(routeToPath('explore')).toBe('/');
  });
});
