const FLAG_STYLES: Record<string, { bg: string; fg: string; label: string }> = {
  PHASE_UP: { bg: "#134e4a", fg: "#5eead4", label: "PHASE UP" },
  PIVOTAL: { bg: "#451a03", fg: "#fbbf24", label: "PIVOTAL" },
  NEW_INDUSTRY_IND: { bg: "#1e1b4b", fg: "#a5b4fc", label: "NEW IND" },
  LARGE_ENROLLMENT: { bg: "#1e293b", fg: "#94a3b8", label: "LARGE N" },
  MULTI_SITE_US: { bg: "#1e293b", fg: "#94a3b8", label: "MULTI-SITE" },
  FIRST_US_SITE: { bg: "#4c0519", fg: "#fda4af", label: "FIRST US" },
  FAST_START: { bg: "#064e3b", fg: "#6ee7b7", label: "FAST START" },
};

export function FlagPill({ flag }: { flag: string }) {
  const s = FLAG_STYLES[flag] ?? {
    bg: "#1e293b",
    fg: "#94a3b8",
    label: flag,
  };
  return (
    <span
      className="inline-block px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider"
      style={{ backgroundColor: s.bg, color: s.fg }}
    >
      {s.label}
    </span>
  );
}
