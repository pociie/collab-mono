import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  CoordinationNegotiationSessionRecord,
} from '../../../../domain/coordination/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditApprovalNegotiationOpening,
} from './workspace-edit-approval-negotiation-opening.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Edit files',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

const primaryRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Workspace edit',
  purpose: 'plan edit',
  instruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

const companionRun: SubAgentRun = {
  id: 'sub-2',
  orchestratorRunId: 'orch-1',
  label: 'Reviewer',
  purpose: 'review',
  instruction: 'Review files',
  status: 'completed',
  contextRefs: [],
  createdAt: 1,
};

const session: CoordinationNegotiationSessionRecord = {
  id: 'nego-1',
  requestRefId: 'req-1',
  orchestratorRunId: 'orch-1',
  subAgentRunIds: ['sub-1', 'sub-2'],
  kind: 'permission_gate',
  status: 'open',
  title: '워크스페이스 파일 작성 권한 조정',
  summary: '승인이 필요합니다.',
  decisionOwner: 'user',
  participants: [],
  rounds: [],
  responses: [],
  recommendedAction: 'promote_to_approval',
  createdAt: 1,
  updatedAt: 1,
};

describe('WorkspaceEditApprovalNegotiationOpening', () => {
  it('opens workspace edit approval negotiation through the shared opener', () => {
    const client = { emit: vi.fn() };
    const runNegotiationSession = { conduct: vi.fn() };
    const negotiations = { open: vi.fn() };
    const runs = { emitRunTrace: vi.fn() };
    const clientPublisher = {
      negotiationSessionStarted: vi.fn(),
      coordinationRequested: vi.fn(),
    };
    const openApprovalNegotiation = vi.fn(() => session);
    const routeControl = { permissionGate: vi.fn(), artifactExpectations: vi.fn() };
    const gate = {
      action: 'proceed_with_approval' as const,
      summary: '승인이 필요합니다.',
      requiresApproval: true,
      shouldStop: false,
      shouldRequestContext: false,
    };
    const consensus = {
      decision: 'proceed_with_approval' as const,
      agreementScore: 1,
      quorumStatus: 'met' as const,
      dissentCount: 0,
      unresolvedRisks: [],
      recommendations: [],
    };

    const result = WorkspaceEditApprovalNegotiationOpening.from({
      client,
      runNegotiationSession: runNegotiationSession as never,
      negotiations,
      runs,
      clientPublisher,
      openApprovalNegotiation,
    }).open({
      requestRef,
      orchestratorRun,
      primaryRun,
      companionRuns: [companionRun],
      routeControl: routeControl as never,
      gate,
      consensus,
      consensusTraceId: 'trace-1',
      requiresWorkspaceApproval: true,
      requiredRuntimeApprovals: ['mcp.filesystem'],
    });

    expect(result).toBe(session);
    expect(openApprovalNegotiation).toHaveBeenCalledWith({
      runNegotiationSession,
      negotiations,
      runs,
      clientPublisher,
      client,
      requestRef,
      orchestratorRun,
      primaryRun,
      companionRuns: [companionRun],
      routeControl,
      gate,
      consensus,
      consensusTraceId: 'trace-1',
      requiresWorkspaceApproval: true,
      requiredRuntimeApprovals: ['mcp.filesystem'],
    });
  });
});
