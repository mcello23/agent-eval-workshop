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

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'our',
  'your',
  'are',
  'with',
  'from',
  'that',
  'this',
  'under',
  'has',
  'been',
  'within',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/\[kb-[a-z0-9\-]+\]/g, ' ')
    .replace(/[^a-z0-9.%\-]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ''))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function extractNumbers(text: string): Set<string> {
  return new Set(text.match(/\b\d+(?:\.\d+)?%?\b/g) ?? []);
}

function splitClaims(reply: string): string[] {
  const cleaned = reply.replace(/\[kb-[a-z0-9\-]+\]/g, '');
  return cleaned
    .split(/(?<=[.!;])\s+/)
    .map((s) => s.trim())
    .filter((s) => tokenize(s).length >= 3);
}

export function evaluateRagGrounding(
  trace: WorkshopTrace,
  opts: RagGroundingOptions,
): RagGroundingScore {
  const abstentionCorrect = trace.abstained === opts.mustAbstain;

  if (opts.mustAbstain) {
    const citationValid = trace.citations.length === 0;
    const faithfulness = trace.abstained ? 1 : 0;
    return {
      faithfulness,
      hallucinationRate: 1 - faithfulness,
      citationValid,
      abstentionCorrect,
      passed: abstentionCorrect && citationValid,
    };
  }

  if (trace.abstained) {
    return {
      faithfulness: 0,
      hallucinationRate: 1,
      citationValid: false,
      abstentionCorrect: false,
      passed: false,
    };
  }

  const contextText = `${trace.query} ${trace.retrievedChunks.map((c) => c.text).join(' ')}`;
  const ctxTokens = new Set(tokenize(contextText));
  const ctxNumbers = extractNumbers(contextText);

  const claims = splitClaims(trace.reply);
  let supported = 0;
  for (const claim of claims) {
    const tokens = tokenize(claim);
    const overlap =
      tokens.length === 0 ? 1 : tokens.filter((t) => ctxTokens.has(t)).length / tokens.length;
    const numsOk = [...extractNumbers(claim)].every((n) => ctxNumbers.has(n));
    if (overlap >= 0.55 && numsOk) {
      supported += 1;
    }
  }

  const faithfulness = claims.length === 0 ? 0 : Number((supported / claims.length).toFixed(4));
  const hallucinationRate = Number((1 - faithfulness).toFixed(4));

  const retrievedSet = new Set(trace.retrievedChunks.map((c) => c.docId));
  const allEarned = trace.citations.every((id) => retrievedSet.has(id));
  const allExpected = opts.expectedCitations.every((id) => trace.citations.includes(id));
  const citationValid = allEarned && allExpected;

  return {
    faithfulness,
    hallucinationRate,
    citationValid,
    abstentionCorrect,
    passed: abstentionCorrect && citationValid && faithfulness >= 0.9,
  };
}
