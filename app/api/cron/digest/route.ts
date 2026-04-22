import { NextResponse } from "next/server";
import { format } from "date-fns";
import { sendDigest } from "@/lib/digest/send";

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
    const date = format(new Date(), "yyyy-MM-dd");
    const result = await sendDigest({ date });
    return NextResponse.json({
      ok: true,
      status: result.status,
      date: result.date,
      total: result.payload?.total ?? 0,
      slackPosted: result.slackPosted ?? false,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[cron/digest] failed:", e);
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
