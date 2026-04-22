import type { DigestPayload } from "./payload";

const FLAG_LABELS: Record<string, string> = {
  PHASE_UP: "Phase Transitions",
  PIVOTAL: "Pivotal",
  NEW_INDUSTRY_IND: "New Industry IND",
  FIRST_US_SITE: "First US Site",
  LARGE_ENROLLMENT: "Large Enrollment",
  MULTI_SITE_US: "Multi-Site US",
  FAST_START: "Fast Start",
};

export type SlackPayload = {
  blocks: Array<Record<string, unknown>>;
  text: string;
};

export function buildSlackPayload(
  payload: DigestPayload,
  appUrl: string,
): SlackPayload {
  const header = `*BD Digest ${payload.date}* — ${payload.total} flagged · ${payload.phaseTransitions} phase transitions · ${payload.newIndustryInds} new INDs · <${appUrl}|feed>`;

  const blocks: Array<Record<string, unknown>> = [
    { type: "section", text: { type: "mrkdwn", text: header } },
  ];

  for (const section of payload.sections) {
    const lines = section.trials
      .slice(0, 12) // keep per-section compact
      .map((t) => {
        const phases = t.phases.join("/") || "—";
        const cond = t.conditions[0] ?? "—";
        const link = `https://clinicaltrials.gov/study/${t.nctId}`;
        return `• *${t.sponsorName}* — ${phases} · ${cond} · <${link}|${t.nctId}>`;
      });
    if (section.trials.length > 12) {
      lines.push(`_+${section.trials.length - 12} more_`);
    }
    blocks.push({ type: "divider" });
    blocks.push({
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*${FLAG_LABELS[section.flag] ?? section.flag}* (${section.trials.length})\n${lines.join("\n")}`,
      },
    });
  }

  return { blocks, text: header };
}

export async function postToSlack(url: string, payload: SlackPayload): Promise<void> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Slack post failed ${res.status}: ${body.slice(0, 200)}`);
  }
}
