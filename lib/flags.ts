import { differenceInDays, parseISO } from "date-fns";
import { isPhase1, isPivotal } from "./phase";

export const FLAG = {
  NEW_INDUSTRY_IND: "NEW_INDUSTRY_IND",
  PHASE_UP: "PHASE_UP",
  PIVOTAL: "PIVOTAL",
  LARGE_ENROLLMENT: "LARGE_ENROLLMENT",
  MULTI_SITE_US: "MULTI_SITE_US",
  FIRST_US_SITE: "FIRST_US_SITE",
  FAST_START: "FAST_START",
} as const;

export type FlagName = (typeof FLAG)[keyof typeof FLAG];

export const FLAG_ORDER: FlagName[] = [
  FLAG.PHASE_UP,
  FLAG.PIVOTAL,
  FLAG.NEW_INDUSTRY_IND,
  FLAG.FIRST_US_SITE,
  FLAG.LARGE_ENROLLMENT,
  FLAG.MULTI_SITE_US,
  FLAG.FAST_START,
];

export type FlagInput = {
  phases: string[];
  currentMaxPhaseOrdinal: number | null;
  prevMaxPhaseOrdinal: number | null;
  enrollmentCount: number | null;
  usSiteCount: number;
  startDate: string | null;
  studyFirstPostDate: string | null;
  // Sponsor-history state as it was BEFORE this trial.
  sponsorHadPriorPhase1: boolean;
  sponsorHadPriorUsSite: boolean;
};

export function computeFlags(inp: FlagInput): FlagName[] {
  const flags: FlagName[] = [];

  // PHASE_UP — only when we have a strictly greater current ordinal vs prev snapshot.
  if (
    inp.currentMaxPhaseOrdinal !== null &&
    inp.prevMaxPhaseOrdinal !== null &&
    inp.currentMaxPhaseOrdinal > inp.prevMaxPhaseOrdinal
  ) {
    flags.push(FLAG.PHASE_UP);
  }

  if (isPivotal(inp.phases)) flags.push(FLAG.PIVOTAL);

  if (isPhase1(inp.phases) && !inp.sponsorHadPriorPhase1) {
    flags.push(FLAG.NEW_INDUSTRY_IND);
  }

  if (inp.usSiteCount > 0 && !inp.sponsorHadPriorUsSite) {
    flags.push(FLAG.FIRST_US_SITE);
  }

  if ((inp.enrollmentCount ?? 0) >= 200) flags.push(FLAG.LARGE_ENROLLMENT);
  if (inp.usSiteCount >= 5) flags.push(FLAG.MULTI_SITE_US);

  if (inp.startDate && inp.studyFirstPostDate) {
    const diff = differenceInDays(
      parseISO(inp.startDate),
      parseISO(inp.studyFirstPostDate),
    );
    if (diff >= 0 && diff <= 60) flags.push(FLAG.FAST_START);
  }

  return flags;
}
