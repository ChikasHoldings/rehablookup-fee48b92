/**
 * Facility ordering and plan labels. Nothing a facility pays for changes its
 * position in a list: not Pro, and not Featured, which only ever appears in
 * its own labeled section.
 */

export type PlanTier = 'pro' | 'free' | 'featured' | 'professional';

/**
 * Claimed listings (0) before unclaimed ones (1). Claiming is free, and shows
 * that someone keeps the details up to date. Proximity comes first on
 * location searches; this decides within each distance band.
 */
export function getClaimRank(facility: { isClaimed?: boolean }): number {
  return facility.isClaimed ? 0 : 1;
}

/**
 * Get a human-readable label for the plan tier
 */
export function getPlanLabel(tier: PlanTier | 'featured' | 'professional' | undefined): string {
  switch (tier) {
    case 'pro':
    case 'featured':
    case 'professional':
      return 'Pro Provider';
    case 'free':
    default:
      return 'Free Listing';
  }
}
