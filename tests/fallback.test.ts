import { describe, expect, it } from "vitest";
import { demoReviewFor, detectSample, scanForDemoFindings } from "../src/lib/fallback.js";
import { wordDiff } from "../src/lib/diff.js";
import { SAMPLES } from "../src/lib/samples.js";

describe("demo fallback", () => {
  it("returns canned findings for each labelled sample", () => {
    for (const sample of SAMPLES) {
      expect(detectSample(sample.text)).toBe(sample.id);
      const demo = demoReviewFor(sample.text);
      expect(demo.summary).toBe(sample.summary);
      expect(demo.findings).toHaveLength(sample.findings.length);
      expect(demo.findings.every((finding) => finding.located)).toBe(true);
    }
  });

  it("uses a keyword heuristic on unknown text", () => {
    const text =
      "The subscription will automatically renew for another year. Liability of the vendor shall be unlimited. You indemnify us for all claims.";
    const demo = scanForDemoFindings(text);
    const categories = demo.findings.map((finding) => finding.category);
    expect(categories).toEqual(expect.arrayContaining(["auto-renewal", "unlimited-liability", "indemnification"]));
    expect(demo.summary).toMatch(/heuristic/i);
    expect(demo.findings.every((finding) => finding.located)).toBe(true);
  });

  it("reports an empty list when no heuristic matches", () => {
    const demo = scanForDemoFindings("The parties will work together in good faith and may end this deal by mutual written agreement.");
    expect(demo.findings).toEqual([]);
    expect(demo.summary).toMatch(/no obvious/i);
  });
});

describe("wordDiff", () => {
  it("marks insertions and deletions in a suggested edit", () => {
    const parts = wordDiff("pay in ninety days", "pay in thirty days");
    const removed = parts.filter((part) => part.type === "remove").map((part) => part.text).join("");
    const added = parts.filter((part) => part.type === "add").map((part) => part.text).join("");
    expect(removed).toContain("ninety");
    expect(added).toContain("thirty");
  });
});
