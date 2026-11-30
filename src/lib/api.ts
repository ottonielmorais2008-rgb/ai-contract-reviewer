import { demoReviewFor } from "./fallback.js";
import { createGeminiClient, getGeminiApiKey, getModelId, type EnvMap, type LlmClient } from "./gemini.js";
import { cors, methodOf, readJsonBody, tooLarge, type HttpRequest, type HttpResponse } from "./http.js";
import { buildUserPrompt, RETRY_SYSTEM, REVIEW_SYSTEM } from "./prompts.js";
import { allow, clientIp } from "./rate-limit.js";
import { completeJsonReview, finalizeReview } from "./review.js";
import { getSample } from "./samples.js";
import { parseReviewInput, type ModelReview, type ReviewInput, type ReviewResult, type RunMode } from "./schemas.js";

export const REVIEW_LIMIT = 6;
export const REVIEW_WINDOW_MS = 60_000;

export interface ReviewDeps {
  env?: EnvMap;
  client?: LlmClient;
  now?: number;
}

export function resolveMode(
  requested: unknown,
  hasKey: boolean,
): { mode: Exclude<RunMode, "sample">; notice?: string; useMock: boolean } {
  if (requested === "demo") {
    return { mode: "demo", useMock: true, notice: "Demo mode used local findings, not the live model." };
  }
  if (requested === "live" || requested == null || requested === "") {
    if (!hasKey) {
      return {
        mode: "demo",
        useMock: true,
        notice: "No API key is configured, so this review used the built-in demo findings.",
      };
    }
    return { mode: "live", useMock: false };
  }
  return { mode: "demo", useMock: true, notice: "Unknown mode; falling back to the built-in demo findings." };
}

function resolveSource(input: ReviewInput): { text: string; source: ReviewResult["source"]; sourceLabel?: string; sampleId?: ReviewInput["sampleId"] } {
  if (input.sampleId && !(input.text && input.text.trim())) {
    const sample = getSample(input.sampleId);
    return { text: sample.text, source: "sample", sourceLabel: sample.label, sampleId: input.sampleId };
  }
  const text = input.text?.trim() ?? "";
  if (input.sampleId) {
    const sample = getSample(input.sampleId);
    if (text === sample.text.trim()) {
      return { text: sample.text, source: "sample", sourceLabel: sample.label, sampleId: input.sampleId };
    }
  }
  return { text, source: "paste" };
}

export async function executeReview(
  input: unknown,
  deps: ReviewDeps = {},
): Promise<{ ok: true; result: ReviewResult } | { ok: false; status: number; error: string }> {
  const parsed = parseReviewInput(input);
  if (!parsed.ok) return { ok: false, status: 400, error: parsed.error };

  const env = deps.env ?? process.env;
  const apiKey = getGeminiApiKey(env);
  const resolved = resolveMode(parsed.value.mode, Boolean(apiKey));
  const source = resolveSource(parsed.value);

  const finish = (
    review: ModelReview,
    mode: RunMode,
    notice?: string,
  ): ReviewResult => {
    const finalized = finalizeReview(review, source.text);
    return {
      ...finalized,
      mode,
      source: source.source,
      sourceLabel: source.sourceLabel,
      notice,
      text: source.text,
    };
  };

  const demo = (notice?: string) => finish(demoReviewFor(source.text, source.sampleId), "demo", notice);

  if (resolved.useMock) {
    return { ok: true, result: demo(resolved.notice) };
  }

  const client = deps.client ?? createGeminiClient(apiKey!, getModelId(env));
  try {
    const modelReview = await completeJsonReview(client, {
      system: REVIEW_SYSTEM,
      retrySystem: RETRY_SYSTEM,
      user: buildUserPrompt(source.text, source.sourceLabel),
    });
    return { ok: true, result: finish(modelReview, "live") };
  } catch {
    return {
      ok: true,
      result: demo("The live model failed, so this review used the built-in demo findings instead."),
    };
  }
}

export async function handleReviewHttp(req: HttpRequest, res: HttpResponse, deps: ReviewDeps = {}): Promise<void> {
  cors(res);
  if (methodOf(req) === "OPTIONS") {
    res.status(204).json(null);
    return;
  }
  if (methodOf(req) !== "POST") {
    res.status(405).json({ error: "Use POST." });
    return;
  }
  if (tooLarge(req)) {
    res.status(413).json({ error: "The request is too large." });
    return;
  }
  const body = readJsonBody(req);
  if (!body.ok) {
    res.status(400).json({ error: body.error });
    return;
  }
  const ip = clientIp(req.headers ?? {}, req.socket?.remoteAddress ?? "unknown");
  if (!allow(`review:${ip}`, REVIEW_LIMIT, REVIEW_WINDOW_MS, deps.now ?? Date.now())) {
    res.status(429).json({ error: "Too many reviews. Please wait a moment and try again." });
    return;
  }
  const result = await executeReview(body.value, deps);
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(200).json(result.result);
}
