export const TIER_THRESHOLDS = {
  smallMax: 10,
  midMax: 30,
} as const;

export type SponsorTier = "small" | "mid" | "excluded";

export function classifyTier(historicalTrialCount: number): SponsorTier {
  if (historicalTrialCount <= TIER_THRESHOLDS.smallMax) return "small";
  if (historicalTrialCount <= TIER_THRESHOLDS.midMax) return "mid";
  return "excluded";
}

export const SPONSOR_STATS_TTL_DAYS = 30;
