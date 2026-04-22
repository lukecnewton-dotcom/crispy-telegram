import { Resend } from "resend";
import { render } from "@react-email/render";
import { db } from "@/lib/db";
import { digestQueue } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { buildDigestPayload, subjectLine, type DigestPayload } from "./payload";
import { buildSlackPayload, postToSlack } from "./slack";
import { DigestEmail } from "@/emails/DigestEmail";

export type SendResult = {
  status: "sent" | "skipped_empty" | "already_sent";
  date: string;
  payload: DigestPayload | null;
  html?: string;
  slackPosted?: boolean;
};

function parseRecipients(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export type SendOptions = {
  date: string;
  dryRun?: boolean;
};

export async function sendDigest(opts: SendOptions): Promise<SendResult> {
  const { date, dryRun = false } = opts;
  const payload = await buildDigestPayload(date);

  if (!payload || payload.total === 0) {
    return { status: "skipped_empty", date, payload };
  }

  const existing = await db
    .select({ sentAt: digestQueue.sentAt })
    .from(digestQueue)
    .where(eq(digestQueue.queueDate, date))
    .limit(1);
  if (existing[0]?.sentAt && !dryRun) {
    return { status: "already_sent", date, payload };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://localhost:3000";
  const html = await render(DigestEmail({ payload, appUrl }));

  const slackUrl = process.env.SLACK_WEBHOOK_URL;
  const slackPayload = buildSlackPayload(payload, appUrl);

  if (dryRun) {
    return { status: "sent", date, payload, html, slackPosted: !!slackUrl };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const recipients = parseRecipients(process.env.DIGEST_RECIPIENTS);
  const from = process.env.DIGEST_FROM;

  if (!apiKey) throw new Error("RESEND_API_KEY not set");
  if (recipients.length === 0) throw new Error("DIGEST_RECIPIENTS is empty");
  if (!from) throw new Error("DIGEST_FROM not set");

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from,
    to: recipients,
    subject: subjectLine(payload),
    html,
  });
  if (error) {
    throw new Error(`Resend error: ${error.message}`);
  }

  let slackPosted = false;
  if (slackUrl) {
    try {
      await postToSlack(slackUrl, slackPayload);
      slackPosted = true;
    } catch (e) {
      console.error("[digest] slack post failed:", e);
    }
  }

  await db
    .update(digestQueue)
    .set({ sentAt: new Date() })
    .where(eq(digestQueue.queueDate, date));

  return { status: "sent", date, payload, html, slackPosted };
}
