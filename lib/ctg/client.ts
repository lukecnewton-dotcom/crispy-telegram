import { StudiesResponseZ, flattenStudy, type FlatStudy } from "./types";

const BASE = "https://clinicaltrials.gov/api/v2/studies";
const PAGE_SIZE = 1000;

const REQUIRED_FIELDS = [
  "NCTId",
  "BriefTitle",
  "OfficialTitle",
  "LeadSponsorName",
  "LeadSponsorClass",
  "Phase",
  "OverallStatus",
  "StudyType",
  "Conditions",
  "InterventionName",
  "InterventionType",
  "StudyFirstPostDate",
  "LastUpdatePostDate",
  "StudyFirstSubmitDate",
  "StartDate",
  "PrimaryCompletionDate",
  "EnrollmentCount",
  "EnrollmentType",
  "LocationCity",
  "LocationState",
  "LocationCountry",
  "LocationFacility",
  "CentralContactEMail",
  "OverallOfficialName",
  "OverallOfficialAffiliation",
  "Keyword",
];

async function fetchWithBackoff(url: string, attempt = 0): Promise<Response> {
  const res = await fetch(url, {
    headers: { accept: "application/json" },
    cache: "no-store",
  });
  if (res.ok) return res;
  const retryable = res.status === 429 || res.status >= 500;
  if (retryable && attempt < 4) {
    const delay = 2 ** attempt * 1000 + Math.floor(Math.random() * 500);
    await new Promise((r) => setTimeout(r, delay));
    return fetchWithBackoff(url, attempt + 1);
  }
  const body = await res.text().catch(() => "");
  throw new Error(
    `CTG API error ${res.status} for ${url}: ${body.slice(0, 300)}`,
  );
}

export type FetchStudiesOptions = {
  filterAdvanced: string;
  fields?: readonly string[];
  pageSize?: number;
  maxPages?: number;
};

export async function* iterateStudies(
  opts: FetchStudiesOptions,
): AsyncGenerator<FlatStudy, void, void> {
  const fields = (opts.fields ?? REQUIRED_FIELDS).join(",");
  let pageToken: string | undefined;
  let page = 0;
  const maxPages = opts.maxPages ?? 500;

  while (true) {
    if (page >= maxPages) {
      throw new Error(`Paginated past safety limit of ${maxPages} pages`);
    }
    const params = new URLSearchParams();
    params.set("filter.advanced", opts.filterAdvanced);
    params.set("fields", fields);
    params.set("pageSize", String(opts.pageSize ?? PAGE_SIZE));
    params.set("format", "json");
    params.set("countTotal", "true");
    if (pageToken) params.set("pageToken", pageToken);

    const res = await fetchWithBackoff(`${BASE}?${params.toString()}`);
    const raw = (await res.json()) as unknown;
    const parsed = StudiesResponseZ.safeParse(raw);
    if (!parsed.success) {
      throw new Error(
        `CTG response failed validation: ${parsed.error.message.slice(0, 500)}`,
      );
    }
    for (const study of parsed.data.studies ?? []) {
      const flat = flattenStudy(study);
      if (flat) yield flat;
    }
    pageToken = parsed.data.nextPageToken;
    page++;
    if (!pageToken) return;
  }
}

export async function fetchAllStudies(
  opts: FetchStudiesOptions,
): Promise<FlatStudy[]> {
  const out: FlatStudy[] = [];
  for await (const s of iterateStudies(opts)) out.push(s);
  return out;
}

/**
 * Essie query for the daily ingest window. `fromDate` is YYYY-MM-DD.
 *
 * Note: Essie is case-sensitive about enum values and operator casing. The
 * `AREA[...](NOT_YET_RECRUITING OR ...)` syntax uses space-separated uppercase
 * OR between enum values inside parentheses.
 */
export function buildDailyQuery(fromDate: string): string {
  return [
    `AREA[LastUpdatePostDate]RANGE[${fromDate},MAX]`,
    `AREA[LeadSponsorClass]INDUSTRY`,
    `AREA[LocationCountry]"United States"`,
    `AREA[StudyType]INTERVENTIONAL`,
    `AREA[OverallStatus](NOT_YET_RECRUITING OR RECRUITING OR ENROLLING_BY_INVITATION OR ACTIVE_NOT_RECRUITING)`,
  ].join(" AND ");
}

/**
 * Essie query to count and list all historical trials for one sponsor (all
 * phases, all statuses, all countries). Used to classify tier and backfill
 * firstPhase1Date / firstUsSiteDate.
 *
 * Sponsor name is quoted literally — matches on exact leadSponsorName.
 */
export function buildSponsorHistoryQuery(leadSponsorName: string): string {
  const quoted = leadSponsorName.replace(/"/g, '\\"');
  return `AREA[LeadSponsorName]"${quoted}"`;
}
