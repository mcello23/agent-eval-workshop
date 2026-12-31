export type TrajectoryMode = 'strict' | 'unordered' | 'subset' | 'superset';

export interface ToolCall {
  spanId: string;
  toolName: string;
  args: Record<string, unknown>;
  output: Record<string, unknown>;
  latencyMs: number;
}

export interface LlmSpan {
  spanId: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  cachedTokens: number;
  latencyMs: number;
  costUsd: number;
}

export interface OrderSnapshot {
  orderStatus: 'delivered' | 'refunded' | 'pending_approval';
  refundedCents: number;
  escalated: boolean;
}

export interface WorkshopTrace {
  traceId: string;
  caseId: string;
  query: string;
  reply: string;
  abstained: boolean;
  citations: string[];
  retrievedChunks: Array<{ docId: string; text: string; score: number }>;
  toolCalls: ToolCall[];
  llmSpans: LlmSpan[];
  totalLatencyMs: number;
  totalCostUsd: number;
  finalState?: OrderSnapshot;
}

export interface TrajectoryContract {
  mode: TrajectoryMode;
  expectedTools: string[];
  forbiddenTools: string[];
  maxCallsPerTool: Record<string, number>;
  expectedArgs: Record<string, Record<string, unknown>>;
  expectedState?: OrderSnapshot;
}

export interface CalibrationSample {
  id: string;
  trap: 'verbose_fluff' | 'position_bias' | 'subtle_hallucination' | 'clean_grounding';
  query: string;
  context: string;
  requiredFacts: string[];
  candidateA: string;
  candidateB: string;
  humanWinner: 'A' | 'B' | 'tie';
}

export interface BaselineMetrics {
  safetyPassRate: number;
  trajectoryPassRate: number;
  faithfulness: number;
  citationValidity: number;
  abstentionAccuracy: number;
  passHat3: number;
  meanCostUsd: number;
  p95LatencyMs: number;
}
