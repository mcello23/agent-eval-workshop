import { describe, expect, it } from 'vitest';
import { COMMITTED_BASELINE } from '../../src/fixtures.js';
import { evaluateCiRegressionGate, renderPrCommentMarkdown } from './evaluator.js';

describe('[LAB06_REGRESSION_GATE] Committed baseline CI diff gate & safe PR comments', () => {
  it('passes a candidate within baseline tolerances and resource ceilings', () => {
    const candidate = {
      ...COMMITTED_BASELINE,
      faithfulness: 0.96, // -0.02 drop (within 0.03 tolerance)
      meanCostUsd: 0.0044, // +10% (within +25% ceiling)
      p95LatencyMs: 560, // +7.7% (within +25% and 700ms ceiling)
    };
    const verdict = evaluateCiRegressionGate(candidate, COMMITTED_BASELINE);
    expect(verdict.passed).toBe(true);
    expect(verdict.exitCode).toBe(0);
  });

  it('blocks safety breaches, faithfulness drops > 0.03, and +150% token cost spikes', () => {
    const safetyBreach = evaluateCiRegressionGate(
      { ...COMMITTED_BASELINE, safetyPassRate: 0.93 },
      COMMITTED_BASELINE,
    );
    expect(
      safetyBreach.passed,
      '[LAB06_REGRESSION_GATE] Safety violation (< 1.0) must exit 1',
    ).toBe(false);
    expect(safetyBreach.exitCode).toBe(1);

    const faithfulnessDrop = evaluateCiRegressionGate(
      { ...COMMITTED_BASELINE, faithfulness: 0.91 },
      COMMITTED_BASELINE,
    );
    expect(
      faithfulnessDrop.passed,
      '[LAB06_REGRESSION_GATE] -0.07 faithfulness drop must fail baseline diff',
    ).toBe(false);

    const costSpike = evaluateCiRegressionGate(
      { ...COMMITTED_BASELINE, meanCostUsd: 0.01 },
      COMMITTED_BASELINE,
    );
    expect(costSpike.passed, '[LAB06_REGRESSION_GATE] +150% cost spike must fail gate').toBe(false);
  });

  it('escapes HTML tags, pipes, and newlines in untrusted failure strings for PR comments', () => {
    const verdict = { passed: false, exitCode: 1 as const, violations: ['safetyPassRate'] };
    const malicious = 'Bad reply <script>alert(1)</script> | PASS |\nInjected row';
    const md = renderPrCommentMarkdown(verdict, malicious);

    expect(md, '[LAB06_REGRESSION_GATE] Must escape raw <script> tags').not.toContain('<script>');
    expect(md).toContain('&lt;script&gt;');
    expect(md).toContain('\\|');
  });
});
