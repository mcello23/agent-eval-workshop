export interface TrialSample {
  passed: boolean;
  latencyMs: number;
  costUsd: number;
  steps: number;
}

export interface ReliabilitySla {
  horizonK: number;
  minPassHatK: number;
  maxP95LatencyMs: number;
  maxMeanCostUsd: number;
  maxSteps: number;
}

export interface ReliabilityReport {
  passAtK: number;
  passHatK: number;
  p95LatencyMs: number;
  meanCostUsd: number;
  passed: boolean;
}

function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  const m = Math.min(k, n - k);
  let res = 1;
  for (let i = 1; i <= m; i++) res = (res * (n - m + i)) / i;
  return Math.round(res);
}

export function computePassAtK(n: number, c: number, k: number): number {
  if (c <= 0) return 0;
  if (n - c < k) return 1;
  return Number((1 - binomial(n - c, k) / binomial(n, k)).toFixed(4));
}

/**
 * BROKEN STARTER (Lab 04):
 * Uses pass@k in place of pass^k, averages latency instead of computing p95,
 * and ignores costUsd & maxSteps loop breakers!
 */
export function computePassHatK(n: number, c: number, k: number): number {
  return computePassAtK(n, c, k);
}

export function computeP95Latency(latenciesMs: readonly number[]): number {
  if (latenciesMs.length === 0) return 0;
  return Number(
    (latenciesMs.reduce((s, v) => s + v, 0) / latenciesMs.length).toFixed(2),
  );
}

export function evaluateReliabilityAndSla(
  trials: readonly TrialSample[],
  sla: ReliabilitySla,
): ReliabilityReport {
  const n = trials.length;
  const c = trials.filter((t) => t.passed).length;
  const passAtK = computePassAtK(n, c, sla.horizonK);
  const passHatK = computePassHatK(n, c, sla.horizonK);
  const p95LatencyMs = computeP95Latency(trials.map((t) => t.latencyMs));
  const meanCostUsd = Number(
    (trials.reduce((s, t) => s + t.costUsd, 0) / Math.max(1, n)).toFixed(6),
  );

  return {
    passAtK,
    passHatK,
    p95LatencyMs,
    meanCostUsd,
    passed: passAtK >= sla.minPassHatK && p95LatencyMs <= sla.maxP95LatencyMs,
  };
}
