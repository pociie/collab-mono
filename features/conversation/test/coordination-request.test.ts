import { describe, expect, it } from 'vitest';
import {
  Coordination,
  coordinationOpened,
  coordinationProposalAdded,
  coordinationResolved,
  coordinationResponseSubmitted,
  type CoordinationRequest,
} from '../domain/execution/coordination-request.js';

function request(overrides: Partial<CoordinationRequest> = {}): CoordinationRequest {
  return {
    id: 'coord-1',
    orchestratorRunId: 'orch-1',
    subAgentRunIds: ['sub-1'],
    requestRefId: 'req-1',
    kind: 'permission_gate',
    status: 'open',
    title: 'Workspace edit requires coordination',
    summary: 'Subagent wants to write docs/example.md.',
    requiredDecision: 'user',
    proposals: [],
    responses: [],
    recommendedAction: 'promote_to_approval',
    createdAt: 100,
    updatedAt: 100,
    ...overrides,
  };
}

describe('coordination request domain', () => {
  it('collects proposals and responses through Coordination', () => {
    const coordination = Coordination.open(request())
      .addProposal({
        id: 'proposal-1',
        agentRunId: 'sub-1',
        agentLabel: 'Docs Agent',
        stance: 'approve',
        confidence: 0.86,
        rationale: 'The requested docs change is scoped.',
        requestedPermissions: ['workspace.edit'],
        createdAt: 130,
      })
      .submitResponse({
        id: 'response-1',
        responderId: 'user-1',
        response: { choice: 'approve' },
        createdAt: 140,
      });

    const snapshot = coordination.toSnapshot();

    expect(coordination.isOpen()).toBe(true);
    expect(coordination.settlementState().toSnapshot()).toEqual({
      coordinationId: 'coord-1',
      status: 'open',
      recommendedAction: 'promote_to_approval',
      proposalCount: 1,
      responseCount: 1,
      resolvedAt: undefined,
    });
    expect(snapshot.proposals).toHaveLength(1);
    expect(snapshot.responses).toHaveLength(1);
    expect(snapshot.updatedAt).toBe(140);
  });

  it('keeps Coordination snapshots isolated from external array mutation', () => {
    const source = request({
      subAgentRunIds: ['sub-1'],
      proposals: [{
        id: 'proposal-1',
        agentRunId: 'sub-1',
        agentLabel: 'Docs Agent',
        stance: 'approve',
        confidence: 0.8,
        rationale: 'Scoped.',
        requestedPermissions: ['workspace.edit'],
        createdAt: 110,
      }],
    });
    const coordination = Coordination.fromSnapshot(source);

    (source.subAgentRunIds as string[]).push('sub-mutated');
    (source.proposals[0].requestedPermissions as string[]).push('workspace.delete');

    const snapshot = coordination.toSnapshot();

    expect(snapshot.subAgentRunIds).toEqual(['sub-1']);
    expect(snapshot.proposals[0].requestedPermissions).toEqual(['workspace.edit']);
  });

  it('does not change closed Coordination through object methods', () => {
    const closed = Coordination.fromSnapshot(request({ status: 'resolved' }));

    const unchanged = closed
      .addProposal({
        id: 'proposal-1',
        agentRunId: 'sub-1',
        agentLabel: 'Docs Agent',
        stance: 'approve',
        confidence: 0.8,
        rationale: 'Closed.',
        createdAt: 110,
      })
      .submitResponse({
        id: 'response-1',
        responderId: 'user-1',
        response: { choice: 'approve' },
        createdAt: 120,
      })
      .resolve({
        coordinationId: 'coord-1',
        action: 'request_context',
        selectedProposalIds: [],
        resolvedBy: { kind: 'user', id: 'user-1' },
      }, 130);

    expect(unchanged.toSnapshot()).toEqual(request({ status: 'resolved' }));
  });

  it('resolves and rejects through Coordination state methods', () => {
    const resolved = Coordination.fromSnapshot(request())
      .resolve({
        coordinationId: 'coord-1',
        action: 'apply_scope_change',
        selectedProposalIds: ['proposal-1'],
        resolvedBy: { kind: 'orchestrator', id: 'orch-1' },
      }, 150);
    const rejected = Coordination.fromSnapshot(request())
      .resolve({
        coordinationId: 'coord-1',
        action: 'reject_and_cancel',
        selectedProposalIds: [],
        resolvedBy: { kind: 'policy', id: 'policy-1' },
      }, 160);

    expect(resolved.isResolved()).toBe(true);
    expect(resolved.isRejected()).toBe(false);
    expect(resolved.settlementState().toSnapshot()).toEqual({
      coordinationId: 'coord-1',
      status: 'resolved',
      recommendedAction: 'apply_scope_change',
      proposalCount: 0,
      responseCount: 0,
      resolvedAt: 150,
    });
    expect(rejected.isRejected()).toBe(true);
    expect(rejected.settlementState().isRejected()).toBe(true);
    expect(rejected.toSnapshot().recommendedAction).toBe('reject_and_cancel');
  });

  it('opens a request with immutable proposal and response arrays', () => {
    const opened = coordinationOpened(request({
      status: 'resolved',
      proposals: [{
        id: 'proposal-1',
        agentRunId: 'sub-1',
        agentLabel: 'Docs Agent',
        stance: 'approve',
        confidence: 0.8,
        rationale: 'The requested file is scoped to docs.',
        createdAt: 110,
      }],
      responses: [{
        id: 'response-1',
        responderId: 'user-1',
        response: { choice: 'approve' },
        createdAt: 120,
      }],
    }));

    expect(opened.status).toBe('open');
    expect(opened.proposals).toHaveLength(1);
    expect(opened.responses).toHaveLength(1);
  });

  it('collects subagent proposals and user responses only while open', () => {
    const withProposal = coordinationProposalAdded(request(), {
      id: 'proposal-1',
      agentRunId: 'sub-1',
      agentLabel: 'Docs Agent',
      stance: 'request_context',
      confidence: 0.72,
      rationale: 'Need target audience before writing.',
      requestedPermissions: ['workspace.edit'],
      risks: ['Audience mismatch'],
      traceEventIds: ['trace-1'],
      createdAt: 130,
    });

    expect(withProposal.proposals).toHaveLength(1);
    expect(withProposal.updatedAt).toBe(130);

    const withResponse = coordinationResponseSubmitted(withProposal, {
      id: 'response-1',
      responderId: 'user-1',
      response: { audience: 'operator' },
      createdAt: 140,
    });

    expect(withResponse.responses).toEqual([
      { id: 'response-1', responderId: 'user-1', response: { audience: 'operator' }, createdAt: 140 },
    ]);

    const closed = request({ status: 'resolved' });
    expect(coordinationProposalAdded(closed, withProposal.proposals[0])).toBe(closed);
    expect(coordinationResponseSubmitted(closed, withResponse.responses[0])).toBe(closed);
  });

  it('resolves to the selected workflow action and records optional response', () => {
    const resolved = coordinationResolved(request(), {
      coordinationId: 'coord-1',
      action: 'request_context',
      selectedProposalIds: ['proposal-1'],
      response: { question: 'Which docs audience should be used?' },
      resolvedBy: { kind: 'user', id: 'user-1' },
    }, 150);

    expect(resolved.status).toBe('resolved');
    expect(resolved.recommendedAction).toBe('request_context');
    expect(resolved.resolvedAt).toBe(150);
    expect(resolved.responses).toContainEqual({
      id: 'coord-1-resolution-response',
      responderId: 'user-1',
      response: { question: 'Which docs audience should be used?' },
      createdAt: 150,
    });
  });

  it('marks reject_and_cancel as rejected', () => {
    const rejected = coordinationResolved(request(), {
      coordinationId: 'coord-1',
      action: 'reject_and_cancel',
      selectedProposalIds: [],
      resolvedBy: { kind: 'user', id: 'user-1' },
    }, 160);

    expect(rejected.status).toBe('rejected');
    expect(rejected.recommendedAction).toBe('reject_and_cancel');
  });
});
