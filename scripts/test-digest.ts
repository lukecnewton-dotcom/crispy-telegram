import { format } from "date-fns";
import { sendDigest } from "@/lib/digest/send";
import { buildDigestPayload } from "@/lib/digest/payload";
import { buildSlackPayload } from "@/lib/digest/slack";

async function main() {
  const date = process.argv[2] ?? format(new Date(), "yyyy-MM-dd");
  console.log(`[dry-run] building digest for ${date}`);

  const payload = await buildDigestPayload(date);
  if (!payload || payload.total === 0) {
    console.log("No flagged trials in digest_queue for that date.");
    console.log("Run the ingest first (npm run ingest:local or /api/cron/ingest).");
    return;
  }

  const result = await sendDigest({ date, dryRun: true });
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  console.log("\n----- Email HTML (first 500 chars) -----");
  console.log((result.html ?? "").slice(0, 500));
  console.log(`\n(full HTML length: ${(result.html ?? "").length})`);

  console.log("\n----- Slack payload -----");
  console.log(JSON.stringify(buildSlackPayload(payload, appUrl), null, 2));

  console.log("\n----- Summary -----");
  console.log(`date: ${payload.date}`);
  console.log(`total: ${payload.total}`);
  console.log(`phase transitions: ${payload.phaseTransitions}`);
  console.log(`new industry INDs: ${payload.newIndustryInds}`);
  for (const s of payload.sections) {
    console.log(`  ${s.flag}: ${s.trials.length}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
