import { describe, expect, it, vi } from 'vitest';
import type { CoordinationNegotiationSessionRecord } from '../../../../domain/coordination/index.js';
import type { RunTraceEventDraft } from '../../../../domain/prompt-run/index.js';
import { NegotiationRegistryService } from '../registry/negotiation-registry.service.js';
import { CoordinationWorkflowService } from './coordination-workflow.service.js';

type Client = {
  readonly id: string;
  events: Array<{ event: string; payload: unknown }>;
  emit(event: string, payload: unknown): void;
};

function client(): Client {
  return {
    id: 'socket-1',
    events: [],
    emit(event, payload) {
      this.events.push({ event, payload });
    },
  };
}

function session(
  overrides: Partial<CoordinationNegotiationSessionRecord> = {},
): CoordinationNegotiationSessionRecord {
  return {
    id: 'coordination-1',
    requestRefId: 'req-1',
    orchestratorRunId: 'orch-1',
    subAgentRunIds: ['sub-1'],
    kind: 'context_request',
    status: 'open',
    title: '추가 컨텍스트 필요',
    summary: '작업을 계속하려면 계획 문서가 필요합니다.',
    decisionOwner: 'user',
    participants: [
      { runId: 'orch-1', label: 'Orchestrator', role: 'orchestrator' },
      { runId: 'sub-1', label: 'Planner', role: 'sub_agent' },
    ],
    rounds: [
      {
        id: 'round-1',
        index: 0,
        status: 'ready',
        summary: '1개 agent 의견을 수집했습니다.',
        createdAt: 1000,
        proposals: [
          {
            id: 'proposal-1',
            participantRunId: 'sub-1',
            participantLabel: 'Planner',
            stance: 'approve',
            confidence: 0.76,
            rationale: '관련 계획 문서를 먼저 확인해야 합니다.',
            requestedPermissions: [],
            risks: [],
            traceEventIds: [],
            createdAt: 1000,
          },
        ],
      },
    ],
    responses: [],
    recommendedAction: 'request_context',
    consensus: {
      agreementScore: 0.7,
      quorumStatus: 'met',
      dissentCount: 0,
      unresolvedRisks: [],
      decision: 'request_context',
      recommendations: ['resources/plan 을 context evidence로 추가하세요.'],
    },
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides,
  };
}

function workflow(input?: { readonly resolutionResult?: unknown }) {
  const clock = {
    now: vi.fn(() => 234567),
  };
  const negotiations = new NegotiationRegistryService();
  const negotiationResolution = {
    apply: vi.fn(() => input?.resolutionResult ?? {}),
  };
  const runs = {
    getSubAgentRun: vi.fn(),
    getOrchestratorRun: vi.fn(),
    markCancelled: vi.fn(),
    updateSubAgentRun: vi.fn(),
    updateOrchestratorRun: vi.fn(),
    emitRunTrace: vi.fn((_client: Client, event: RunTraceEventDraft) => ({
      ...event,
      id: 'trace-1',
      ts: 1234,
    })),
  };
  const runStatus = {
    snapshot: vi.fn(() => ({ now: '2026-07-01T00:00:00.000Z' })),
  };
  const clientPublisher = {
    negotiationSessionUpdated: vi.fn(
      (client: Client, session: CoordinationNegotiationSessionRecord) => {
        client.emit('negotiation_session_updated', { session });
      },
    ),
    coordinationUpdated: vi.fn((client: Client, coordination: unknown) => {
      client.emit('coordination_updated', { coordination });
    }),
    coordinationResolved: vi.fn((client: Client, coordination: unknown) => {
      client.emit('coordination_resolved', { coordination });
    }),
    runStatusSnapshot: vi.fn((client: Client, snapshot: unknown) => {
      client.emit('run_status_snapshot', { snapshot });
    }),
  };
  const chatPrompts = {
    taskRefByRequestId: vi.fn(() => ({ id: 'task-1', status: 'running' })),
    resumeWithContextEvidence: vi.fn(async () => true),
  };

  return {
    negotiations,
    negotiationResolution,
    runs,
    runStatus,
    clientPublisher,
    chatPrompts,
    service: new CoordinationWorkflowService(
      negotiations,
      negotiationResolution as never,
      runs as never,
      runStatus as never,
      chatPrompts as never,
      clientPublisher as never,
      clock,
    ),
    clock,
  };
}

describe('CoordinationWorkflowService', () => {
  it('resolves coordination sessions and resumes with context evidence when requested', () => {
    const continuationCommand = {
      kind: 'resume_with_context_evidence',
      status: 'ready',
      requestRefId: 'req-1',
      orchestratorRunId: 'orch-1',
      subAgentRunId: 'sub-1',
      coordinationId: 'coordination-1',
    };
    const setup = workflow({ resolutionResult: { continuationCommand } });
    const c = client();
    setup.negotiations.open(session());

    setup.service.resolve(c, {
      sessionId: 'coordination-1',
      approved: true,
      rejected: false,
      action: 'request_context',
    });

    expect(setup.clock.now).toHaveBeenCalledOnce();
    expect(setup.negotiationResolution.apply).toHaveBeenCalledWith(
      c,
      expect.objectContaining({
        approved: true,
        taskRef: { id: 'task-1', status: 'running' },
        session: expect.objectContaining({ id: 'coordination-1', status: 'resolved' }),
      }),
      expect.any(Object),
    );
    expect(c.events).toContainEqual(
      expect.objectContaining({
        event: 'negotiation_session_updated',
        payload: { session: expect.objectContaining({ id: 'coordination-1', status: 'resolved' }) },
      }),
    );
    expect(c.events).toContainEqual(
      expect.objectContaining({
        event: 'coordination_resolved',
        payload: {
          coordination: expect.objectContaining({ id: 'coordination-1', status: 'resolved' }),
        },
      }),
    );
    expect(c.events).toContainEqual({
      event: 'run_status_snapshot',
      payload: { snapshot: { now: '2026-07-01T00:00:00.000Z' } },
    });
    expect(setup.chatPrompts.resumeWithContextEvidence).toHaveBeenCalledWith(
      c,
      continuationCommand,
    );
  });

  it('resolves transport negotiation input through the application workflow', () => {
    const setup = workflow();
    const c = client();
    setup.negotiations.open(session());

    setup.service.resolveNegotiation(c, {
      sessionId: 'coordination-1',
      approved: false,
    });

    expect(setup.negotiationResolution.apply).toHaveBeenCalledWith(
      c,
      expect.objectContaining({
        approved: false,
        session: expect.objectContaining({
          id: 'coordination-1',
          status: 'rejected',
        }),
      }),
      expect.any(Object),
    );
    expect(c.events).toContainEqual(
      expect.objectContaining({
        event: 'coordination_resolved',
      }),
    );
  });

  it('ignores transport coordination resolution input without a session id', () => {
    const setup = workflow();
    const c = client();

    setup.service.resolveCoordination(c, {
      approved: true,
      resolution: { action: 'request_context' },
    });

    expect(setup.negotiationResolution.apply).not.toHaveBeenCalled();
    expect(c.events).toEqual([]);
  });

  it('records coordination responses as context evidence candidates', () => {
    const setup = workflow();
    const c = client();
    setup.negotiations.open(session());

    setup.service.submitResponse(c, {
      sessionId: 'coordination-1',
      responderId: 'user-1',
      response: { direction: 'resources/plan 을 기준으로 진행해줘.' },
    });

    expect(setup.clock.now).toHaveBeenCalledOnce();
    expect(setup.runs.emitRunTrace).toHaveBeenCalledWith(
      c,
      expect.objectContaining({
        runId: 'sub-1',
        runKind: 'sub_agent',
        type: 'context_resolved',
        status: 'running',
        detail: expect.objectContaining({
          kind: 'coordination_response',
          responderId: 'user-1',
        }),
      }),
    );
    expect(c.events).toContainEqual(
      expect.objectContaining({
        event: 'coordination_updated',
        payload: {
          coordination: expect.objectContaining({
            id: 'coordination-1',
            responses: [expect.objectContaining({ responderId: 'user-1' })],
          }),
        },
      }),
    );
    expect(c.events).toContainEqual(
      expect.objectContaining({
        event: 'negotiation_session_updated',
        payload: {
          session: expect.objectContaining({
            id: 'coordination-1',
            responses: [expect.objectContaining({ responderId: 'user-1' })],
          }),
        },
      }),
    );
  });
});
