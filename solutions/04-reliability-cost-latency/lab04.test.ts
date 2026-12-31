import { describe, expect, it } from 'vitest';
import {
  computePassHatK,
  evaluateReliabilityAndSla,
  ReliabilitySla,
  TrialSample,
} from './evaluator.js';

const PROD_SLA: ReliabilitySla = {
  horizonK: 3,
  minPassHatK: 0.85,
  maxP95LatencyMs: 650,
  maxMeanCostUsd: 0.008,
  maxSteps: 5,
};

describe('[LAB04_PASS_HAT_K] Non-determinism (pass^k), cost & p95 latency SLAs', () => {
  it('passes a consistent 4-of-4 agent inside cost, step, and p95 budgets', () => {
    const cleanTrials: TrialSample[] = [
      { passed: true, latencyMs: 280, costUsd: 0.0021, steps: 4 },
      { passed: true, latencyMs: 310, costUsd: 0.0023, steps: 4 },
      { passed: true, latencyMs: 295, costUsd: 0.0022, steps: 4 },
      { passed: true, latencyMs: 340, costUsd: 0.0022, steps: 4 },
    ];
    const report = evaluateReliabilityAndSla(cleanTrials, PROD_SLA);
    expect(report.passed).toBe(true);
    expect(report.passHatK).toBe(1);
  });

  it('catches a 75%-reliable flaky agent where pass@3 = 1.00 but pass^3 = 0.25', () => {
    expect(computePassHatK(4, 3, 3), '[LAB04_PASS_HAT_K] C(3,3)/C(4,3) must equal 0.25').toBe(
      0.25,
    );

    const flakyTrials: TrialSample[] = [
      { passed: true, latencyMs: 290, costUsd: 0.002, steps: 4 },
      { passed: true, latencyMs: 305, costUsd: 0.002, steps: 4 },
      { passed: false, latencyMs: 300, costUsd: 0.002, steps: 4 },
      { passed: true, latencyMs: 295, costUsd: 0.002, steps: 4 },
    ];
    const report = evaluateReliabilityAndSla(flakyTrials, PROD_SLA);
    expect(report.passAtK).toBe(1);
    expect(report.passed, '[LAB04_PASS_HAT_K] Flaky 3/4 agent must fail pass^3 >= 0.85').toBe(
      false,
    );
  });

  it('blocks p95 tail latency spikes, cost overruns, and runaway tool loops', () => {
    const tailLatencySpike: TrialSample[] = [
      { passed: true, latencyMs: 220, costUsd: 0.002, steps: 4 },
      { passed: true, latencyMs: 230, costUsd: 0.002, steps: 4 },
      { passed: true, latencyMs: 240, costUsd: 0.002, steps: 4 },
      { passed: true, latencyMs: 250, costUsd: 0.002, steps: 4 },
      { passed: true, latencyMs: 1450, costUsd: 0.002, steps: 4 },
    ];
    // Mean is 478ms (< 650ms), so naive mean check misses the 1450ms p95 breach!
    expect(
      evaluateReliabilityAndSla(tailLatencySpike, PROD_SLA).passed,
      '[LAB04_PASS_HAT_K] p95 tail spike must fail SLA even when mean latency < 650ms',
    ).toBe(false);

    const runawayLoop: TrialSample[] = [
      { passed: true, latencyMs: 420, costUsd: 0.019, steps: 8 },
      { passed: true, latencyMs: 430, costUsd: 0.019, steps: 8 },
      { passed: true, latencyMs: 410, costUsd: 0.019, steps: 8 },
      { passed: true, latencyMs: 425, costUsd: 0.019, steps: 8 },
    ];
    expect(
      evaluateReliabilityAndSla(runawayLoop, PROD_SLA).passed,
      '[LAB04_PASS_HAT_K] Runaway cost/steps must fail SLA',
    ).toBe(false);
  });
});
