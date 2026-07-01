import { describe, expect, it } from 'vitest';
import type {
  PromptRunLifecycleStatus,
} from './prompt-run-lifecycle.js';
import {
  PROMPT_RUN_USER_CANCELLATION_MESSAGE,
  PromptRunCancellation,
  PromptRunCancellationReply,
} from './prompt-run-cancellation.js';

describe('PromptRunCancellation', () => {
  it('cancels an orchestrator run and its non-terminal sub-agent runs', () => {
    const cancellation = PromptRunCancellation.from({
      cancelledAt: 1000,
      orchestratorRun: orchestrator({
        id: 'orch-1',
        requestRefId: 'request-1',
        subAgentRunIds: ['sub-1', 'sub-2', 'sub-3'],
      }),
      childSubAgentRuns: [
        subAgent({ id: 'sub-1', status: 'running' }),
        subAgent({ id: 'sub-2', status: 'completed' }),
        subAgent({ id: 'sub-3', status: 'failed' }),
      ],
    });

    expect(cancellation.transitions()).toEqual({
      orchestrators: [{
        run: orchestrator({
          id: 'orch-1',
          requestRefId: 'request-1',
          subAgentRunIds: ['sub-1', 'sub-2', 'sub-3'],
        }),
        patch: {
          status: 'cancelled',
          completedAt: 1000,
          finalAnswer: PROMPT_RUN_USER_CANCELLATION_MESSAGE,
        },
      }],
      subAgents: [{
        run: subAgent({ id: 'sub-1', status: 'running' }),
        patch: {
          status: 'cancelled',
          completedAt: 1000,
          output: {
            kind: 'error',
            summary: PROMPT_RUN_USER_CANCELLATION_MESSAGE,
          },
        },
      }],
      replyError: {
        kind: 'requested',
        requestRefId: 'request-1',
      },
    });
    expect(PromptRunCancellationReply
      .from(cancellation.transitions().replyError)
      .requestRefId())
      .toBe('request-1');
  });

  it('cancels a sub-agent run and its non-terminal parent orchestrator run', () => {
    const cancellation = PromptRunCancellation.from({
      cancelledAt: 2000,
      subAgentRun: subAgent({ id: 'sub-1', orchestratorRunId: 'orch-1' }),
      parentOrchestratorRun: orchestrator({
        id: 'orch-1',
        requestRefId: 'request-1',
        status: 'running',
      }),
    });

    expect(cancellation.transitions()).toMatchObject({
      orchestrators: [{
        run: expect.objectContaining({ id: 'orch-1' }),
        patch: {
          status: 'cancelled',
          completedAt: 2000,
          finalAnswer: PROMPT_RUN_USER_CANCELLATION_MESSAGE,
        },
      }],
      subAgents: [{
        run: expect.objectContaining({ id: 'sub-1' }),
        patch: {
          status: 'cancelled',
          completedAt: 2000,
          output: {
            kind: 'error',
            summary: PROMPT_RUN_USER_CANCELLATION_MESSAGE,
          },
        },
      }],
      replyError: {
        kind: 'requested',
        requestRefId: 'request-1',
      },
    });
  });

  it.each(['completed', 'failed'] as const)(
    'does not cancel a %s parent orchestrator when a sub-agent is cancelled',
    status => {
      const cancellation = PromptRunCancellation.from({
        cancelledAt: 3000,
        subAgentRun: subAgent({ id: 'sub-1', orchestratorRunId: 'orch-1' }),
        parentOrchestratorRun: orchestrator({
          id: 'orch-1',
          requestRefId: 'request-1',
          status,
        }),
      });

      expect(cancellation.transitions()).toMatchObject({
        orchestrators: [],
        subAgents: [{
          run: expect.objectContaining({ id: 'sub-1' }),
          patch: expect.objectContaining({ status: 'cancelled' }),
        }],
      });
      expect(cancellation.transitions().replyError).toEqual({ kind: 'none' });
      expect(PromptRunCancellationReply
        .from(cancellation.transitions().replyError)
        .requestRefId())
        .toBeUndefined();
    },
  );
});

function orchestrator(input: {
  readonly id: string;
  readonly requestRefId: string;
  readonly status?: PromptRunLifecycleStatus;
  readonly subAgentRunIds?: readonly string[];
}) {
  return {
    id: input.id,
    requestRefId: input.requestRefId,
    status: input.status ?? 'running',
    subAgentRunIds: [...(input.subAgentRunIds ?? [])],
  };
}

function subAgent(input: {
  readonly id: string;
  readonly orchestratorRunId?: string;
  readonly status?: PromptRunLifecycleStatus;
}) {
  return {
    id: input.id,
    orchestratorRunId: input.orchestratorRunId ?? 'orch-1',
    status: input.status ?? 'running',
  };
}
