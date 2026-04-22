import { db } from "@/lib/db";
import { conditionsMap } from "@/lib/db/schema";
import { CONDITIONS_MAP_SEED } from "@/config/conditions-map";
import { runIngest } from "@/lib/ingest";
import { subDays } from "date-fns";

async function seedConditions() {
  console.log(`Seeding conditions_map (${CONDITIONS_MAP_SEED.length} rows)`);
  for (const row of CONDITIONS_MAP_SEED) {
    await db
      .insert(conditionsMap)
      .values(row)
      .onConflictDoUpdate({
        target: conditionsMap.conditionPattern,
        set: {
          therapeuticArea: row.therapeuticArea,
          priority: row.priority,
        },
      });
  }
  console.log("conditions_map seeded");
}

async function backfillTrials() {
  // 14-day historical window so first digest has meaningful content,
  // plus sponsor-stats is backfilled inline (resolveSponsor on first-seen).
  // We ingest in chunks of ~3 days to keep each pass below cron limits locally.
  const today = new Date();
  const steps = [14, 7, 3, 0]; // from → last
  let prev = steps[0]!;
  for (let i = 1; i < steps.length; i++) {
    const windowDays = prev;
    prev = steps[i]!;
    const base = subDays(today, steps[i]!);
    console.log(`Ingest pass: window=${windowDays}d ending ${base.toISOString().slice(0, 10)}`);
    const res = await runIngest({ windowDays, today: base });
    console.log(
      `  studies=${res.studiesFetched} upserted=${res.trialsUpserted} flagged=${res.flaggedNctIds.length}`,
    );
  }
}

async function main() {
  await seedConditions();
  await backfillTrials();
  console.log("Seed complete");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
