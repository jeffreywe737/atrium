import type { TourEngine } from '@atrium/tour-protocol';
import type { Listing } from '../domain/types';
import { WebTourEngine } from './web/WebTourEngine';
import { UnityTourEngine } from './unity/UnityTourEngine';

/**
 * Picks the tour engine for a listing. The Unity build is used when it is configured
 * (NEXT_PUBLIC_UNITY_BUILD_URL); otherwise the web engine runs. Screens only see TourEngine.
 */
export function createTourEngine(listing: Listing): TourEngine | null {
  const unity = UnityTourEngine.configuredBuild();
  if (unity) return new UnityTourEngine(listing, unity);
  if (!WebTourEngine.supported()) return null;
  return new WebTourEngine(listing);
}

export { WebTourEngine, UnityTourEngine };
