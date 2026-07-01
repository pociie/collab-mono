import { describe, expect, it } from 'vitest';
import type {
  ConsensusReport,
} from '@collab/feature-agent-runtime/read-model';
import {
  WorkspaceEditApprovalNegotiation,
} from './workspace-edit-approval-negotiation.js';

const stopConsensus: ConsensusReport = {
  agreementScore: 0.2,
  quorumStatus: 'not_met',
  dissentCount: 1,
  unresolvedRisks: ['unsafe edit'],
  decision: 'stop',
  recommendations: ['stop'],
};

describe('WorkspaceEditApprovalNegotiation', () => {
  it('represents a permission negotiation with required workspace and runtime permissions', () => {
    const negotiation = WorkspaceEditApprovalNegotiation.from({
      gate: {
        summary: 'Workspace edit requires approval',
      },
      requiresWorkspaceApproval: true,
      requiredRuntimeApprovals: ['mcp.filesystem'],
    });

    expect(negotiation.kind()).toBe('permission_gate');
    expect(negotiation.description()).toEqual({
      title: '워크스페이스 파일 작성 권한 조정',
    });
    expect(negotiation.requestedPermissions()).toEqual(['workspace.edit', 'mcp.filesystem']);
  });

  it('builds approval review negotiation from route authority and runtime approvals', () => {
    const negotiation = WorkspaceEditApprovalNegotiation.fromApprovalReview({
      gate: {
        summary: 'Workspace edit requires approval',
      },
      routeExecutionAuthority: {
        authority: 'approval_before_write',
        requiresWorkspaceApproval: true,
        requiresHumanDecision: true,
        expectedArtifacts: [],
        requiredCapabilities: [],
        missingContextKinds: [],
        coordinationSurfaceIds: [],
        reasons: ['write policy'],
      },
      requiredRuntimeApprovals: ['mcp.filesystem'],
    });

    expect(negotiation.kind()).toBe('permission_gate');
    expect(negotiation.requestedPermissions()).toEqual(['workspace.edit', 'mcp.filesystem']);
  });

  it('represents a context request before the permission gate when more context is required', () => {
    const negotiation = WorkspaceEditApprovalNegotiation.from({
      gate: {
        summary: 'Need more context',
        shouldRequestContext: true,
      },
      consensus: stopConsensus,
      requiresWorkspaceApproval: true,
    });

    expect(negotiation.kind()).toBe('context_request');
  });

  it('represents agent disagreement when consensus stops without a context request', () => {
    const negotiation = WorkspaceEditApprovalNegotiation.from({
      gate: {
        summary: 'Agents disagree',
      },
      consensus: stopConsensus,
      requiresWorkspaceApproval: false,
    });

    expect(negotiation.kind()).toBe('agent_disagreement');
    expect(negotiation.requestedPermissions()).toEqual([]);
  });
});
