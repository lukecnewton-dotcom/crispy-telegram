const STYLES: Record<string, { bg: string; fg: string }> = {
  small: { bg: "#0f172a", fg: "#5eead4" },
  mid: { bg: "#0f172a", fg: "#fbbf24" },
  excluded: { bg: "#0f172a", fg: "#64748b" },
};

export function TierBadge({ tier }: { tier: string }) {
  const s = STYLES[tier] ?? { bg: "#0f172a", fg: "#94a3b8" };
  return (
    <span
      className="inline-block border px-1 py-0 text-[10px] font-mono uppercase"
      style={{ backgroundColor: s.bg, color: s.fg, borderColor: s.fg }}
    >
      {tier}
    </span>
  );
}
