import { describe, expect, it } from 'vitest';
import { CoordinationOutcome } from '../outcome/coordination-outcome.js';
import { CoordinationTraceProjectionPlan } from './coordination-trace-projection.js';

const session = {
  id: 'nego-1',
  requestRefId: 'req-1',
  orchestratorRunId: 'orch-1',
  title: '추가 컨텍스트 필요',
  summary: '대상 문서가 필요합니다.',
  responses: [
    {
      response: { direction: 'docs/plan 내용을 근거로 사용해줘.' },
    },
  ],
};

describe('CoordinationTraceProjectionPlan', () => {
  it('emits guardrail traces only when a primary run id is available', () => {
    const plan = CoordinationTraceProjectionPlan.from(
      CoordinationOutcome.from(session, 'request_context'),
    );

    expect(plan.guardrailStep('sub-1')).toMatchObject({
      kind: 'emit',
      trace: {
        runId: 'sub-1',
        runKind: 'sub_agent',
        type: 'guardrail',
        status: 'running',
      },
    });
    expect(plan.guardrailStep(undefined)).toEqual({
      kind: 'skip',
      reason: 'missing_run_id',
    });
  });

  it('emits continuation traces only when a continuation command is available', () => {
    const outcome = CoordinationOutcome.from(session, 'request_context');
    const plan = CoordinationTraceProjectionPlan.from(outcome);
    const command = outcome.continuationCommand({ primaryRunId: 'sub-1' });

    expect(plan.continuationStep(command)).toMatchObject({
      kind: 'emit',
      trace: {
        runId: 'sub-1',
        runKind: 'sub_agent',
        type: 'continuation_loaded',
        status: 'success',
      },
    });
    expect(plan.continuationStep(undefined)).toEqual({
      kind: 'skip',
      reason: 'missing_continuation_command',
    });
  });
});
