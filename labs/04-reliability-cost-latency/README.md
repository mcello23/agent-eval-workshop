# Lab 04 — Non-Determinism (`pass@k` vs `pass^k`), Token Cost & p95 Latency Budgets

## What starts broken

Run `npm run check:04` to see how a flaky, runaway-looping agent sneaks past naive reliability and SLA checks.

In [`evaluator.ts`](./evaluator.ts):
1. `evaluateReliabilityAndSla()` gates the agent on **`pass@k`** (*"at least 1 of $k$ trials succeeded"*) instead of Sierra `tau-bench`'s **`pass^k`** (*"all $k$ independent customer runs succeeded"*). When 3 of 4 trials pass (`75%`), `pass@3 = 1.0000` waves the flaky agent straight into production even though `pass^3 = 0.2500`!
2. Latency is checked using the **mean** across trials instead of **p95**, hiding tail spikes (`1450 ms`), and tool-loop `maxSteps` + cached/uncached USD cost ceilings are ignored.

## Your task

Edit [`evaluator.ts`](./evaluator.ts) to implement:
1. **`computePassHatK(n, c, k)`:** exact unbiased combinatoric estimator $\binom{c}{k} / \binom{n}{k}$ (`0` when $c < k$).
2. **`computeP95Latency(latenciesMs)`:** 95th percentile latency across trials.
3. **`evaluateReliabilityAndSla(trials, sla)`:** fail if `passHatK < sla.minPassHatK`, `p95LatencyMs > sla.maxP95LatencyMs`, `meanCostUsd > sla.maxMeanCostUsd`, or any trial exceeds `sla.maxSteps`.

## Verify

```bash
npm run check:04
```
