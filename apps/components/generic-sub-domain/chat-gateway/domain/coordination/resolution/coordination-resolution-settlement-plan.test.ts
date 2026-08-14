import { describe, expect, it } from 'vitest';
import {
  CoordinationOutcome,
  CoordinationReplyPublication,
  CoordinationResolution,
  CoordinationResolutionSettlementPlan,
  CoordinationRunApplicationPlan,
  type CoordinationDecisionAction,
} from '../index.js';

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
  consensus: {
    recommendations: ['docs 디렉터리를 @ 컨텍스트로 추가하세요.'],
  },
};

function settlement(action: CoordinationDecisionAction) {
  const conclusion = CoordinationResolution.from(
    CoordinationOutcome.from(session, action),
  ).concludeForExecution({
    primaryRunId: 'sub-1',
    subAgentRunIds: ['sub-1', 'sub-2'],
  });
  return CoordinationResolutionSettlementPlan.from(conclusion);
}

describe('CoordinationResolutionSettlementPlan', () => {
  it('projects continuation settlement into traces, run transitions, reply, and result', () => {
    const plan = settlement('request_context');
    const transitions = plan.runTransitions({ completedAt: 1234 });

    expect(plan.runTransitionSteps({ completedAt: 1234 })).toEqual([
      expect.objectContaining({
        kind: 'emit',
        transition: expect.objectContaining({ target: 'sub_agent', runId: 'sub-1', cancel: false }),
      }),
      expect.objectContaining({
        kind: 'emit',
        transition: expect.objectContaining({
          target: 'orchestrator',
          runId: 'orch-1',
          cancel: false,
        }),
      }),
      {
        kind: 'skip',
        reason: 'no_orchestrator_cancellation',
      },
    ]);
    expect(plan.runTraceIntents()).toEqual([
      expect.objectContaining({ type: 'guardrail', runId: 'sub-1' }),
      expect.objectContaining({ type: 'continuation_loaded', runId: 'sub-1' }),
    ]);
    expect(transitions).toEqual([
      expect.objectContaining({
        target: 'sub_agent',
        runId: 'sub-1',
        cancel: false,
        patch: expect.objectContaining({ status: 'completed', completedAt: 1234 }),
      }),
      expect.objectContaining({
        target: 'orchestrator',
        runId: 'orch-1',
        cancel: false,
        patch: expect.objectContaining({ status: 'completed', completedAt: 1234 }),
      }),
    ]);
    expect(plan.runApplications({ completedAt: 1234 })).toEqual({
      cancelledRunIds: [],
      subAgentPatches: [
        {
          runId: 'sub-1',
          patch: expect.objectContaining({ status: 'completed', completedAt: 1234 }),
        },
      ],
      orchestratorApplication: {
        kind: 'patch',
        patch: {
          runId: 'orch-1',
          patch: expect.objectContaining({ status: 'completed', completedAt: 1234 }),
        },
      },
    });
    expect(
      CoordinationRunApplicationPlan.from(
        plan.runApplications({ completedAt: 1234 }),
      ).orchestratorPatch(),
    ).toEqual({
      runId: 'orch-1',
      patch: expect.objectContaining({ status: 'completed', completedAt: 1234 }),
    });
    expect(plan.reply()).toMatchObject({
      kind: 'completed',
      requestRef: { id: 'req-1', label: '추가 컨텍스트 요청' },
    });
    expect(plan.replyStep()).toMatchObject({
      kind: 'available',
      reply: {
        kind: 'completed',
        requestRef: { id: 'req-1', label: '추가 컨텍스트 요청' },
      },
    });
    expect(plan.replyDelivery({ completedAt: 1234 })).toEqual({
      kind: 'completion',
      content: expect.stringContaining('docs/plan 내용을 근거로 사용해줘.'),
      completedAt: 1234,
      requestRef: { id: 'req-1', label: '추가 컨텍스트 요청', excerpt: '대상 문서가 필요합니다.' },
    });
    expect(
      CoordinationReplyPublication.from(plan.replyDelivery({ completedAt: 1234 })).completion(),
    ).toEqual({
      content: expect.stringContaining('docs/plan 내용을 근거로 사용해줘.'),
      completedAt: 1234,
      requestRef: { id: 'req-1', label: '추가 컨텍스트 요청', excerpt: '대상 문서가 필요합니다.' },
    });
    expect(plan.result().continuationCommand).toMatchObject({
      kind: 'resume_with_context_evidence',
      subAgentRunId: 'sub-1',
    });
    expect(plan.resolutionImpact({ completedAt: 1234 })).toEqual({
      runTraceIntents: [
        expect.objectContaining({ type: 'guardrail', runId: 'sub-1' }),
        expect.objectContaining({ type: 'continuation_loaded', runId: 'sub-1' }),
      ],
      runApplications: {
        cancelledRunIds: [],
        subAgentPatches: [
          {
            runId: 'sub-1',
            patch: expect.objectContaining({ status: 'completed', completedAt: 1234 }),
          },
        ],
        orchestratorApplication: {
          kind: 'patch',
          patch: {
            runId: 'orch-1',
            patch: expect.objectContaining({ status: 'completed', completedAt: 1234 }),
          },
        },
      },
      replyDelivery: {
        kind: 'completion',
        content: expect.stringContaining('docs/plan 내용을 근거로 사용해줘.'),
        completedAt: 1234,
        requestRef: {
          id: 'req-1',
          label: '추가 컨텍스트 요청',
          excerpt: '대상 문서가 필요합니다.',
        },
      },
      result: {
        continuationCommand: expect.objectContaining({
          kind: 'resume_with_context_evidence',
          subAgentRunId: 'sub-1',
        }),
      },
    });
  });

  it('projects rejection settlement into cancellation transitions and error reply', () => {
    const plan = settlement('reject_and_cancel');
    const transitions = plan.runTransitions({ completedAt: 1234 });

    expect(plan.runTransitionSteps({ completedAt: 1234 })).toEqual([
      {
        kind: 'skip',
        reason: 'no_primary_run_completion',
      },
      {
        kind: 'skip',
        reason: 'no_orchestrator_completion',
      },
      expect.objectContaining({
        kind: 'emit',
        transition: expect.objectContaining({
          target: 'orchestrator',
          runId: 'orch-1',
          cancel: true,
        }),
      }),
      expect.objectContaining({
        kind: 'emit',
        transition: expect.objectContaining({ target: 'sub_agent', runId: 'sub-1', cancel: true }),
      }),
      expect.objectContaining({
        kind: 'emit',
        transition: expect.objectContaining({ target: 'sub_agent', runId: 'sub-2', cancel: true }),
      }),
    ]);
    expect(transitions).toEqual([
      expect.objectContaining({
        target: 'orchestrator',
        runId: 'orch-1',
        cancel: true,
        patch: expect.objectContaining({ status: 'cancelled' }),
      }),
      expect.objectContaining({
        target: 'sub_agent',
        runId: 'sub-1',
        cancel: true,
        patch: expect.objectContaining({ status: 'cancelled' }),
      }),
      expect.objectContaining({
        target: 'sub_agent',
        runId: 'sub-2',
        cancel: true,
        patch: expect.objectContaining({ status: 'cancelled' }),
      }),
    ]);
    expect(plan.runApplications({ completedAt: 1234 })).toEqual({
      cancelledRunIds: ['orch-1', 'sub-1', 'sub-2'],
      subAgentPatches: [
        {
          runId: 'sub-1',
          patch: expect.objectContaining({ status: 'cancelled' }),
        },
        {
          runId: 'sub-2',
          patch: expect.objectContaining({ status: 'cancelled' }),
        },
      ],
      orchestratorApplication: {
        kind: 'patch',
        patch: {
          runId: 'orch-1',
          patch: expect.objectContaining({ status: 'cancelled' }),
        },
      },
    });
    expect(plan.reply()).toMatchObject({
      kind: 'error',
      requestRef: { id: 'req-1', label: '조정 결과' },
    });
    expect(plan.replyDelivery({ completedAt: 1234 })).toEqual({
      kind: 'error',
      message: '조정 결과에 따라 작업을 중단했습니다.',
      requestRef: { id: 'req-1', label: '조정 결과', excerpt: '대상 문서가 필요합니다.' },
    });
    expect(
      CoordinationReplyPublication.from(plan.replyDelivery({ completedAt: 1234 })).error(),
    ).toEqual({
      message: '조정 결과에 따라 작업을 중단했습니다.',
      requestRef: { id: 'req-1', label: '조정 결과', excerpt: '대상 문서가 필요합니다.' },
    });
    expect(plan.result()).toEqual({});
    expect(plan.resolutionImpact({ completedAt: 1234 })).toEqual(
      expect.objectContaining({
        runApplications: {
          cancelledRunIds: ['orch-1', 'sub-1', 'sub-2'],
          subAgentPatches: [
            {
              runId: 'sub-1',
              patch: expect.objectContaining({ status: 'cancelled' }),
            },
            {
              runId: 'sub-2',
              patch: expect.objectContaining({ status: 'cancelled' }),
            },
          ],
          orchestratorApplication: {
            kind: 'patch',
            patch: {
              runId: 'orch-1',
              patch: expect.objectContaining({ status: 'cancelled' }),
            },
          },
        },
        replyDelivery: {
          kind: 'error',
          message: '조정 결과에 따라 작업을 중단했습니다.',
          requestRef: { id: 'req-1', label: '조정 결과', excerpt: '대상 문서가 필요합니다.' },
        },
        result: {},
      }),
    );
  });

  it('projects approval-gate settlement without reply delivery', () => {
    const plan = settlement('promote_to_approval');

    expect(plan.runApplications({ completedAt: 1234 })).toEqual({
      cancelledRunIds: [],
      subAgentPatches: [],
      orchestratorApplication: { kind: 'none' },
    });
    expect(
      CoordinationRunApplicationPlan.from(
        plan.runApplications({ completedAt: 1234 }),
      ).orchestratorPatch(),
    ).toBeUndefined();
    expect(plan.reply()).toBeUndefined();
    expect(plan.replyStep()).toEqual({ kind: 'none' });
    expect(plan.replyDelivery({ completedAt: 1234 })).toEqual({ kind: 'none' });
    expect(
      CoordinationReplyPublication.from(plan.replyDelivery({ completedAt: 1234 })).completion(),
    ).toBeUndefined();
    expect(plan.resolutionImpact({ completedAt: 1234 })).toEqual({
      runTraceIntents: [
        expect.objectContaining({
          type: 'guardrail',
          runId: 'sub-1',
          summary: 'Coordination resolved: promote_to_approval',
        }),
      ],
      runApplications: {
        cancelledRunIds: [],
        subAgentPatches: [],
        orchestratorApplication: { kind: 'none' },
      },
      replyDelivery: { kind: 'none' },
      result: {},
    });
  });

  it('projects scope-change settlement with a client-visible completion reply', () => {
    const plan = settlement('apply_scope_change');

    expect(plan.runApplications({ completedAt: 1234 })).toMatchObject({
      cancelledRunIds: [],
      subAgentPatches: [
        {
          runId: 'sub-1',
          patch: expect.objectContaining({ status: 'completed', completedAt: 1234 }),
        },
      ],
      orchestratorApplication: { kind: 'none' },
    });
    expect(plan.reply()).toMatchObject({
      kind: 'completed',
      requestRef: { id: 'req-1', label: '범위 조정 결과' },
      content: expect.stringContaining('작업 범위 수정을 수락했습니다'),
    });
    expect(plan.replyDelivery({ completedAt: 1234 })).toEqual({
      kind: 'completion',
      content: expect.stringContaining('작업 범위 수정을 수락했습니다'),
      completedAt: 1234,
      requestRef: { id: 'req-1', label: '범위 조정 결과', excerpt: '대상 문서가 필요합니다.' },
    });
  });
});
