import { describe, expect, it } from 'vitest';
import {
  WorkspaceEditApprovalAuthority,
  WorkspaceEditApprovalManifest,
  WorkspaceEditApprovalPatch,
  WorkspaceEditApprovalRequestProjection,
  WorkspaceEditApprovalRuntimeDecisionSet,
} from '../index.js';

describe('WorkspaceEditApprovalRequestProjection', () => {
  it('projects workspace edit approval with runtime decisions and consensus gate reason', () => {
    const approval = WorkspaceEditApprovalRequestProjection.from({
      approvalId: 'approval-1',
      requestedAt: 1000,
      orchestratorRun: { id: 'orch-1' },
      subAgentRun: { id: 'sub-1' },
      requestRef: { id: 'req-1' },
      plan: {
        summary: 'README와 설정 파일을 수정합니다.',
        files: [{
          path: 'README.md',
          action: 'update',
          content: '# Hello\nWorld',
        }],
      },
      manifest: {
        id: 'manifest-1',
        loadedContext: [{
          kind: 'workspace_file',
          label: 'README.md',
          path: 'README.md',
        }],
        skills: [{
          name: 'docs',
          source: 'team-settings',
          description: 'Documentation writer',
        }],
        mcps: [{
          name: 'filesystem',
          transport: 'stdio',
          capabilitySnapshot: {
            requiresConsent: true,
          },
        }],
        assistantHooks: [{
          name: 'preflight',
          source: 'profile',
          trigger: 'before_run',
        }],
        assembly: {
          selectedRuntimePolicyHookNames: ['workspace_guard'],
          requiredApprovals: ['mcp.filesystem'],
        },
      },
      handoffPackageIds: ['handoff-1'],
      contextRefCount: 3,
      toolPolicy: {
        workspaceEdit: 'proposalOnly',
        shellCommand: 'disabled',
        webSearch: 'allowed',
      },
      routeExecutionAuthority: {
        authority: 'approval_before_write',
        requiresWorkspaceApproval: true,
        requiresHumanDecision: true,
        expectedArtifacts: [],
        requiredCapabilities: ['agent.docs'],
        missingContextKinds: [],
        coordinationSurfaceIds: [],
        reasons: ['route requires write approval'],
      },
      consensus: {
        decision: 'proceed_with_approval',
        agreementScore: 0.67,
        quorumStatus: 'met',
        dissentCount: 1,
        unresolvedRisks: ['missing tests'],
        recommendations: ['run npm test'],
      },
      gateSummary: 'Consensus requires approval.',
    });

    expect(approval).toMatchObject({
      id: 'approval-1',
      orchestratorRunId: 'orch-1',
      subAgentRunId: 'sub-1',
      requestRefId: 'req-1',
      title: '워크스페이스 파일 작성 승인',
      summary: 'README와 설정 파일을 수정합니다.',
      reason: expect.stringContaining('현재 모델 권한이 제안 모드'),
      action: 'workspace_edit',
      status: 'pending',
      requestedAt: 1000,
      files: [{
        path: 'README.md',
        action: 'update',
        patch: '--- a/README.md\n+++ b/README.md\n+# Hello\n+World',
      }],
      detail: {
        route: 'workspace_edit_plan',
        manifestSnapshotId: 'manifest-1',
        handoffPackageIds: ['handoff-1'],
        contextRefCount: 3,
        requiredApprovals: ['workspace.edit', 'mcp.filesystem'],
      },
    });
    expect(approval.reason).toContain('agreement=67%, quorum=met');
    expect(approval.reason).toContain('남은 리스크: missing tests');
    expect(approval.detail.decisions).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'context', name: 'README.md', status: 'selected' }),
      expect.objectContaining({ kind: 'skill', name: 'docs', status: 'selected' }),
      expect.objectContaining({ kind: 'mcp', name: 'filesystem', status: 'requires_approval' }),
      expect.objectContaining({ kind: 'assistant_hook', name: 'preflight', status: 'selected' }),
      expect.objectContaining({ kind: 'runtime_policy_hook', name: 'workspace_guard', status: 'selected' }),
      expect.objectContaining({ kind: 'tool', name: 'workspace.edit', status: 'requires_approval' }),
      expect.objectContaining({ kind: 'consensus', name: 'dynamic_workflow_consensus', status: 'requires_approval' }),
      expect.objectContaining({ kind: 'runtime_policy_hook', name: 'route_execution_authority', status: 'requires_approval' }),
    ]));
  });

  it('uses file count summary and truncates large approval patches', () => {
    const approval = WorkspaceEditApprovalRequestProjection.from({
      approvalId: 'approval-1',
      requestedAt: 1000,
      orchestratorRun: { id: 'orch-1' },
      subAgentRun: { id: 'sub-1' },
      requestRef: { id: 'req-1' },
      plan: {
        summary: '',
        files: [{
          path: 'big.txt',
          action: 'create',
          content: 'x'.repeat(8_010),
        }],
      },
      manifest: {
        id: 'manifest-1',
        skills: [],
        mcps: [],
      },
      handoffPackageIds: [],
      contextRefCount: 0,
      toolPolicy: {
        workspaceEdit: 'allowed',
        shellCommand: 'disabled',
        webSearch: 'allowed',
      },
      routeExecutionAuthority: {
        authority: 'read_only',
        requiresWorkspaceApproval: false,
        requiresHumanDecision: false,
        expectedArtifacts: [],
        requiredCapabilities: [],
        missingContextKinds: [],
        coordinationSurfaceIds: [],
        reasons: [],
      },
      gateSummary: 'No consensus gate.',
    });

    expect(approval.summary).toBe('1개 파일을 작성/수정하려고 합니다.');
    expect(approval.files[0]?.patch).toContain('--- /dev/null\n+++ b/big.txt');
    expect(approval.files[0]?.patch).toContain('… (생략됨)');
    expect(approval.detail.requiredApprovals).toEqual([]);
    expect(approval.detail.decisions).toContainEqual(expect.objectContaining({
      kind: 'runtime_policy_hook',
      name: 'route_execution_authority',
      status: 'allowed',
      reason: 'authority=read_only',
    }));
  });

  it('captures MCP descriptor pin drift as an approval decision', () => {
    const approvalAuthority = WorkspaceEditApprovalAuthority.fromRouteExecutionAuthority({
      authority: 'approval_before_write',
      requiresWorkspaceApproval: true,
      requiresHumanDecision: true,
      expectedArtifacts: [],
      requiredCapabilities: [],
      missingContextKinds: [],
      coordinationSurfaceIds: [],
      reasons: ['write policy'],
    });

    expect(approvalAuthority.requiredApprovals()).toEqual(['workspace.edit']);
    expect(approvalAuthority.workspaceEditToolStatus()).toBe('requires_approval');
    expect(approvalAuthority.routeContractReason()).toBe('write policy');

    const decisionSet = WorkspaceEditApprovalRuntimeDecisionSet.forRequest({
      manifest: {
        id: 'manifest-1',
        skills: [],
        mcps: [{
          name: 'filesystem',
          transport: 'stdio',
          description: 'file tools',
          capabilitySnapshot: {
            requiresConsent: false,
            descriptorHash: 'new',
            approvedDescriptorHash: 'old',
            version: '2',
            approvedVersion: '1',
          },
        }],
      },
      consensusSummary: 'Consensus passed.',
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
    });

    expect(decisionSet.requiredApprovals()).toEqual(['workspace.edit']);
    expect(decisionSet.decisions()).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: 'mcp',
        name: 'filesystem',
        status: 'requires_approval',
        reason: 'MCP descriptor pin changed: descriptorHash, version',
      }),
      expect.objectContaining({
        kind: 'runtime_policy_hook',
        name: 'route_execution_authority',
        status: 'requires_approval',
        reason: 'write policy',
      }),
    ]));
  });

  it('exposes runtime approval manifest decisions through a domain object', () => {
    const manifest = WorkspaceEditApprovalManifest.from({
      id: 'manifest-1',
      loadedContext: [{
        kind: 'workspace_file',
        label: 'README.md',
        path: 'README.md',
      }],
      skills: [],
      mcps: [],
      assembly: {
        selectedRuntimePolicyHookNames: ['workspace_guard'],
        requiredApprovals: ['mcp.filesystem'],
      },
    });

    expect(manifest.requiredRuntimeApprovals()).toEqual(['mcp.filesystem']);
    expect(manifest.selectedRuntimePolicyHookNames()).toEqual(['workspace_guard']);
    expect(manifest.loadedContextItems()).toEqual([expect.objectContaining({
      kind: 'workspace_file',
      label: 'README.md',
    })]);
  });

  it('represents approval patch synthesis as a value object', () => {
    expect(WorkspaceEditApprovalPatch.forFile({
      path: 'src/app.ts',
      action: 'update',
      content: 'export const ok = true;',
    }).snapshot()).toEqual({
      path: 'src/app.ts',
      action: 'update',
      patch: '--- a/src/app.ts\n+++ b/src/app.ts\n+export const ok = true;',
    });
  });
});
