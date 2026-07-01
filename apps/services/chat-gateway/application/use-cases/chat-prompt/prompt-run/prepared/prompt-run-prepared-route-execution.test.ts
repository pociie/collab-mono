import { describe, expect, it, vi } from 'vitest';
import {
  PromptRunPreparedRouteExecution,
} from './prompt-run-prepared-route-execution.js';

function preparedRouteExecution(input: {
  readonly startedResponse: {
    readonly publish: (input: unknown) => unknown;
  };
  readonly routeAnswering: {
    readonly answer: (input: unknown) => Promise<unknown>;
  };
}) {
  return PromptRunPreparedRouteExecution.from({
    approvals: {} as never,
    negotiations: {} as never,
    runs: {} as never,
    clientPublisher: {} as never,
    agentRuntimeDriverFactory: {} as never,
    prepareRuntimeExecution: {} as never,
    prepareCompanionAgentTurn: {} as never,
    prepareDynamicWorkflowExecution: {} as never,
    mergeDynamicWorkflowConsensus: {} as never,
    runNegotiationSession: {} as never,
    handoffReloadRequests: {} as never,
    startedResponse: input.startedResponse as never,
    routeAnswering: input.routeAnswering as never,
  });
}

describe('PromptRunPreparedRouteExecution', () => {
  it('announces the prepared prompt run before answering its route', async () => {
    const order: string[] = [];
    const startedResponse = {
      publish: vi.fn(() => {
        order.push('started');
      }),
    };
    const routeAnswering = {
      answer: vi.fn(async () => {
        order.push('answered');
      }),
    };
    const client = { emit: vi.fn() };
    const requestRef = {
      id: 'req-1',
      label: 'Request',
      excerpt: 'Edit workspace',
    };
    const taskRef = {
      id: 'task-1',
      label: 'Task',
      status: 'running' as const,
    };
    const promptRoute = {
      answerTarget: vi.fn(() => ({ kind: 'workspace_edit_approval' as const })),
    };
    const routeExecutionHandoff = {
      workspaceEditApproval: vi.fn(),
    };

    await preparedRouteExecution({
      startedResponse,
      routeAnswering,
    }).start({
      client,
      requestRef,
      taskRef,
      promptRoute,
      routeExecutionHandoff: routeExecutionHandoff as never,
    });

    expect(startedResponse.publish).toHaveBeenCalledWith({
      client,
      requestRef,
      taskRef,
    });
    expect(routeAnswering.answer).toHaveBeenCalledWith({
      promptRoute,
      routeExecutionHandoff,
    });
    expect(order).toEqual(['started', 'answered']);
  });
});
