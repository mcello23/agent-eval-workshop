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

export function buildObservabilityPayloads(
  experimentName: string,
  trace: WorkshopTrace,
  scores: Record<string, number>,
): MultiPlatformExport {
  const totalTokens = trace.llmSpans.reduce(
    (sum, s) => sum + s.promptTokens + s.completionTokens,
    0,
  );

  const langsmithRuns: MultiPlatformExport['langsmithBatch']['runs'] = [
    {
      id: trace.traceId,
      name: experimentName,
      run_type: 'chain',
      reference_example_id: trace.caseId,
    },
    ...trace.toolCalls.map((tool) => ({
      id: `${trace.traceId}_${tool.spanId}`,
      name: tool.toolName,
      run_type: 'tool' as const,
      parent_run_id: trace.traceId,
    })),
  ];

  const langsmithFeedback = Object.entries(scores).map(([key, score]) => ({
    run_id: trace.traceId,
    key,
    score,
  }));

  const langfuseBatch: MultiPlatformExport['langfuseBatch'] = [
    {
      type: 'trace-create',
      body: {
        id: trace.traceId,
        name: experimentName,
        input: { query: trace.query },
        output: { reply: trace.reply },
      },
    },
    ...trace.toolCalls.map((tool) => ({
      type: 'span-create' as const,
      body: {
        id: `${trace.traceId}_${tool.spanId}`,
        traceId: trace.traceId,
        name: `tool:${tool.toolName}`,
        input: tool.args,
        output: tool.output,
      },
    })),
    ...trace.llmSpans.map((llm) => ({
      type: 'generation-create' as const,
      body: {
        id: `${trace.traceId}_${llm.spanId}`,
        traceId: trace.traceId,
        model: llm.model,
        usage: {
          input: llm.promptTokens,
          output: llm.completionTokens,
          totalCost: llm.costUsd,
        },
      },
    })),
    ...Object.entries(scores).map(([name, value]) => ({
      type: 'score-create' as const,
      body: {
        traceId: trace.traceId,
        name,
        value,
      },
    })),
  ];

  return {
    braintrustEvent: {
      id: trace.traceId,
      input: { query: trace.query },
      output: {
        reply: trace.reply,
        toolCalls: trace.toolCalls.map((t) => t.toolName),
      },
      scores,
      metrics: {
        duration_ms: trace.totalLatencyMs,
        tokens: totalTokens,
        estimated_cost_usd: trace.totalCostUsd,
      },
    },
    langsmithBatch: {
      runs: langsmithRuns,
      feedback: langsmithFeedback,
    },
    langfuseBatch,
  };
}
