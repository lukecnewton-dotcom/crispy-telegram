import { z } from "zod";

const DateStruct = z.object({ date: z.string().optional() }).passthrough().optional();

const SponsorCollab = z
  .object({
    leadSponsor: z
      .object({
        name: z.string().optional(),
        class: z.string().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough()
  .optional();

const Location = z
  .object({
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    facility: z.string().optional(),
    status: z.string().optional(),
  })
  .passthrough();

const Intervention = z
  .object({
    name: z.string().optional(),
    type: z.string().optional(),
  })
  .passthrough();

const Official = z
  .object({
    name: z.string().optional(),
    affiliation: z.string().optional(),
    role: z.string().optional(),
  })
  .passthrough();

const Contact = z
  .object({
    email: z.string().optional(),
    name: z.string().optional(),
    phone: z.string().optional(),
  })
  .passthrough();

export const StudyZ = z
  .object({
    protocolSection: z
      .object({
        identificationModule: z
          .object({
            nctId: z.string(),
            briefTitle: z.string().optional(),
            officialTitle: z.string().optional(),
          })
          .passthrough(),
        sponsorCollaboratorsModule: SponsorCollab,
        designModule: z
          .object({
            phases: z.array(z.string()).optional(),
            studyType: z.string().optional(),
            enrollmentInfo: z
              .object({
                count: z.number().int().optional(),
                type: z.string().optional(),
              })
              .passthrough()
              .optional(),
          })
          .passthrough()
          .optional(),
        statusModule: z
          .object({
            overallStatus: z.string().optional(),
            studyFirstPostDateStruct: DateStruct,
            studyFirstSubmitDate: z.string().optional(),
            lastUpdatePostDateStruct: DateStruct,
            startDateStruct: DateStruct,
            primaryCompletionDateStruct: DateStruct,
          })
          .passthrough()
          .optional(),
        conditionsModule: z
          .object({
            conditions: z.array(z.string()).optional(),
            keywords: z.array(z.string()).optional(),
          })
          .passthrough()
          .optional(),
        armsInterventionsModule: z
          .object({
            interventions: z.array(Intervention).optional(),
          })
          .passthrough()
          .optional(),
        contactsLocationsModule: z
          .object({
            locations: z.array(Location).optional(),
            centralContacts: z.array(Contact).optional(),
            overallOfficials: z.array(Official).optional(),
          })
          .passthrough()
          .optional(),
      })
      .passthrough(),
  })
  .passthrough();

export const StudiesResponseZ = z
  .object({
    studies: z.array(StudyZ).optional().default([]),
    nextPageToken: z.string().optional(),
    totalCount: z.number().int().optional(),
  })
  .passthrough();

export type Study = z.infer<typeof StudyZ>;
export type StudiesResponse = z.infer<typeof StudiesResponseZ>;

export type FlatStudy = {
  nctId: string;
  briefTitle: string | null;
  officialTitle: string | null;
  leadSponsorName: string;
  leadSponsorClass: string | null;
  phases: string[];
  studyType: string | null;
  overallStatus: string;
  conditions: string[];
  interventions: string[];
  studyFirstPostDate: string | null;
  lastUpdatePostDate: string | null;
  startDate: string | null;
  primaryCompletionDate: string | null;
  enrollmentCount: number | null;
  enrollmentType: string | null;
  usSiteCount: number;
  locations: Array<{
    city: string | null;
    state: string | null;
    country: string | null;
    facility: string | null;
  }>;
  centralContactEmails: string[];
  overallOfficials: Array<{ name: string | null; affiliation: string | null }>;
};

export function flattenStudy(s: Study): FlatStudy | null {
  const id = s.protocolSection?.identificationModule;
  const nctId = id?.nctId;
  if (!nctId) return null;

  const sponsor = s.protocolSection?.sponsorCollaboratorsModule?.leadSponsor;
  const design = s.protocolSection?.designModule;
  const status = s.protocolSection?.statusModule;
  const cond = s.protocolSection?.conditionsModule;
  const arms = s.protocolSection?.armsInterventionsModule;
  const cloc = s.protocolSection?.contactsLocationsModule;

  const locations = (cloc?.locations ?? []).map((l) => ({
    city: l.city ?? null,
    state: l.state ?? null,
    country: l.country ?? null,
    facility: l.facility ?? null,
  }));
  const usSiteCount = locations.filter(
    (l) => l.country === "United States",
  ).length;

  return {
    nctId,
    briefTitle: id?.briefTitle ?? null,
    officialTitle: id?.officialTitle ?? null,
    leadSponsorName: sponsor?.name ?? "(unknown sponsor)",
    leadSponsorClass: sponsor?.class ?? null,
    phases: design?.phases ?? [],
    studyType: design?.studyType ?? null,
    overallStatus: status?.overallStatus ?? "UNKNOWN",
    conditions: cond?.conditions ?? [],
    interventions: (arms?.interventions ?? [])
      .map((i) => i.name)
      .filter((n): n is string => typeof n === "string" && n.length > 0),
    studyFirstPostDate: status?.studyFirstPostDateStruct?.date ?? null,
    lastUpdatePostDate: status?.lastUpdatePostDateStruct?.date ?? null,
    startDate: status?.startDateStruct?.date ?? null,
    primaryCompletionDate: status?.primaryCompletionDateStruct?.date ?? null,
    enrollmentCount: design?.enrollmentInfo?.count ?? null,
    enrollmentType: design?.enrollmentInfo?.type ?? null,
    usSiteCount,
    locations,
    centralContactEmails: (cloc?.centralContacts ?? [])
      .map((c) => c.email)
      .filter((e): e is string => typeof e === "string" && e.length > 0),
    overallOfficials: (cloc?.overallOfficials ?? []).map((o) => ({
      name: o.name ?? null,
      affiliation: o.affiliation ?? null,
    })),
  };
}
