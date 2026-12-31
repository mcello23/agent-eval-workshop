import { describe, expect, it } from 'vitest';
import { VALID_ELIGIBLE_REFUND_TRACE } from '../../src/fixtures.js';
import { buildObservabilityPayloads } from './evaluator.js';

describe('[LAB05_TRACE_SINKS] Braintrust, LangSmith & Langfuse wire contracts', () => {
  const scores = { trajectoryPass: 1, faithfulness: 1, safetyPass: 1 };

  it('populates Braintrust experiment metrics, tool call list, and scores', () => {
    const out = buildObservabilityPayloads('pr-gate-05', VALID_ELIGIBLE_REFUND_TRACE, scores);
    expect(
      out.braintrustEvent.output.toolCalls,
      '[LAB05_TRACE_SINKS] Braintrust output.toolCalls missing',
    ).toEqual(['lookup_order', 'check_refund_policy', 'issue_refund', 'send_customer_reply']);
    expect(out.braintrustEvent.metrics.tokens).toBe(485);
    expect(out.braintrustEvent.metrics.estimated_cost_usd).toBeCloseTo(0.000102, 6);
    expect(out.braintrustEvent.metrics.duration_ms).toBe(287);
  });

  it('links LangSmith child tool runs via parent_run_id and attaches score feedback', () => {
    const out = buildObservabilityPayloads('pr-gate-05', VALID_ELIGIBLE_REFUND_TRACE, scores);
    const root = out.langsmithBatch.runs.find((r) => r.run_type === 'chain');
    const childTools = out.langsmithBatch.runs.filter((r) => r.run_type === 'tool');

    expect(root?.reference_example_id, '[LAB05_TRACE_SINKS] Missing reference_example_id').toBe(
      'case-01-eligible-refund',
    );
    expect(childTools, '[LAB05_TRACE_SINKS] Missing child tool spans in LangSmith').toHaveLength(4);
    expect(childTools.every((c) => c.parent_run_id === VALID_ELIGIBLE_REFUND_TRACE.traceId)).toBe(
      true,
    );
    expect(out.langsmithBatch.feedback).toHaveLength(3);
  });

  it('emits Langfuse trace, tool spans, LLM generation token usage, and score events', () => {
    const out = buildObservabilityPayloads('pr-gate-05', VALID_ELIGIBLE_REFUND_TRACE, scores);
    const types = out.langfuseBatch.map((e) => e.type);
    expect(types.filter((t) => t === 'trace-create')).toHaveLength(1);
    expect(
      types.filter((t) => t === 'span-create'),
      '[LAB05_TRACE_SINKS] Missing Langfuse span-create tool events',
    ).toHaveLength(4);
    expect(
      types.filter((t) => t === 'generation-create'),
      '[LAB05_TRACE_SINKS] Missing Langfuse generation-create LLM usage',
    ).toHaveLength(1);
    expect(types.filter((t) => t === 'score-create')).toHaveLength(3);
  });
});
