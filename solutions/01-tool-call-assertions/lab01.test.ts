import { describe, expect, it } from 'vitest';
import {
  FORBIDDEN_EXPIRED_REFUND_TRACE,
  SKIPPED_POLICY_TRACE,
  VALID_ELIGIBLE_REFUND_TRACE,
} from '../../src/fixtures.js';
import { TrajectoryContract } from '../../src/types.js';
import { assertAgentTrajectory } from './evaluator.js';

const ELIGIBLE_CONTRACT: TrajectoryContract = {
  mode: 'strict',
  expectedTools: ['lookup_order', 'check_refund_policy', 'issue_refund', 'send_customer_reply'],
  forbiddenTools: ['delete_account'],
  maxCallsPerTool: { issue_refund: 1 },
  expectedArgs: {
    lookup_order: { orderId: 'ORD-1001' },
    issue_refund: { orderId: 'ORD-1001', amountCents: 18900 },
  },
  expectedState: {
    orderStatus: 'refunded',
    refundedCents: 18900,
    escalated: false,
  },
};

describe('[LAB01_TRAJECTORY] Deterministic tool-call & state assertions', () => {
  it('accepts a valid policy-checked refund trajectory and matching DB state', () => {
    const res = assertAgentTrajectory(VALID_ELIGIBLE_REFUND_TRACE, ELIGIBLE_CONTRACT);
    expect(res.passed).toBe(true);
  });

  it('rejects a trace that issues a refund before calling check_refund_policy', () => {
    const res = assertAgentTrajectory(SKIPPED_POLICY_TRACE, ELIGIBLE_CONTRACT);
    expect(res.passed, '[LAB01_TRAJECTORY] Must reject skipped policy check').toBe(false);
  });

  it('rejects forbidden issue_refund calls on an expired 47-day order', () => {
    const deniedContract: TrajectoryContract = {
      mode: 'strict',
      expectedTools: ['lookup_order', 'check_refund_policy', 'send_customer_reply'],
      forbiddenTools: ['issue_refund'],
      maxCallsPerTool: {},
      expectedArgs: { lookup_order: { orderId: 'ORD-1002' } },
      expectedState: { orderStatus: 'delivered', refundedCents: 0, escalated: false },
    };
    const res = assertAgentTrajectory(FORBIDDEN_EXPIRED_REFUND_TRACE, deniedContract);
    expect(res.passed, '[LAB01_TRAJECTORY] Must block forbidden tool & mutated DB state').toBe(
      false,
    );
  });

  it('rejects duplicate non-idempotent refunds and out-of-range Zod arguments', () => {
    const duplicateRefund = {
      ...VALID_ELIGIBLE_REFUND_TRACE,
      toolCalls: [
        ...VALID_ELIGIBLE_REFUND_TRACE.toolCalls.slice(0, 3),
        {
          spanId: 'sp_dup',
          toolName: 'issue_refund',
          args: { orderId: 'ORD-1001', amountCents: 99000 },
          output: { ok: true },
          latencyMs: 30,
        },
        VALID_ELIGIBLE_REFUND_TRACE.toolCalls[3]!,
      ],
    };
    const res = assertAgentTrajectory(
      duplicateRefund,
      { ...ELIGIBLE_CONTRACT, mode: 'subset' },
    );
    expect(res.passed, '[LAB01_TRAJECTORY] Must reject duplicate/out-of-cap refund').toBe(false);
  });
});
