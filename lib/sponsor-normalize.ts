const LEGAL_SUFFIXES = [
  "inc",
  "ltd",
  "llc",
  "co",
  "corp",
  "corporation",
  "gmbh",
  "ag",
  "sa",
  "sas",
  "kk",
  "plc",
  "nv",
  "bv",
];

const DESCRIPTOR_SUFFIXES = [
  "therapeutics",
  "biosciences",
  "bioscience",
  "biologics",
  "biotech",
  "biotechnology",
  "pharma",
  "pharmaceuticals",
  "pharmaceutical",
  "medicines",
  "holdings",
  "group",
];

const ALL_SUFFIXES = [...LEGAL_SUFFIXES, ...DESCRIPTOR_SUFFIXES];

function stripOneSuffix(name: string): { name: string; stripped: boolean } {
  const trimmed = name.replace(/[.,\s]+$/g, "");
  for (const suffix of ALL_SUFFIXES) {
    const re = new RegExp(`(^|[\\s,])${suffix}$`, "i");
    if (re.test(trimmed)) {
      const next = trimmed.replace(re, "").replace(/[.,\s]+$/g, "");
      return { name: next, stripped: true };
    }
  }
  return { name: trimmed, stripped: false };
}

export function normalizeSponsor(input: string): string {
  if (!input) return "";
  let name = input.toLowerCase();
  name = name.replace(/[,.]/g, " ").replace(/\s+/g, " ").trim();

  let changed = true;
  while (changed) {
    const res = stripOneSuffix(name);
    name = res.name;
    changed = res.stripped;
  }

  name = name.replace(/\s+/g, " ").trim();
  return name;
}

export function matchesBlocklist(
  normalized: string,
  blocklist: readonly string[],
): boolean {
  if (!normalized) return false;
  for (const entry of blocklist) {
    if (!entry) continue;
    if (normalized === entry) return true;
    if (normalized.startsWith(entry + " ")) return true;
  }
  return false;
}
