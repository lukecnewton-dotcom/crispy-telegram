CREATE TABLE IF NOT EXISTS "trials" (
  "nct_id" text PRIMARY KEY NOT NULL,
  "sponsor_name" text NOT NULL,
  "sponsor_normalized" text NOT NULL,
  "sponsor_tier" text NOT NULL,
  "phases" text[] DEFAULT '{}' NOT NULL,
  "max_phase_ordinal" integer,
  "status" text NOT NULL,
  "conditions" text[] DEFAULT '{}' NOT NULL,
  "therapeutic_area" text DEFAULT 'other' NOT NULL,
  "interventions" text[] DEFAULT '{}' NOT NULL,
  "brief_title" text,
  "official_title" text,
  "study_first_post_date" date,
  "last_update_post_date" date,
  "start_date" date,
  "primary_completion_date" date,
  "enrollment_count" integer,
  "enrollment_type" text,
  "us_site_count" integer DEFAULT 0 NOT NULL,
  "flags" text[] DEFAULT '{}' NOT NULL,
  "first_seen_at" timestamptz DEFAULT now() NOT NULL,
  "last_seen_at" timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "trials_last_update_idx" ON "trials" ("last_update_post_date");
CREATE INDEX IF NOT EXISTS "trials_tier_idx" ON "trials" ("sponsor_tier");
CREATE INDEX IF NOT EXISTS "trials_ta_idx" ON "trials" ("therapeutic_area");
CREATE INDEX IF NOT EXISTS "trials_sponsor_norm_idx" ON "trials" ("sponsor_normalized");

CREATE TABLE IF NOT EXISTS "trial_snapshots" (
  "id" bigserial PRIMARY KEY NOT NULL,
  "nct_id" text NOT NULL,
  "snapshot_date" date NOT NULL,
  "max_phase_ordinal" integer,
  "status" text NOT NULL,
  "enrollment_count" integer,
  "us_site_count" integer DEFAULT 0 NOT NULL
);

CREATE INDEX IF NOT EXISTS "trial_snapshots_nct_idx" ON "trial_snapshots" ("nct_id");
CREATE UNIQUE INDEX IF NOT EXISTS "trial_snapshots_nct_date_uniq" ON "trial_snapshots" ("nct_id", "snapshot_date");

CREATE TABLE IF NOT EXISTS "sponsor_stats" (
  "sponsor_normalized" text PRIMARY KEY NOT NULL,
  "display_name" text NOT NULL,
  "historical_trial_count" integer DEFAULT 0 NOT NULL,
  "tier" text NOT NULL,
  "first_phase1_date" date,
  "first_us_site_date" date,
  "has_any_prior_phase1" boolean DEFAULT false NOT NULL,
  "has_any_prior_us_site" boolean DEFAULT false NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "conditions_map" (
  "condition_pattern" text PRIMARY KEY NOT NULL,
  "therapeutic_area" text NOT NULL,
  "priority" integer DEFAULT 99 NOT NULL
);

CREATE TABLE IF NOT EXISTS "ingest_runs" (
  "id" bigserial PRIMARY KEY NOT NULL,
  "run_at" timestamptz DEFAULT now() NOT NULL,
  "studies_fetched" integer DEFAULT 0 NOT NULL,
  "trials_upserted" integer DEFAULT 0 NOT NULL,
  "new_trials" integer DEFAULT 0 NOT NULL,
  "phase_ups" integer DEFAULT 0 NOT NULL,
  "new_industry_inds" integer DEFAULT 0 NOT NULL,
  "error_message" text
);

CREATE TABLE IF NOT EXISTS "digest_queue" (
  "queue_date" date PRIMARY KEY NOT NULL,
  "flagged_nct_ids" text[] DEFAULT '{}' NOT NULL,
  "sent_at" timestamptz,
  "created_at" timestamptz DEFAULT now() NOT NULL
);
