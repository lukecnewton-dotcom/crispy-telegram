import { Suspense } from "react";
import { FiltersSidebar } from "@/components/filters-sidebar";
import { SearchInput } from "@/components/search-input";
import { TrialsTable } from "@/components/trials-table";
import { TrialDrawer } from "@/components/trial-drawer";
import { queryTrials, recentStats, type TrialFilters } from "@/lib/queries";

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;

function splitParam(v: string | string[] | undefined): string[] {
  if (!v) return [];
  const raw = Array.isArray(v) ? v.join(",") : v;
  return raw.split(",").filter(Boolean);
}

function parseFilters(sp: SP): TrialFilters {
  const minE = Number(sp.minE);
  const maxE = Number(sp.maxE);
  return {
    tiers: splitParam(sp.tier),
    phases: splitParam(sp.phase),
    flags: splitParam(sp.flag),
    therapeuticAreas: splitParam(sp.ta),
    dateFrom: typeof sp.from === "string" ? sp.from : undefined,
    dateTo: typeof sp.to === "string" ? sp.to : undefined,
    minEnrollment: Number.isFinite(minE) && minE > 0 ? minE : undefined,
    maxEnrollment: Number.isFinite(maxE) && maxE > 0 ? maxE : undefined,
    search: typeof sp.q === "string" ? sp.q : undefined,
    includeExcluded: sp.excluded === "1",
  };
}

function buildCloseHref(sp: SP): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (k === "open") continue;
    if (typeof v === "string") p.set(k, v);
    else if (Array.isArray(v)) p.set(k, v.join(","));
  }
  const qs = p.toString();
  return qs ? `/?${qs}` : "/";
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const [rows, stats] = await Promise.all([queryTrials(filters), recentStats()]);
  const open = typeof sp.open === "string" ? sp.open : null;

  return (
    <div className="flex min-h-screen">
      <Suspense fallback={<div className="w-60 border-r border-slate-800" />}>
        <FiltersSidebar />
      </Suspense>
      <main className="flex-1 min-w-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-navy-base sticky top-0 z-10">
          <div className="flex items-center gap-6">
            <div className="text-teal-400 font-mono text-sm tracking-wider">
              BD TRACKER
            </div>
            <div className="flex gap-5 text-[11px] font-mono text-slate-400">
              <span>
                7d new IND:{" "}
                <span className="text-teal-300">{stats.newIndustry}</span>
              </span>
              <span>
                7d phase up:{" "}
                <span className="text-teal-300">{stats.phaseUps}</span>
              </span>
              <span>
                7d pivotal:{" "}
                <span className="text-teal-300">{stats.pivotal}</span>
              </span>
              <span>
                7d total: <span className="text-teal-300">{stats.total}</span>
              </span>
            </div>
          </div>
          <Suspense fallback={null}>
            <SearchInput />
          </Suspense>
        </div>
        <TrialsTable rows={rows} />
      </main>
      {open && (
        <Suspense fallback={null}>
          <TrialDrawer nctId={open} closeHref={buildCloseHref(sp)} />
        </Suspense>
      )}
    </div>
  );
}
