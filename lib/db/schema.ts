import {
  pgTable,
  text,
  integer,
  date,
  timestamp,
  boolean,
  bigserial,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const trials = pgTable(
  "trials",
  {
    nctId: text("nct_id").primaryKey(),
    sponsorName: text("sponsor_name").notNull(),
    sponsorNormalized: text("sponsor_normalized").notNull(),
    sponsorTier: text("sponsor_tier").notNull(),
    phases: text("phases").array().notNull().default([]),
    maxPhaseOrdinal: integer("max_phase_ordinal"),
    status: text("status").notNull(),
    conditions: text("conditions").array().notNull().default([]),
    therapeuticArea: text("therapeutic_area").notNull().default("other"),
    interventions: text("interventions").array().notNull().default([]),
    briefTitle: text("brief_title"),
    officialTitle: text("official_title"),
    studyFirstPostDate: date("study_first_post_date"),
    lastUpdatePostDate: date("last_update_post_date"),
    startDate: date("start_date"),
    primaryCompletionDate: date("primary_completion_date"),
    enrollmentCount: integer("enrollment_count"),
    enrollmentType: text("enrollment_type"),
    usSiteCount: integer("us_site_count").notNull().default(0),
    flags: text("flags").array().notNull().default([]),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    lastUpdateIdx: index("trials_last_update_idx").on(t.lastUpdatePostDate),
    tierIdx: index("trials_tier_idx").on(t.sponsorTier),
    taIdx: index("trials_ta_idx").on(t.therapeuticArea),
    sponsorNormIdx: index("trials_sponsor_norm_idx").on(t.sponsorNormalized),
  }),
);

export const trialSnapshots = pgTable(
  "trial_snapshots",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    nctId: text("nct_id").notNull(),
    snapshotDate: date("snapshot_date").notNull(),
    maxPhaseOrdinal: integer("max_phase_ordinal"),
    status: text("status").notNull(),
    enrollmentCount: integer("enrollment_count"),
    usSiteCount: integer("us_site_count").notNull().default(0),
  },
  (t) => ({
    nctIdx: index("trial_snapshots_nct_idx").on(t.nctId),
    nctDateUniq: uniqueIndex("trial_snapshots_nct_date_uniq").on(
      t.nctId,
      t.snapshotDate,
    ),
  }),
);

export const sponsorStats = pgTable("sponsor_stats", {
  sponsorNormalized: text("sponsor_normalized").primaryKey(),
  displayName: text("display_name").notNull(),
  historicalTrialCount: integer("historical_trial_count").notNull().default(0),
  tier: text("tier").notNull(),
  firstPhase1Date: date("first_phase1_date"),
  firstUsSiteDate: date("first_us_site_date"),
  hasAnyPriorPhase1: boolean("has_any_prior_phase1").notNull().default(false),
  hasAnyPriorUsSite: boolean("has_any_prior_us_site").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const conditionsMap = pgTable("conditions_map", {
  conditionPattern: text("condition_pattern").primaryKey(),
  therapeuticArea: text("therapeutic_area").notNull(),
  priority: integer("priority").notNull().default(99),
});

export const ingestRuns = pgTable("ingest_runs", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  runAt: timestamp("run_at", { withTimezone: true }).notNull().defaultNow(),
  studiesFetched: integer("studies_fetched").notNull().default(0),
  trialsUpserted: integer("trials_upserted").notNull().default(0),
  newTrials: integer("new_trials").notNull().default(0),
  phaseUps: integer("phase_ups").notNull().default(0),
  newIndustryInds: integer("new_industry_inds").notNull().default(0),
  errorMessage: text("error_message"),
});

export const digestQueue = pgTable("digest_queue", {
  queueDate: date("queue_date").primaryKey(),
  flaggedNctIds: text("flagged_nct_ids").array().notNull().default([]),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Trial = typeof trials.$inferSelect;
export type NewTrial = typeof trials.$inferInsert;
export type SponsorStat = typeof sponsorStats.$inferSelect;
export type NewSponsorStat = typeof sponsorStats.$inferInsert;
export type TrialSnapshot = typeof trialSnapshots.$inferSelect;
export type NewTrialSnapshot = typeof trialSnapshots.$inferInsert;
export type ConditionMapRow = typeof conditionsMap.$inferSelect;
