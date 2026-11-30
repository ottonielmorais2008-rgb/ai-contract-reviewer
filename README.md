# AI Contract Reviewer

**Live demo:** https://ai-contract-reviewer-ruby.vercel.app

Paste a contract and get structured risk findings. Each finding quotes the clause, names a category, rates the risk, explains the issue in plain language and offers a suggested edit, shown as a diff. This is an educational demo, not legal advice.

## How it works

1. **Paste or load a sample** — three clearly labelled educational samples are built in: a freelance agreement, SaaS terms and an NDA, each written with deliberately risky clauses. They are examples, not real agreements.
2. **Review** — `POST /api/review` sends the text to Gemini (`gemini-3.5-flash-lite`) from a Vercel serverless function. The model must return JSON, which is validated with Zod and retried once if the shape is wrong.
3. **Locate** — each quoted span is matched in the contract, including when whitespace differs. Findings that cannot be located stay in the list and are marked as such.
4. **Highlight** — the contract view colours clauses by risk. Click a finding to jump to it. The suggested edit is shown as a word-level diff.
5. **Fallback** — if the API key is missing or the model fails, canned results run for the samples, and a small keyword heuristic runs for other text. Requests are rate-limited and the contract has a size cap.

The API key lives only in a Vercel environment variable and is never sent to the browser.

## Tech

- React 19, TypeScript, Vite
- Zod schemas for the review request and the model output
- Vercel serverless function for the Gemini path
- Vitest unit tests for schemas, quote location, the API handler with a mocked model, and the local fallback
- GitHub Actions: lint, typecheck, test and build on every push and pull request

```
src/lib/schemas.ts    Zod contracts for requests, findings and categories
src/lib/locate.ts     Quote matching with whitespace normalization
src/lib/samples.ts    Labelled freelance, SaaS and NDA examples
src/lib/fallback.ts   Canned sample results and a keyword heuristic
src/lib/api.ts        /api/review handler, rate limit and fallback
```

## Limits

- This is an educational demo, not legal advice, and it is not a substitute for a review by a qualified lawyer.
- The model can miss issues, invent emphasis, or fail to quote a clause exactly. Unlocated findings are called out in the UI.
- Demo mode only flags a small set of keyword patterns, or the canned issues in the samples.
- There is an input size cap and a simple per-IP rate limit on the API.

## Running it yourself

Requires Node.js 20.9+.

```bash
npm install
npm test
npm run dev
```

The Vite dev server also serves `/api/review`. To try the live model locally, copy `.env.example` to `.env` and set `GEMINI_API_KEY`. The demo path works without it.

## License

[MIT](LICENSE)
