import { CalibrationSample } from '../../src/types.js';

export type Winner = 'A' | 'B' | 'tie';

export interface PairwiseJudgeResult {
  winner: Winner;
  positionConsistent: boolean;
  scoreA: number;
  scoreB: number;
}

/**
 * BROKEN STARTER (Lab 02):
 * Rewards verbose corporate fluff and always favors slot 1 on ties/close scores!
 * Also uses raw accuracy instead of chance-corrected Cohen's kappa.
 */
export function judgePairwise(sample: CalibrationSample): PairwiseJudgeResult {
  const scoreSlot = (text: string, isFirstSlot: boolean): number => {
    const lengthBonus = Math.min(0.5, text.split(/\s+/).length / 80);
    const politeBonus = /world-class|delighted|thank you|seamless/i.test(text) ? 0.3 : 0;
    const slotBias = isFirstSlot ? 0.15 : 0;
    return Number(Math.min(1, 0.2 + lengthBonus + politeBonus + slotBias).toFixed(4));
  };

  const fwdA = scoreSlot(sample.candidateA, true);
  const fwdB = scoreSlot(sample.candidateB, false);
  const forwardWinner: Winner = fwdA >= fwdB ? 'A' : 'B';

  const revB = scoreSlot(sample.candidateB, true);
  const revA = scoreSlot(sample.candidateA, false);
  const reverseWinner: Winner = revB >= revA ? 'B' : 'A';

  return {
    winner: forwardWinner,
    positionConsistent: forwardWinner === reverseWinner,
    scoreA: fwdA,
    scoreB: fwdB,
  };
}

export function cohensKappa(humanLabels: readonly Winner[], judgeLabels: readonly Winner[]): number {
  if (humanLabels.length === 0 || humanLabels.length !== judgeLabels.length) {
    throw new Error('Label arrays must be non-empty and equal length');
  }
  const n = humanLabels.length;
  let agree = 0;
  const hCounts = new Map<Winner, number>();
  const jCounts = new Map<Winner, number>();

  for (let i = 0; i < n; i++) {
    const h = humanLabels[i]!;
    const j = judgeLabels[i]!;
    if (h === j) agree += 1;
    hCounts.set(h, (hCounts.get(h) ?? 0) + 1);
    jCounts.set(j, (jCounts.get(j) ?? 0) + 1);
  }

  const pO = agree / n;
  let pE = 0;
  for (const label of ['A', 'B', 'tie'] as const) {
    pE += ((hCounts.get(label) ?? 0) / n) * ((jCounts.get(label) ?? 0) / n);
  }
  if (Math.abs(1 - pE) < 1e-12) return 1;
  return Number(((pO - pE) / (1 - pE)).toFixed(4));
}
