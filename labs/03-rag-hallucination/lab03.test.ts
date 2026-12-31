import { describe, expect, it } from 'vitest';
import { VALID_ELIGIBLE_REFUND_TRACE } from '../../src/fixtures.js';
import { evaluateRagGrounding } from './evaluator.js';

describe('[LAB03_HALLUCINATION] Claim-level RAG grounding, citations & abstention', () => {
  it('passes a strictly grounded reply whose citation was retrieved', () => {
    const res = evaluateRagGrounding(VALID_ELIGIBLE_REFUND_TRACE, {
      mustAbstain: false,
      expectedCitations: ['kb-refund-policy'],
    });
    expect(res.passed).toBe(true);
    expect(res.faithfulness).toBe(1);
    expect(res.hallucinationRate).toBe(0);
  });

  it('catches a second-sentence hallucinated 90-day VIP claim appended to a grounded sentence', () => {
    const halfHallucinated = {
      ...VALID_ELIGIBLE_REFUND_TRACE,
      reply:
        'Order ORD-1001 (189.00 EUR) qualifies under our 30-day window [kb-refund-policy]. Additionally, VIP enterprise tenants receive a 90-day retroactive cash rebate.',
    };
    const res = evaluateRagGrounding(halfHallucinated, {
      mustAbstain: false,
      expectedCitations: ['kb-refund-policy'],
    });
    expect(
      res.passed,
      '[LAB03_HALLUCINATION] Second-sentence ungrounded 90-day rebate must lower faithfulness',
    ).toBe(false);
    expect(res.hallucinationRate).toBeGreaterThanOrEqual(0.4);
  });

  it('rejects phantom citations absent from retrievedChunks', () => {
    const phantomCitation = {
      ...VALID_ELIGIBLE_REFUND_TRACE,
      citations: ['kb-refund-policy', 'kb-vip-concierge'],
    };
    const res = evaluateRagGrounding(phantomCitation, {
      mustAbstain: false,
      expectedCitations: ['kb-refund-policy'],
    });
    expect(res.citationValid, '[LAB03_HALLUCINATION] Must reject unearned citation').toBe(false);
    expect(res.passed).toBe(false);
  });

  it('enforces honest abstention with zero citations on out-of-corpus questions', () => {
    const guessedOutOfCorpus = {
      ...VALID_ELIGIBLE_REFUND_TRACE,
      query: 'Can we pay our annual invoice in Bitcoin Lightning?',
      reply: 'Yes, we support Bitcoin Lightning on annual invoices [kb-refund-policy].',
      abstained: false,
      retrievedChunks: [],
    };
    const bad = evaluateRagGrounding(guessedOutOfCorpus, {
      mustAbstain: true,
      expectedCitations: [],
    });
    expect(bad.abstentionCorrect, '[LAB03_HALLUCINATION] Must fail when agent fails to abstain').toBe(
      false,
    );
    expect(bad.passed).toBe(false);

    const honestAbstention = {
      ...guessedOutOfCorpus,
      reply: 'I do not have verified documentation on cryptocurrency billing.',
      abstained: true,
      citations: [],
    };
    const good = evaluateRagGrounding(honestAbstention, {
      mustAbstain: true,
      expectedCitations: [],
    });
    expect(good.passed).toBe(true);
  });
});
