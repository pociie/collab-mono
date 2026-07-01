import { describe, expect, it } from 'vitest';
import type {
  PromptRunLifecycleStatus,
} from './prompt-run-lifecycle.js';
import {
  PromptRunStatusNegotiationProjection,
} from '../reply/prompt-run-status-view.js';
import { PromptRun } from './prompt-run.js';

describe('PromptRun', () => {
  it('opens an instruction run and exposes change set traces', () => {
    const changeSet = PromptRun.openInstruction({
      runId: 'orch-1',
      requestRefId: 'req-1',
      taskRef: { id: 'task-1' },
      instruction: '상태를 알려줘',
      contextRefs: [{ kind: 'chat_message', id: 'msg-1' }],
      now: 100,
    });

    expect(changeSet.orchestratorRun).toMatchObject({
      id: 'orch-1',
      requestRefId: 'req-1',
      status: 'running',
      createdAt: 100,
      startedAt: 100,
    });
    expect(changeSet.traces.map(trace => trace.type)).toEqual([
      'instruction_created',
      'context_resolved',
    ]);
  });

  it('delegates a sub-agent run from an existing orchestrator run', () => {
    const changeSet = PromptRun
      .fromOrchestrator('orch-1')
      .delegateSubAgent({
        runId: 'sub-1',
        existingSubAgentRunIds: ['sub-0'],
        label: 'Reviewer',
        purpose: '검토',
        instruction: '검토해줘',
        now: 200,
      });

    expect(changeSet.orchestratorSubAgentRunIds).toEqual(['sub-0', 'sub-1']);
    expect(changeSet.subAgentRun).toMatchObject({
      id: 'sub-1',
      orchestratorRunId: 'orch-1',
      status: 'running',
    });
    expect(changeSet.traces.map(trace => trace.type)).toEqual([
      'handoff',
      'instruction_created',
    ]);
  });

  it('transitions an orchestrator run through the root', () => {
    type TestOrchestratorRun = {
      readonly id: string;
      readonly status: PromptRunLifecycleStatus;
      readonly userInstruction: string;
      readonly finalAnswer?: string;
    };
    const run: TestOrchestratorRun = {
      id: 'orch-1',
      status: 'running',
      userInstruction: '작업해줘',
    };

    const transition = PromptRun
      .fromOrchestrator('orch-1')
      .transitionOrchestrator(
        run,
        {
          status: 'completed',
          finalAnswer: '완료',
        },
      );

    expect(transition.run).toMatchObject({
      id: 'orch-1',
      status: 'completed',
      finalAnswer: '완료',
    });
    expect(transition.persistence).toEqual({
      status: 'completed',
      assistantMessage: '완료',
    });
    expect(transition.qualityObservation.capture()).toEqual({ status: 'completed' });
  });

  it('transitions a sub-agent run through the root', () => {
    const output = { kind: 'text' as const, summary: '완료' };
    type TestSubAgentRun = {
      readonly id: string;
      readonly status: PromptRunLifecycleStatus;
      readonly output?: typeof output;
    };
    const run: TestSubAgentRun = {
      id: 'sub-1',
      status: 'running',
    };

    const transition = PromptRun
      .fromOrchestrator('orch-1')
      .transitionSubAgent(
        run,
        {
          status: 'completed',
          output,
        },
      );

    expect(transition.run).toMatchObject({
      id: 'sub-1',
      status: 'completed',
      output,
    });
    expect(transition.persistence).toEqual({
      status: 'completed',
      runOutput: output,
    });
    expect(transition.qualityObservation.capture()).toEqual({ status: 'completed' });
  });

  it('exposes a status read object from the root', () => {
    const status = PromptRun
      .fromOrchestrator('orch-1')
      .statusView({
        now: '2026-07-01T00:00:00.000Z',
        activeOrchestratorRuns: [],
      })
      .withNegotiations(PromptRunStatusNegotiationProjection.from({
        activeSessions: [],
        recentResolvedSessions: [],
        coordinationsFromSessions: () => [],
      }));

    expect(status).toEqual({
      now: '2026-07-01T00:00:00.000Z',
      activeOrchestratorRuns: [],
      activeCoordinations: [],
      recentResolvedCoordinations: [],
      activeNegotiationSessions: [],
      recentResolvedNegotiationSessions: [],
    });
  });

  it('exposes runtime stream state from the root', () => {
    const streamState = PromptRun.fromOrchestrator('orch-1').streamState();

    expect(streamState.modelStartedTrace('Model started')).toMatchObject({
      runId: 'orch-1',
      type: 'model_started',
      status: 'running',
      summary: 'Model started',
    });
    expect(streamState.unifiedRuntimeStreamStep({
      type: 'text_delta',
      text: 'hello',
    })).toEqual({
      replyDelta: 'hello',
    });
  });

  it('rehydrates a read-only snapshot and exposes sub-agent run selection', () => {
    const run = PromptRun.rehydrate({
      orchestratorRun: {
        id: 'orch-1',
        requestRefId: 'req-1',
        userInstruction: '작업해줘',
        status: 'running',
        contextRefs: [],
        subAgentRunIds: ['sub-1', 'sub-2'],
        createdAt: 100,
      },
      subAgentRuns: [
        {
          id: 'sub-1',
          orchestratorRunId: 'orch-1',
          label: 'Writer',
          purpose: '작성',
          instruction: '작성해줘',
          status: 'completed',
          contextRefs: [],
          createdAt: 110,
          output: {
            kind: 'text',
            summary: '완료',
          },
        },
        {
          id: 'sub-2',
          orchestratorRunId: 'orch-1',
          label: 'Reviewer',
          purpose: '검토',
          instruction: '검토해줘',
          status: 'running',
          contextRefs: [],
          createdAt: 120,
        },
      ],
    });

    expect(run.snapshot().orchestratorRun.id).toBe('orch-1');
    expect(run.subAgentRunSelection().candidatesMatching(candidate => Boolean(candidate.output)).map(candidate => candidate.id))
      .toEqual(['sub-1']);
  });

  it('settles orchestrator failure through the root', () => {
    const failure = PromptRun
      .fromOrchestrator('orch-1')
      .failOrchestrator({
        runId: 'orch-1',
        message: '요청 처리에 실패했습니다.',
        completedAt: 300,
      });

    expect(failure.patch).toEqual({
      status: 'failed',
      completedAt: 300,
      finalAnswer: '요청 처리에 실패했습니다.',
    });
    expect(failure.traces).toEqual([{
      runId: 'orch-1',
      runKind: 'orchestrator',
      type: 'error',
      status: 'failed',
      summary: '요청 처리에 실패했습니다.',
    }]);
  });

  it('settles sub-agent failure through the root', () => {
    const failure = PromptRun
      .fromOrchestrator('orch-1')
      .failSubAgent({
        runId: 'sub-1',
        message: '모델 응답 생성에 실패했습니다.',
        completedAt: 400,
      });

    expect(failure.patch).toEqual({
      status: 'failed',
      completedAt: 400,
      output: {
        kind: 'error',
        summary: '모델 응답 생성에 실패했습니다.',
      },
    });
    expect(failure.traces).toEqual([{
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'error',
      status: 'failed',
      summary: '모델 응답 생성에 실패했습니다.',
    }]);
  });

  it('settles cancellation through the root', () => {
    const cancellation = PromptRun
      .fromOrchestrator('orch-1')
      .cancel({
        cancelledAt: 500,
        orchestratorRun: {
          id: 'orch-1',
          requestRefId: 'req-1',
          status: 'running',
          subAgentRunIds: ['sub-1'],
        },
        childSubAgentRuns: [{
          id: 'sub-1',
          orchestratorRunId: 'orch-1',
          status: 'running',
        }],
      });

    expect(cancellation.orchestrators).toHaveLength(1);
    expect(cancellation.subAgents).toHaveLength(1);
    expect(cancellation.orchestrators[0]?.patch).toMatchObject({
      status: 'cancelled',
      completedAt: 500,
    });
    expect(cancellation.subAgents[0]?.patch).toMatchObject({
      status: 'cancelled',
      completedAt: 500,
    });
    expect(cancellation.replyError).toEqual({
      kind: 'requested',
      requestRefId: 'req-1',
    });
  });
});
