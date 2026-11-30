import { beforeEach, describe, expect, it } from "vitest";
import { executeReview, handleReviewHttp, resolveMode, REVIEW_LIMIT } from "../src/lib/api.js";
import { resetRateLimit } from "../src/lib/rate-limit.js";
import { SAMPLES } from "../src/lib/samples.js";
import { MAX_CONTRACT_CHARS } from "../src/lib/schemas.js";
import { FakeResponse, jsonReview, post, queueClient } from "./helpers.js";

beforeEach(() => {
  resetRateLimit();
});

describe("resolveMode", () => {
  it("uses demo findings when demo is requested or when no key is present", () => {
    expect(resolveMode("demo", true)).toMatchObject({ mode: "demo", useMock: true });
    expect(resolveMode("live", false)).toMatchObject({ mode: "demo", useMock: true });
    expect(resolveMode("live", true)).toEqual({ mode: "live", useMock: false });
  });
});

describe("executeReview", () => {
  it("rejects an empty request and oversized text", async () => {
    expect(await executeReview({})).toMatchObject({ ok: false, status: 400 });
    const huge = await executeReview({ text: "a".repeat(MAX_CONTRACT_CHARS + 1) });
    expect(huge).toMatchObject({ ok: false, status: 400 });
  });

  it("returns canned demo findings when no key is configured", async () => {
    const sample = SAMPLES[0]!;
    const result = await executeReview({ sampleId: sample.id }, { env: {} });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.result.mode).toBe("demo");
      expect(result.result.findings[0]?.category).toBe("auto-renewal");
      expect(result.result.notice).toMatch(/no api key/i);
      expect(result.result.text).toBe(sample.text);
      expect(result.result.findings.every((finding) => finding.located)).toBe(true);
    }
  });

  it("uses a live mocked model, locates quotes and sorts by risk", async () => {
    const text = "First, liability is unlimited. Second, you may cancel with thirty days notice.";
    const payload = jsonReview({
      findings: [
        {
          quote: "you may cancel with thirty days notice",
          category: "termination",
          risk: "low",
          explanation: "The exit right is relatively balanced, but still worth a look.",
          suggestedEdit: "Either party may cancel with thirty days' written notice.",
        },
        {
          quote: "liability is unlimited",
          category: "unlimited-liability",
          risk: "high",
          explanation: "Damages are left uncapped, which can far exceed the fees.",
          suggestedEdit: "Cap ordinary liability at the fees paid in the prior twelve months.",
        },
        {
          quote: "a clause that is not in the document at all",
          category: "other",
          risk: "medium",
          explanation: "This quote cannot be found and should be marked unlocated.",
          suggestedEdit: "Drop invented clauses and only edit text that appears in the contract.",
        },
      ],
    });
    const result = await executeReview(
      { text, mode: "live" },
      { env: { GEMINI_API_KEY: "test-key" }, client: queueClient([payload]) },
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.result.mode).toBe("live");
      expect(result.result.findings.map((finding) => finding.risk)).toEqual(["high", "medium", "low"]);
      expect(result.result.findings[0]?.located).toBe(true);
      expect(result.result.findings[1]?.located).toBe(false);
      expect(result.result.findings[2]?.located).toBe(true);
      expect(result.result.notice).toBeUndefined();
    }
  });

  it("retries a malformed model reply, then falls back to demo if both fail", async () => {
    const text = SAMPLES[1]!.text;
    const recovered = await executeReview(
      { text, sampleId: "saas", mode: "live" },
      { env: { GEMINI_API_KEY: "test-key" }, client: queueClient(["nope", jsonReview()]) },
    );
    expect(recovered.ok).toBe(true);
    if (recovered.ok) expect(recovered.result.mode).toBe("live");

    const fallback = await executeReview(
      { text, sampleId: "saas", mode: "live" },
      { env: { GEMINI_API_KEY: "test-key" }, client: queueClient([new Error("down")]) },
    );
    expect(fallback.ok).toBe(true);
    if (fallback.ok) {
      expect(fallback.result.mode).toBe("demo");
      expect(fallback.result.notice).toMatch(/live model failed/i);
      expect(fallback.result.findings[0]?.category).toBe("auto-renewal");
    }
  });
});

describe("handleReviewHttp", () => {
  it("answers OPTIONS and rejects methods other than POST", async () => {
    const options = new FakeResponse();
    await handleReviewHttp({ method: "OPTIONS" }, options);
    expect(options.statusCode).toBe(204);
    const wrong = new FakeResponse();
    await handleReviewHttp({ method: "GET" }, wrong);
    expect(wrong.statusCode).toBe(405);
  });

  it("rejects invalid JSON, oversized bodies and too many reviews", async () => {
    const invalid = new FakeResponse();
    await handleReviewHttp(post("{"), invalid);
    expect(invalid.statusCode).toBe(400);

    const huge = new FakeResponse();
    await handleReviewHttp(post("x", { body: "n".repeat(60_001), headers: { "content-length": "60001" } }), huge);
    expect(huge.statusCode).toBe(413);

    for (let i = 0; i < REVIEW_LIMIT; i += 1) {
      const ok = new FakeResponse();
      await handleReviewHttp(post({ sampleId: "nda", mode: "demo" }), ok);
      expect(ok.statusCode).toBe(200);
    }
    const limited = new FakeResponse();
    await handleReviewHttp(post({ sampleId: "nda", mode: "demo" }), limited);
    expect(limited.statusCode).toBe(429);
  });
});
