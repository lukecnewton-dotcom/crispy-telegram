import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import * as React from "react";
import type { DigestPayload } from "@/lib/digest/payload";
import { formatDate } from "@/lib/digest/payload";

const FLAG_LABELS: Record<string, string> = {
  PHASE_UP: "Phase Transitions",
  PIVOTAL: "Pivotal (Phase 3 / 2-3)",
  NEW_INDUSTRY_IND: "New Industry IND",
  FIRST_US_SITE: "First US Site",
  LARGE_ENROLLMENT: "Large Enrollment (≥200)",
  MULTI_SITE_US: "Multi-Site US (≥5 sites)",
  FAST_START: "Fast Start (≤60d)",
};

const TA_LABELS: Record<string, string> = {
  cell_gene: "Cell/Gene",
  rare: "Rare",
  oncology: "Oncology",
  metabolic: "Metabolic",
  neuro_psych: "Neuro/Psych",
  immuno: "Immunology",
  cardio: "Cardio",
  nephro: "Nephro",
  endo: "Endocrine",
  ophtho: "Ophtho",
  derm: "Derm",
  infectious: "Infectious",
  other: "Other",
};

type Props = {
  payload: DigestPayload;
  appUrl: string;
};

const wrapper: React.CSSProperties = {
  backgroundColor: "#f8fafc",
  fontFamily: "ui-sans-serif, system-ui, sans-serif",
  padding: "20px 0",
};
const container: React.CSSProperties = {
  maxWidth: 640,
  margin: "0 auto",
  backgroundColor: "#ffffff",
  border: "1px solid #e2e8f0",
  padding: "24px",
};
const headingStyle: React.CSSProperties = {
  fontSize: 18,
  margin: "0 0 4px",
  color: "#0f172a",
};
const metaStyle: React.CSSProperties = {
  fontSize: 12,
  color: "#64748b",
  margin: 0,
};
const sectionTitle: React.CSSProperties = {
  fontSize: 14,
  color: "#0f172a",
  borderBottom: "1px solid #e2e8f0",
  paddingBottom: 4,
  margin: "20px 0 8px",
};
const sponsor: React.CSSProperties = {
  fontWeight: 600,
  color: "#0f172a",
  fontSize: 13,
  margin: 0,
};
const meta: React.CSSProperties = {
  fontSize: 12,
  color: "#475569",
  margin: "2px 0 0",
};
const hrStyle: React.CSSProperties = {
  borderColor: "#e2e8f0",
  margin: "24px 0 16px",
};
const footer: React.CSSProperties = { fontSize: 12, color: "#64748b" };

export function DigestEmail({ payload, appUrl }: Props) {
  const preview = `${payload.total} flagged trials · ${payload.phaseTransitions} phase transitions`;
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={wrapper}>
        <Container style={container}>
          <Heading style={headingStyle}>Biotech BD Digest — {payload.date}</Heading>
          <Text style={metaStyle}>
            {payload.total} flagged · {payload.phaseTransitions} phase transitions ·{" "}
            {payload.newIndustryInds} new industry INDs
          </Text>

          {payload.sections.map((section) => (
            <Section key={section.flag}>
              <Text style={sectionTitle}>
                {FLAG_LABELS[section.flag] ?? section.flag} ({section.trials.length})
              </Text>
              {section.trials.map((t) => {
                const primaryCondition = t.conditions[0] ?? "—";
                const phases = t.phases.join("/") || "—";
                const ta = TA_LABELS[t.therapeuticArea] ?? t.therapeuticArea;
                const enroll = t.enrollmentCount ? `${t.enrollmentCount}` : "—";
                return (
                  <div key={t.nctId} style={{ margin: "10px 0" }}>
                    <Text style={sponsor}>{t.sponsorName}</Text>
                    <Text style={meta}>
                      {phases} · {ta} · {primaryCondition}
                    </Text>
                    <Text style={meta}>
                      Enrollment {enroll} · {t.usSiteCount} US sites · PC{" "}
                      {formatDate(t.primaryCompletionDate)} ·{" "}
                      <Link
                        href={`https://clinicaltrials.gov/study/${t.nctId}`}
                        style={{ color: "#0d9488" }}
                      >
                        {t.nctId}
                      </Link>
                    </Text>
                  </div>
                );
              })}
            </Section>
          ))}

          <Hr style={hrStyle} />
          <Text style={footer}>
            <Link href={appUrl} style={{ color: "#0d9488" }}>
              View full feed →
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default DigestEmail;
