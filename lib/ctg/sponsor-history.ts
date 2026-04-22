import { iterateStudies, buildSponsorHistoryQuery } from "./client";
import { maxPhaseOrdinal, phaseOrdinal } from "../phase";

export type SponsorHistory = {
  count: number;
  firstPhase1Date: string | null;
  firstUsSiteDate: string | null;
  hasAnyPriorPhase1: boolean;
  hasAnyPriorUsSite: boolean;
};

const EARLY_EXIT_COUNT = 200; // stop streaming once clearly "excluded" tier

/**
 * Fetch a sponsor's lifetime trial count and seed dates. One CTG call (paginated).
 * Early-exits once we've confirmed the sponsor is well past the excluded threshold.
 */
export async function fetchSponsorHistory(
  leadSponsorName: string,
): Promise<SponsorHistory> {
  const filter = buildSponsorHistoryQuery(leadSponsorName);
  let count = 0;
  let firstPhase1Date: string | null = null;
  let firstUsSiteDate: string | null = null;

  for await (const study of iterateStudies({
    filterAdvanced: filter,
    fields: [
      "NCTId",
      "Phase",
      "StudyFirstPostDate",
      "LocationCountry",
    ],
    pageSize: 1000,
  })) {
    count++;
    const firstPost = study.studyFirstPostDate;
    if (firstPost) {
      const hasPhase1 = study.phases.some((p) => phaseOrdinal(p) === 1);
      if (hasPhase1) {
        if (!firstPhase1Date || firstPost < firstPhase1Date) {
          firstPhase1Date = firstPost;
        }
      }
      if (study.usSiteCount > 0) {
        if (!firstUsSiteDate || firstPost < firstUsSiteDate) {
          firstUsSiteDate = firstPost;
        }
      }
    }
    // Useful to evaluate max phase without mutation if callers need it later.
    void maxPhaseOrdinal(study.phases);

    if (count >= EARLY_EXIT_COUNT) break;
  }

  return {
    count,
    firstPhase1Date,
    firstUsSiteDate,
    hasAnyPriorPhase1: firstPhase1Date !== null,
    hasAnyPriorUsSite: firstUsSiteDate !== null,
  };
}
