import { useMemo, useState } from "react";
import { wordDiff } from "./lib/diff";
import { demoReviewFor } from "./lib/fallback";
import { highlightSegments } from "./lib/locate";
import { finalizeReview } from "./lib/review";
import { SAMPLES } from "./lib/samples";
import {
  CATEGORY_LABELS,
  type LocatedFinding,
  type ReviewResult,
  type RiskLevel,
  type SampleId,
} from "./lib/schemas";

const SOURCE_URL = "https://github.com/ottonielmorais2008-rgb/ai-contract-reviewer";
const DEFAULT_SAMPLE = SAMPLES[0]!;

function sampleResult(id: SampleId): ReviewResult {
  const sample = SAMPLES.find((item) => item.id === id) ?? DEFAULT_SAMPLE;
  const review = finalizeReview(demoReviewFor(sample.text, sample.id), sample.text);
  return {
    ...review,
    mode: "sample",
    source: "sample",
    sourceLabel: sample.label,
    notice: "This is a canned educational sample with known risky clauses. It does not call the model.",
    text: sample.text,
  };
}

function riskCounts(findings: LocatedFinding[]): Record<RiskLevel, number> {
  return findings.reduce(
    (counts, finding) => {
      counts[finding.risk] += 1;
      return counts;
    },
    { high: 0, medium: 0, low: 0 },
  );
}

export function App() {
  const [sampleId, setSampleId] = useState<SampleId>(DEFAULT_SAMPLE.id);
  const [text, setText] = useState(DEFAULT_SAMPLE.text);
  const [result, setResult] = useState<ReviewResult>(() => sampleResult(DEFAULT_SAMPLE.id));
  const [activeId, setActiveId] = useState<string | null>(() => sampleResult(DEFAULT_SAMPLE.id).findings[0]?.id ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayText = result.text ?? text;
  const segments = useMemo(() => highlightSegments(displayText, result.findings), [displayText, result.findings]);
  const counts = riskCounts(result.findings);
  const active = result.findings.find((finding) => finding.id === activeId) ?? result.findings[0];

  function loadSample(id: SampleId) {
    const sample = SAMPLES.find((item) => item.id === id) ?? DEFAULT_SAMPLE;
    const next = sampleResult(sample.id);
    setSampleId(sample.id);
    setText(sample.text);
    setResult(next);
    setActiveId(next.findings[0]?.id ?? null);
    setError(null);
  }

  function showResult(next: ReviewResult, nextText: string) {
    setText(nextText);
    setResult(next);
    setActiveId(next.findings[0]?.id ?? null);
  }

  async function review(mode: "live" | "demo") {
    setBusy(true);
    setError(null);
    try {
      const matched = SAMPLES.find((sample) => sample.id === sampleId && text === sample.text);
      const response = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, mode, sampleId: matched?.id }),
      });
      const body = (await response.json()) as ReviewResult & { error?: string };
      if (!response.ok) {
        setError(body.error ?? "The review could not be completed.");
        return;
      }
      showResult(body, body.text ?? text);
    } catch {
      setError("The reviewer is unavailable right now.");
    } finally {
      setBusy(false);
    }
  }

  function selectFinding(finding: LocatedFinding) {
    setActiveId(finding.id);
    if (!finding.located) return;
    document.getElementById(`span-${finding.id}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  function selectSegment(ids: string[]) {
    if (ids[0]) setActiveId(ids[0]);
  }

  return (
    <main className="page">
      <p className="disclaimer" role="note">
        Educational demo only. This is not legal advice, and it does not create a lawyer–client relationship. Do not rely
        on it for a real contract.
      </p>

      <header className="hero">
        <div className="brand">
          <div className="logo" aria-hidden="true">
            §
          </div>
          <div>
            <h1>AI Contract Reviewer</h1>
            <p className="tagline">
              Paste a contract. Findings come back as validated JSON: the quoted clause, a risk level, a plain-language
              explanation and a suggested edit.
            </p>
          </div>
        </div>
        <div className="badges">
          <span className="badge">React + Zod</span>
          <span className="badge">Gemini optional</span>
          <a className="badge link" href={SOURCE_URL} target="_blank" rel="noreferrer">
            Source
          </a>
        </div>
      </header>

      <section className="panel form">
        <label>
          Contract text
          <textarea value={text} onChange={(event) => setText(event.target.value)} spellCheck={false} />
        </label>
        <div className="form-row">
          <div className="chips" aria-label="Educational sample contracts">
            {SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                className={sampleId === sample.id && text === sample.text ? "chip active" : "chip"}
                onClick={() => loadSample(sample.id)}
                title={sample.blurb}
              >
                Sample: {sample.title}
              </button>
            ))}
          </div>
          <div className="actions">
            <button type="button" className="primary" disabled={busy} onClick={() => void review("live")}>
              {busy ? "Reviewing…" : "Review contract"}
            </button>
            <button type="button" disabled={busy} onClick={() => void review("demo")}>
              Use demo findings
            </button>
          </div>
        </div>
        {result.notice ? <p className="banner">{result.notice}</p> : null}
        {error ? <p className="banner error">{error}</p> : null}
      </section>

      <div className="layout">
        <section className="panel">
          <div className="panel-head">
            <h2>{result.sourceLabel ?? "Contract"}</h2>
            <span className="muted small">{displayText.length.toLocaleString()} characters</span>
          </div>
          <div className="contract-view" role="article" aria-label="Contract with highlighted clauses">
            {segments.map((segment, index) => {
              const isActive = activeId != null && segment.findingIds.includes(activeId);
              const startsHere = segment.findingIds.find((id) =>
                result.findings.some((finding) => finding.id === id && finding.start === segment.start),
              );
              if (segment.findingIds.length === 0) {
                return (
                  <span key={index} className="plain">
                    {segment.text}
                  </span>
                );
              }
              return (
                <mark
                  id={startsHere ? `span-${startsHere}` : undefined}
                  key={index}
                  className={isActive ? "hit active" : "hit"}
                  data-risk={segment.risk}
                  onClick={() => selectSegment(segment.findingIds)}
                >
                  {segment.text}
                </mark>
              );
            })}
          </div>
        </section>

        <section className="panel findings-panel">
          <div className="panel-head">
            <h2>Findings</h2>
            <div className="counts">
              <span className="badge sev-high">{counts.high} high</span>
              <span className="badge sev-medium">{counts.medium} medium</span>
              <span className="badge sev-low">{counts.low} low</span>
            </div>
          </div>
          <p className="muted small">{result.summary}</p>
          {result.findings.length === 0 ? (
            <p className="muted">No findings for this text.</p>
          ) : (
            <ul className="findings">
              {result.findings.map((finding) => (
                <li key={finding.id}>
                  <button
                    type="button"
                    className={`finding sev-${finding.risk}${active?.id === finding.id ? " current" : ""}`}
                    onClick={() => selectFinding(finding)}
                  >
                    <div className={`meta sev-${finding.risk}`}>
                      <span>{finding.risk}</span>
                      <span>{CATEGORY_LABELS[finding.category]}</span>
                      {finding.located ? <span>In text</span> : <span className="unlocated">Not found in text</span>}
                    </div>
                    <p className="explanation">{finding.explanation}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {active ? (
        <section className="panel detail">
          <div className="panel-head">
            <h2>
              Suggested edit
              <span className={`meta-inline sev-${active.risk}`}>
                {active.risk} · {CATEGORY_LABELS[active.category]}
              </span>
            </h2>
            {active.located ? null : <span className="muted small">This quote could not be located in the contract.</span>}
          </div>
          <div className="diff" aria-label="Suggested edit as a diff">
            {wordDiff(active.quote ?? "", active.suggestedEdit).map((part, index) => (
              <span key={index} className={`diff-${part.type}`}>
                {part.text}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      <section className="fineprint">
        <p>
          Sample contracts are clearly labelled and written with deliberately risky clauses. The live path calls Gemini
          from a serverless function; the key never ships to the browser. If the key is missing or the model fails, a
          deterministic demo still runs. Quotes are matched with whitespace normalization; findings that cannot be
          located stay in the list and are marked as such.
        </p>
        <p>This is an educational demo, not legal advice. Have a qualified lawyer review any real agreement.</p>
      </section>
    </main>
  );
}
