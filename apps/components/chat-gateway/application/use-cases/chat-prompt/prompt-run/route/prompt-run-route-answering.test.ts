import { describe, expect, it, vi } from 'vitest';
import {
  PromptRunRouteAnswering,
} from './prompt-run-route-answering.js';

function route(input: {
  readonly kind:
    | 'status_report'
    | 'workspace_edit_approval'
    | 'context_negotiation'
    | 'approval_resolution'
    | 'agent_configuration_proposal'
    | 'workflow_control_response'
    | 'failure_recovery_response'
    | 'model_reply';
}) {
  return {
    answerTarget: vi.fn(() => ({ kind: input.kind })),
  };
}

function handoff() {
  return {
    statusReport: vi.fn(() => ({ kind: 'status-handoff' })),
    workspaceEditApproval: vi.fn(() => ({ kind: 'workspace-handoff' })),
    modelReply: vi.fn(() => ({ kind: 'model-handoff' })),
  };
}

function answering(overrides?: {
  readonly answerStatus?: (input: unknown) => Promise<unknown>;
  readonly prepareWorkspaceEditApproval?: (input: unknown) => Promise<unknown>;
  readonly answerModel?: (input: unknown) => Promise<unknown>;
}) {
  return PromptRunRouteAnswering.from({
    approvals: { pendingApprovals: vi.fn() } as never,
    negotiations: { open: vi.fn() } as never,
    runs: {} as never,
    clientPublisher: {} as never,
    agentRuntimeDriverFactory: {} as never,
    prepareRuntimeExecution: {} as never,
    prepareCompanionAgentTurn: {} as never,
    prepareDynamicWorkflowExecution: {} as never,
    mergeDynamicWorkflowConsensus: {} as never,
    runNegotiationSession: {} as never,
    handoffReloadRequests: {} as never,
    answerStatus: overrides?.answerStatus as never,
    prepareWorkspaceEditApproval: overrides?.prepareWorkspaceEditApproval as never,
    answerModel: overrides?.answerModel as never,
  });
}

describe('PromptRunRouteAnswering', () => {
  it('answers a status route through the status report collaboration', async () => {
    const answerStatus = vi.fn(async () => undefined);
    const answerModel = vi.fn(async () => undefined);
    const executionHandoff = handoff();

    await answering({ answerStatus, answerModel }).answer({
      promptRoute: route({ kind: 'status_report' }),
      routeExecutionHandoff: executionHandoff as never,
    });

    expect(executionHandoff.statusReport).toHaveBeenCalledTimes(1);
    expect(answerStatus).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'status-handoff',
    }));
    expect(answerModel).not.toHaveBeenCalled();
  });

  it('answers a workspace edit route through the approval readiness collaboration', async () => {
    const prepareWorkspaceEditApproval = vi.fn(async () => undefined);
    const answerModel = vi.fn(async () => undefined);
    const executionHandoff = handoff();

    await answering({ prepareWorkspaceEditApproval, answerModel }).answer({
      promptRoute: route({ kind: 'workspace_edit_approval' }),
      routeExecutionHandoff: executionHandoff as never,
    });

    expect(executionHandoff.workspaceEditApproval).toHaveBeenCalledTimes(1);
    expect(prepareWorkspaceEditApproval).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'workspace-handoff',
    }));
    expect(answerModel).not.toHaveBeenCalled();
  });

  it('answers all other routes through the model reply collaboration', async () => {
    const answerStatus = vi.fn(async () => undefined);
    const prepareWorkspaceEditApproval = vi.fn(async () => undefined);
    const answerModel = vi.fn(async () => undefined);
    const executionHandoff = handoff();

    await answering({ answerStatus, prepareWorkspaceEditApproval, answerModel }).answer({
      promptRoute: route({ kind: 'model_reply' }),
      routeExecutionHandoff: executionHandoff as never,
    });

    expect(executionHandoff.modelReply).toHaveBeenCalledTimes(1);
    expect(answerModel).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'model-handoff',
    }));
    expect(answerStatus).not.toHaveBeenCalled();
    expect(prepareWorkspaceEditApproval).not.toHaveBeenCalled();
  });

  it('preserves workflow-control answer targets while reusing the existing model collaboration', async () => {
    const answerModel = vi.fn(async () => undefined);
    const executionHandoff = handoff();

    await answering({ answerModel }).answer({
      promptRoute: route({ kind: 'context_negotiation' }),
      routeExecutionHandoff: executionHandoff as never,
    });

    expect(executionHandoff.modelReply).toHaveBeenCalledTimes(1);
    expect(answerModel).toHaveBeenCalledWith(expect.objectContaining({
      kind: 'model-handoff',
    }));
  });
});
