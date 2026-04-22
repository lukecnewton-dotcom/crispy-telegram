import { db } from "@/lib/db";
import { sponsorStats, type SponsorStat } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { fetchSponsorHistory } from "@/lib/ctg/sponsor-history";
import { classifyTier, SPONSOR_STATS_TTL_DAYS } from "@/config/tiers";
import { BIG_PHARMA_BLOCKLIST } from "@/config/big-pharma";
import {
  BORDERLINE_SPONSORS,
  INCLUDE_BORDERLINE,
} from "@/config/watchlist-borderline";
import { matchesBlocklist, normalizeSponsor } from "@/lib/sponsor-normalize";

export type ResolvedSponsor = {
  displayName: string;
  sponsorNormalized: string;
  stat: SponsorStat;
  allowed: boolean; // false → blocked or excluded tier (except borderline)
};

function isStale(updatedAt: Date): boolean {
  const ageMs = Date.now() - updatedAt.getTime();
  return ageMs > SPONSOR_STATS_TTL_DAYS * 24 * 3600 * 1000;
}

/**
 * Resolve a sponsor by display name. Hits DB cache first; on miss or TTL expiry,
 * fetches history from CTG, upserts sponsor_stats, and returns the row.
 */
export async function resolveSponsor(displayName: string): Promise<ResolvedSponsor> {
  const sponsorNormalized = normalizeSponsor(displayName);
  const blocked = matchesBlocklist(sponsorNormalized, BIG_PHARMA_BLOCKLIST);
  const borderline = matchesBlocklist(sponsorNormalized, BORDERLINE_SPONSORS);

  const existing = await db
    .select()
    .from(sponsorStats)
    .where(eq(sponsorStats.sponsorNormalized, sponsorNormalized))
    .limit(1);

  let stat: SponsorStat;
  if (existing[0] && !isStale(existing[0].updatedAt)) {
    stat = existing[0];
  } else {
    const history = await fetchSponsorHistory(displayName);
    const tier = classifyTier(history.count);
    const toUpsert = {
      sponsorNormalized,
      displayName,
      historicalTrialCount: history.count,
      tier,
      firstPhase1Date: history.firstPhase1Date,
      firstUsSiteDate: history.firstUsSiteDate,
      hasAnyPriorPhase1: history.hasAnyPriorPhase1,
      hasAnyPriorUsSite: history.hasAnyPriorUsSite,
      updatedAt: new Date(),
    } satisfies Partial<SponsorStat> & { sponsorNormalized: string };

    const [row] = await db
      .insert(sponsorStats)
      .values(toUpsert)
      .onConflictDoUpdate({
        target: sponsorStats.sponsorNormalized,
        set: {
          displayName: toUpsert.displayName,
          historicalTrialCount: toUpsert.historicalTrialCount,
          tier: toUpsert.tier,
          firstPhase1Date: toUpsert.firstPhase1Date,
          firstUsSiteDate: toUpsert.firstUsSiteDate,
          hasAnyPriorPhase1: toUpsert.hasAnyPriorPhase1,
          hasAnyPriorUsSite: toUpsert.hasAnyPriorUsSite,
          updatedAt: toUpsert.updatedAt,
        },
      })
      .returning();
    if (!row) throw new Error(`Failed to upsert sponsor_stats for ${displayName}`);
    stat = row;
  }

  // Allow rules: blocked big-pharma → only if also borderline && INCLUDE_BORDERLINE.
  // Tier=excluded also blocks unless borderline.
  const allowByBorderline = INCLUDE_BORDERLINE && borderline;
  let allowed = true;
  if (blocked && !allowByBorderline) allowed = false;
  if (stat.tier === "excluded" && !allowByBorderline) allowed = false;

  return { displayName, sponsorNormalized, stat, allowed };
}

/**
 * Resolve many sponsors with bounded concurrency.
 */
export async function resolveSponsorsBatch(
  displayNames: string[],
  concurrency = 6,
): Promise<Map<string, ResolvedSponsor>> {
  const unique = Array.from(new Set(displayNames));
  const out = new Map<string, ResolvedSponsor>();
  let cursor = 0;

  async function worker() {
    while (true) {
      const i = cursor++;
      if (i >= unique.length) return;
      const name = unique[i];
      if (!name) return;
      try {
        const resolved = await resolveSponsor(name);
        out.set(name, resolved);
      } catch (e) {
        console.error(`[sponsor-stats] failed to resolve ${name}:`, e);
        // Leave out of the map; callers will treat absence as "skip".
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return out;
}
