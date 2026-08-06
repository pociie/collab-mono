import type { PromptRunRequestRef } from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import type { RuntimeManifestSnapshot } from '../../../../domain/prompt-run/index.js';
import type { WorkspaceEditPlan } from '../../../../domain/prompt-run/index.js';
import { WorkspaceEditApprovalWaitingResponse } from './workspace-edit-approval-waiting-response.js';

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

const plan: WorkspaceEditPlan = {
  summary: 'README 수정',
  files: [
    {
      path: 'README.md',
      action: 'update',
      content: '# Updated',
    },
  ],
};

const manifest: RuntimeManifestSnapshot = {
  id: 'manifest-1',
  runId: 'sub-1',
  skills: [],
  mcps: [
    {
      name: 'filesystem',
      capabilitySnapshot: {
        tools: ['write_file'],
        resources: [],
        prompts: [],
        descriptorHash: 'hash-1',
        source: 'local',
        version: '1.0.0',
      },
    },
  ],
  initScripts: [],
  assembly: {
    planId: 'assembly-1',
    selectedSkillNames: [],
    selectedMcpNames: ['filesystem'],
    selectedAssistantHookNames: [],
    selectedRuntimePolicyHookNames: [],
    blockedToolCapabilities: [],
    requiredApprovals: ['mcp:filesystem'],
  },
};

describe('WorkspaceEditApprovalWaitingResponse', () => {
  it('publishes a workspace edit approval wait through registry, client, and run traces', () => {
    const client = { id: 'socket-1', emit: vi.fn() };
    const waitingSubAgent = {
      ...subAgentRun,
      status: 'waiting_approval' as const,
      output: {
        kind: 'structured' as const,
        summary: '워크스페이스 파일 작성 계획을 보존하고 사용자 승인/조정을 기다립니다.',
      },
    };
    const approvals = {
      requestWorkspaceApproval: vi.fn(pending => pending.approval),
    };
    const runs = {
      retainShadowModeBinding: vi.fn(),
      updateSubAgentRun: vi.fn(() => waitingSubAgent),
      emitRunTrace: vi.fn(),
    };
    const clientPublisher = {
      approvalRequested: vi.fn(),
      traceEvent: vi.fn(),
    };

    const result = WorkspaceEditApprovalWaitingResponse.from({
      client,
      approvals: approvals as never,
      runs: runs as never,
      clientPublisher,
      approvalId: () => 'approval-1',
      now: () => 1234,
    }).publish({
      subAgentRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      workspacePath: '/workspace',
      teamId: 'team-1',
      userId: 'user-1',
      agentId: 'writer',
      policyMode: 'proposalOnly',
      negotiationSessionId: 'nego-1',
      gate: {
        shouldStop: false,
        shouldRequestContext: false,
        summary: '승인 필요',
      },
      approvalRequest: {
        orchestratorRun,
        subAgentRun,
        requestRef,
        plan,
        manifest,
        handoffPackageIds: ['handoff-1'],
        contextRefCount: 2,
        toolPolicy: {
          executionProfile: 'guided',
          webSearch: 'disabled',
          browserFetch: 'disabled',
          fileRead: 'workspaceOnly',
          shellCommand: 'disabled',
          workspaceEdit: 'proposalOnly',
          providerNativeTools: 'disabled',
        },
        routeExecutionAuthority: {
          authority: 'approval_before_write',
          requiresWorkspaceApproval: true,
          requiresHumanDecision: true,
          expectedArtifacts: [],
          requiredCapabilities: ['agent.writer'],
          missingContextKinds: [],
          coordinationSurfaceIds: ['permission'],
          reasons: ['route requires write approval'],
        },
        consensus: {
          decision: 'proceed',
          agreementScore: 1,
          quorumStatus: 'met',
          dissentCount: 0,
          unresolvedRisks: [],
          recommendations: [],
        },
        gateSummary: '승인 필요',
      },
    });

    expect(result).toBe(waitingSubAgent);
    expect(runs.retainShadowModeBinding).toHaveBeenCalledWith({
      orchestratorRunId: 'orch-1',
      reason: 'approval',
    });
    expect(runs.retainShadowModeBinding.mock.invocationCallOrder[0]).toBeLessThan(
      runs.updateSubAgentRun.mock.invocationCallOrder[0]!,
    );
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(
      client,
      subAgentRun,
      expect.objectContaining({
        status: 'waiting_approval',
        output: expect.objectContaining({
          data: expect.objectContaining({
            approvalId: 'approval-1',
            negotiationSessionId: 'nego-1',
            plan,
          }),
        }),
      }),
    );
    expect(approvals.requestWorkspaceApproval).toHaveBeenCalledWith(
      expect.objectContaining({
        socketId: 'socket-1',
        workspacePath: '/workspace',
        teamId: 'team-1',
        userId: 'user-1',
        approval: expect.objectContaining({
          id: 'approval-1',
          requestedAt: 1234,
          status: 'pending',
          files: [expect.objectContaining({ path: 'README.md', action: 'update' })],
        }),
        mcpDescriptorApprovalPins: [
          expect.objectContaining({
            agentId: 'writer',
            serverName: 'filesystem',
            descriptorHash: 'hash-1',
            approvalId: 'approval-1',
            approvedAt: 1234,
          }),
        ],
        requestRef,
      }),
    );
    expect(clientPublisher.approvalRequested).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        id: 'approval-1',
      }),
    );
    expect(clientPublisher.traceEvent).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        event: expect.objectContaining({
          type: 'step',
          label: '권한 확인 대기',
        }),
        requestRef,
      }),
    );
    expect(runs.emitRunTrace).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        runId: 'sub-1',
        type: 'tool_call',
        status: 'running',
      }),
    );
  });

  it('contains a shadow binding retention failure and still publishes the approval wait', () => {
    const client = { id: 'socket-1', emit: vi.fn() };
    const runs = {
      retainShadowModeBinding: vi.fn(() => {
        throw new Error('private retention failed');
      }),
      updateSubAgentRun: vi.fn(() => subAgentRun),
      emitRunTrace: vi.fn(),
    };
    const approvals = { requestWorkspaceApproval: vi.fn() };
    const clientPublisher = { approvalRequested: vi.fn(), traceEvent: vi.fn() };

    const response = WorkspaceEditApprovalWaitingResponse.from({
      client,
      approvals: approvals as never,
      runs,
      clientPublisher,
      approvalId: () => 'approval-1',
      now: () => 1234,
    });

    expect(() =>
      response.publish({
        subAgentRun,
        requestRef,
        workspacePath: '/workspace',
        agentId: 'writer',
        negotiationSessionId: 'nego-1',
        gate: { shouldStop: false, shouldRequestContext: false, summary: '승인 필요' },
        approvalRequest: {
          orchestratorRun,
          subAgentRun,
          requestRef,
          plan,
          manifest,
          handoffPackageIds: [],
          contextRefCount: 0,
          toolPolicy: {
            executionProfile: 'guided',
            webSearch: 'disabled',
            browserFetch: 'disabled',
            fileRead: 'workspaceOnly',
            shellCommand: 'disabled',
            workspaceEdit: 'proposalOnly',
            providerNativeTools: 'disabled',
          },
          routeExecutionAuthority: {
            authority: 'approval_before_write',
            requiresWorkspaceApproval: true,
            requiresHumanDecision: true,
            expectedArtifacts: [],
            requiredCapabilities: ['agent.writer'],
            missingContextKinds: [],
            coordinationSurfaceIds: ['permission'],
            reasons: ['route requires write approval'],
          },
          gateSummary: '승인 필요',
        },
      }),
    ).not.toThrow();
    expect(runs.updateSubAgentRun).toHaveBeenCalledOnce();
    expect(approvals.requestWorkspaceApproval).toHaveBeenCalledOnce();
  });
});
