import { describe, expect, it } from "vitest";
import {
  MAX_CONTRACT_CHARS,
  ModelReviewSchema,
  normalizeCategory,
  parseReviewInput,
} from "../src/lib/schemas.js";

describe("normalizeCategory", () => {
  it("accepts canonical slugs and common aliases", () => {
    expect(normalizeCategory("auto-renewal")).toBe("auto-renewal");
    expect(normalizeCategory("Automatic Renewal")).toBe("auto-renewal");
    expect(normalizeCategory("data/privacy")).toBe("data-privacy");
    expect(normalizeCategory("indemnity")).toBe("indemnification");
    expect(normalizeCategory("mystery-clause")).toBe("other");
  });
});

describe("parseReviewInput", () => {
  it("requires contract text or a sample id", () => {
    expect(parseReviewInput({})).toMatchObject({ ok: false });
    expect(parseReviewInput({ text: "   " })).toMatchObject({ ok: false });
    expect(parseReviewInput({ sampleId: "nda" }).ok).toBe(true);
    expect(parseReviewInput({ text: "A short agreement about fees." }).ok).toBe(true);
  });

  it("rejects unknown fields, unknown samples and oversized text", () => {
    expect(parseReviewInput({ text: "ok", extra: true })).toMatchObject({ ok: false });
    expect(parseReviewInput({ sampleId: "lease" })).toMatchObject({ ok: false });
    const tooBig = parseReviewInput({ text: "a".repeat(MAX_CONTRACT_CHARS + 1) });
    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) expect(tooBig.error).toMatch(/too long/i);
  });
});

describe("ModelReviewSchema", () => {
  it("parses a valid model payload and maps a loose category", () => {
    const parsed = ModelReviewSchema.parse({
      summary: "One high-risk indemnity was found.",
      findings: [
        {
          quote: "You will indemnify us for all claims.",
          category: "Indemnity",
          risk: "high",
          explanation: "The indemnity is unusually broad and covers the other party's own mistakes.",
          suggestedEdit: "Limit the indemnity to third-party claims caused by your unlawful use of the service.",
        },
      ],
    });
    expect(parsed.findings[0]?.category).toBe("indemnification");
  });

  it("rejects an incomplete finding", () => {
    const parsed = ModelReviewSchema.safeParse({
      summary: "Incomplete",
      findings: [{ category: "termination", risk: "low", explanation: "Too short", suggestedEdit: "No" }],
    });
    expect(parsed.success).toBe(false);
  });
});
