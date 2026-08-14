import { describe, expect, it } from 'vitest';
import {
  CoordinationOutcome,
  CoordinationResolution,
  type CoordinationDecisionAction,
} from '../index.js';

const session = {
  id: 'nego-1',
  requestRefId: 'req-1',
  orchestratorRunId: 'orch-1',
  title: '추가 컨텍스트 필요',
  summary: '대상 문서가 필요합니다.',
  responses: [],
  consensus: {
    recommendations: ['docs 디렉터리를 @ 컨텍스트로 추가하세요.'],
  },
};

function resolution(action: CoordinationDecisionAction) {
  return CoordinationResolution.from(CoordinationOutcome.from(session, action));
}

describe('CoordinationResolution', () => {
  it('preserves the approval gate without closing execution runs', () => {
    const conclusion = resolution('promote_to_approval').concludeForExecution({
      primaryRunId: 'sub-1',
      subAgentRunIds: ['sub-1'],
    });

    expect(conclusion).toMatchObject({
      kind: 'approval_gate_preserved',
      guardrailTrace: {
        runId: 'sub-1',
        type: 'guardrail',
        status: 'success',
        summary: 'Coordination resolved: promote_to_approval',
      },
      subAgentCancellations: [],
    });
    expect(conclusion.primaryRunCompletion).toBeUndefined();
    expect(conclusion.orchestratorCompletion).toBeUndefined();
    expect(conclusion.reply).toBeUndefined();
  });

  it('turns a rejection into an execution cancellation conclusion', () => {
    const conclusion = resolution('reject_and_cancel').concludeForExecution({
      primaryRunId: 'sub-1',
      subAgentRunIds: ['sub-1', 'sub-2'],
    });

    expect(conclusion.kind).toBe('execution_cancelled');
    expect(conclusion.orchestratorCancellation).toMatchObject({
      runId: 'orch-1',
      finalAnswer: '조정 결과에 따라 작업을 중단했습니다.',
    });
    expect(conclusion.subAgentCancellations).toEqual([
      {
        runId: 'sub-1',
        output: { kind: 'error', summary: '조정 결과에 따라 작업을 중단했습니다.' },
      },
      {
        runId: 'sub-2',
        output: { kind: 'error', summary: '조정 결과에 따라 작업을 중단했습니다.' },
      },
    ]);
    expect(conclusion.reply).toMatchObject({
      kind: 'error',
      requestRef: { id: 'req-1', label: '조정 결과' },
    });
  });

  it('expresses user context response as a continuation request', () => {
    const conclusion = CoordinationResolution.from(
      CoordinationOutcome.from(
        {
          ...session,
          responses: [
            {
              response: { direction: 'docs/plan 내용을 근거로 사용해줘.' },
            },
          ],
        },
        'request_context',
      ),
    ).concludeForExecution({
      primaryRunId: 'sub-1',
      subAgentRunIds: ['sub-1'],
    });

    expect(conclusion.kind).toBe('context_continuation_requested');
    expect(conclusion.continuationCommand).toMatchObject({
      kind: 'resume_with_context_evidence',
      subAgentRunId: 'sub-1',
      evidenceKind: 'coordination_response',
    });
    expect(conclusion.primaryRunCompletion?.output.data).toMatchObject({
      action: 'request_context',
      continuationCommand: {
        kind: 'resume_with_context_evidence',
        status: 'ready',
      },
    });
    expect(conclusion.orchestratorCompletion?.finalAnswer).toContain(
      '조정 응답을 보완 컨텍스트로 반영했습니다.',
    );
    expect(conclusion.reply).toMatchObject({
      kind: 'completed',
      requestRef: { id: 'req-1', label: '추가 컨텍스트 요청' },
    });
  });

  it('accepts a scope change by completing only the primary run', () => {
    const conclusion = resolution('apply_scope_change').concludeForExecution({
      primaryRunId: 'sub-1',
      subAgentRunIds: ['sub-1'],
    });

    expect(conclusion).toMatchObject({
      kind: 'scope_change_accepted',
      primaryRunCompletion: {
        runId: 'sub-1',
        output: {
          kind: 'text',
          data: { action: 'apply_scope_change' },
        },
      },
      subAgentCancellations: [],
    });
    expect(conclusion.orchestratorCompletion).toBeUndefined();
    expect(conclusion.reply).toMatchObject({
      kind: 'completed',
      requestRef: { id: 'req-1', label: '범위 조정 결과' },
    });
  });
});
