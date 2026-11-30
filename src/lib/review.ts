import { locateFinding } from "./locate.js";
import { parseJsonPayload } from "./json.js";
import { formatZodError, ModelReviewSchema, RISK_RANK, type LocatedFinding, type ModelReview } from "./schemas.js";

export function sortFindings(findings: LocatedFinding[]): LocatedFinding[] {
  return [...findings].sort((a, b) => {
    const rank = RISK_RANK[a.risk] - RISK_RANK[b.risk];
    if (rank !== 0) return rank;
    const aPos = a.located && a.start != null ? a.start : Number.MAX_SAFE_INTEGER;
    const bPos = b.located && b.start != null ? b.start : Number.MAX_SAFE_INTEGER;
    return aPos - bPos;
  });
}

export function parseModelReview(text: string): ModelReview {
  const parsed = ModelReviewSchema.safeParse(parseJsonPayload(text));
  if (!parsed.success) {
    throw new Error(formatZodError(parsed.error));
  }
  return parsed.data;
}

export function finalizeReview(review: ModelReview, contract: string): { summary: string; findings: LocatedFinding[] } {
  const findings = sortFindings(review.findings.map((finding, index) => locateFinding(contract, finding, index)));
  return { summary: review.summary, findings };
}

export async function completeJsonReview(
  client: { complete(input: { system: string; user: string }): Promise<string> },
  input: { system: string; retrySystem: string; user: string },
): Promise<ModelReview> {
  try {
    return parseModelReview(await client.complete({ system: input.system, user: input.user }));
  } catch {
    return parseModelReview(await client.complete({ system: input.retrySystem, user: input.user }));
  }
}
