import { locateFinding } from "./locate.js";
import { getSample, SAMPLES } from "./samples.js";
import type { Category, LocatedFinding, ModelFinding, RiskLevel, SampleId } from "./schemas.js";

interface HeuristicRule {
  category: Category;
  risk: RiskLevel;
  pattern: RegExp;
  explanation: string;
  suggestedEdit: string;
}

const RULES: HeuristicRule[] = [
  {
    category: "auto-renewal",
    risk: "high",
    pattern: /automatically renew[^.?\n]{0,240}[.!?]/i,
    explanation: "This clause renews the agreement automatically, which can extend the term if a notice deadline is missed.",
    suggestedEdit:
      "Replace automatic renewal with renewal only by written agreement, and give each party a clear, shorter notice window to let the term end.",
  },
  {
    category: "unlimited-liability",
    risk: "high",
    pattern: /liability[^.?\n]{0,160}(unlimited|shall not be capped)|unlimited[^.?\n]{0,80}liability/i,
    explanation: "The clause leaves liability uncapped, which can expose a party to damages far above the fees in the contract.",
    suggestedEdit:
      "Cap ordinary liability at fees paid in the prior twelve months and exclude indirect or consequential damages, with narrow exceptions for fraud or wilful misconduct.",
  },
  {
    category: "indemnification",
    risk: "high",
    pattern: /indemnif(?:y|ication)[^.?\n]{0,280}[.!?]/i,
    explanation: "An indemnity can shift legal costs and third-party claims, especially if it covers the other party's own negligence.",
    suggestedEdit:
      "Limit the indemnity to third-party claims caused by the indemnifying party's unlawful acts or infringement, and exclude losses caused by the other party's negligence.",
  },
  {
    category: "ip-assignment",
    risk: "high",
    pattern: /(?:hereby )?(?:irrevocably )?assigns?[^.?\n]{0,220}(?:intellectual property|inventions)|exclusive property of[^.?\n]{0,120}hereby assigned/i,
    explanation: "The assignment may transfer more intellectual property than the work created for this engagement, including background tools or unrelated ideas.",
    suggestedEdit:
      "Assign only the custom work product created for this engagement, and keep pre-existing or unrelated intellectual property with a limited licence to use it in the deliverables.",
  },
  {
    category: "non-compete",
    risk: "high",
    pattern: /shall not[^.?\n]{0,80}compet|non-?compet(?:e|ition)[^.?\n]{0,200}[.!?]/i,
    explanation: "A non-compete, especially a long or worldwide one, can stop a party from working in their field after the deal ends.",
    suggestedEdit:
      "Remove the non-compete, or narrow it to a short period, a defined market, and activities that would use the other party's confidential information.",
  },
  {
    category: "payment-terms",
    risk: "medium",
    pattern: /net ninety|withhold payment[^.?\n]{0,160}|refunds are not available|may increase[^.?\n]{0,80}without prior notice/i,
    explanation: "The payment terms appear unusually favourable to one side, through long payment periods, withholding rights, or prices that can rise without notice.",
    suggestedEdit:
      "Set a shorter payment period, limit withholding to a documented dispute, and require advance written notice before any price increase, with a right to cancel before renewal.",
  },
  {
    category: "data-privacy",
    risk: "high",
    pattern: /(?:sell|share)[^.?\n]{0,80}(?:customer data|personal data)|personal data[^.?\n]{0,120}(?:any purpose|third parties)/i,
    explanation: "The clause allows broad use or sale of personal or customer data, which is often incompatible with ordinary privacy commitments.",
    suggestedEdit:
      "Limit processing to providing the service, ban sale of personal data, and require a documented processing addendum plus consent for any new secondary use.",
  },
  {
    category: "termination",
    risk: "medium",
    pattern: /terminat(?:e|ion)[^.?\n]{0,180}(?:at any time|immediately|with or without cause|for no reason)/i,
    explanation: "Termination looks one-sided or immediate, which can cut off payment, access, or a chance to retrieve data.",
    suggestedEdit:
      "Allow termination for convenience on reasonable written notice, pay for work properly done, and, where relevant, provide a data-export window.",
  },
  {
    category: "governing-law",
    risk: "low",
    pattern: /exclusive venue[^.?\n]{0,200}|waive any right to a jury trial|class action/i,
    explanation: "Exclusive venue, a jury waiver, or a class-action waiver can make it harder for the weaker party to bring a claim.",
    suggestedEdit:
      "Keep a clear governing law, but allow claims in a forum that is reasonably convenient for both parties, and do not waive rights that cannot lawfully be waived.",
  },
];

export function detectSample(text: string): SampleId | undefined {
  const trimmed = normalize(text);
  return SAMPLES.find((sample) => normalize(sample.text) === trimmed)?.id;
}

export function demoReviewFor(text: string, sampleId?: SampleId): { summary: string; findings: LocatedFinding[] } {
  const id = sampleId ?? detectSample(text);
  if (id) {
    const sample = getSample(id);
    return {
      summary: sample.summary,
      findings: sample.findings.map((finding) => ({ ...finding })),
    };
  }
  return scanForDemoFindings(text);
}

export function scanForDemoFindings(text: string): { summary: string; findings: LocatedFinding[] } {
  const raw: ModelFinding[] = [];
  for (const rule of RULES) {
    const match = rule.pattern.exec(text);
    if (!match || match.index == null || !match[0]) continue;
    raw.push({
      quote: match[0].trim(),
      start: match.index,
      end: match.index + match[0].length,
      category: rule.category,
      risk: rule.risk,
      explanation: rule.explanation,
      suggestedEdit: rule.suggestedEdit,
    });
  }
  const findings = raw.map((finding, index) => locateFinding(text, finding, index));
  if (findings.length === 0) {
    return {
      summary: "Demo mode found no obvious auto-renewal, liability, indemnity, IP, payment, privacy or termination patterns in this text.",
      findings: [],
    };
  }
  return {
    summary: `Demo mode flagged ${findings.length} clause${findings.length === 1 ? "" : "s"} with a local keyword heuristic, not a live model.`,
    findings,
  };
}

function normalize(value: string): string {
  return value.replace(/\r\n/g, "\n").trim();
}
