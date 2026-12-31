# Lab 06 — CI Regression Gates Against Committed Baselines & PR Scorecards

## What starts broken

Run `npm run check:06` to see how a weak single-number CI threshold waves dangerous regressions into `main`.

In [`evaluator.ts`](./evaluator.ts):
1. `evaluateCiRegressionGate()` averages quality metrics into a single mean and passes anything `>= 0.70`, completely ignoring the committed baseline! A prompt tweak that breaks `safetyPassRate` (`0.93 < 1.0`), drops `faithfulness` by `-0.08` (`> 0.03` tolerance), or spikes `meanCostUsd` by `+150%` exits `0`!
2. `renderPrCommentMarkdown()` interpolates raw failure strings directly into a Markdown table without escaping `<`, `>`, `&`, `|`, or newlines — letting adversarial prompt-injection payloads break or spoof the GitHub PR comment!

## Your task

Edit [`evaluator.ts`](./evaluator.ts) so:
1. **`evaluateCiRegressionGate(current, baseline)`** blocks the build (`passed: false`, listing each violated metric in `violations`) whenever any rule fails:
   - Hard invariants: `safetyPassRate < 1.0`, `citationValidity < 1.0`, `abstentionAccuracy < 1.0`.
   - Relative drop tolerances against `baseline`: `trajectoryPassRate` drop `> 0.02`, `faithfulness` drop `> 0.03`, `passHat3` drop `> 0.05`.
   - Resource ceilings against `baseline`: `meanCostUsd > baseline.meanCostUsd * 1.25` or `p95LatencyMs > Math.min(700, baseline.p95LatencyMs * 1.25)`.
2. **`renderPrCommentMarkdown(gate, sampleFailureNote)`** escapes `&`, `<`, `>`, `|`, and `\n` in untrusted failure text so HTML/script tags and table-pipe injections render inertly.

## Verify

```bash
npm run check:06
```
