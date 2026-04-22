import { db } from "@/lib/db";
import { trials, digestQueue } from "@/lib/db/schema";
import { eq, inArray } from "drizzle-orm";
import { FLAG_ORDER, type FlagName } from "@/lib/flags";
import { THERAPEUTIC_AREAS } from "@/config/conditions-map";
import { format } from "date-fns";

export type DigestTrial = {
  nctId: string;
  sponsorName: string;
  sponsorTier: string;
  phases: string[];
  conditions: string[];
  therapeuticArea: string;
  enrollmentCount: number | null;
  usSiteCount: number;
  primaryCompletionDate: string | null;
  flags: string[];
  briefTitle: string | null;
};

export type DigestPayload = {
  date: string; // YYYY-MM-DD
  total: number;
  phaseTransitions: number;
  newIndustryInds: number;
  sections: Array<{
    flag: FlagName;
    trials: DigestTrial[];
  }>;
};

function taPriority(ta: string): number {
  const row = THERAPEUTIC_AREAS.find((t) => t.id === ta);
  return row?.priority ?? 99;
}

export async function buildDigestPayload(
  queueDate: string,
): Promise<DigestPayload | null> {
  const queue = await db
    .select()
    .from(digestQueue)
    .where(eq(digestQueue.queueDate, queueDate))
    .limit(1);
  const row = queue[0];
  if (!row || row.flaggedNctIds.length === 0) return null;

  const flagged = await db
    .select({
      nctId: trials.nctId,
      sponsorName: trials.sponsorName,
      sponsorTier: trials.sponsorTier,
      phases: trials.phases,
      conditions: trials.conditions,
      therapeuticArea: trials.therapeuticArea,
      enrollmentCount: trials.enrollmentCount,
      usSiteCount: trials.usSiteCount,
      primaryCompletionDate: trials.primaryCompletionDate,
      flags: trials.flags,
      briefTitle: trials.briefTitle,
    })
    .from(trials)
    .where(inArray(trials.nctId, row.flaggedNctIds));

  const sections = FLAG_ORDER.map((flag) => {
    const sectionTrials: DigestTrial[] = flagged
      .filter((t) => t.flags.includes(flag))
      .sort((a, b) => {
        const pa = taPriority(a.therapeuticArea);
        const pb = taPriority(b.therapeuticArea);
        if (pa !== pb) return pa - pb;
        return a.sponsorName.localeCompare(b.sponsorName);
      });
    return { flag, trials: sectionTrials };
  }).filter((s) => s.trials.length > 0);

  const phaseTransitions = flagged.filter((t) => t.flags.includes("PHASE_UP")).length;
  const newIndustryInds = flagged.filter((t) =>
    t.flags.includes("NEW_INDUSTRY_IND"),
  ).length;

  return {
    date: queueDate,
    total: flagged.length,
    phaseTransitions,
    newIndustryInds,
    sections,
  };
}

export function subjectLine(p: DigestPayload): string {
  return `[Biotech BD] ${p.total} new trials · ${p.phaseTransitions} phase transitions · ${p.date}`;
}

export function formatDate(d: string | null): string {
  if (!d) return "—";
  try {
    return format(new Date(d), "yyyy-MM-dd");
  } catch {
    return d;
  }
}
