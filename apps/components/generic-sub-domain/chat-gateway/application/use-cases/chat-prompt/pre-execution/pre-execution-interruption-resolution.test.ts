import type { PromptRunRequestRef } from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  NegotiationSession,
  RunNegotiationSessionInput,
} from '@collab/feature-agent-runtime/inbound';
import { resolvePreExecutionInterruption } from './pre-execution-interruption-resolution.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Continue safely',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Continue safely',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Runtime preparation',
  purpose: 'prepare runtime',
  instruction: 'prepare',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

function negotiatedSession(input: RunNegotiationSessionInput): NegotiationSession {
  return {
    id: input.id,
    requestRefId: input.requestRefId,
    orchestratorRunId: input.orchestratorRunId,
    subAgentRunIds: input.subAgentRuns.map(run => run.id),
    kind: input.trigger.kind,
    status: 'open',
    title: input.trigger.title,
    summary: input.trigger.summary,
    decisionOwner: 'user',
    participants: input.subAgentRuns.map(run => ({
      runId: run.id,
      label: run.label,
      role: 'sub_agent',
    })),
    rounds: [],
    responses: [],
    recommendedAction: 'request_context',
    createdAt: 1,
    updatedAt: 1,
  };
}

function resolutionDoubles() {
  return {
    client: { id: 'socket-1', emit: vi.fn() },
    runNegotiationSession: { conduct: vi.fn(negotiatedSession) },
    negotiations: { open: vi.fn(session => session) },
    runs: {
      retainShadowModeBinding: vi.fn(),
      updateSubAgentRun: vi.fn(),
      updateOrchestratorRun: vi.fn(),
      emitRunTrace: vi.fn(),
    },
    clientPublisher: {
      negotiationSessionStarted: vi.fn(),
      coordinationRequested: vi.fn(),
      replyDelta: vi.fn(),
      replyCompleted: vi.fn(),
      contextRequired: vi.fn(),
    },
    contextRequiredWorkflow: {
      open: vi.fn(),
      resume: vi.fn(),
    },
  };
}

describe('resolvePreExecutionInterruption', () => {
  it('opens a handoff review negotiation and leaves the run waiting for approval', () => {
    const doubles = resolutionDoubles();

    resolvePreExecutionInterruption({
      ...doubles,
      requestRef,
      orchestratorRun,
      subAgentRun,
      interruption: {
        kind: 'handoff_review',
        summary: 'handoff context needs review',
        response: '핸드오프 컨텍스트 검토가 필요합니다.',
        detail: { staleRefs: ['handoff-1'] },
      },
    });

    expect(doubles.runNegotiationSession.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        requestRefId: 'req-1',
        orchestratorRunId: 'orch-1',
        primarySubAgentRunId: 'sub-1',
        trigger: expect.objectContaining({
          kind: 'handoff_review',
          requestedPermissions: ['handoff.review'],
        }),
      }),
    );
    expect(doubles.negotiations.open).toHaveBeenCalledOnce();
    expect(doubles.runs.retainShadowModeBinding).toHaveBeenCalledWith({
      orchestratorRunId: 'orch-1',
      reason: 'handoff_review',
    });
    expect(doubles.runs.retainShadowModeBinding.mock.invocationCallOrder[0]).toBeLessThan(
      doubles.runs.updateSubAgentRun.mock.invocationCallOrder[0]!,
    );
    expect(doubles.runs.updateSubAgentRun).toHaveBeenCalledWith(
      doubles.client,
      subAgentRun,
      expect.objectContaining({
        status: 'waiting_approval',
        output: expect.objectContaining({
          data: expect.objectContaining({
            negotiationSessionId: expect.stringMatching(/^nego-/),
          }),
        }),
      }),
    );
    expect(doubles.runs.updateOrchestratorRun).toHaveBeenCalledWith(
      doubles.client,
      orchestratorRun,
      expect.objectContaining({
        status: 'waiting_approval',
        finalAnswer: '핸드오프 컨텍스트 검토가 필요합니다.',
      }),
    );
    expect(doubles.clientPublisher.replyCompleted).toHaveBeenCalledWith(
      doubles.client,
      expect.objectContaining({
        content: '핸드오프 컨텍스트 검토가 필요합니다.',
        requestRef,
      }),
    );
  });

  it('contains a handoff retention failure and preserves the waiting transition', () => {
    const doubles = resolutionDoubles();
    doubles.runs.retainShadowModeBinding.mockImplementation(() => {
      throw new Error('private retention failed');
    });

    expect(() =>
      resolvePreExecutionInterruption({
        ...doubles,
        requestRef,
        orchestratorRun,
        subAgentRun,
        interruption: {
          kind: 'handoff_review',
          summary: 'handoff context needs review',
          response: '핸드오프 컨텍스트 검토가 필요합니다.',
          detail: { staleRefs: ['handoff-1'] },
        },
      }),
    ).not.toThrow();
    expect(doubles.runs.updateSubAgentRun).toHaveBeenCalledOnce();
    expect(doubles.runs.updateOrchestratorRun).toHaveBeenCalledOnce();
  });

  it('resolves a stop interruption without opening negotiation', () => {
    const doubles = resolutionDoubles();

    resolvePreExecutionInterruption({
      ...doubles,
      requestRef,
      orchestratorRun,
      subAgentRun,
      interruption: {
        kind: 'stop',
        summary: 'policy stopped execution',
        response: '정책에 따라 실행을 중단했습니다.',
        detail: { reason: 'blocked' },
      },
    });

    expect(doubles.runNegotiationSession.conduct).not.toHaveBeenCalled();
    expect(doubles.negotiations.open).not.toHaveBeenCalled();
    expect(doubles.runs.updateSubAgentRun).toHaveBeenCalledWith(
      doubles.client,
      subAgentRun,
      expect.objectContaining({
        status: 'completed',
        output: expect.not.objectContaining({
          data: expect.anything(),
        }),
      }),
    );
    expect(doubles.runs.updateOrchestratorRun).toHaveBeenCalledWith(
      doubles.client,
      orchestratorRun,
      expect.objectContaining({
        status: 'completed',
        completedAt: expect.any(Number),
        finalAnswer: '정책에 따라 실행을 중단했습니다.',
      }),
    );
  });

  it('delegates reply publication to the reply delivery collaborator', () => {
    const doubles = resolutionDoubles();
    const replyDelivery = {
      publish: vi.fn(),
    };

    resolvePreExecutionInterruption({
      ...doubles,
      replyDelivery,
      now: () => 123,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      subAgentRun,
      interruption: {
        kind: 'stop',
        summary: 'policy stopped execution',
        response: '정책에 따라 실행을 중단했습니다.',
        detail: { reason: 'blocked' },
      },
    });

    expect(replyDelivery.publish).toHaveBeenCalledWith({
      replyDelivery: expect.objectContaining({
        completion: expect.objectContaining({
          content: '정책에 따라 실행을 중단했습니다.',
          completedAt: 123,
        }),
      }),
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
    });
    expect(doubles.clientPublisher.replyDelta).not.toHaveBeenCalled();
    expect(doubles.clientPublisher.replyCompleted).not.toHaveBeenCalled();
  });

  it('delegates handoff review negotiation opening to the negotiation collaborator', () => {
    const doubles = resolutionDoubles();
    const negotiationOpening = {
      open: vi.fn(() => ({ id: 'nego-1' })),
    };

    resolvePreExecutionInterruption({
      ...doubles,
      negotiationOpening: negotiationOpening as never,
      requestRef,
      orchestratorRun,
      subAgentRun,
      interruption: {
        kind: 'handoff_review',
        summary: 'handoff context needs review',
        response: '핸드오프 컨텍스트 검토가 필요합니다.',
        detail: { staleRefs: ['handoff-1'] },
      },
    });

    expect(negotiationOpening.open).toHaveBeenCalledWith({
      requestRef,
      orchestratorRun,
      subAgentRun,
      handoffReviewRequest: expect.objectContaining({
        kind: 'handoff_review',
        requestedPermissions: ['handoff.review'],
      }),
    });
    expect(doubles.runNegotiationSession.conduct).not.toHaveBeenCalled();
    expect(doubles.runs.updateSubAgentRun).toHaveBeenCalledWith(
      doubles.client,
      subAgentRun,
      expect.objectContaining({
        status: 'waiting_approval',
        output: expect.objectContaining({
          data: { negotiationSessionId: 'nego-1' },
        }),
      }),
    );
  });

  it('publishes a bounded context request and resumes through owner re-evaluation', async () => {
    const doubles = resolutionDoubles();
    const instructionContext = {
      kind: 'plan_document_generation' as const,
      profile: 'plan-document-generation/v1' as const,
      sourceRefs: ['skill:loop-plan-generation'],
      outputContractRefs: ['contract:collab-mission-anchor/v1'],
      retainedAcrossResume: true as const,
    };
    let answer!: (value: { disposition: 'provided'; content: string }) => void;
    const response = new Promise<{ disposition: 'provided'; content: string }>(resolve => {
      answer = resolve;
    });
    const contextRequest = {
      id: 'context-1',
      workflowRunId: 'hitl-1',
      requestRef,
      status: 'presented' as const,
      purpose: 'clarification' as const,
      informationClass: 'acceptance_criteria' as const,
      question: '1. 어떤 상태가 완료인가요?',
      questions: [
        {
          id: 'context-gap-1',
          informationClass: 'acceptance_criteria' as const,
          sourceGap: '완료 기준',
          question: '어떤 상태가 완료인가요?',
          whyNeeded: '완료 기준을 추측할 수 없습니다.',
          answerShape: 'free_text' as const,
        },
      ],
      explanation: '실행 신뢰도가 기준보다 낮습니다.',
      expectedImpact: '원 실행 소유자가 재평가합니다.',
      noAnswerDisposition: 'defer' as const,
      resumeTarget: 'prompt_run_pre_execution_re_evaluation' as const,
      gapFingerprint: 'a'.repeat(64),
      authorityEffect: 'none' as const,
      feedbackUse: 'request_re_evaluation_only' as const,
      retention: 'runtime_private' as const,
      missingContext: ['완료 기준'],
      allowedDispositions: ['provided', 'insufficient_information', 'defer', 'decline'] as const,
      createdAt: 1,
      expiresAt: 2,
    };
    doubles.contextRequiredWorkflow.open.mockResolvedValue({ request: contextRequest, response });

    const resolution = resolvePreExecutionInterruption({
      ...doubles,
      requestRef,
      orchestratorRun,
      subAgentRun,
      instructionContext,
      interruption: {
        kind: 'request_context',
        summary: '완료 기준이 필요합니다.',
        response: '완료 기준을 알려 주세요.',
        detail: {
          confidence: {
            score: 0.6,
            threshold: 0.75,
            missingContext: ['완료 기준'],
            risks: [],
          },
        },
      },
    });
    await vi.waitFor(() => {
      expect(doubles.contextRequiredWorkflow.open).toHaveBeenCalledWith(
        expect.objectContaining({ instructionContext }),
      );
      expect(doubles.clientPublisher.contextRequired).toHaveBeenCalledWith(
        doubles.client,
        contextRequest,
      );
    });
    expect(doubles.clientPublisher.replyCompleted).not.toHaveBeenCalled();
    expect(doubles.runs.updateSubAgentRun).toHaveBeenCalledWith(
      doubles.client,
      subAgentRun,
      expect.objectContaining({ status: 'waiting_context' }),
    );

    answer({ disposition: 'provided', content: '출처와 조사 기간을 포함하면 완료입니다.' });
    await expect(resolution).resolves.toEqual({
      kind: 'context_provided',
      contextRequestId: 'context-1',
      response: {
        disposition: 'provided',
        content: '출처와 조사 기간을 포함하면 완료입니다.',
      },
    });
    expect(doubles.runs.updateOrchestratorRun).toHaveBeenLastCalledWith(
      doubles.client,
      orchestratorRun,
      expect.objectContaining({ status: 'running' }),
    );
  });
});
