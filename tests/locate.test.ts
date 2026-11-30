import { describe, expect, it } from "vitest";
import { highlightSegments, locateFinding, locateQuote, normalizeWhitespace } from "../src/lib/locate.js";
import { SAMPLES } from "../src/lib/samples.js";
import type { ModelFinding } from "../src/lib/schemas.js";

const base = (overrides: Partial<ModelFinding> = {}): ModelFinding => ({
  quote: "hello world",
  category: "other",
  risk: "low",
  explanation: "A short explanation of the clause.",
  suggestedEdit: "A concrete suggested replacement clause.",
  ...overrides,
});

describe("locateQuote", () => {
  it("finds an exact quote and a whitespace-normalized quote", () => {
    const text = "Alpha\n\nbeta   gamma.\nDelta.";
    expect(locateQuote(text, "Alpha")).toEqual({ start: 0, end: 5, quote: "Alpha" });
    const spaced = locateQuote(text, "beta gamma.");
    expect(spaced).toEqual({ start: 7, end: 20, quote: "beta   gamma." });
    expect(text.slice(spaced!.start, spaced!.end)).toBe("beta   gamma.");
    expect(normalizeWhitespace(text.slice(spaced!.start, spaced!.end))).toBe("beta gamma.");
  });

  it("trusts matching character offsets and rejects a mismatched hint", () => {
    const text = "The fee is due in thirty days.";
    expect(locateQuote(text, undefined, 15, 29)).toMatchObject({ start: 15, end: 29, quote: "in thirty days" });
    expect(locateQuote(text, "missing clause", 0, 3)).toBeNull();
  });

  it("returns null when the quote cannot be found", () => {
    expect(locateQuote("A plain contract.", "auto-renews forever")).toBeNull();
  });
});

describe("locateFinding and highlightSegments", () => {
  it("marks findings that cannot be located", () => {
    const finding = locateFinding("Short text.", base({ quote: "a clause that is not here" }), 0);
    expect(finding.located).toBe(false);
    expect(finding.start).toBeUndefined();
    expect(finding.id).toBe("finding-1");
  });

  it("locates every canned sample quote and splits overlapping highlights", () => {
    for (const sample of SAMPLES) {
      for (const [index, canned] of sample.findings.entries()) {
        const located = locateFinding(sample.text, canned, index);
        expect(located.located, `${sample.id} ${canned.quote}`).toBe(true);
        expect(sample.text.slice(located.start!, located.end!)).toBe(canned.quote);
      }
    }
    const text = "AAAAAAAAAA";
    const segments = highlightSegments(text, [
      locateFinding(text, base({ quote: "AAAAAA", start: 0, end: 6, risk: "high" }), 0),
      locateFinding(text, base({ quote: "AAAAAA", start: 4, end: 10, risk: "low" }), 1),
    ]);
    expect(segments.map((segment) => [segment.start, segment.end, segment.risk, segment.findingIds.length])).toEqual([
      [0, 4, "high", 1],
      [4, 6, "high", 2],
      [6, 10, "low", 1],
    ]);
  });
});
