import { z } from "zod";

export const MAX_CONTRACT_CHARS = 24_000;

export const RISK_LEVELS = ["low", "medium", "high"] as const;
export const RiskLevelSchema = z.enum(RISK_LEVELS);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;

export const RISK_RANK: Record<RiskLevel, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export const CATEGORIES = [
  "auto-renewal",
  "unlimited-liability",
  "indemnification",
  "termination",
  "ip-assignment",
  "non-compete",
  "payment-terms",
  "data-privacy",
  "governing-law",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  "auto-renewal": "Auto-renewal",
  "unlimited-liability": "Unlimited liability",
  indemnification: "Indemnification",
  termination: "Termination",
  "ip-assignment": "IP assignment",
  "non-compete": "Non-compete",
  "payment-terms": "Payment terms",
  "data-privacy": "Data and privacy",
  "governing-law": "Governing law",
  other: "Other",
};

const CATEGORY_ALIASES: Record<string, Category> = {
  "auto renewal": "auto-renewal",
  "automatic renewal": "auto-renewal",
  autorenewal: "auto-renewal",
  "unlimited liability": "unlimited-liability",
  liability: "unlimited-liability",
  indemnity: "indemnification",
  "ip assignment": "ip-assignment",
  "intellectual property": "ip-assignment",
  "non compete": "non-compete",
  noncompete: "non-compete",
  "payment terms": "payment-terms",
  payment: "payment-terms",
  "data/privacy": "data-privacy",
  "data privacy": "data-privacy",
  privacy: "data-privacy",
  "governing law": "governing-law",
  venue: "governing-law",
};

export function normalizeCategory(value: unknown): Category {
  if (typeof value !== "string") return "other";
  const trimmed = value.trim().toLowerCase().replace(/[_]+/g, "-").replace(/\s+/g, " ");
  const hyphenated = trimmed.replace(/\s+/g, "-") as Category;
  if ((CATEGORIES as readonly string[]).includes(hyphenated)) return hyphenated;
  return CATEGORY_ALIASES[trimmed] ?? "other";
}

export const CategorySchema = z.preprocess(normalizeCategory, z.enum(CATEGORIES));

export const RUN_MODES = ["live", "demo", "sample"] as const;
export const RunModeSchema = z.enum(RUN_MODES);
export type RunMode = z.infer<typeof RunModeSchema>;

export const SAMPLE_IDS = ["freelance", "saas", "nda"] as const;
export const SampleIdSchema = z.enum(SAMPLE_IDS);
export type SampleId = z.infer<typeof SampleIdSchema>;

export const ModelFindingSchema = z.object({
  quote: z.string().trim().max(2_000).optional(),
  start: z.number().int().min(0).max(MAX_CONTRACT_CHARS).optional(),
  end: z.number().int().min(0).max(MAX_CONTRACT_CHARS).optional(),
  category: CategorySchema,
  risk: RiskLevelSchema,
  explanation: z.string().trim().min(10).max(800),
  suggestedEdit: z.string().trim().min(10).max(2_000),
});
export type ModelFinding = z.infer<typeof ModelFindingSchema>;

export const LocatedFindingSchema = ModelFindingSchema.extend({
  id: z.string().min(1).max(40),
  quote: z.string().max(2_000).optional(),
  start: z.number().int().min(0).optional(),
  end: z.number().int().min(0).optional(),
  located: z.boolean(),
});
export type LocatedFinding = z.infer<typeof LocatedFindingSchema>;

export const ModelReviewSchema = z.object({
  summary: z.string().trim().min(1).max(800),
  findings: z.array(ModelFindingSchema).max(30),
});
export type ModelReview = z.infer<typeof ModelReviewSchema>;

export const ReviewResultSchema = z.object({
  summary: z.string().trim().min(1).max(800),
  findings: z.array(LocatedFindingSchema).max(30),
  mode: RunModeSchema,
  source: z.enum(["paste", "sample"]),
  sourceLabel: z.string().trim().min(1).max(200).optional(),
  notice: z.string().trim().max(400).optional(),
  text: z.string().max(MAX_CONTRACT_CHARS).optional(),
});
export type ReviewResult = z.infer<typeof ReviewResultSchema>;

export const ReviewInputSchema = z
  .object({
    text: z.string().max(MAX_CONTRACT_CHARS).optional(),
    mode: z.enum(["live", "demo"]).optional(),
    sampleId: SampleIdSchema.optional(),
  })
  .strict();
export type ReviewInput = z.infer<typeof ReviewInputSchema>;

export function parseReviewInput(input: unknown): { ok: true; value: ReviewInput } | { ok: false; error: string } {
  const parsed = ReviewInputSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const path = first?.path.length ? first.path.join(".") : "payload";
    if (first?.code === "too_big") {
      return { ok: false, error: `The contract is too long. Please stay under ${MAX_CONTRACT_CHARS.toLocaleString()} characters.` };
    }
    return { ok: false, error: first ? `${path}: ${first.message}` : "A valid review request is required." };
  }
  const value = parsed.data;
  const hasText = Boolean(value.text && value.text.trim());
  if (!hasText && !value.sampleId) {
    return { ok: false, error: "Paste a contract, or choose a sample." };
  }
  return { ok: true, value };
}

export function formatZodError(error: z.ZodError): string {
  const first = error.issues[0];
  if (!first) return "The payload failed schema validation.";
  const path = first.path.length ? first.path.join(".") : "payload";
  return `${path}: ${first.message}`;
}
