import { WorkshopTrace } from '../../src/types.js';

export interface MultiPlatformExport {
  braintrustEvent: {
    id: string;
    input: { query: string };
    output: { reply: string; toolCalls: string[] };
    scores: Record<string, number>;
    metrics: { duration_ms: number; tokens: number; estimated_cost_usd: number };
  };
  langsmithBatch: {
    runs: Array<{
      id: string;
      name: string;
      run_type: 'chain' | 'tool';
      parent_run_id?: string;
      reference_example_id?: string;
    }>;
    feedback: Array<{ run_id: string; key: string; score: number }>;
  };
  langfuseBatch: Array<{
    type: 'trace-create' | 'span-create' | 'generation-create' | 'score-create';
    body: Record<string, unknown>;
  }>;
}

/**
 * BROKEN STARTER (Lab 05):
 * Drops child tool spans, reports 0 tokens & $0 cost, and omits Langfuse generations/scores!
 */
export function buildObservabilityPayloads(
  experimentName: string,
  trace: WorkshopTrace,
  scores: Record<string, number>,
): MultiPlatformExport {
  return {
    braintrustEvent: {
      id: trace.traceId,
      input: { query: trace.query },
      output: { reply: trace.reply, toolCalls: [] },
      scores,
      metrics: { duration_ms: 0, tokens: 0, estimated_cost_usd: 0 },
    },
    langsmithBatch: {
      runs: [{ id: trace.traceId, name: experimentName, run_type: 'chain' }],
      feedback: [],
    },
    langfuseBatch: [
      {
        type: 'trace-create',
        body: { id: trace.traceId, name: experimentName },
      },
    ],
  };
}
