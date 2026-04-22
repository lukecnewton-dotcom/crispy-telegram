import { format, subDays } from "date-fns";
import { eq, desc } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  trials,
  trialSnapshots,
  conditionsMap,
  ingestRuns,
  digestQueue,
} from "@/lib/db/schema";
import {
  fetchAllStudies,
  buildDailyQuery,
} from "@/lib/ctg/client";
import { maxPhaseOrdinal } from "@/lib/phase";
import { classifyTherapeuticArea } from "@/lib/therapeutic-area";
import { computeFlags, FLAG } from "@/lib/flags";
import { resolveSponsorsBatch } from "./sponsor-stats";

export type IngestResult = {
  runId: number | null;
  studiesFetched: number;
  trialsUpserted: number;
  newTrials: number;
  phaseUps: number;
  newIndustryInds: number;
  flaggedNctIds: string[];
  today: string;
};

export type IngestOptions = {
  windowDays?: number;
  today?: Date;
};

function dateStr(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

function coerceDate(s: string | null): string | null {
  if (!s) return null;
  // CTG returns YYYY-MM or YYYY-MM-DD or sometimes just YYYY. Normalize to first-of-period.
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (/^\d{4}-\d{2}$/.test(s)) return `${s}-01`;
  if (/^\d{4}$/.test(s)) return `${s}-01-01`;
  return null;
}

export async function runIngest(opts: IngestOptions = {}): Promise<IngestResult> {
  const windowDays = opts.windowDays ?? 2;
  const today = opts.today ?? new Date();
  const todayStr = dateStr(today);
  const from = dateStr(subDays(today, windowDays));

  const query = buildDailyQuery(from);
  const studies = await fetchAllStudies({ filterAdvanced: query });

  const taMap = await db
    .select({
      conditionPattern: conditionsMap.conditionPattern,
      therapeuticArea: conditionsMap.therapeuticArea,
      priority: conditionsMap.priority,
    })
    .from(conditionsMap);

  const uniqueSponsorNames = Array.from(
    new Set(studies.map((s) => s.leadSponsorName).filter(Boolean)),
  );
  const sponsorMap = await resolveSponsorsBatch(uniqueSponsorNames);

  let trialsUpserted = 0;
  let newTrials = 0;
  let phaseUps = 0;
  let newIndustryInds = 0;
  const flaggedNctIds: string[] = [];

  // Sort by sponsor then by studyFirstPostDate ASC so "first phase 1 in batch"
  // processing is stable — though our flag logic keys off sponsor_stats dates,
  // not in-batch order, so this is belt+suspenders for determinism.
  const ordered = [...studies].sort((a, b) => {
    if (a.leadSponsorName !== b.leadSponsorName) {
      return a.leadSponsorName.localeCompare(b.leadSponsorName);
    }
    const ad = a.studyFirstPostDate ?? "";
    const bd = b.studyFirstPostDate ?? "";
    return ad.localeCompare(bd);
  });

  for (const s of ordered) {
    const resolved = sponsorMap.get(s.leadSponsorName);
    if (!resolved) continue;
    if (!resolved.allowed) continue;

    const sponsorNormalized = resolved.sponsorNormalized;
    const stat = resolved.stat;
    const ta = classifyTherapeuticArea(s.conditions, taMap);
    const currentMaxPhase = maxPhaseOrdinal(s.phases);

    // Previous state for PHASE_UP diffing.
    const prevSnap = await db
      .select({
        maxPhaseOrdinal: trialSnapshots.maxPhaseOrdinal,
        usSiteCount: trialSnapshots.usSiteCount,
      })
      .from(trialSnapshots)
      .where(eq(trialSnapshots.nctId, s.nctId))
      .orderBy(desc(trialSnapshots.snapshotDate))
      .limit(1);
    const prev = prevSnap[0];

    const trialFirstPost = coerceDate(s.studyFirstPostDate);
    const sponsorHadPriorPhase1 = !!(
      stat.firstPhase1Date &&
      trialFirstPost &&
      stat.firstPhase1Date < trialFirstPost
    );
    const sponsorHadPriorUsSite = !!(
      stat.firstUsSiteDate &&
      trialFirstPost &&
      stat.firstUsSiteDate < trialFirstPost
    );

    const flags = computeFlags({
      phases: s.phases,
      currentMaxPhaseOrdinal: currentMaxPhase,
      prevMaxPhaseOrdinal: prev?.maxPhaseOrdinal ?? null,
      enrollmentCount: s.enrollmentCount,
      usSiteCount: s.usSiteCount,
      startDate: coerceDate(s.startDate),
      studyFirstPostDate: trialFirstPost,
      sponsorHadPriorPhase1,
      sponsorHadPriorUsSite,
    });

    // Upsert trial.
    const trialRow = {
      nctId: s.nctId,
      sponsorName: s.leadSponsorName,
      sponsorNormalized,
      sponsorTier: stat.tier,
      phases: s.phases,
      maxPhaseOrdinal: currentMaxPhase,
      status: s.overallStatus,
      conditions: s.conditions,
      therapeuticArea: ta.therapeuticArea,
      interventions: s.interventions,
      briefTitle: s.briefTitle,
      officialTitle: s.officialTitle,
      studyFirstPostDate: coerceDate(s.studyFirstPostDate),
      lastUpdatePostDate: coerceDate(s.lastUpdatePostDate),
      startDate: coerceDate(s.startDate),
      primaryCompletionDate: coerceDate(s.primaryCompletionDate),
      enrollmentCount: s.enrollmentCount,
      enrollmentType: s.enrollmentType,
      usSiteCount: s.usSiteCount,
      flags,
      lastSeenAt: new Date(),
    };

    const upsertRes = await db
      .insert(trials)
      .values({ ...trialRow, firstSeenAt: new Date() })
      .onConflictDoUpdate({
        target: trials.nctId,
        set: {
          sponsorName: trialRow.sponsorName,
          sponsorNormalized: trialRow.sponsorNormalized,
          sponsorTier: trialRow.sponsorTier,
          phases: trialRow.phases,
          maxPhaseOrdinal: trialRow.maxPhaseOrdinal,
          status: trialRow.status,
          conditions: trialRow.conditions,
          therapeuticArea: trialRow.therapeuticArea,
          interventions: trialRow.interventions,
          briefTitle: trialRow.briefTitle,
          officialTitle: trialRow.officialTitle,
          studyFirstPostDate: trialRow.studyFirstPostDate,
          lastUpdatePostDate: trialRow.lastUpdatePostDate,
          startDate: trialRow.startDate,
          primaryCompletionDate: trialRow.primaryCompletionDate,
          enrollmentCount: trialRow.enrollmentCount,
          enrollmentType: trialRow.enrollmentType,
          usSiteCount: trialRow.usSiteCount,
          flags: trialRow.flags,
          lastSeenAt: trialRow.lastSeenAt,
        },
      })
      .returning({
        nctId: trials.nctId,
        firstSeenAt: trials.firstSeenAt,
      });
    trialsUpserted++;
    const row = upsertRes[0];
    if (row) {
      const ageMs = Date.now() - row.firstSeenAt.getTime();
      if (ageMs < 60 * 1000) newTrials++;
    }

    // Snapshot (ON CONFLICT DO UPDATE on nctId+date).
    await db
      .insert(trialSnapshots)
      .values({
        nctId: s.nctId,
        snapshotDate: todayStr,
        maxPhaseOrdinal: currentMaxPhase,
        status: s.overallStatus,
        enrollmentCount: s.enrollmentCount,
        usSiteCount: s.usSiteCount,
      })
      .onConflictDoUpdate({
        target: [trialSnapshots.nctId, trialSnapshots.snapshotDate],
        set: {
          maxPhaseOrdinal: currentMaxPhase,
          status: s.overallStatus,
          enrollmentCount: s.enrollmentCount,
          usSiteCount: s.usSiteCount,
        },
      });

    if (flags.includes(FLAG.PHASE_UP)) phaseUps++;
    if (flags.includes(FLAG.NEW_INDUSTRY_IND)) newIndustryInds++;
    if (flags.length > 0) flaggedNctIds.push(s.nctId);
  }

  const [runRow] = await db
    .insert(ingestRuns)
    .values({
      studiesFetched: studies.length,
      trialsUpserted,
      newTrials,
      phaseUps,
      newIndustryInds,
    })
    .returning({ id: ingestRuns.id });

  // Upsert digest queue for today — last writer wins, accumulating the most
  // recent flagged NCT list (ingest cron is the source of truth).
  await db
    .insert(digestQueue)
    .values({
      queueDate: todayStr,
      flaggedNctIds: Array.from(new Set(flaggedNctIds)),
    })
    .onConflictDoUpdate({
      target: digestQueue.queueDate,
      set: {
        flaggedNctIds: Array.from(new Set(flaggedNctIds)),
      },
    });

  return {
    runId: runRow?.id ?? null,
    studiesFetched: studies.length,
    trialsUpserted,
    newTrials,
    phaseUps,
    newIndustryInds,
    flaggedNctIds: Array.from(new Set(flaggedNctIds)),
    today: todayStr,
  };
}

