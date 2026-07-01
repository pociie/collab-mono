import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  AgentWorkflowRouteContract,
} from '@collab/feature-conversation/read-model';
import type {
  NegotiationSession,
  RunNegotiationSessionInput,
} from '@collab/feature-agent-runtime/inbound';
import {
  prepareWorkspaceEditApprovalReadiness,
  WorkspaceEditApprovalReadiness,
} from './workspace-edit-approval-readiness.js';
import {
  PromptRouteControl,
  PromptRouteExecutionAuthority,
} from '../prompt-route/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';

const routeContract: AgentWorkflowRouteContract = {
  id: 'route-1',
  requestRefId: 'req-1',
  routeKind: 'workspace_edit_plan',
  topology: 'direct',
  selectedAgents: [{
    agentId: 'writer',
    role: 'doc',
    reason: 'workspace edit',
  }],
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
    reason: 'route requires write approval',
  },
  controlPlane: {
    artifactExpectations: [],
    surfaces: [{
      id: 'permission',
      kind: 'permission_gate',
      title: '권한 확인',
      summary: '파일 쓰기 권한이 필요합니다.',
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
    confidence: 0.9,
    reasoning: 'test',
    evidenceIds: [],
    policyRuleIds: [],
  },
};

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
  subAgentRunIds: [],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Workspace permission',
  purpose: 'verify permissions',
  instruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

function negotiatedSession(input: RunNegotiationSessionInput): NegotiationSession {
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
    createdAt: 1,
    updatedAt: 1,
  };
}

describe('prepareWorkspaceEditApprovalReadiness', () => {
  it('settles disabled workspace edit as a plan-only permission boundary', async () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const routeControl = PromptRouteControl.fromRouteContract(routeContract);
    const routeExecutionAuthority = PromptRouteExecutionAuthority.fromRouteContract(routeContract);
    const runs = {
      createSubAgentRun: vi.fn(() => subAgentRun),
      emitRunTrace: vi.fn(),
      updateSubAgentRun: vi.fn((_client, run, patch) => ({ ...run, ...patch })),
      updateOrchestratorRun: vi.fn((_client, run, patch) => ({ ...run, ...patch })),
    };
    const clientPublisher = {
      negotiationSessionStarted: vi.fn(),
      coordinationRequested: vi.fn(),
      replyDelta: vi.fn(),
      replyCompleted: vi.fn(),
      approvalRequested: vi.fn(),
      traceEvent: vi.fn(),
      reasoningDelta: vi.fn(),
    };
    const runNegotiationSession = {
      conduct: vi.fn(negotiatedSession),
    };

    await prepareWorkspaceEditApprovalReadiness({
      approvals: { requestWorkspaceApproval: vi.fn() },
      negotiations: { open: vi.fn(session => session) },
      runs: runs as never,
      clientPublisher: clientPublisher as never,
      prepareRuntimeExecution: {} as never,
      prepareCompanionAgentTurn: {} as never,
      prepareDynamicWorkflowExecution: {} as never,
      mergeDynamicWorkflowConsensus: {} as never,
      runNegotiationSession,
      client,
      request: {
        teamId: 'team-1',
        userId: 'user-1',
        content: 'Edit files',
        history: [],
        taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      },
      requestRef,
      orchestratorRun,
      primaryFlowId: 'flow-1',
      contextRefs: [],
      workspacePath: '/workspace',
      toolPolicy: {
        executionProfile: 'guided',
        webSearch: 'disabled',
        browserFetch: 'disabled',
        fileRead: 'workspaceOnly',
        shellCommand: 'disabled',
        workspaceEdit: 'disabled',
        providerNativeTools: 'disabled',
      },
      runtimeSandbox: {
        filesystem: {
          workspacePath: '/workspace',
          writableRoots: [],
          readableRoots: ['/workspace'],
        },
      } as never,
      runtimeClaim: {
        workAreaIds: [],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'test',
      },
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      evaluateSufficiency: {} as never,
      generateAgentReply: {} as never,
      generateStructuredOutput: {} as never,
      promptRunLookup: (() => undefined) as never,
      routeControl,
      routeExecutionAuthority,
    });

    expect(runs.createSubAgentRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      label: '워크스페이스 파일 작성 권한 확인',
      instruction: 'Edit files',
    }));
    expect(runNegotiationSession.conduct).toHaveBeenCalledWith(expect.objectContaining({
      primarySubAgentRunId: 'sub-1',
      trigger: expect.objectContaining({
        kind: 'permission_gate',
        requestedPermissions: ['workspace.edit'],
      }),
    }));
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, expect.objectContaining({
      status: 'completed',
      output: expect.objectContaining({
        kind: 'text',
        summary: '워크스페이스 수정 권한이 비활성화되어 작업을 중단했습니다.',
      }),
    }));
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      status: 'completed',
    }));
    expect(clientPublisher.replyCompleted).toHaveBeenCalledWith(client, expect.objectContaining({
      content: expect.stringContaining('워크스페이스 수정'),
      requestRef,
    }));
    expect(clientPublisher.approvalRequested).not.toHaveBeenCalled();
  });

  it('coordinates planning preparation and approval review through the readiness object', async () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const routeControl = PromptRouteControl.fromRouteContract(routeContract);
    const routeExecutionAuthority = PromptRouteExecutionAuthority.fromRouteContract(routeContract);
    const plan = {
      summary: 'README 수정',
      files: [{ path: 'README.md', action: 'update' as const, content: '# Updated' }],
    };
    const prepared = { manifest: {}, assemblyPlan: {} } as never;
    const accessBoundaryResolution = {
      resolve: vi.fn(),
    };
    const planningPreparation = {
      prepare: vi.fn(async () => ({
        ok: true as const,
        subAgentRun,
        plan,
        prepared,
      })),
    };
    const approvalReview = {
      conduct: vi.fn(async () => {}),
    };

    await WorkspaceEditApprovalReadiness.from({
      approvals: { requestWorkspaceApproval: vi.fn() },
      negotiations: { open: vi.fn(session => session) },
      runs: {} as never,
      clientPublisher: {} as never,
      prepareRuntimeExecution: {} as never,
      prepareCompanionAgentTurn: {} as never,
      prepareDynamicWorkflowExecution: {} as never,
      mergeDynamicWorkflowConsensus: {} as never,
      runNegotiationSession: {} as never,
      client,
      evaluateSufficiency: {} as never,
      generateAgentReply: {} as never,
      generateStructuredOutput: {} as never,
      promptRunLookup: (() => undefined) as never,
      accessBoundaryResolution,
      planningPreparation,
      approvalReview,
    }).prepare({
      request: {
        teamId: 'team-1',
        userId: 'user-1',
        content: 'Edit files',
        history: [],
        providerId: 'openai',
        model: 'gpt-test',
        reasoningEffort: 'medium',
        taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      },
      requestRef,
      orchestratorRun,
      primaryFlowId: 'flow-1',
      contextRefs: [{ kind: 'workspace_file', path: 'README.md', name: 'README.md' }],
      workspacePath: '/workspace',
      toolPolicy: {
        executionProfile: 'guided',
        webSearch: 'disabled',
        browserFetch: 'disabled',
        fileRead: 'workspaceOnly',
        shellCommand: 'disabled',
        workspaceEdit: 'proposalOnly',
        providerNativeTools: 'disabled',
      },
      runtimeSandbox: {} as never,
      runtimeClaim: {
        workAreaIds: [],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'test',
      },
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      promptRunLookup: (() => undefined) as never,
      routeControl,
      routeExecutionAuthority,
    });

    expect(accessBoundaryResolution.resolve).not.toHaveBeenCalled();
    expect(planningPreparation.prepare).toHaveBeenCalledWith(expect.objectContaining({
      orchestratorRun,
      requestRef,
      content: 'Edit files',
      workspacePath: '/workspace',
      primaryFlowId: 'flow-1',
      routeControl,
      routeExecutionAuthority: expect.objectContaining({
        requiresWorkspaceApproval: true,
      }),
    }));
    expect(approvalReview.conduct).toHaveBeenCalledWith(expect.objectContaining({
      orchestratorRun,
      subAgentRun,
      requestRef,
      workspacePath: '/workspace',
      plan,
      prepared,
      routeControl,
      routeExecutionAuthority: expect.objectContaining({
        requiresWorkspaceApproval: true,
      }),
    }));
  });
});
