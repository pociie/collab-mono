import type {
  ConsensusReport,
} from '../runtime/prompt-run-runtime-snapshots.js';
import type {
  RouteExecutionAuthorityAssessment,
} from '../route/route-execution-authority-assessment.js';
import type {
  WorkspaceEditApprovalManifestSnapshot,
  WorkspaceEditApprovalRuntimeDecision,
  WorkspaceEditApprovalRuntimeDecisionStatus,
} from './workspace-edit-approval-request-types.js';
import {
  WorkspaceEditApprovalManifest,
} from './workspace-edit-approval-request-types.js';

export class WorkspaceEditApprovalAuthority {
  private constructor(private readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment) {}

  static fromRouteExecutionAuthority(
    routeExecutionAuthority: RouteExecutionAuthorityAssessment,
  ): WorkspaceEditApprovalAuthority {
    return new WorkspaceEditApprovalAuthority(routeExecutionAuthority);
  }

  requiredApprovals(): readonly string[] {
    return this.routeExecutionAuthority.requiresWorkspaceApproval ? ['workspace.edit'] : [];
  }

  workspaceEditToolStatus(): WorkspaceEditApprovalRuntimeDecisionStatus {
    return this.routeExecutionAuthority.requiresWorkspaceApproval ? 'requires_approval' : 'allowed';
  }

  workspaceEditToolReason(): string {
    return this.routeExecutionAuthority.requiresWorkspaceApproval
      ? '파일 쓰기 전 사용자 승인이 필요합니다.'
      : 'workspace edit policy가 파일 쓰기를 허용합니다.';
  }

  routeContractStatus(): WorkspaceEditApprovalRuntimeDecisionStatus {
    return this.routeExecutionAuthority.requiresWorkspaceApproval ? 'requires_approval' : 'allowed';
  }

  routeContractReason(): string {
    return this.routeExecutionAuthority.reasons.join(' · ') || `authority=${this.routeExecutionAuthority.authority}`;
  }
}

export class WorkspaceEditApprovalRuntimeDecisionSet {
  private readonly approvalAuthority: WorkspaceEditApprovalAuthority;
  private readonly approvalManifest: WorkspaceEditApprovalManifest;

  private constructor(
    private readonly manifest: WorkspaceEditApprovalManifestSnapshot,
    private readonly consensus: ConsensusReport | undefined,
    private readonly consensusSummary: string,
    private readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment,
  ) {
    this.approvalAuthority = WorkspaceEditApprovalAuthority.fromRouteExecutionAuthority(routeExecutionAuthority);
    this.approvalManifest = WorkspaceEditApprovalManifest.from(manifest);
  }

  static forRequest(input: {
    readonly manifest: WorkspaceEditApprovalManifestSnapshot;
    readonly consensus?: ConsensusReport;
    readonly consensusSummary: string;
    readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
  }): WorkspaceEditApprovalRuntimeDecisionSet {
    return new WorkspaceEditApprovalRuntimeDecisionSet(
      input.manifest,
      input.consensus,
      input.consensusSummary,
      input.routeExecutionAuthority,
    );
  }

  decisions(): readonly WorkspaceEditApprovalRuntimeDecision[] {
    return [
      ...this.contextDecisions(),
      ...this.skillDecisions(),
      ...this.mcpDecisions(),
      ...this.assistantHookDecisions(),
      ...this.runtimePolicyHookDecisions(),
      this.workspaceEditToolDecision(),
      ...this.consensusDecisions(),
      this.routeContractDecision(),
    ];
  }

  requiredApprovals(): readonly string[] {
    return [
      ...this.approvalAuthority.requiredApprovals(),
      ...this.approvalManifest.requiredRuntimeApprovals(),
    ];
  }

  private contextDecisions(): readonly WorkspaceEditApprovalRuntimeDecision[] {
    return this.approvalManifest.loadedContextItems().map(item => ({
      kind: 'context',
      name: item.label,
      status: 'selected',
      source: item.kind,
      reason: item.path,
    }));
  }

  private skillDecisions(): readonly WorkspaceEditApprovalRuntimeDecision[] {
    return this.manifest.skills.map(skill => ({
      kind: 'skill',
      name: skill.name,
      status: 'selected',
      source: skill.source,
      reason: skill.description ?? skill.loadMode,
    }));
  }

  private mcpDecisions(): readonly WorkspaceEditApprovalRuntimeDecision[] {
    return this.manifest.mcps.map(mcp => {
      const snapshot = mcp.capabilitySnapshot;
      const changedPins = [
        snapshot?.descriptorHash && snapshot.approvedDescriptorHash && snapshot.descriptorHash !== snapshot.approvedDescriptorHash ? 'descriptorHash' : undefined,
        snapshot?.source && snapshot.approvedSource && snapshot.source !== snapshot.approvedSource ? 'source' : undefined,
        snapshot?.version && snapshot.approvedVersion && snapshot.version !== snapshot.approvedVersion ? 'version' : undefined,
      ].filter((item): item is string => Boolean(item));
      return {
        kind: 'mcp',
        name: mcp.name,
        status: mcp.capabilitySnapshot?.requiresConsent || changedPins.length > 0 ? 'requires_approval' : 'selected',
        source: mcp.transport,
        reason: changedPins.length > 0
          ? `MCP descriptor pin changed: ${changedPins.join(', ')}`
          : mcp.description,
      };
    });
  }

  private assistantHookDecisions(): readonly WorkspaceEditApprovalRuntimeDecision[] {
    return (this.manifest.assistantHooks ?? []).map(hook => ({
      kind: 'assistant_hook',
      name: hook.name,
      status: 'selected',
      source: hook.source,
      reason: hook.trigger ?? hook.description,
    }));
  }

  private runtimePolicyHookDecisions(): readonly WorkspaceEditApprovalRuntimeDecision[] {
    return this.approvalManifest.selectedRuntimePolicyHookNames().map(hookName => ({
      kind: 'runtime_policy_hook',
      name: hookName,
      status: 'selected',
      source: 'runtime-builtin',
      reason: 'runtime guardrail hook',
    }));
  }

  private workspaceEditToolDecision(): WorkspaceEditApprovalRuntimeDecision {
    return {
      kind: 'tool',
      name: 'workspace.edit',
      status: this.approvalAuthority.workspaceEditToolStatus(),
      source: 'tool_policy',
      reason: this.approvalAuthority.workspaceEditToolReason(),
    };
  }

  private consensusDecisions(): readonly WorkspaceEditApprovalRuntimeDecision[] {
    if (!this.consensus) return [];
    return [{
      kind: 'consensus',
      name: 'dynamic_workflow_consensus',
      status: this.consensus.decision === 'stop' ? 'blocked'
        : this.consensus.decision === 'request_context' ? 'warning'
        : this.consensus.decision === 'proceed_with_approval' ? 'requires_approval'
        : 'allowed',
      source: 'agent-runtime',
      reason: this.consensusSummary,
    }];
  }

  private routeContractDecision(): WorkspaceEditApprovalRuntimeDecision {
    return {
      kind: 'runtime_policy_hook',
      name: 'route_execution_authority',
      status: this.approvalAuthority.routeContractStatus(),
      source: 'chat-gateway',
      reason: this.approvalAuthority.routeContractReason(),
    };
  }
}
