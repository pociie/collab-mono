import { describe, expect, it } from 'vitest';
import type { NegotiationCoordinationSession } from '../index.js';
import { coordinationFromNegotiation } from '../index.js';

function session(overrides: Partial<NegotiationCoordinationSession> = {}): NegotiationCoordinationSession {
  return {
    id: 'coord-1',
    requestRefId: 'req-1',
    orchestratorRunId: 'orch-1',
    subAgentRunIds: ['sub-1'],
    kind: 'permission_gate',
    status: 'open',
    title: 'Workspace permission gate',
    summary: 'Docs Agent requests workspace.edit.',
    decisionOwner: 'user',
    rounds: [{
      proposals: [{
        id: 'proposal-1',
        participantRunId: 'sub-1',
        participantLabel: 'Docs Agent',
        stance: 'request_context',
        confidence: 0.76,
        rationale: 'Need the operator audience before writing.',
        requestedPermissions: ['workspace.edit'],
        suggestedChanges: { audience: 'operator' },
        risks: ['Wrong audience'],
        traceEventIds: ['trace-1'],
        createdAt: 110,
      }],
    }],
    responses: [{
      id: 'response-1',
      responderId: 'user-1',
      response: { audience: 'operator' },
      createdAt: 120,
    }],
    recommendedAction: 'request_context',
    createdAt: 100,
    updatedAt: 120,
    ...overrides,
  };
}

describe('coordination request projection', () => {
  it('projects internal negotiation sessions into the public coordination contract', () => {
    const coordination = coordinationFromNegotiation(session());

    expect(coordination).toMatchObject({
      id: 'coord-1',
      requestRefId: 'req-1',
      orchestratorRunId: 'orch-1',
      subAgentRunIds: ['sub-1'],
      kind: 'permission_gate',
      status: 'open',
      requiredDecision: 'user',
      recommendedAction: 'request_context',
      adjustmentRequestId: 'coord-1-adjustment',
      responses: [{
        id: 'response-1',
        responderId: 'user-1',
        response: { audience: 'operator' },
      }],
    });
    expect(coordination.proposals).toEqual([{
      id: 'proposal-1',
      agentRunId: 'sub-1',
      agentLabel: 'Docs Agent',
      stance: 'request_context',
      confidence: 0.76,
      rationale: 'Need the operator audience before writing.',
      requestedPermissions: ['workspace.edit'],
      suggestedChanges: { audience: 'operator' },
      risks: ['Wrong audience'],
      traceEventIds: ['trace-1'],
      createdAt: 110,
    }]);
    expect(coordination.adjustment).toMatchObject({
      schemaVersion: 1,
      category: 'Workflow',
      type: 'permission_gate',
      interaction: { kind: 'single_select' },
    });
  });

  it('preserves route control surfaces for specialized coordination UI templates', () => {
    const coordination = coordinationFromNegotiation(session({
      kind: 'scope_adjustment',
      recommendedAction: 'apply_scope_change',
      controlSurface: {
        id: 'surface-design',
        kind: 'design_alternative_gallery',
        title: '디자인 시안 선택',
        summary: '이미지 시안 3개 중 방향을 선택합니다.',
        blocking: true,
        requiredDecision: 'user',
        recommendedAction: 'apply_scope_change',
        coordinationKind: 'scope_adjustment',
        actions: [],
        artifactExpectationIds: ['artifact-design-images'],
        alternativeCount: 3,
        presentation: 'image_gallery',
        selectionMode: 'compare',
      },
      artifactExpectations: [{
        id: 'artifact-design-images',
        kind: 'image',
        title: '프론트엔드 디자인 시안 이미지',
        count: 3,
        required: true,
      }],
    }));

    expect(coordination.controlSurface).toMatchObject({
      kind: 'design_alternative_gallery',
      alternativeCount: 3,
    });
    expect(coordination.artifactExpectations).toEqual([
      expect.objectContaining({ kind: 'image', count: 3 }),
    ]);
    expect(coordination.adjustment).toMatchObject({
      category: 'Design',
      interaction: { kind: 'visual_select' },
    });
  });

  it('maps policy-owned sessions to orchestrator decision for public UI handling', () => {
    expect(coordinationFromNegotiation(session({ decisionOwner: 'policy' })).requiredDecision).toBe('orchestrator');
  });
});
