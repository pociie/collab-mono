import { describe, expect, it, vi } from 'vitest';
import { ChatPromptClientPublisherService } from './chat-prompt-client-publisher.service.js';

function client() {
  return {
    emit: vi.fn(),
  };
}

describe('ChatPromptClientPublisherService', () => {
  it('publishes reply stream events with stable task status payloads', () => {
    const publisher = new ChatPromptClientPublisherService();
    const c = client();
    const requestRef = { id: 'request-1' };
    const taskRef = { id: 'task-1', status: 'pending' };

    publisher.replyStarted(c, { requestRef, taskRef, startedAt: 1 } as never);
    publisher.streamEvent(
      c,
      { type: 'text_delta', text: 'hello' } as never,
      { requestRef, taskRef } as never,
    );
    publisher.streamEvent(
      c,
      { type: 'reasoning_summary_delta', text: 'thinking' } as never,
      { requestRef, taskRef } as never,
    );
    publisher.replyCompleted(c, { content: 'done', requestRef, taskRef, completedAt: 2 } as never);

    expect(c.emit).toHaveBeenNthCalledWith(1, 'chat_reply_started', {
      requestRef,
      taskRef: { ...taskRef, status: 'running' },
      startedAt: 1,
    });
    expect(c.emit).toHaveBeenNthCalledWith(2, 'chat_reply_delta', {
      delta: 'hello',
      requestRef,
      taskRef: { ...taskRef, status: 'running' },
    });
    expect(c.emit).toHaveBeenNthCalledWith(3, 'chat_reasoning_delta', {
      delta: 'thinking',
      source: 'model',
      format: 'summary_delta',
      requestRef,
      taskRef: { ...taskRef, status: 'running' },
    });
    expect(c.emit).toHaveBeenNthCalledWith(4, 'chat_reply', {
      content: 'done',
      requestRef,
      taskRef: { ...taskRef, status: 'completed' },
      completedAt: 2,
    });
  });

  it('publishes trace events through the generic diagnostic trace envelope', () => {
    const publisher = new ChatPromptClientPublisherService();
    const c = client();
    const requestRef = { id: 'request-1' };
    const taskRef = { id: 'task-1', status: 'pending' };
    const traceEvent = {
      type: 'route_workflow_expectation',
      routeKind: 'model_response',
      routeWorkflowExpectation: {
        routeKind: 'model_response',
      },
    };

    publisher.traceEvent(c, { event: traceEvent, requestRef, taskRef } as never);

    expect(c.emit).toHaveBeenCalledWith('chat_trace_event', {
      event: traceEvent,
      requestRef,
      taskRef: { ...taskRef, status: 'running' },
    });
    expect(c.emit.mock.calls[0]?.[1]).not.toHaveProperty('routeWorkflowExpectation');
    expect(c.emit.mock.calls[0]?.[1]).not.toHaveProperty('routeContract');
  });

  it('publishes approval and coordination lifecycle events with stable socket payloads', () => {
    const publisher = new ChatPromptClientPublisherService();
    const c = client();
    const approval = { id: 'approval-1', status: 'pending' };
    const session = { id: 'negotiation-1', status: 'open' };
    const coordination = { id: 'coordination-1', status: 'open' };

    publisher.approvalUpdated(c, approval as never);
    publisher.negotiationSessionUpdated(c, session as never);
    publisher.coordinationUpdated(c, coordination as never);
    publisher.coordinationResolved(c, { ...coordination, status: 'resolved' } as never);

    expect(c.emit).toHaveBeenNthCalledWith(1, 'approval_updated', { approval });
    expect(c.emit).toHaveBeenCalledWith('chat_component_updated', {
      component: expect.objectContaining({
        id: 'chat-approval-card:approval-1',
        kind: 'chat-approval-card',
      }),
    });
    expect(c.emit).toHaveBeenCalledWith('negotiation_session_updated', { session });
    expect(c.emit).toHaveBeenCalledWith('coordination_updated', { coordination });
    expect(c.emit).toHaveBeenCalledWith('chat_component_updated', {
      component: expect.objectContaining({
        id: 'chat-coordination-card:coordination-1',
        kind: 'chat-coordination-card',
      }),
    });
    expect(c.emit).toHaveBeenCalledWith('coordination_resolved', {
      coordination: { ...coordination, status: 'resolved' },
    });
  });

  it('publishes run status snapshots through the client publisher port', () => {
    const publisher = new ChatPromptClientPublisherService();
    const c = client();
    const snapshot = {
      now: '2026-07-01T00:00:00.000Z',
      activeOrchestratorRuns: [],
      activeSubAgentRuns: [],
      recentCompletedOrchestratorRuns: [],
      recentCompletedSubAgentRuns: [],
      recentFailedRuns: [],
      tracesByRunId: {},
      manifestsById: {},
      pendingApprovals: [],
      activeCoordinations: [],
      recentResolvedCoordinations: [],
      activeNegotiationSessions: [],
      recentResolvedNegotiationSessions: [],
    };

    publisher.runStatusSnapshot(c, snapshot);

    expect(c.emit).toHaveBeenCalledWith('run_status_snapshot', { snapshot });
    expect(c.emit).toHaveBeenCalledWith('chat_component_updated', {
      component: expect.objectContaining({
        id: 'chat-run-status-card:run-status',
        kind: 'chat-run-status-card',
      }),
    });
    expect(c.emit).toHaveBeenCalledWith('chat_component_updated', {
      component: expect.objectContaining({
        id: 'chat-trace-timeline:run-status',
        kind: 'chat-trace-timeline',
      }),
    });
  });
});
