import { db } from "@/lib/db";
import { trials } from "@/lib/db/schema";
import { and, desc, eq, gte, inArray, lte, sql, type SQL } from "drizzle-orm";
import { subDays, format } from "date-fns";
import { THERAPEUTIC_AREAS } from "@/config/conditions-map";

export type TrialFilters = {
  tiers?: string[];
  phases?: string[];
  flags?: string[];
  therapeuticAreas?: string[];
  dateFrom?: string;
  dateTo?: string;
  minEnrollment?: number;
  maxEnrollment?: number;
  search?: string;
  includeExcluded?: boolean;
};

function taPriority(ta: string): number {
  const row = THERAPEUTIC_AREAS.find((t) => t.id === ta);
  return row?.priority ?? 99;
}

export async function queryTrials(filters: TrialFilters, limit = 500) {
  const conditions: SQL[] = [];

  // Default feed: Small + Mid. Excluded only if toggled.
  if (filters.tiers && filters.tiers.length > 0) {
    conditions.push(inArray(trials.sponsorTier, filters.tiers));
  } else if (!filters.includeExcluded) {
    conditions.push(inArray(trials.sponsorTier, ["small", "mid"]));
  }

  if (filters.phases && filters.phases.length > 0) {
    // Any of selected phases intersects with trials.phases array.
    conditions.push(
      sql`${trials.phases} && ${sql.raw(
        `ARRAY[${filters.phases.map((p) => `'${p.replace(/'/g, "''")}'`).join(",")}]::text[]`,
      )}`,
    );
  }

  if (filters.flags && filters.flags.length > 0) {
    conditions.push(
      sql`${trials.flags} && ${sql.raw(
        `ARRAY[${filters.flags.map((p) => `'${p.replace(/'/g, "''")}'`).join(",")}]::text[]`,
      )}`,
    );
  }

  if (filters.therapeuticAreas && filters.therapeuticAreas.length > 0) {
    conditions.push(inArray(trials.therapeuticArea, filters.therapeuticAreas));
  }

  if (filters.dateFrom) {
    conditions.push(gte(trials.lastUpdatePostDate, filters.dateFrom));
  }
  if (filters.dateTo) {
    conditions.push(lte(trials.lastUpdatePostDate, filters.dateTo));
  }
  if (filters.minEnrollment !== undefined) {
    conditions.push(gte(trials.enrollmentCount, filters.minEnrollment));
  }
  if (filters.maxEnrollment !== undefined) {
    conditions.push(lte(trials.enrollmentCount, filters.maxEnrollment));
  }
  if (filters.search && filters.search.trim().length > 0) {
    const q = `%${filters.search.trim().toLowerCase()}%`;
    conditions.push(
      sql`(lower(${trials.sponsorName}) LIKE ${q} OR lower(${trials.nctId}) LIKE ${q} OR EXISTS (SELECT 1 FROM unnest(${trials.conditions}) c WHERE lower(c) LIKE ${q}))`,
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select()
    .from(trials)
    .where(where)
    .orderBy(desc(trials.lastUpdatePostDate))
    .limit(limit);

  // Secondary sort: TA priority ASC before lastUpdate DESC.
  return rows.sort((a, b) => {
    const pa = taPriority(a.therapeuticArea);
    const pb = taPriority(b.therapeuticArea);
    if (pa !== pb) return pa - pb;
    const ad = a.lastUpdatePostDate ?? "";
    const bd = b.lastUpdatePostDate ?? "";
    return bd.localeCompare(ad);
  });
}

export async function getTrial(nctId: string) {
  const res = await db.select().from(trials).where(eq(trials.nctId, nctId)).limit(1);
  return res[0] ?? null;
}

export async function recentStats() {
  const from = format(subDays(new Date(), 7), "yyyy-MM-dd");
  const rows = await db
    .select({
      nctId: trials.nctId,
      flags: trials.flags,
    })
    .from(trials)
    .where(gte(trials.lastUpdatePostDate, from));

  let newIndustry = 0;
  let phaseUps = 0;
  let pivotal = 0;
  for (const r of rows) {
    if (r.flags.includes("NEW_INDUSTRY_IND")) newIndustry++;
    if (r.flags.includes("PHASE_UP")) phaseUps++;
    if (r.flags.includes("PIVOTAL")) pivotal++;
  }
  return { newIndustry, phaseUps, pivotal, total: rows.length };
}
