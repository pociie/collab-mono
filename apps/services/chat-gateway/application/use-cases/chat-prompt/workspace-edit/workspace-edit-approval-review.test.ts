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
import type {
  WorkspaceEditPlan,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditApprovalReview,
} from './workspace-edit-approval-review.js';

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

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Workspace edit',
  purpose: 'plan edit',
  instruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

const reviewedRun: SubAgentRun = {
  ...subAgentRun,
  output: {
    kind: 'structured',
    summary: 'plan reviewed',
    data: {},
  },
};

const companionRun: SubAgentRun = {
  id: 'sub-2',
  orchestratorRunId: 'orch-1',
  label: 'Reviewer',
  purpose: 'review files',
  instruction: 'Review plan',
  status: 'completed',
  contextRefs: [],
  createdAt: 1,
};

const plan: WorkspaceEditPlan = {
  summary: 'README 수정',
  files: [{
    path: 'README.md',
    action: 'update',
    content: '# Updated',
  }],
};

const manifest = {
  id: 'manifest-1',
  runId: 'sub-1',
  skills: [],
  mcps: [],
  assistantHooks: [],
  initScripts: [],
  assembly: {
    planId: 'assembly-1',
    selectedSkillNames: [],
    selectedMcpNames: [],
    selectedAssistantHookNames: [],
    selectedRuntimePolicyHookNames: [],
    blockedToolCapabilities: [],
    requiredApprovals: ['mcp.filesystem'],
  },
};

const routeExecutionAuthority = {
  authority: 'approval_before_write' as const,
  requiresWorkspaceApproval: true,
  requiresHumanDecision: true,
  expectedArtifacts: [],
  requiredCapabilities: [],
  missingContextKinds: [],
  coordinationSurfaceIds: ['permission'],
  reasons: ['route requires approval'],
};

const toolPolicy = {
  executionProfile: 'guided' as const,
  webSearch: 'disabled' as const,
  browserFetch: 'disabled' as const,
  fileRead: 'workspaceOnly' as const,
  shellCommand: 'disabled' as const,
  workspaceEdit: 'proposalOnly' as const,
  providerNativeTools: 'disabled' as const,
};

const gate = {
  action: 'proceed_with_approval' as const,
  summary: '승인 필요',
  requiresApproval: true,
  shouldStop: false,
  shouldRequestContext: false,
};

const consensusReport = {
  decision: 'proceed_with_approval' as const,
  agreementScore: 1,
  quorumStatus: 'met' as const,
  dissentCount: 0,
  unresolvedRisks: [],
  recommendations: [],
};

const dynamicWorkflow = { nodes: [], edges: [] } as never;

const negotiationSession: CoordinationNegotiationSessionRecord = {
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

function reviewContext(options?: {
  readonly closeBeforeApproval?: boolean;
}) {
  const planningReviewResponse = {
    publish: vi.fn(() => reviewedRun),
  };
  const dynamicWorkflowReview = {
    conduct: vi.fn(async () => ({
      companionRuns: [companionRun],
      handoffPackageIds: ['handoff-1'],
    })),
  };
  const consensusGateResponse = {
    publish: vi.fn(() => ({
      consensusTrace: { id: 'trace-1' },
      consensusReport,
      workspaceEditGate: {
        ...gate,
        shouldStop: options?.closeBeforeApproval ?? gate.shouldStop,
      },
    })),
  };
  const approvalNegotiationOpening = {
    open: vi.fn(() => negotiationSession),
  };
  const approvalGateResponse = {
    publishClosed: vi.fn(),
  };
  const approvalRequest = {
    orchestratorRun,
    subAgentRun: reviewedRun,
    requestRef,
    plan,
    manifest,
    handoffPackageIds: ['handoff-1'],
    contextRefCount: 1,
    routeExecutionAuthority,
    consensus: consensusReport,
    gateSummary: gate.summary,
  };
  const approvalRequestFactory = vi.fn(() => approvalRequest);
  const approvalWaitingResponse = {
    publish: vi.fn(),
  };
  const runs = {
    isCancelled: vi.fn(() => false),
    cancellationStep: vi.fn(() => ({ kind: 'continue_execution' })),
  };
  const review = WorkspaceEditApprovalReview.from({
    client: { id: 'socket-1', emit: vi.fn() },
    approvals: {} as never,
    negotiations: {} as never,
    runs: runs as never,
    clientPublisher: {} as never,
    prepareCompanionAgentTurn: {} as never,
    prepareDynamicWorkflowExecution: {} as never,
    generateAgentReply: {} as never,
    mergeDynamicWorkflowConsensus: {} as never,
    runNegotiationSession: {} as never,
    planningReviewResponse,
    dynamicWorkflowReview: dynamicWorkflowReview as never,
    consensusGateResponse: consensusGateResponse as never,
    approvalNegotiationOpening: approvalNegotiationOpening as never,
    approvalGateResponse: approvalGateResponse as never,
    approvalRequestFactory: approvalRequestFactory as never,
    approvalWaitingResponse: approvalWaitingResponse as never,
  });

  return {
    review,
    runs,
    planningReviewResponse,
    dynamicWorkflowReview,
    consensusGateResponse,
    approvalNegotiationOpening,
    approvalGateResponse,
    approvalRequest,
    approvalRequestFactory,
    approvalWaitingResponse,
  };
}

const commonInput = {
  orchestratorRun,
  subAgentRun,
  requestRef,
  taskRef: { id: 'task-1', label: 'Task' },
  workspacePath: '/workspace',
  teamId: 'team-1',
  userId: 'user-1',
  contextRefs: [{ kind: 'workspace_file' as const, path: 'README.md', name: 'README.md' }],
  providerId: 'openai',
  model: 'gpt-test',
  reasoningEffort: 'medium' as const,
  primaryFlowId: 'flow-1',
  toolPolicy,
  runtimeSandbox: {} as never,
  runtimeClaim: {
    workAreaIds: ['docs'],
    flowIds: ['flow-1'],
    primaryFlowId: 'flow-1',
    reason: 'writer',
  },
  plan,
  prepared: {
    manifest,
    assemblyPlan: { agentClaim: { agentId: 'writer' } } as never,
    dynamicWorkflow,
  },
  routeControl: {} as never,
  routeExecutionAuthority,
};

describe('WorkspaceEditApprovalReview', () => {
  it('reviews the plan, opens approval negotiation, and publishes waiting approval', async () => {
    const context = reviewContext();

    await context.review.conduct(commonInput);

    expect(context.planningReviewResponse.publish).toHaveBeenCalledWith({
      subAgentRun,
      policyMode: 'proposalOnly',
      plan,
      routeExecutionAuthority,
    });
    expect(context.dynamicWorkflowReview.conduct).toHaveBeenCalledWith(expect.objectContaining({
      orchestratorRun,
      primaryRun: reviewedRun,
      requestRefId: 'req-1',
      dynamicWorkflow: commonInput.prepared.dynamicWorkflow,
      workspacePath: '/workspace',
    }));
    expect(context.consensusGateResponse.publish).toHaveBeenCalledWith({
      orchestratorRun,
      subAgentRun: reviewedRun,
      plan,
    });
    expect(context.approvalNegotiationOpening.open).toHaveBeenCalledWith(expect.objectContaining({
      requestRef,
      orchestratorRun,
      primaryRun: reviewedRun,
      companionRuns: [companionRun],
      gate,
      consensus: consensusReport,
      consensusTraceId: 'trace-1',
      negotiation: expect.objectContaining({
        kind: expect.any(Function),
        requestedPermissions: expect.any(Function),
      }),
    }));
    const [negotiationCall] = context.approvalNegotiationOpening.open.mock.calls as unknown as Array<[{
      readonly negotiation?: { requestedPermissions(): readonly string[] };
    }]>;
    const negotiation = negotiationCall?.[0].negotiation;
    expect(negotiation?.requestedPermissions()).toEqual(['workspace.edit', 'mcp.filesystem']);
    expect(context.approvalRequestFactory).toHaveBeenCalledWith(expect.objectContaining({
      orchestratorRun,
      subAgentRun: reviewedRun,
      requestRef,
      plan,
      manifest,
      handoffPackageIds: ['handoff-1'],
      gate,
    }));
    expect(context.approvalWaitingResponse.publish).toHaveBeenCalledWith({
      subAgentRun: reviewedRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task' },
      workspacePath: '/workspace',
      teamId: 'team-1',
      userId: 'user-1',
      agentId: 'writer',
      policyMode: 'proposalOnly',
      negotiationSessionId: 'nego-1',
      gate,
      approvalRequest: context.approvalRequest,
    });
    expect(context.approvalGateResponse.publishClosed).not.toHaveBeenCalled();
  });

  it('publishes a closed gate response instead of waiting approval when gate requires closure', async () => {
    const context = reviewContext({ closeBeforeApproval: true });

    await context.review.conduct({
      ...commonInput,
      prepared: {
        ...commonInput.prepared,
        dynamicWorkflow,
      },
    });

    expect(context.approvalGateResponse.publishClosed).toHaveBeenCalledWith({
      subAgentRun: reviewedRun,
      orchestratorRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task' },
      context: {
        policyMode: 'proposalOnly',
        plan,
        routeExecutionAuthority,
        consensus: consensusReport,
        gate: {
          ...gate,
          shouldStop: true,
        },
        negotiationSessionId: 'nego-1',
      },
    });
    expect(context.approvalRequestFactory).not.toHaveBeenCalled();
    expect(context.approvalWaitingResponse.publish).not.toHaveBeenCalled();
  });
});
