import { runIngest } from "@/lib/ingest";

async function main() {
  console.log("Running ingest locally…");
  const res = await runIngest();
  console.log(JSON.stringify(res, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
