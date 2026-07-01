import type {
  AgentWorkflowRouteContract,
} from '../snapshot/prompt-run-conversation-snapshots.js';
import type {
  WorkflowAIToolPolicy,
} from '../runtime/prompt-run-runtime-snapshots.js';

export type RuntimeExecutionAuthority =
  | 'read_only'
  | 'plan_only'
  | 'approval_before_write'
  | 'write_allowed';

export interface RouteExecutionAuthorityAssessment {
  readonly authority: RuntimeExecutionAuthority;
  readonly requiresWorkspaceApproval: boolean;
  readonly requiresHumanDecision: boolean;
  readonly expectedArtifacts: AgentWorkflowRouteContract['controlPlane']['artifactExpectations'];
  readonly requiredCapabilities: readonly string[];
  readonly missingContextKinds: readonly string[];
  readonly coordinationSurfaceIds: readonly string[];
  readonly reasons: readonly string[];
}

export type RouteExecutionApprovalRequirementStep =
  | {
      readonly kind: 'approval_required';
      readonly reason:
        | 'runtime_allows_workspace_write'
        | 'runtime_requires_workspace_proposal'
        | 'route_requires_approval';
    }
  | {
      readonly kind: 'approval_not_required';
      readonly reason:
        | 'not_workspace_edit_route'
        | 'workspace_edit_disabled'
        | 'route_can_execute_without_approval';
    };

function authorityFromContract(contract: AgentWorkflowRouteContract): RuntimeExecutionAuthority {
  if (contract.routeKind !== 'workspace_edit_plan') {
    if (contract.approvalPolicy.required) return 'approval_before_write';
    return contract.toolPolicy.localTools === 'disabled' ? 'read_only' : 'plan_only';
  }

  if (contract.toolPolicy.workspaceEdit === 'enabled') return 'write_allowed';
  if (contract.toolPolicy.workspaceEdit === 'approval_required') return 'approval_before_write';
  return 'plan_only';
}

function constrainAuthorityByRuntimePolicy(
  authority: RuntimeExecutionAuthority,
  toolPolicy: WorkflowAIToolPolicy,
): RuntimeExecutionAuthority {
  if (toolPolicy.workspaceEdit === 'disabled') {
    return authority === 'read_only' ? 'read_only' : 'plan_only';
  }
  if (toolPolicy.workspaceEdit === 'proposalOnly') {
    return authority === 'read_only' || authority === 'plan_only'
      ? authority
      : 'approval_before_write';
  }
  return authority;
}

export function assessRouteExecutionApprovalRequirement(input: {
  readonly contract: AgentWorkflowRouteContract;
  readonly authority: RuntimeExecutionAuthority;
  readonly toolPolicy: WorkflowAIToolPolicy;
}): RouteExecutionApprovalRequirementStep {
  if (input.contract.routeKind !== 'workspace_edit_plan') {
    return {
      kind: 'approval_not_required',
      reason: 'not_workspace_edit_route',
    };
  }
  if (input.toolPolicy.workspaceEdit === 'disabled') {
    return {
      kind: 'approval_not_required',
      reason: 'workspace_edit_disabled',
    };
  }
  if (input.toolPolicy.workspaceEdit === 'allowed') {
    return {
      kind: 'approval_required',
      reason: 'runtime_allows_workspace_write',
    };
  }
  if (input.toolPolicy.workspaceEdit === 'proposalOnly') {
    return {
      kind: 'approval_required',
      reason: 'runtime_requires_workspace_proposal',
    };
  }
  if (input.authority === 'approval_before_write' || input.contract.approvalPolicy.required) {
    return {
      kind: 'approval_required',
      reason: 'route_requires_approval',
    };
  }
  return {
    kind: 'approval_not_required',
    reason: 'route_can_execute_without_approval',
  };
}

function reasonsFor(input: {
  readonly contract: AgentWorkflowRouteContract;
  readonly authority: RuntimeExecutionAuthority;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly workspacePath?: string;
}): string[] {
  const reasons: string[] = [];
  if (input.contract.approvalPolicy.required) {
    reasons.push(input.contract.approvalPolicy.reason ?? 'route contract requires human decision');
  }
  if (input.contract.contextPlan.missingKinds.length) {
    reasons.push(`missing context: ${input.contract.contextPlan.missingKinds.join(', ')}`);
  }
  if (input.contract.routeKind === 'workspace_edit_plan' && !input.workspacePath) {
    reasons.push('workspace path is unavailable');
  }
  if (input.toolPolicy.workspaceEdit === 'disabled') {
    reasons.push('runtime tool policy disables workspace edits');
  }
  if (input.toolPolicy.workspaceEdit === 'proposalOnly' && input.authority === 'approval_before_write') {
    reasons.push('runtime tool policy requires approval before workspace writes');
  }
  return reasons;
}

export function assessRouteExecutionAuthority(input: {
  readonly contract: AgentWorkflowRouteContract;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly workspacePath?: string;
}): RouteExecutionAuthorityAssessment {
  const authority = constrainAuthorityByRuntimePolicy(
    authorityFromContract(input.contract),
    input.toolPolicy,
  );
  const approvalRequirement = assessRouteExecutionApprovalRequirement({
    contract: input.contract,
    authority,
    toolPolicy: input.toolPolicy,
  });
  const blockingSurfaces = input.contract.controlPlane.surfaces.filter(surface => surface.blocking);
  return {
    authority,
    requiresWorkspaceApproval: approvalRequirement.kind === 'approval_required',
    requiresHumanDecision: blockingSurfaces.some(surface => surface.requiredDecision === 'user'),
    expectedArtifacts: input.contract.controlPlane.artifactExpectations,
    requiredCapabilities: input.contract.selectedAgents.flatMap(agent => [
      `agent.${agent.agentId}`,
      `role.${agent.role}`,
    ]),
    missingContextKinds: input.contract.contextPlan.missingKinds,
    coordinationSurfaceIds: blockingSurfaces.map(surface => surface.id),
    reasons: reasonsFor({
      contract: input.contract,
      authority,
      toolPolicy: input.toolPolicy,
      workspacePath: input.workspacePath,
    }),
  };
}
