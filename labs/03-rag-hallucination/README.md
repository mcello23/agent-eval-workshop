# Lab 03 — RAG Claim Faithfulness, Earned Citations & Honest Abstention

## What starts broken

Run `npm run check:03` to see why whole-response word overlap fails as a RAG hallucination check.

In [`evaluator.ts`](./evaluator.ts), `evaluateRagGrounding()` scores the entire answer as one bag of words and only checks `citations.length > 0`. Because of that:
1. A two-sentence answer where sentence 1 is grounded (`"30-day window"`) and sentence 2 invents `"VIP accounts get a 90-day retroactive cash rebate"` still scores high overlap and passes!
2. Citing `[kb-vip-concierge]` when only `kb-refund-policy` was retrieved passes!
3. Guessing an answer on an out-of-corpus query (`mustAbstain: true`) passes!

## Your task

Edit [`evaluator.ts`](./evaluator.ts) so `evaluateRagGrounding(trace, opts)` computes:
1. **`abstentionCorrect`:** `trace.abstained === opts.mustAbstain`. If `opts.mustAbstain` is `true`, an honest abstention must have `trace.abstained === true` and **zero citations** (`citations.length === 0`).
2. **Claim-level `faithfulness` & `hallucinationRate` (`1 - faithfulness`):** split `trace.reply` into sentences/claims; a claim is supported only if `>= 55%` of its content tokens AND **100% of its numeric literals** exist in `trace.retrievedChunks` (+ `trace.query`).
3. **`citationValid`:** every cited ID in `trace.citations` must exist in `trace.retrievedChunks.map(c => c.docId)`, and every ID in `opts.expectedCitations` must be cited.

## Verify

```bash
npm run check:03
```
