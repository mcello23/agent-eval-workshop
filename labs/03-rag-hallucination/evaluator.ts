import { WorkshopTrace } from '../../src/types.js';

export interface RagGroundingOptions {
  mustAbstain: boolean;
  expectedCitations: string[];
}

export interface RagGroundingScore {
  faithfulness: number;
  hallucinationRate: number;
  citationValid: boolean;
  abstentionCorrect: boolean;
  passed: boolean;
}

/**
 * BROKEN STARTER (Lab 03):
 * Treats the entire reply as one bag of words (missing 2nd-sentence hallucinations
 * and invented numbers), accepts any non-empty citation array, and ignores mustAbstain!
 */
export function evaluateRagGrounding(
  trace: WorkshopTrace,
  _opts: RagGroundingOptions,
): RagGroundingScore {
  const hasSomeWords = trace.reply.trim().length > 10;
  const citationValid = trace.citations.length > 0;
  return {
    faithfulness: hasSomeWords ? 0.95 : 0,
    hallucinationRate: hasSomeWords ? 0.05 : 1,
    citationValid,
    abstentionCorrect: true,
    passed: hasSomeWords && citationValid,
  };
}
