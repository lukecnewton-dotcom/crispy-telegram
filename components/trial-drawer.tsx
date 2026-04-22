import Link from "next/link";
import { getTrial } from "@/lib/queries";
import { FlagPill } from "./flag-pill";
import { TierBadge } from "./tier-badge";

export async function TrialDrawer({
  nctId,
  closeHref,
}: {
  nctId: string;
  closeHref: string;
}) {
  const t = await getTrial(nctId);
  if (!t) {
    return (
      <aside className="fixed right-0 top-0 h-screen w-[520px] bg-navy-panel border-l border-slate-800 p-6 overflow-y-auto">
        <div className="text-slate-400">Trial not found: {nctId}</div>
        <Link href={closeHref} className="mt-4 inline-block text-teal-400 text-sm">
          Close
        </Link>
      </aside>
    );
  }

  const row = (label: string, value: React.ReactNode) => (
    <div className="grid grid-cols-[130px_1fr] gap-3 py-1.5 border-b border-slate-900">
      <div className="text-[11px] uppercase text-slate-500 tracking-wider">
        {label}
      </div>
      <div className="text-xs text-slate-200 font-mono break-words">{value ?? "—"}</div>
    </div>
  );

  return (
    <aside className="fixed right-0 top-0 h-screen w-[520px] bg-navy-panel border-l border-slate-800 p-6 overflow-y-auto z-50">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="text-sm font-semibold text-slate-100 font-sans">
            {t.sponsorName}
          </div>
          <div className="text-xs text-slate-500 font-mono mt-0.5">{t.nctId}</div>
        </div>
        <Link
          href={closeHref}
          className="text-slate-400 hover:text-slate-100 text-lg leading-none"
          aria-label="Close drawer"
        >
          ×
        </Link>
      </div>

      <div className="mb-3 flex gap-1 flex-wrap">
        <TierBadge tier={t.sponsorTier} />
        {t.flags.map((f) => (
          <FlagPill key={f} flag={f} />
        ))}
      </div>

      <div className="text-sm text-slate-100 font-sans leading-snug mb-4">
        {t.briefTitle ?? t.officialTitle ?? ""}
      </div>

      {row("Status", t.status)}
      {row("Phase", t.phases.join(", "))}
      {row("Therapeutic Area", t.therapeuticArea)}
      {row(
        "Conditions",
        t.conditions.length > 0 ? t.conditions.join(", ") : "—",
      )}
      {row(
        "Interventions",
        t.interventions.length > 0 ? t.interventions.join(", ") : "—",
      )}
      {row(
        "Enrollment",
        `${t.enrollmentCount ?? "—"} (${t.enrollmentType ?? "—"})`,
      )}
      {row("US Sites", t.usSiteCount)}
      {row("Study First Post", t.studyFirstPostDate)}
      {row("Last Update", t.lastUpdatePostDate)}
      {row("Start Date", t.startDate)}
      {row("Primary Completion", t.primaryCompletionDate)}

      <a
        className="mt-5 inline-block text-teal-400 text-sm font-mono"
        target="_blank"
        rel="noreferrer"
        href={`https://clinicaltrials.gov/study/${t.nctId}`}
      >
        Open on ClinicalTrials.gov →
      </a>
    </aside>
  );
}
