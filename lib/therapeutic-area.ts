import type { ConditionMapRow } from "./db/schema";
import { DEFAULT_TA, DEFAULT_TA_PRIORITY } from "@/config/conditions-map";

export type TAMatch = { therapeuticArea: string; priority: number };

export function classifyTherapeuticArea(
  conditions: string[],
  map: ReadonlyArray<Pick<ConditionMapRow, "conditionPattern" | "therapeuticArea" | "priority">>,
): TAMatch {
  const lowered = conditions.map((c) => c.toLowerCase());
  // Iterate patterns in ascending priority — first match wins.
  const sorted = [...map].sort((a, b) => a.priority - b.priority);
  for (const row of sorted) {
    const pattern = row.conditionPattern.toLowerCase();
    for (const c of lowered) {
      if (c.includes(pattern)) {
        return { therapeuticArea: row.therapeuticArea, priority: row.priority };
      }
    }
  }
  return { therapeuticArea: DEFAULT_TA, priority: DEFAULT_TA_PRIORITY };
}
