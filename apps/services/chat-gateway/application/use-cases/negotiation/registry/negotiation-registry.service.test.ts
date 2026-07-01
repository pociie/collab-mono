import { describe, expect, it } from 'vitest';
import type { CoordinationNegotiationSessionRecord } from '../../../../domain/coordination/index.js';
import { NegotiationRegistryService } from './negotiation-registry.service.js';

function session(overrides: Partial<CoordinationNegotiationSessionRecord> = {}): CoordinationNegotiationSessionRecord {
  return {
    id: 'nego-1',
    requestRefId: 'req-1',
    orchestratorRunId: 'orch-1',
    subAgentRunIds: ['sub-1'],
    kind: 'permission_gate',
    status: 'open',
    title: '권한 조정',
    summary: '파일 쓰기 권한이 필요합니다.',
    decisionOwner: 'user',
    participants: [
      { runId: 'orch-1', label: 'Orchestrator', role: 'orchestrator' },
      { runId: 'sub-1', label: 'Workspace Editor', role: 'sub_agent' },
    ],
    rounds: [{
      id: 'round-1',
      index: 0,
      status: 'ready',
      summary: '1개 agent 의견을 수집했습니다.',
      createdAt: 1000,
      proposals: [{
        id: 'proposal-1',
        participantRunId: 'sub-1',
        participantLabel: 'Workspace Editor',
        stance: 'approve',
        confidence: 0.82,
        rationale: '문서 파일 작성을 준비했습니다.',
        requestedPermissions: ['workspace.edit'],
        risks: [],
        traceEventIds: ['trace-1'],
        createdAt: 1000,
      }],
    }],
    responses: [],
    recommendedAction: 'promote_to_approval',
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides,
  };
}

describe('NegotiationRegistryService', () => {
  it('keeps open sessions in the active snapshot projection', () => {
    const registry = new NegotiationRegistryService();
    registry.open(session({ id: 'older', updatedAt: 1000 }));
    registry.open(session({ id: 'newer', updatedAt: 2000 }));

    expect(registry.activeSessions().map(item => item.id)).toEqual(['newer', 'older']);
    expect(registry.recentResolvedSessions()).toEqual([]);
  });

  it('resolves sessions and closes collecting rounds for recent projection', () => {
    const registry = new NegotiationRegistryService();
    registry.open(session({
      id: 'nego-resolve',
      rounds: [{
        id: 'round-collecting',
        index: 0,
        status: 'collecting',
        summary: '수집 중',
        proposals: [],
        createdAt: 1000,
      }],
    }));

    const resolved = registry.resolve({
      sessionId: 'nego-resolve',
      action: 'request_context',
      resolvedAt: 3000,
    });

    expect(resolved).toMatchObject({
      outcome: 'resolved',
      session: {
        status: 'resolved',
        recommendedAction: 'request_context',
        resolvedAt: 3000,
      },
    });
    expect(registry.activeSessions()).toEqual([]);
    expect(registry.recentResolvedSessions()[0]).toMatchObject({
      id: 'nego-resolve',
      rounds: [{ status: 'closed', closedAt: 3000 }],
    });
  });

  it('marks rejected user decisions without mutating missing sessions', () => {
    const registry = new NegotiationRegistryService();
    registry.open(session({ id: 'nego-reject' }));
    registry.open(session({ id: 'nego-closed', status: 'resolved' }));

    expect(registry.resolve({
      sessionId: 'missing',
      rejected: true,
      resolvedAt: 4000,
    })).toEqual({ outcome: 'missing' });
    expect(registry.resolve({
      sessionId: 'nego-closed',
      rejected: true,
      resolvedAt: 4500,
    })).toEqual({ outcome: 'missing' });

    expect(registry.resolve({
      sessionId: 'nego-reject',
      rejected: true,
      resolvedAt: 5000,
    })).toMatchObject({
      outcome: 'resolved',
      session: {
        status: 'rejected',
        resolvedAt: 5000,
      },
    });
  });

  it('stores coordination responses on open sessions', () => {
    const registry = new NegotiationRegistryService();
    registry.open(session({ id: 'nego-response' }));
    registry.open(session({ id: 'nego-closed-response', status: 'resolved' }));

    expect(registry.submitResponse({
      sessionId: 'nego-closed-response',
      responderId: 'user-1',
      response: { note: '이미 종료되었습니다.' },
      submittedAt: 5500,
    })).toEqual({ outcome: 'missing' });

    expect(registry.submitResponse({
      sessionId: 'nego-response',
      responderId: 'user-1',
      response: { note: 'docs만 작성해 주세요.' },
      submittedAt: 6000,
    })).toMatchObject({
      outcome: 'submitted',
      session: {
        responses: [{
          id: 'nego-response-response-0',
          responderId: 'user-1',
          response: { note: 'docs만 작성해 주세요.' },
          createdAt: 6000,
        }],
        updatedAt: 6000,
      },
    });
  });

  it('promotes selected adjustment options into the recommended resolution action', () => {
    const registry = new NegotiationRegistryService();
    registry.open(session({
      id: 'nego-option',
      recommendedAction: 'promote_to_approval',
    }));

    expect(registry.submitResponse({
      sessionId: 'nego-option',
      responderId: 'user-1',
      response: {
        kind: 'option_selected',
        optionId: 'apply_scope_change',
        adjustmentRequestId: 'nego-option-adjustment',
      },
      submittedAt: 7000,
    })).toMatchObject({
      outcome: 'submitted',
      session: {
        recommendedAction: 'apply_scope_change',
        responses: [{
          response: {
            kind: 'option_selected',
            optionId: 'apply_scope_change',
            adjustmentRequestId: 'nego-option-adjustment',
          },
        }],
      },
    });
  });

  it('keeps the current recommendation when a response option is not a resolution action', () => {
    const registry = new NegotiationRegistryService();
    registry.open(session({
      id: 'nego-form',
      recommendedAction: 'request_context',
    }));

    expect(registry.submitResponse({
      sessionId: 'nego-form',
      responderId: 'user-1',
      response: {
        kind: 'form_submitted',
        answers: { context: 'README와 docs만 대상으로 진행해 주세요.' },
      },
      submittedAt: 8000,
    })).toMatchObject({
      outcome: 'submitted',
      session: {
        recommendedAction: 'request_context',
      },
    });
  });
});
