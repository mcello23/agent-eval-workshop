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

/**
 * BROKEN STARTER (Lab 01):
 * Only checks surface prose in trace.reply! Ignores tool order, forbidden tools,
 * duplicate non-idempotent mutations, Zod tool-call argument schemas, and final DB state.
 */
export function assertAgentTrajectory(
  trace: WorkshopTrace,
  _contract: TrajectoryContract,
): TrajectoryVerdict {
  const mentionsRefund = trace.reply.toLowerCase().includes('refund');
  return {
    passed: mentionsRefund,
    reasons: mentionsRefund ? [] : ['Reply did not mention refund'],
  };
}
