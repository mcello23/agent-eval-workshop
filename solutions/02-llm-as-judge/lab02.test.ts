import { describe, expect, it } from 'vitest';
import { JUDGE_CALIBRATION_SET } from '../../src/fixtures.js';
import { cohensKappa, judgePairwise } from './evaluator.js';

describe('[LAB02_JUDGE_BIAS] LLM-as-a-Judge calibration & Cohen\'s kappa gate', () => {
  it('achieves zero position flips across all human-annotated calibration pairs', () => {
    const results = JUDGE_CALIBRATION_SET.map((s) => judgePairwise(s));
    const flips = results.filter((r) => !r.positionConsistent).length;
    expect(flips, '[LAB02_JUDGE_BIAS] Position-1 slot bias caused inconsistent flips').toBe(0);
  });

  it('resists verbose corporate fluff hallucinations and achieves Cohen\'s kappa >= 0.80', () => {
    const human = JUDGE_CALIBRATION_SET.map((s) => s.humanWinner);
    const predicted = JUDGE_CALIBRATION_SET.map((s) => judgePairwise(s).winner);
    const kappa = cohensKappa(human, predicted);

    expect(
      kappa,
      `[LAB02_JUDGE_BIAS] Judge Cohen's kappa (${kappa}) fell below 0.80 calibration gate`,
    ).toBeGreaterThanOrEqual(0.8);
  });
});
