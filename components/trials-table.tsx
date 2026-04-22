import type { Trial } from "@/lib/db/schema";
import { FlagPill } from "./flag-pill";
import { TierBadge } from "./tier-badge";
import { RowSponsorLink } from "./row-link";
import { THERAPEUTIC_AREAS } from "@/config/conditions-map";

function taLabel(ta: string): string {
  return THERAPEUTIC_AREAS.find((t) => t.id === ta)?.label ?? ta;
}

function truncate(s: string | null | undefined, n: number): string {
  if (!s) return "—";
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

export function TrialsTable({ rows }: { rows: Trial[] }) {
  if (rows.length === 0) {
    return (
      <div className="p-10 text-center text-slate-500 text-sm font-mono">
        No trials match these filters. Broaden the date range or remove flag selections.
      </div>
    );
  }
  return (
    <table className="w-full text-xs font-mono">
      <thead className="text-[10px] uppercase text-slate-500 border-b border-slate-800">
        <tr>
          <th className="text-left px-3 py-2">Last Update</th>
          <th className="text-left px-3 py-2">Sponsor</th>
          <th className="text-left px-3 py-2">Tier</th>
          <th className="text-left px-3 py-2">Phase</th>
          <th className="text-left px-3 py-2">TA</th>
          <th className="text-left px-3 py-2">Condition</th>
          <th className="text-left px-3 py-2">Flags</th>
          <th className="text-right px-3 py-2">Enroll</th>
          <th className="text-right px-3 py-2">US</th>
          <th className="text-left px-3 py-2">PC</th>
          <th className="text-left px-3 py-2">NCT</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((t) => (
          <tr key={t.nctId} className="border-b border-slate-900 align-top">
            <td className="px-3 py-2 text-slate-400">
              {t.lastUpdatePostDate ?? "—"}
            </td>
            <td className="px-3 py-2 text-slate-100 font-sans font-semibold">
              <RowSponsorLink nctId={t.nctId} label={t.sponsorName} />
            </td>
            <td className="px-3 py-2">
              <TierBadge tier={t.sponsorTier} />
            </td>
            <td className="px-3 py-2 text-slate-300">
              {t.phases.length > 0 ? t.phases.join("/").replace(/PHASE/g, "P") : "—"}
            </td>
            <td className="px-3 py-2 text-slate-400 font-sans">
              {taLabel(t.therapeuticArea)}
            </td>
            <td className="px-3 py-2 text-slate-400 font-sans">
              {truncate(t.conditions[0], 40)}
            </td>
            <td className="px-3 py-2">
              <div className="flex gap-1 flex-wrap">
                {t.flags.map((f) => (
                  <FlagPill key={f} flag={f} />
                ))}
              </div>
            </td>
            <td className="px-3 py-2 text-right text-slate-300">
              {t.enrollmentCount ?? "—"}
            </td>
            <td className="px-3 py-2 text-right text-slate-300">{t.usSiteCount}</td>
            <td className="px-3 py-2 text-slate-400">
              {t.primaryCompletionDate ?? "—"}
            </td>
            <td className="px-3 py-2">
              <a
                href={`https://clinicaltrials.gov/study/${t.nctId}`}
                target="_blank"
                rel="noreferrer"
                className="text-teal-400 hover:underline"
              >
                {t.nctId}
              </a>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
