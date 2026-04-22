import { NextResponse } from "next/server";
import { runIngest } from "@/lib/ingest";
import { db } from "@/lib/db";
import { ingestRuns } from "@/lib/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: Request): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  const header = req.headers.get("authorization") ?? "";
  return header === `Bearer ${expected}`;
}

export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const result = await runIngest();
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await db
      .insert(ingestRuns)
      .values({ errorMessage: msg })
      .catch(() => {});
    console.error("[cron/ingest] failed:", e);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
