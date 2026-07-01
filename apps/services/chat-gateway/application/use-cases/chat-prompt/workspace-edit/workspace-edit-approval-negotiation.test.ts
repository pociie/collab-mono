import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  AgentWorkflowRouteContract,
} from '@collab/feature-conversation/read-model';
import type {
  ConsensusReport,
} from '../../../../domain/prompt-run/index.js';
import type {
  DynamicWorkflowConsensusMergeDecision,
  RunNegotiationSessionInput,
} from '@collab/feature-agent-runtime/inbound';
import type {
  CoordinationNegotiationSessionRecord,
} from '../../../../domain/coordination/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  openWorkspaceEditApprovalNegotiation,
} from './workspace-edit-approval-negotiation.js';
import {
  PromptRouteControl,
} from '../prompt-route/index.js';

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
  label: 'Workspace writer',
  purpose: 'write files',
  instruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

const companionRun: SubAgentRun = {
  id: 'sub-2',
  orchestratorRunId: 'orch-1',
  label: 'Reviewer',
  purpose: 'review plan',
  instruction: 'Review',
  status: 'completed',
  contextRefs: [],
  createdAt: 1,
  output: {
    kind: 'text',
    summary: 'Looks safe',
    content: 'approved',
  },
};

const gate: DynamicWorkflowConsensusMergeDecision = {
  action: 'proceed_with_approval',
  summary: 'Workspace edit requires approval',
  requiresApproval: true,
  shouldStop: false,
  shouldRequestContext: false,
};

const stopConsensus: ConsensusReport = {
  agreementScore: 0.2,
  quorumStatus: 'not_met',
  dissentCount: 1,
  unresolvedRisks: ['unsafe edit'],
  decision: 'stop',
  recommendations: ['stop'],
};

function routeContract(): AgentWorkflowRouteContract {
  return {
    id: 'route-1',
    requestRefId: 'req-1',
    routeKind: 'workspace_edit_plan',
    topology: 'direct',
    selectedAgents: [],
    modelSelection: { tier: 'default' },
    contextPlan: {
      requiredKinds: [],
      optionalKinds: [],
      missingKinds: [],
    },
    toolPolicy: {
      workspaceEdit: 'approval_required',
      webSearch: 'disabled',
      localTools: 'guided',
    },
    approvalPolicy: {
      required: true,
      approvalKind: 'workspace_edit',
    },
    controlPlane: {
      artifactExpectations: [{
        id: 'plan',
        kind: 'patch',
        title: 'Workspace edit plan',
        count: 1,
        required: true,
      }],
      surfaces: [{
        id: 'workspace-permission',
        kind: 'permission_gate',
        title: '워크스페이스 파일 작성 권한',
        summary: '파일 수정을 진행하려면 권한이 필요합니다.',
        blocking: true,
        requiredDecision: 'user',
        recommendedAction: 'promote_to_approval',
        coordinationKind: 'permission_gate',
        actions: [],
        permission: 'workspace.edit',
        approvalKind: 'workspace_edit',
      }],
    },
    trace: {
      classifier: 'deterministic',
      confidence: 0.8,
      reasoning: 'test route contract',
      evidenceIds: [],
      policyRuleIds: [],
    },
  };
}

function negotiatedSession(input: RunNegotiationSessionInput): CoordinationNegotiationSessionRecord {
  return {
    id: input.id,
    requestRefId: input.requestRefId,
    orchestratorRunId: input.orchestratorRunId,
    subAgentRunIds: input.subAgentRuns.map(run => run.id),
    kind: input.trigger.kind,
    status: 'open',
    title: input.trigger.title,
    summary: input.trigger.summary,
    decisionOwner: 'user',
    participants: [],
    rounds: [],
    responses: [],
    recommendedAction: 'promote_to_approval',
    consensus: input.consensus,
    createdAt: 1,
    updatedAt: 1,
  };
}

function dependencies() {
  return {
    runNegotiationSession: { conduct: vi.fn(negotiatedSession) },
    negotiations: { open: vi.fn(session => session) },
    runs: { emitRunTrace: vi.fn() },
    clientPublisher: {
      negotiationSessionStarted: vi.fn(),
      coordinationRequested: vi.fn(),
    },
    client: { emit: vi.fn() },
  };
}

describe('openWorkspaceEditApprovalNegotiation', () => {
  it('opens a permission negotiation with route permission surface and artifact expectations', () => {
    const deps = dependencies();
    const route = routeContract();

    const session = openWorkspaceEditApprovalNegotiation({
      ...deps,
      requestRef,
      orchestratorRun,
      primaryRun,
      companionRuns: [companionRun],
      routeControl: PromptRouteControl.fromRouteContract(route),
      gate,
      consensusTraceId: 'trace-1',
      requiresWorkspaceApproval: true,
      requiredRuntimeApprovals: ['mcp.filesystem'],
    });

    expect(deps.runNegotiationSession.conduct).toHaveBeenCalledWith(expect.objectContaining({
      requestRefId: 'req-1',
      orchestratorRunId: 'orch-1',
      primarySubAgentRunId: 'sub-1',
      subAgentRuns: [
        expect.objectContaining({ id: 'sub-1' }),
        expect.objectContaining({ id: 'sub-2' }),
      ],
      trigger: expect.objectContaining({
        kind: 'permission_gate',
        title: '워크스페이스 파일 작성 권한 조정',
        requestedPermissions: ['workspace.edit', 'mcp.filesystem'],
      }),
      traceEventIds: ['trace-1'],
    }));
    expect(session.controlSurface).toMatchObject({
      id: 'workspace-permission',
      kind: 'permission_gate',
    });
    expect(session.artifactExpectations).toEqual(route.controlPlane.artifactExpectations);
    expect(deps.negotiations.open).toHaveBeenCalledWith(session);
    expect(deps.clientPublisher.coordinationRequested).toHaveBeenCalled();
  });

  it('opens a context request negotiation when the consensus gate requires more context', () => {
    const deps = dependencies();

    openWorkspaceEditApprovalNegotiation({
      ...deps,
      requestRef,
      orchestratorRun,
      primaryRun,
      companionRuns: [],
      routeControl: PromptRouteControl.fromRouteContract(routeContract()),
      gate: {
        ...gate,
        action: 'request_context',
        shouldRequestContext: true,
      },
      requiresWorkspaceApproval: false,
    });

    expect(deps.runNegotiationSession.conduct).toHaveBeenCalledWith(expect.objectContaining({
      trigger: expect.objectContaining({
        kind: 'context_request',
        requestedPermissions: [],
      }),
    }));
  });

  it('opens an agent disagreement negotiation when consensus decided to stop', () => {
    const deps = dependencies();

    openWorkspaceEditApprovalNegotiation({
      ...deps,
      requestRef,
      orchestratorRun,
      primaryRun,
      companionRuns: [],
      routeControl: PromptRouteControl.fromRouteContract(routeContract()),
      gate,
      consensus: stopConsensus,
      requiresWorkspaceApproval: false,
    });

    expect(deps.runNegotiationSession.conduct).toHaveBeenCalledWith(expect.objectContaining({
      trigger: expect.objectContaining({
        kind: 'agent_disagreement',
        risks: ['unsafe edit'],
      }),
      consensus: stopConsensus,
    }));
  });
});
