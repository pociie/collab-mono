import { describe, expect, it, vi } from 'vitest';
import { ChatGateway } from './chat.gateway.js';

const client = { id: 'client-1' };

const conversationCapability = <TResult>(result: TResult) => ({
  conduct: vi.fn(() => result),
});

function gatewayWithPorts() {
  const openSession = conversationCapability({ sessionId: 'session-1' });
  const publishMessage = conversationCapability({ messageId: 'message-1' });
  const receiveInstruction = conversationCapability({ instructionId: 'instruction-1' });
  const haltExecution = conversationCapability({ halted: true });
  const confirmPlan = conversationCapability({ confirmed: true });
  const submitAdjustment = conversationCapability(undefined);
  const closeDiscussion = conversationCapability({ closed: true });

  const negotiationResolution = { resolveNegotiation: vi.fn() };
  const coordinationResolution = { resolveCoordination: vi.fn() };
  const coordinationResponse = { submitResponse: vi.fn() };
  const sockets = {
    register: vi.fn(),
    unregister: vi.fn(),
  };
  const workspaceApprovals = { resolve: vi.fn(async () => undefined) };
  const runtimeInspection = {
    publishStatus: vi.fn(),
    publishInspection: vi.fn(),
  };
  const runCancellation = { cancel: vi.fn() };
  const routingRecommendations = { settle: vi.fn() };
  const sessionSearch = { publishResults: vi.fn(async () => undefined) };
  const promptSubmission = { send: vi.fn(async () => undefined) };
  const workflowModifications = { proposeForClient: vi.fn(async () => undefined) };

  const gateway = new ChatGateway(
    openSession as never,
    publishMessage as never,
    receiveInstruction as never,
    haltExecution as never,
    confirmPlan as never,
    submitAdjustment as never,
    closeDiscussion as never,
    negotiationResolution as never,
    coordinationResolution as never,
    coordinationResponse as never,
    sockets as never,
    workspaceApprovals as never,
    runtimeInspection as never,
    runCancellation as never,
    routingRecommendations as never,
    sessionSearch as never,
    promptSubmission as never,
    workflowModifications as never,
  );

  return {
    gateway,
    ports: {
      openSession,
      publishMessage,
      receiveInstruction,
      haltExecution,
      confirmPlan,
      submitAdjustment,
      closeDiscussion,
      negotiationResolution,
      coordinationResolution,
      coordinationResponse,
      sockets,
      workspaceApprovals,
      runtimeInspection,
      runCancellation,
      routingRecommendations,
      sessionSearch,
      promptSubmission,
      workflowModifications,
    },
  };
}

describe('ChatGateway capability delegation smoke', () => {
  it('registers and unregisters socket clients through the client registry', () => {
    const { gateway, ports } = gatewayWithPorts();

    gateway.handleConnection(client as never);
    gateway.handleDisconnect(client as never);

    expect(ports.sockets.register).toHaveBeenCalledWith(client);
    expect(ports.sockets.unregister).toHaveBeenCalledWith('client-1');
  });

  it('delegates conversation commands to conversation application capabilities', () => {
    const { gateway, ports } = gatewayWithPorts();

    expect(gateway.handleOpenSession({ sessionId: 'session-1' } as never)).toEqual({ sessionId: 'session-1' });
    expect(gateway.handlePublishMessage({ content: 'hello' } as never)).toEqual({ messageId: 'message-1' });
    expect(gateway.handleReceiveInstruction(client as never, { text: 'plan this' } as never)).toEqual({ instructionId: 'instruction-1' });
    expect(gateway.handleHaltExecution({ sessionId: 'session-1' } as never)).toEqual({ halted: true });
    expect(gateway.handleConfirmPlan({ planId: 'plan-1' } as never)).toEqual({ confirmed: true });
    expect(gateway.handleSubmitAdjustment({ adjustmentId: 'adjustment-1' } as never)).toEqual({ ok: true });
    expect(gateway.handleCloseDiscussion({ discussionId: 'discussion-1' } as never)).toEqual({ closed: true });

    expect(ports.openSession.conduct).toHaveBeenCalledWith({ sessionId: 'session-1' });
    expect(ports.publishMessage.conduct).toHaveBeenCalledWith({ content: 'hello' });
    expect(ports.receiveInstruction.conduct).toHaveBeenCalledWith({ text: 'plan this' });
    expect(ports.haltExecution.conduct).toHaveBeenCalledWith({ sessionId: 'session-1' });
    expect(ports.confirmPlan.conduct).toHaveBeenCalledWith({ planId: 'plan-1' });
    expect(ports.submitAdjustment.conduct).toHaveBeenCalledWith({ adjustmentId: 'adjustment-1' });
    expect(ports.closeDiscussion.conduct).toHaveBeenCalledWith({ discussionId: 'discussion-1' });
  });

  it('delegates prompt submission, runtime inspection, and cancellation through public ports', async () => {
    const { gateway, ports } = gatewayWithPorts();
    const prompt = {
      teamId: 'team-1',
      userId: 'user-1',
      content: 'write docs',
      history: [],
    };

    gateway.handleRequestRunStatus(client as never);
    gateway.handleInspectRuntime(client as never);
    gateway.handleCancelRun(client as never, { runId: 'run-1' });
    await gateway.handleSendChatPrompt(client as never, prompt);

    expect(ports.runtimeInspection.publishStatus).toHaveBeenCalledWith(client);
    expect(ports.runtimeInspection.publishInspection).toHaveBeenCalledWith(client);
    expect(ports.runCancellation.cancel).toHaveBeenCalledWith(client, { runId: 'run-1' });
    expect(ports.promptSubmission.send).toHaveBeenCalledWith(client, prompt);
  });

  it('delegates approval and coordination flows through public ports', async () => {
    const { gateway, ports } = gatewayWithPorts();

    await gateway.handleResolveApproval(client as never, { approvalId: 'approval-1', approved: true });
    gateway.handleResolveNegotiation(client as never, { sessionId: 'negotiation-1', approved: true });
    gateway.handleResolveCoordination(client as never, {
      coordinationId: 'coordination-1',
      approved: false,
      resolution: { action: 'reject_and_cancel' },
    } as never);
    gateway.handleSubmitCoordinationResponse(client as never, {
      sessionId: 'coordination-1',
      responderId: 'user-1',
      response: { note: 'use safer option' },
    });

    expect(ports.workspaceApprovals.resolve).toHaveBeenCalledWith(client, {
      approvalId: 'approval-1',
      approved: true,
    });
    expect(ports.negotiationResolution.resolveNegotiation).toHaveBeenCalledWith(client, {
      sessionId: 'negotiation-1',
      approved: true,
    });
    expect(ports.coordinationResolution.resolveCoordination).toHaveBeenCalledWith(client, {
      coordinationId: 'coordination-1',
      approved: false,
      resolution: { action: 'reject_and_cancel' },
    });
    expect(ports.coordinationResponse.submitResponse).toHaveBeenCalledWith(client, {
      sessionId: 'coordination-1',
      responderId: 'user-1',
      response: { note: 'use safer option' },
    });
  });

  it('delegates support capabilities through public ports', async () => {
    const { gateway, ports } = gatewayWithPorts();

    gateway.handleRoutingRecommendationDecision(client as never, {
      runId: 'run-1',
      recommendationId: 'recommendation-1',
      accepted: true,
    } as never);
    await gateway.handleSearchSession(client as never, { queryId: 'query-1', query: 'handoff' });
    await gateway.handleParseWorkflowModification(client as never, { content: 'change the plan' } as never);

    expect(ports.routingRecommendations.settle).toHaveBeenCalledWith(client, {
      runId: 'run-1',
      recommendationId: 'recommendation-1',
      accepted: true,
    });
    expect(ports.sessionSearch.publishResults).toHaveBeenCalledWith(client, { queryId: 'query-1', query: 'handoff' });
    expect(ports.workflowModifications.proposeForClient).toHaveBeenCalledWith(client, {
      content: 'change the plan',
    });
  });
});
