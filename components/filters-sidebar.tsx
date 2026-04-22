"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { THERAPEUTIC_AREAS } from "@/config/conditions-map";
import { FLAG_ORDER } from "@/lib/flags";

const PHASE_OPTIONS = ["EARLY_PHASE1", "PHASE1", "PHASE2", "PHASE3", "PHASE4"];
const TIER_OPTIONS = ["small", "mid"];

function toggleInList(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function FiltersSidebar() {
  const router = useRouter();
  const params = useSearchParams();

  const get = useCallback(
    (k: string) => params.get(k)?.split(",").filter(Boolean) ?? [],
    [params],
  );

  const update = useCallback(
    (k: string, values: string[]) => {
      const next = new URLSearchParams(params.toString());
      if (values.length === 0) next.delete(k);
      else next.set(k, values.join(","));
      router.push(`/?${next.toString()}`);
    },
    [params, router],
  );

  const updateScalar = useCallback(
    (k: string, value: string | null) => {
      const next = new URLSearchParams(params.toString());
      if (!value) next.delete(k);
      else next.set(k, value);
      router.push(`/?${next.toString()}`);
    },
    [params, router],
  );

  const tiers = get("tier");
  const phases = get("phase");
  const flags = get("flag");
  const tas = get("ta");
  const includeExcluded = params.get("excluded") === "1";

  const section = "border-t border-slate-800 pt-3 mt-3";
  const heading = "text-[11px] uppercase tracking-wider text-slate-500 mb-1";
  const btn = (active: boolean) =>
    `text-[11px] font-mono border px-1.5 py-0.5 ${active ? "border-teal-400 text-teal-300 bg-slate-800" : "border-slate-700 text-slate-400 hover:border-slate-500"}`;

  return (
    <aside className="w-60 shrink-0 border-r border-slate-800 px-4 py-4 sticky top-0 h-screen overflow-y-auto">
      <div>
        <div className={heading}>Tier</div>
        <div className="flex gap-1 flex-wrap">
          {TIER_OPTIONS.map((t) => (
            <button
              key={t}
              className={btn(tiers.includes(t))}
              onClick={() => update("tier", toggleInList(tiers, t))}
            >
              {t}
            </button>
          ))}
          <button
            className={btn(includeExcluded)}
            onClick={() => updateScalar("excluded", includeExcluded ? null : "1")}
          >
            excluded
          </button>
        </div>
      </div>

      <div className={section}>
        <div className={heading}>Phase</div>
        <div className="flex gap-1 flex-wrap">
          {PHASE_OPTIONS.map((p) => (
            <button
              key={p}
              className={btn(phases.includes(p))}
              onClick={() => update("phase", toggleInList(phases, p))}
            >
              {p.replace("PHASE", "P").replace("EARLY_P1", "EP1")}
            </button>
          ))}
        </div>
      </div>

      <div className={section}>
        <div className={heading}>Flags</div>
        <div className="flex gap-1 flex-wrap">
          {FLAG_ORDER.map((f) => (
            <button
              key={f}
              className={btn(flags.includes(f))}
              onClick={() => update("flag", toggleInList(flags, f))}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className={section}>
        <div className={heading}>Therapeutic Area</div>
        <div className="flex gap-1 flex-wrap">
          {THERAPEUTIC_AREAS.map((ta) => (
            <button
              key={ta.id}
              className={btn(tas.includes(ta.id))}
              onClick={() => update("ta", toggleInList(tas, ta.id))}
            >
              {ta.label}
            </button>
          ))}
        </div>
      </div>

      <div className={section}>
        <div className={heading}>Enrollment</div>
        <div className="flex gap-2">
          <input
            className="w-20 bg-slate-900 border border-slate-700 px-1 py-0.5 text-xs font-mono"
            placeholder="min"
            defaultValue={params.get("minE") ?? ""}
            onBlur={(e) => updateScalar("minE", e.target.value || null)}
          />
          <input
            className="w-20 bg-slate-900 border border-slate-700 px-1 py-0.5 text-xs font-mono"
            placeholder="max"
            defaultValue={params.get("maxE") ?? ""}
            onBlur={(e) => updateScalar("maxE", e.target.value || null)}
          />
        </div>
      </div>

      <div className={section}>
        <div className={heading}>Last update range</div>
        <div className="flex gap-2">
          <input
            type="date"
            className="w-full bg-slate-900 border border-slate-700 px-1 py-0.5 text-xs font-mono"
            defaultValue={params.get("from") ?? ""}
            onBlur={(e) => updateScalar("from", e.target.value || null)}
          />
          <input
            type="date"
            className="w-full bg-slate-900 border border-slate-700 px-1 py-0.5 text-xs font-mono"
            defaultValue={params.get("to") ?? ""}
            onBlur={(e) => updateScalar("to", e.target.value || null)}
          />
        </div>
      </div>

      <div className={section}>
        <button
          className="text-[11px] text-slate-400 border border-slate-700 px-2 py-1 hover:border-slate-500"
          onClick={() => router.push("/")}
        >
          Clear filters
        </button>
      </div>
    </aside>
  );
}
