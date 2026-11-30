import { RISK_RANK, type LocatedFinding, type ModelFinding, type RiskLevel } from "./schemas.js";

export interface LocatedSpan {
  start: number;
  end: number;
  quote: string;
}

export function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function buildNormalizedIndex(text: string): { normalized: string; map: number[] } {
  const map: number[] = [];
  let normalized = "";
  let pendingSpace = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (/\s/.test(ch)) {
      if (normalized.length > 0) pendingSpace = true;
      continue;
    }
    if (pendingSpace) {
      normalized += " ";
      map.push(i);
      pendingSpace = false;
    }
    normalized += ch;
    map.push(i);
  }
  return { normalized, map };
}

export function locateQuote(
  text: string,
  quote?: string,
  startHint?: number,
  endHint?: number,
): LocatedSpan | null {
  if (
    startHint != null &&
    endHint != null &&
    Number.isInteger(startHint) &&
    Number.isInteger(endHint) &&
    startHint >= 0 &&
    endHint <= text.length &&
    startHint < endHint
  ) {
    const slice = text.slice(startHint, endHint);
    if (!quote || slice === quote || normalizeWhitespace(slice) === normalizeWhitespace(quote)) {
      return { start: startHint, end: endHint, quote: slice };
    }
  }

  const needle = quote?.trim() ? quote : undefined;
  if (!needle) return null;

  const exact = text.indexOf(needle);
  if (exact !== -1) return { start: exact, end: exact + needle.length, quote: needle };

  const trimmedExact = text.indexOf(needle.trim());
  if (trimmedExact !== -1) {
    const trimmed = needle.trim();
    return { start: trimmedExact, end: trimmedExact + trimmed.length, quote: trimmed };
  }

  const { normalized, map } = buildNormalizedIndex(text);
  const normQuote = normalizeWhitespace(needle);
  if (!normQuote) return null;
  const idx = normalized.indexOf(normQuote);
  if (idx === -1 || map[idx] == null || map[idx + normQuote.length - 1] == null) return null;
  const start = map[idx]!;
  const end = map[idx + normQuote.length - 1]! + 1;
  return { start, end, quote: text.slice(start, end) };
}

export function locateFinding(text: string, finding: ModelFinding, index: number): LocatedFinding {
  const span = locateQuote(text, finding.quote, finding.start, finding.end);
  if (!span) {
    return {
      ...finding,
      id: `finding-${index + 1}`,
      located: false,
      start: undefined,
      end: undefined,
    };
  }
  return {
    ...finding,
    id: `finding-${index + 1}`,
    quote: span.quote,
    start: span.start,
    end: span.end,
    located: true,
  };
}

export interface TextSegment {
  text: string;
  start: number;
  end: number;
  findingIds: string[];
  risk?: RiskLevel;
}

function severityOf(findings: LocatedFinding[], ids: string[]): RiskLevel | undefined {
  let best: RiskLevel | undefined;
  for (const finding of findings) {
    if (!ids.includes(finding.id)) continue;
    if (!best || RISK_RANK[finding.risk] < RISK_RANK[best]) best = finding.risk;
  }
  return best;
}

export function highlightSegments(text: string, findings: LocatedFinding[]): TextSegment[] {
  const marks = new Set<number>([0, text.length]);
  const located = findings.filter(
    (finding) => finding.located && finding.start != null && finding.end != null && finding.start < finding.end,
  );
  for (const finding of located) {
    marks.add(finding.start!);
    marks.add(Math.min(finding.end!, text.length));
  }
  const points = [...marks].sort((a, b) => a - b);
  const segments: TextSegment[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const start = points[i]!;
    const end = points[i + 1]!;
    if (start >= end) continue;
    const findingIds = located
      .filter((finding) => finding.start! < end && finding.end! > start)
      .map((finding) => finding.id);
    segments.push({
      text: text.slice(start, end),
      start,
      end,
      findingIds,
      risk: severityOf(located, findingIds),
    });
  }
  return segments;
}
