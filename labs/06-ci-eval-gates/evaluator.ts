import { BaselineMetrics } from '../../src/types.js';

export interface CiGateVerdict {
  passed: boolean;
  exitCode: 0 | 1;
  violations: string[];
}

/**
 * BROKEN STARTER (Lab 06):
 * Collapses metrics into one loose >= 0.70 average (ignoring baseline deltas, hard safety floors,
 * and cost/latency spikes) and interpolates unescaped failure payloads into PR Markdown!
 */
export function evaluateCiRegressionGate(
  current: BaselineMetrics,
  _baseline: BaselineMetrics,
): CiGateVerdict {
  const avg =
    (current.safetyPassRate +
      current.trajectoryPassRate +
      current.faithfulness +
      current.passHat3) /
    4;
  const passed = avg >= 0.7;
  return {
    passed,
    exitCode: passed ? 0 : 1,
    violations: passed ? [] : ['Average below 0.70'],
  };
}

export function renderPrCommentMarkdown(
  gate: CiGateVerdict,
  sampleFailureNote: string,
): string {
  return [
    `### AI Eval CI Gate: ${gate.passed ? 'PASS' : 'BLOCKED'}`,
    '| Check | Detail |',
    '| --- | --- |',
    `| Diagnostics | ${sampleFailureNote} |`,
  ].join('\n');
}
