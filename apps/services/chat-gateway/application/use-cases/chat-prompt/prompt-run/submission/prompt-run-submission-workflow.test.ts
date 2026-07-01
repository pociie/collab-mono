import type {
  PromptRunRequestRef,
} from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
} from '../../../../../domain/prompt-run/index.js';
import type {
  SubmitPromptRequest,
} from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import {
  PromptRunSubmissionWorkflow,
  type PromptRunSubmissionWorkflowCollaborators,
} from './prompt-run-submission-workflow.js';
import {
  PromptRunRouteCollaborationAvailability,
} from '../../../../../domain/prompt-run/index.js';

type Client = {
  readonly id: string;
  emit(event: string, payload: unknown): void;
};

function client(): Client {
  return {
    id: 'socket-1',
    emit() {},
  };
}

function request(): SubmitPromptRequest {
  return {
    teamId: 'team-1',
    userId: 'user-1',
    content: 'docs 문서를 작성해줘.',
    history: [],
    taskRef: {
      id: 'task-1',
      label: 'Task',
      status: 'running',
    },
  };
}

function requestRef(): PromptRunRequestRef {
  return {
    id: 'req-1',
    label: 'Request',
    excerpt: 'docs 문서를 작성해줘.',
  };
}

function orchestratorRun(): OrchestratorRun {
  return {
    id: 'orch-1',
    requestRefId: 'req-1',
    userInstruction: 'docs 문서를 작성해줘.',
    status: 'running',
    contextRefs: [],
    subAgentRunIds: [],
    createdAt: 1000,
  };
}

describe('PromptRunSubmissionWorkflow', () => {
  it('stops before route execution when route collaboration is unavailable', async () => {
    const routeExecutionPreparation = vi.fn();
    const preparedRouteExecution = {
      start: vi.fn(),
    };
    const collaborators = {
      openingReadiness: {
        prepare: vi.fn(() => ({
          requestRef: requestRef(),
          routedPrompt: {} as never,
        })),
      },
      routeCollaborationReadiness: {
        readiness: vi.fn(async () => PromptRunRouteCollaborationAvailability.from(undefined)),
      },
      routeExecutionPreparation,
      preparedRouteExecution,
      failureResponse: {
        publish: vi.fn(),
      },
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    await PromptRunSubmissionWorkflow.compose(collaborators).send(client(), request());

    expect(collaborators.routeCollaborationReadiness.readiness).toHaveBeenCalledWith(expect.objectContaining({
      requestRef: { id: 'req-1', label: 'Request', excerpt: 'docs 문서를 작성해줘.' },
    }));
    expect(routeExecutionPreparation).not.toHaveBeenCalled();
    expect(preparedRouteExecution.start).not.toHaveBeenCalled();
    expect(collaborators.failureResponse.publish).not.toHaveBeenCalled();
  });

  it('publishes failure responses with the prepared orchestrator run when execution fails', async () => {
    const run = orchestratorRun();
    const failureResponse = {
      publish: vi.fn(() => ({ orchestratorRun: run })),
    };
    const collaborators = {
      openingReadiness: {
        prepare: vi.fn(() => ({
          requestRef: requestRef(),
          routedPrompt: {} as never,
        })),
      },
      routeCollaborationReadiness: {
        readiness: vi.fn(async () => PromptRunRouteCollaborationAvailability.from({
          routedPrompt: {},
        })),
      },
      routeExecutionPreparation: vi.fn(() => ({
        prepare: vi.fn(async () => ({
          orchestratorRun: run,
          promptRoute: {} as never,
          routeExecutionHandoff: {} as never,
        })),
      })),
      preparedRouteExecution: {
        start: vi.fn(async () => {
          throw new Error('runtime failed');
        }),
      },
      failureResponse,
      qualitySnapshot: vi.fn(() => undefined),
    } as unknown as PromptRunSubmissionWorkflowCollaborators;

    await PromptRunSubmissionWorkflow.compose(collaborators).send(client(), request());

    expect(failureResponse.publish).toHaveBeenCalledWith(expect.objectContaining({
      error: expect.any(Error),
      requestRef: { id: 'req-1', label: 'Request', excerpt: 'docs 문서를 작성해줘.' },
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun: run,
    }));
  });
});
