const PHASE_ORDINAL: Record<string, number> = {
  EARLY_PHASE1: 0,
  PHASE1: 1,
  PHASE2: 2,
  PHASE3: 3,
  PHASE4: 4,
};

export function phaseOrdinal(p: string): number | null {
  const norm = p.trim().toUpperCase().replace(/[-\s]/g, "_");
  const v = PHASE_ORDINAL[norm];
  return typeof v === "number" ? v : null;
}

export function maxPhaseOrdinal(phases: string[]): number | null {
  let best: number | null = null;
  for (const p of phases) {
    const o = phaseOrdinal(p);
    if (o === null) continue;
    if (best === null || o > best) best = o;
  }
  return best;
}

export function isPhase1(phases: string[]): boolean {
  for (const p of phases) {
    if (phaseOrdinal(p) === 1) return true;
  }
  return false;
}

export function isPivotal(phases: string[]): boolean {
  const ords = new Set<number>();
  for (const p of phases) {
    const o = phaseOrdinal(p);
    if (o !== null) ords.add(o);
  }
  // PHASE3 alone, or PHASE2/3 combined.
  if (ords.has(3)) return true;
  if (ords.has(2) && ords.has(3)) return true;
  return false;
}
