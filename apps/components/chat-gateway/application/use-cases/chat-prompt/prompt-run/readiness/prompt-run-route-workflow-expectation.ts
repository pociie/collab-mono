import type {
  AgentWorkflowRouteContract,
} from '../../../../ports/inbound/chat-conversation-use-case-ports.js';

export type PromptRunRouteWorkflowCoordinationKind =
  | 'approval_required'
  | 'missing_context'
  | 'multi_agent_topology'
  | 'human_interrupt_topology';

export interface PromptRunRouteWorkflowExpectation {
  readonly routeId: string;
  readonly requestRefId: string;
  readonly routeKind: AgentWorkflowRouteContract['routeKind'];
  readonly topology: AgentWorkflowRouteContract['topology'];
  readonly workflowRefs: readonly string[];
  readonly routeLevelAgentRoles: readonly string[];
  readonly requiredEvidenceKinds: readonly string[];
  readonly outputContractKinds: readonly string[];
  readonly coordinationRequired: boolean;
  readonly coordinationKinds: readonly PromptRunRouteWorkflowCoordinationKind[];
  readonly findings: readonly string[];
  readonly source: 'gateway_route_handoff_projection';
}

export function projectPromptRunRouteWorkflowExpectation(input: {
  readonly contract: AgentWorkflowRouteContract;
  readonly workflowRefs?: readonly string[];
  readonly findings?: readonly string[];
}): PromptRunRouteWorkflowExpectation {
  const { contract } = input;
  const missingContextKinds = [...contract.contextPlan.missingKinds];
  const coordinationKinds = routeWorkflowCoordinationKinds(contract, missingContextKinds);
  return {
    routeId: contract.id,
    requestRefId: contract.requestRefId,
    routeKind: contract.routeKind,
    topology: contract.topology,
    workflowRefs: [...(input.workflowRefs ?? [])],
    routeLevelAgentRoles: contract.selectedAgents.map(agent => agent.role),
    requiredEvidenceKinds: routeWorkflowRequiredEvidenceKinds(contract, missingContextKinds),
    outputContractKinds: routeWorkflowOutputContractKinds(contract, missingContextKinds),
    coordinationRequired: coordinationKinds.length > 0,
    coordinationKinds,
    findings: [...(input.findings ?? [])],
    source: 'gateway_route_handoff_projection',
  };
}

function routeWorkflowCoordinationKinds(
  contract: AgentWorkflowRouteContract,
  missingContextKinds: readonly string[],
): PromptRunRouteWorkflowCoordinationKind[] {
  return [
    contract.approvalPolicy.required ? 'approval_required' : undefined,
    missingContextKinds.length > 0 ? 'missing_context' : undefined,
    contract.topology === 'parallel' || contract.topology === 'orchestrator_worker'
      ? 'multi_agent_topology'
      : undefined,
    contract.topology === 'human_interrupt' ? 'human_interrupt_topology' : undefined,
  ].filter((kind): kind is PromptRunRouteWorkflowCoordinationKind => kind !== undefined);
}

function routeWorkflowRequiredEvidenceKinds(
  contract: AgentWorkflowRouteContract,
  missingContextKinds: readonly string[],
): string[] {
  return [
    'route_contract',
    'route_trace',
    ...contract.trace.evidenceIds.map(id => `trace:${id}`),
    ...contract.trace.policyRuleIds.map(id => `policy:${id}`),
    ...missingContextKinds.map(kind => `missing_context:${kind}`),
  ];
}

function routeWorkflowOutputContractKinds(
  contract: AgentWorkflowRouteContract,
  missingContextKinds: readonly string[],
): string[] {
  return [
    'route_workflow_expectation',
    contract.selectedAgents.length > 0 ? 'agent_role_expectation' : undefined,
    contract.approvalPolicy.required ? 'approval_requirement' : undefined,
    missingContextKinds.length > 0 ? 'context_requirement' : undefined,
    contract.controlPlane.artifactExpectations.length > 0 ? 'artifact_expectation' : undefined,
  ].filter((kind): kind is string => kind !== undefined);
}
