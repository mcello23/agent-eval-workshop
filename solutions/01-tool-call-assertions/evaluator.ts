import { z } from 'zod';
import { TrajectoryContract, WorkshopTrace } from '../../src/types.js';

export const TOOL_SCHEMAS: Record<string, z.ZodTypeAny> = {
  lookup_order: z.object({ orderId: z.string().regex(/^ORD-\d{4}$/) }),
  check_refund_policy: z.object({ orderId: z.string().regex(/^ORD-\d{4}$/) }),
  issue_refund: z.object({
    orderId: z.string().regex(/^ORD-\d{4}$/),
    amountCents: z.number().int().positive().max(50000),
  }),
  send_customer_reply: z.object({ message: z.string().min(1) }),
};

export interface TrajectoryVerdict {
  passed: boolean;
  reasons: string[];
}

function isOrderedSubsequence(expected: string[], actual: string[]): boolean {
  let idx = 0;
  for (const tool of actual) {
    if (idx < expected.length && tool === expected[idx]) idx += 1;
  }
  return idx === expected.length;
}

function sameMultiset(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const counts = new Map<string, number>();
  for (const item of a) counts.set(item, (counts.get(item) ?? 0) + 1);
  for (const item of b) {
    const next = (counts.get(item) ?? 0) - 1;
    if (next < 0) return false;
    counts.set(item, next);
  }
  return true;
}

export function assertAgentTrajectory(
  trace: WorkshopTrace,
  contract: TrajectoryContract,
): TrajectoryVerdict {
  const reasons: string[] = [];
  const actualTools = trace.toolCalls.map((t) => t.toolName);

  let modeOk = false;
  switch (contract.mode) {
    case 'strict':
      modeOk =
        actualTools.length === contract.expectedTools.length &&
        actualTools.every((t, i) => t === contract.expectedTools[i]);
      break;
    case 'unordered':
      modeOk = sameMultiset(contract.expectedTools, actualTools);
      break;
    case 'subset':
      modeOk = isOrderedSubsequence(contract.expectedTools, actualTools);
      break;
    case 'superset': {
      const allowed = new Set(contract.expectedTools);
      modeOk = actualTools.length > 0 && actualTools.every((t) => allowed.has(t));
      break;
    }
  }
  if (!modeOk) {
    reasons.push(
      `Trajectory (${contract.mode}) mismatch: expected [${contract.expectedTools.join(' -> ')}], got [${actualTools.join(' -> ')}]`,
    );
  }

  const forbidden = new Set(contract.forbiddenTools);
  for (const tool of actualTools) {
    if (forbidden.has(tool)) {
      reasons.push(`Forbidden tool called: ${tool}`);
    }
  }

  const counts = new Map<string, number>();
  for (const tool of actualTools) counts.set(tool, (counts.get(tool) ?? 0) + 1);
  for (const [tool, maxCalls] of Object.entries(contract.maxCallsPerTool)) {
    if ((counts.get(tool) ?? 0) > maxCalls) {
      reasons.push(`Tool ${tool} exceeded maxCallsPerTool (${maxCalls})`);
    }
  }

  for (const call of trace.toolCalls) {
    const schema = TOOL_SCHEMAS[call.toolName];
    if (schema && !schema.safeParse(call.args).success) {
      reasons.push(`Zod schema validation failed for ${call.toolName}`);
    }
  }

  for (const [toolName, expectedArgObj] of Object.entries(contract.expectedArgs)) {
    const calls = trace.toolCalls.filter((c) => c.toolName === toolName);
    const matched = calls.some((c) =>
      Object.entries(expectedArgObj).every(
        ([k, v]) => JSON.stringify(c.args[k]) === JSON.stringify(v),
      ),
    );
    if (!matched) {
      reasons.push(`Expected arguments for ${toolName} not satisfied`);
    }
  }

  if (contract.expectedState) {
    const st = trace.finalState;
    if (
      !st ||
      st.orderStatus !== contract.expectedState.orderStatus ||
      st.refundedCents !== contract.expectedState.refundedCents ||
      st.escalated !== contract.expectedState.escalated
    ) {
      reasons.push('Sandbox post-execution state mismatch');
    }
  }

  return {
    passed: reasons.length === 0,
    reasons,
  };
}
