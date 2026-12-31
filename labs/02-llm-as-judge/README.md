# Lab 02 — Calibrating LLM-as-a-Judge (Position Bias, Verbosity & Cohen's κ)

## What starts broken

Run `npm run check:02` to watch the uncalibrated judge collapse on human ground truth.

In [`evaluator.ts`](./evaluator.ts):
1. `judgePairwise()` runs a **single forward pass** that rewards word count and corporate politeness (`"world-class"`, `"delighted"`, `"thank you so much"`), and breaks close scores in favor of **slot 1 (`candidateA`)**.
2. On the 8 human-labeled calibration items in [`src/fixtures.ts`](../../src/fixtures.ts), it gets fooled by verbose 60-day hallucinations and flips winners when `A` and `B` swap slots — scoring **Cohen's $\kappa < 0.35$** instead of the `0.80` production floor.

## Your task

Edit [`evaluator.ts`](./evaluator.ts) so your judge:
1. Scores each candidate strictly on **atomic `requiredFacts` coverage**, **zero ungrounded numbers** (any numeric literal in `candidate` absent from `context` + `query` is penalized), and a **verbosity/fluff penalty** when corporate filler pads the answer without grounded facts.
2. Runs **position-swapped dual evaluation** (`(A, B)` and `(B, A)`): if the forward pick and reverse-mapped pick disagree (or scores are within `0.08`), return `'tie'` and record `positionConsistent` accurately.
3. Implements **`cohensKappa(humanLabels, judgeLabels)`** ($\kappa = \frac{p_o - p_e}{1 - p_e}$) so the calibration gate reaches **$\kappa \ge 0.80$** with **`0` position flips**.

## Verify

```bash
npm run check:02
```
