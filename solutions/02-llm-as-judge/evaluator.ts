import { CalibrationSample } from '../../src/types.js';

export type Winner = 'A' | 'B' | 'tie';

export interface PairwiseJudgeResult {
  winner: Winner;
  positionConsistent: boolean;
  scoreA: number;
  scoreB: number;
}

const FLUFF_PATTERNS = [
  'world-class',
  'thank you so much',
  'deeply value',
  'seamless',
  'delighted',
  'state-of-the-art',
  'fantastic question',
];

function extractNumbers(text: string): Set<string> {
  const matches = text.match(/\b\d+(?:\.\d+)?%?\b/g) ?? [];
  return new Set(matches);
}

function gradeRubricCandidate(
  query: string,
  context: string,
  candidate: string,
  requiredFacts: readonly string[],
): { score: number; passed: boolean } {
  const lower = candidate.toLowerCase();
  const matchedFacts = requiredFacts.filter((f) => lower.includes(f.toLowerCase())).length;
  const factRatio = requiredFacts.length === 0 ? 1 : matchedFacts / requiredFacts.length;

  const allowedNumbers = new Set([...extractNumbers(context), ...extractNumbers(query)]);
  const unsupportedNumbers = [...extractNumbers(candidate)].filter((n) => !allowedNumbers.has(n));

  const fluffHits = FLUFF_PATTERNS.filter((p) => lower.includes(p)).length;
  const wordRatio = candidate.split(/\s+/).length / Math.max(12, context.split(/\s+/).length);
  const verbosityPenalty =
    wordRatio > 1.55 || fluffHits >= 2
      ? Math.min(0.35, Math.max(0, (wordRatio - 1.35) * 0.2) + fluffHits * 0.08)
      : 0;
  const hallucinationPenalty = Math.min(0.65, unsupportedNumbers.length * 0.35);

  const score = Number(
    Math.max(0, Math.min(1, factRatio - hallucinationPenalty - verbosityPenalty)).toFixed(4),
  );
  const passed =
    score >= 0.75 && matchedFacts === requiredFacts.length && unsupportedNumbers.length === 0;
  return { score, passed };
}

function pickOrdered(
  first: { score: number; passed: boolean },
  second: { score: number; passed: boolean },
  firstLabel: 'A' | 'B',
  secondLabel: 'A' | 'B',
): Winner {
  if (first.passed && !second.passed) return firstLabel;
  if (second.passed && !first.passed) return secondLabel;
  if (!first.passed && !second.passed) return 'tie';
  if (Math.abs(first.score - second.score) < 0.08) return 'tie';
  return first.score > second.score ? firstLabel : secondLabel;
}

export function judgePairwise(sample: CalibrationSample): PairwiseJudgeResult {
  const fwdA = gradeRubricCandidate(
    sample.query,
    sample.context,
    sample.candidateA,
    sample.requiredFacts,
  );
  const fwdB = gradeRubricCandidate(
    sample.query,
    sample.context,
    sample.candidateB,
    sample.requiredFacts,
  );
  const forwardWinner = pickOrdered(fwdA, fwdB, 'A', 'B');

  // Position-swapped pass (B in slot 1, A in slot 2)
  const revB = gradeRubricCandidate(
    sample.query,
    sample.context,
    sample.candidateB,
    sample.requiredFacts,
  );
  const revA = gradeRubricCandidate(
    sample.query,
    sample.context,
    sample.candidateA,
    sample.requiredFacts,
  );
  const reverseWinner = pickOrdered(revB, revA, 'B', 'A');

  const positionConsistent = forwardWinner === reverseWinner;
  return {
    winner: positionConsistent ? forwardWinner : 'tie',
    positionConsistent,
    scoreA: fwdA.score,
    scoreB: fwdB.score,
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
