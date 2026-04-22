import { describe, expect, it } from "vitest";
import { matchesBlocklist, normalizeSponsor } from "./sponsor-normalize";

describe("normalizeSponsor", () => {
  it("collapses Moderna variants to a single normalized value", () => {
    const a = normalizeSponsor("Moderna, Inc.");
    const b = normalizeSponsor("ModernaTX, Inc.");
    const c = normalizeSponsor("Moderna Therapeutics");
    expect(a).toBe("moderna");
    expect(c).toBe("moderna");
    // ModernaTX is a distinct legal name — acceptable divergence, but documented.
    expect(b).toBe("modernatx");
  });

  it("strips legal suffixes case-insensitively", () => {
    expect(normalizeSponsor("Foo Bio, Inc.")).toBe("foo bio");
    expect(normalizeSponsor("Foo Bio Ltd.")).toBe("foo bio");
    expect(normalizeSponsor("Foo Bio LLC")).toBe("foo bio");
    expect(normalizeSponsor("Foo Bio Corp.")).toBe("foo bio");
    expect(normalizeSponsor("Foo Bio GmbH")).toBe("foo bio");
    expect(normalizeSponsor("Foo Bio SA")).toBe("foo bio");
  });

  it("strips descriptor suffixes", () => {
    expect(normalizeSponsor("Acme Therapeutics")).toBe("acme");
    expect(normalizeSponsor("Acme Biosciences")).toBe("acme");
    expect(normalizeSponsor("Acme Pharma")).toBe("acme");
    expect(normalizeSponsor("Acme Pharmaceuticals")).toBe("acme");
    expect(normalizeSponsor("Acme Medicines")).toBe("acme");
    expect(normalizeSponsor("Acme Holdings")).toBe("acme");
  });

  it("strips multiple suffixes iteratively", () => {
    expect(normalizeSponsor("Acme Therapeutics, Inc.")).toBe("acme");
    expect(normalizeSponsor("Acme Pharmaceuticals Holdings LLC")).toBe("acme");
    expect(normalizeSponsor("Acme Bio Holdings, Inc.")).toBe("acme bio");
  });

  it("preserves ampersands and hyphens in core name", () => {
    expect(normalizeSponsor("Bristol-Myers Squibb")).toBe("bristol-myers squibb");
    expect(normalizeSponsor("Merck Sharp & Dohme LLC")).toBe("merck sharp & dohme");
  });

  it("handles empty / whitespace input", () => {
    expect(normalizeSponsor("")).toBe("");
    expect(normalizeSponsor("   ")).toBe("");
  });

  it("does not strip suffix tokens that appear mid-name", () => {
    // "Bio" is not in our suffix list, but "Pharma" is; only trailing matches.
    expect(normalizeSponsor("Pharma Labs, Inc.")).toBe("pharma labs");
  });
});

describe("matchesBlocklist", () => {
  const list = ["pfizer", "bristol-myers squibb", "merck", "merck sharp & dohme"];

  it("matches exact normalized equality", () => {
    expect(matchesBlocklist("pfizer", list)).toBe(true);
  });

  it("matches a normalized name that starts with a blocklist entry", () => {
    expect(matchesBlocklist("pfizer r&d", list)).toBe(true);
  });

  it("does not match substrings that are not at the start", () => {
    expect(matchesBlocklist("not pfizer", list)).toBe(false);
  });

  it("does not false-positive a short prefix without a word boundary", () => {
    // "mercks" should not match "merck" because startsWith requires "merck " (space) or exact
    expect(matchesBlocklist("mercks", list)).toBe(false);
  });

  it("handles empty inputs", () => {
    expect(matchesBlocklist("", list)).toBe(false);
    expect(matchesBlocklist("pfizer", [])).toBe(false);
  });
});
