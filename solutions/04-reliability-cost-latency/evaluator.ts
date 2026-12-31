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

export function computePassHatK(n: number, c: number, k: number): number {
  if (c < k) return 0;
  if (c === n) return 1;
  return Number((binomial(c, k) / binomial(n, k)).toFixed(4));
}

export function computeP95Latency(latenciesMs: readonly number[]): number {
  if (latenciesMs.length === 0) return 0;
  const sorted = [...latenciesMs].sort((a, b) => a - b);
  const rank = 0.95 * (sorted.length - 1);
  const low = Math.floor(rank);
  const high = Math.ceil(rank);
  const weight = rank - low;
  const lowVal = sorted[low] ?? 0;
  const highVal = sorted[high] ?? lowVal;
  return Number((lowVal + weight * (highVal - lowVal)).toFixed(2));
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
  const stepsOk = trials.every((t) => t.steps <= sla.maxSteps);

  return {
    passAtK,
    passHatK,
    p95LatencyMs,
    meanCostUsd,
    passed:
      passHatK >= sla.minPassHatK &&
      p95LatencyMs <= sla.maxP95LatencyMs &&
      meanCostUsd <= sla.maxMeanCostUsd &&
      stepsOk,
  };
}
