# Biotech BD Tracker

Daily feed + email digest + optional Slack post of new and updated interventional trials from small-to-mid biotech sponsors with US sites. Built to surface hiring-signal events (phase transitions, first industry INDs, pivotal starts) for a life sciences executive search BD team.

Stack: Next.js 15 (App Router) · TypeScript · Neon Postgres + Drizzle · Resend + React Email · Vercel Cron.

## One-time setup

### 1. Neon database

1. Create an account at https://neon.tech and create a project (free tier is fine).
2. Copy the "Connection string" (the pooled one for serverless drivers) from the Neon dashboard.
3. Save it as `DATABASE_URL` — you'll need it in two places: Vercel env vars and local `.env.local`.

### 2. Resend email

1. Create an account at https://resend.com.
2. Add and verify a sending domain. You'll get a `DIGEST_FROM` like `BD Tracker <digest@yourdomain.com>`.
3. Create an API key → save as `RESEND_API_KEY`.

### 3. Vercel

1. Push this repo to GitHub.
2. Import it in Vercel (`vercel.com/new`), keeping all defaults.
3. Under Settings → Environment Variables, add every variable from `.env.example` (see below).
4. Deploy. The crons in `vercel.json` register automatically: ingest at **14:55 UTC**, digest at **15:05 UTC**.
5. Copy the deployment URL into `NEXT_PUBLIC_APP_URL` (and redeploy so emails link correctly).

### 4. Run the initial migration

Locally, once env vars are set in `.env.local`:

```bash
npm install
npm run db:migrate   # applies drizzle/0000_init.sql
npm run db:seed      # seeds conditions_map + backfills last 14 days of trials
```

The seed step does the 90-day sponsor history backfill inline (via `resolveSponsor` on first-seen), so `NEW_INDUSTRY_IND` and `FIRST_US_SITE` flags are accurate from day one.

### 5. Trigger the first digest

Either wait for the cron (14:55 / 15:05 UTC) or trigger manually:

```bash
# dry-run: prints HTML + Slack payload, does NOT send
npm run digest:dry-run

# send for real (uses DIGEST_RECIPIENTS from env)
curl -H "Authorization: Bearer $CRON_SECRET" \
     https://your-app.vercel.app/api/cron/digest
```

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | ✅ | Neon pooled connection string |
| `RESEND_API_KEY` | ✅ | Resend API key |
| `DIGEST_RECIPIENTS` | ✅ | Comma-separated email addresses |
| `DIGEST_FROM` | ✅ | Verified Resend sender, e.g. `BD Tracker <digest@yourdomain.com>` |
| `CRON_SECRET` | ✅ | Long random string; required in `Authorization: Bearer …` on cron routes |
| `BASIC_AUTH_USER` | ✅ (prod) | Username for web UI auth |
| `BASIC_AUTH_PASS` | ✅ (prod) | Password for web UI auth |
| `NEXT_PUBLIC_APP_URL` | ✅ | Used in email/Slack "view feed" links |
| `SLACK_WEBHOOK_URL` | ❌ | If set, digest is also posted to Slack |

Basic auth is **only enforced when `VERCEL_ENV === "production"`**, so preview deployments (which share the same env) stay open to the deploy previewer without leaking creds to random URLs. Adjust in `middleware.ts` if you want stricter gating.

## Operational guides

### Edit the big-pharma blocklist

Edit `config/big-pharma.ts`. Entries must already be in normalized form (lowercase, no legal/descriptor suffixes). A sponsor is blocked if its normalized name equals an entry **or** starts with `<entry> ` (so `"pfizer r&d"` matches `"pfizer"`).

To test a candidate name without shipping a deploy:
```bash
node -e "
  const { normalizeSponsor, matchesBlocklist } = require('./lib/sponsor-normalize');
  const { BIG_PHARMA_BLOCKLIST } = require('./config/big-pharma');
  const n = normalizeSponsor('Pfizer R&D, Inc.');
  console.log(n, matchesBlocklist(n, BIG_PHARMA_BLOCKLIST));
"
```

`config/watchlist-borderline.ts` contains names that override the blocklist when `INCLUDE_BORDERLINE = true` — edit freely.

### Tune tier cutoffs

`config/tiers.ts`:
```ts
export const TIER_THRESHOLDS = { smallMax: 10, midMax: 30 };
```
Changes take effect on the next ingest run. Existing sponsor_stats rows are refreshed when their TTL (`SPONSOR_STATS_TTL_DAYS`, default 30) expires, so either wait or:
```sql
UPDATE sponsor_stats SET updated_at = '1970-01-01';
```
This forces a refresh on the next sponsor lookup.

### Add / remove digest recipients

Edit `DIGEST_RECIPIENTS` in Vercel env vars. Comma-separated. Example:
```
you@firm.com, partner@firm.com, bd-alerts@firm.com
```
Redeploy or trigger a new run — no code changes needed.

### Configure or disable Slack

- **Enable:** set `SLACK_WEBHOOK_URL` to your Slack incoming-webhook URL.
- **Disable:** unset the variable. The digest route silently skips Slack posting.

### Extend `conditions_map`

Two options:

1. **Static** (preferred): add to `CONDITIONS_MAP_SEED` in `config/conditions-map.ts`, then `npm run db:seed` (safe — uses `ON CONFLICT DO UPDATE`). Also add the new TA id to `THERAPEUTIC_AREAS` in the same file so the UI knows about it.
2. **Ad-hoc**: insert directly in SQL:
   ```sql
   INSERT INTO conditions_map (condition_pattern, therapeutic_area, priority)
   VALUES ('glp-2', 'metabolic', 4);
   ```

Patterns are lowercase substring matches against each condition string; first match wins (sorted by priority ascending).

### Manually trigger crons locally

```bash
# Ingest (fetches from CTG, writes to DB)
npm run ingest:local

# Digest dry-run (no emails sent)
npm run digest:dry-run

# Digest dry-run for a specific date
npm run digest:dry-run -- 2026-04-20
```

To hit the HTTP routes via curl against a running `next dev`:
```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/ingest
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/digest
```

## Data model at a glance

- `trials` — one row per NCT ID, latest state, with a `flags text[]` for BD signals
- `trial_snapshots` — `(nct_id, snapshot_date)` unique; used for day-over-day diffing of phase and site counts
- `sponsor_stats` — per-normalized-sponsor cache with historical trial count, first-Phase-1 date, first-US-site date, and tier
- `conditions_map` — substring → therapeutic area mapping (seeded)
- `ingest_runs`, `digest_queue` — run logs + per-day queue of flagged NCT IDs

## Tests

```bash
npm test
```

Currently covers `sponsor-normalize` — the normalization is the highest-leverage correctness surface. Add more as you change flag logic.

## Why the field-handling choices

- **`Phase` is an array** — a trial can be `["PHASE1","PHASE2"]`. We store the full array and also `max_phase_ordinal` scalar, and diff the scalar for `PHASE_UP`. A Phase 1 → Phase 1/2 transition correctly flags (ordinal 1 → 2).
- **`EnrollmentCount` pairs with `EnrollmentType`** — we prefer ESTIMATED (planned) but store the type so you can filter if needed. Actual-so-far enrollment is a lagging indicator and not useful for hiring prediction.
- **`sponsor_stats` is the source of truth for "first"** — `NEW_INDUSTRY_IND` and `FIRST_US_SITE` key off dates stored there, not in-DB trial history, so a 14-day seed does not falsely flag an old sponsor's new Phase 1 as "first IND".
