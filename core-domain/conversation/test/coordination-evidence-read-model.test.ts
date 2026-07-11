import { describe, expect, it } from 'vitest';
import {
  projectConversationCoordinationEvidence,
  type CoordinationRequest,
} from '../read-model.js';

function coordination(
  input?: Partial<CoordinationRequest>,
): CoordinationRequest {
  return {
    id: 'coord-1',
    orchestratorRunId: 'orch-1',
    subAgentRunIds: ['sub-1'],
    requestRefId: 'request-1',
    taskRefId: 'task-1',
    kind: 'permission_gate',
    status: 'open',
    title: 'Workspace edit requires coordination',
    summary: 'A runtime participant requested workspace edit approval.',
    requiredDecision: 'user',
    proposals: [
      {
        id: 'proposal-1',
        agentRunId: 'sub-1',
        agentLabel: 'Implementer',
        stance: 'approve',
        confidence: 0.82,
        rationale: 'The change is scoped.',
        requestedPermissions: ['workspace.edit'],
        createdAt: 110,
      },
    ],
    responses: [],
    recommendedAction: 'promote_to_approval',
    artifactExpectations: [
      {
        id: 'artifact-1',
        kind: 'summary',
        title: 'Decision summary',
        count: 1,
        required: true,
      },
    ],
    adjustmentRequestId: 'adjustment-1',
    approvalRequestId: 'approval-1',
    createdAt: 100,
    updatedAt: 110,
    ...input,
  };
}

describe('projectConversationCoordinationEvidence', () => {
  it('projects open coordination into conversation-owned resume evidence refs', () => {
    expect(projectConversationCoordinationEvidence({
      coordination: coordination(),
    })).toEqual({
      coordinationId: 'coord-1',
      requestRefId: 'request-1',
      taskRefId: 'task-1',
      orchestratorRunId: 'orch-1',
      subAgentRunIds: ['sub-1'],
      kind: 'permission_gate',
      settlementStatus: 'open',
      requiredDecision: 'user',
      recommendedAction: 'promote_to_approval',
      proposalCount: 1,
      responseCount: 0,
      artifactExpectationCount: 1,
      hasAdjustment: false,
      adjustmentRequestId: 'adjustment-1',
      approvalRequestId: 'approval-1',
      resolvedAt: undefined,
      evidenceStatus: 'waiting_for_coordination',
      canResumeFromConversationEvidence: false,
      resumeEvidenceRefs: ['coord-1', 'request-1', 'task-1', 'adjustment-1', 'approval-1'],
      source: 'conversation_read_model',
    });
  });

  it('uses settlement state as the source of coordination closure evidence', () => {
    expect(projectConversationCoordinationEvidence({
      coordination: coordination({
        status: 'open',
        recommendedAction: 'promote_to_approval',
      }),
      settlement: {
        coordinationId: 'coord-1',
        status: 'resolved',
        recommendedAction: 'resume_without_approval',
        proposalCount: 1,
        responseCount: 1,
        resolvedAt: 150,
      },
    })).toMatchObject({
      settlementStatus: 'resolved',
      recommendedAction: 'resume_without_approval',
      proposalCount: 1,
      responseCount: 1,
      resolvedAt: 150,
      evidenceStatus: 'ready_for_resume',
      canResumeFromConversationEvidence: true,
    });
  });

  it('keeps projected refs isolated from source array mutation', () => {
    const source = coordination();
    const projected = projectConversationCoordinationEvidence({ coordination: source });

    (source.subAgentRunIds as string[]).push('sub-mutated');

    expect(projected.subAgentRunIds).toEqual(['sub-1']);
  });
});
