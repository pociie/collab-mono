// Conversation read-model public contract.
//
// This entry exposes immutable contracts that other modules may read without
// depending on conversation application or domain implementation files.

import {
  routeGovernanceOutcomeForContract,
  type AgentWorkflowRouteContract,
  type RouteGovernanceOutcomeStatus,
} from './domain/execution/agent-workflow-route-contract.js';
import type {
  CoordinationRequest,
  CoordinationSettlementStateSnapshot,
} from './domain/execution/coordination-request.js';
import type {
  ConversationControlKind,
  ConversationPurpose,
  ConversationPurposeDecision,
} from './domain/input/conversation-purpose.js';

export type {
  ConversationExecutionScopeBinding,
  ConversationExecutionScopeRefs,
} from './domain/execution/conversation-execution-scope-binding.js';

export interface ConversationPurposeDecisionReadModel {
  readonly purpose: ConversationPurpose;
  readonly confidence: number;
  readonly evidence: readonly string[];
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly control?: ConversationControlKind;
  readonly source: 'conversation_purpose';
}

export function projectConversationPurposeDecision(
  decision: ConversationPurposeDecision,
): ConversationPurposeDecisionReadModel {
  return Object.freeze({
    purpose: decision.purpose,
    confidence: decision.confidence,
    evidence: Object.freeze([...decision.evidence]),
    requestRefId: decision.requestRefId,
    taskRefId: decision.taskRefId,
    control: decision.control,
    source: 'conversation_purpose',
  });
}

export interface ConversationRouteExecutionExpectation {
  readonly routeId: string;
  readonly routeKind: AgentWorkflowRouteContract['routeKind'];
  readonly topology: AgentWorkflowRouteContract['topology'];
  readonly selectedAgentIds: readonly string[];
  readonly modelTier: AgentWorkflowRouteContract['modelSelection']['tier'];
  readonly missingContextKinds: readonly string[];
  readonly approvalRequired: boolean;
  readonly governanceAllowed: boolean;
  readonly governanceStatus: RouteGovernanceOutcomeStatus;
  readonly blockedReason?: string;
  readonly stopCondition?: string;
  readonly requiredActions: readonly string[];
  readonly policyRuleIds: readonly string[];
  readonly workspaceEdit: AgentWorkflowRouteContract['toolPolicy']['workspaceEdit'];
  readonly webSearch: AgentWorkflowRouteContract['toolPolicy']['webSearch'];
  readonly localTools: AgentWorkflowRouteContract['toolPolicy']['localTools'];
  readonly canExecuteWithoutHumanDecision: boolean;
}

export function projectConversationRouteExecutionExpectation(
  contract: AgentWorkflowRouteContract,
): ConversationRouteExecutionExpectation {
  const missingContextKinds = [...contract.contextPlan.missingKinds];
  const governanceOutcome = routeGovernanceOutcomeForContract(contract);
  return {
    routeId: contract.id,
    routeKind: contract.routeKind,
    topology: contract.topology,
    selectedAgentIds: contract.selectedAgents.map(agent => agent.agentId),
    modelTier: contract.modelSelection.tier,
    missingContextKinds,
    approvalRequired: contract.approvalPolicy.required,
    governanceAllowed: governanceOutcome.allowed,
    governanceStatus: governanceOutcome.status,
    blockedReason: governanceOutcome.blockedReason,
    stopCondition: governanceOutcome.stopCondition,
    requiredActions: [...governanceOutcome.requiredActions],
    policyRuleIds: [...governanceOutcome.policyRuleIds],
    workspaceEdit: contract.toolPolicy.workspaceEdit,
    webSearch: contract.toolPolicy.webSearch,
    localTools: contract.toolPolicy.localTools,
    canExecuteWithoutHumanDecision:
      governanceOutcome.allowed && governanceOutcome.status === 'ready',
  };
}

export type ConversationRouteWorkflowCoordinationKind =
  | 'approval_required'
  | 'missing_context'
  | 'review_required'
  | 'governance_blocked'
  | 'multi_agent_topology'
  | 'human_interrupt_topology';

export interface ConversationRouteWorkflowExpectation {
  readonly routeId: string;
  readonly requestRefId: string;
  readonly routeKind: AgentWorkflowRouteContract['routeKind'];
  readonly topology: AgentWorkflowRouteContract['topology'];
  readonly workflowRefs: readonly string[];
  readonly routeLevelAgentRoles: readonly string[];
  readonly requiredEvidenceKinds: readonly string[];
  readonly outputContractKinds: readonly string[];
  readonly coordinationRequired: boolean;
  readonly coordinationKinds: readonly ConversationRouteWorkflowCoordinationKind[];
  readonly findings: readonly string[];
  readonly source: 'conversation_read_model';
}

export function projectConversationRouteWorkflowExpectation(input: {
  readonly contract: AgentWorkflowRouteContract;
  readonly workflowRefs?: readonly string[];
  readonly findings?: readonly string[];
}): ConversationRouteWorkflowExpectation {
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
    source: 'conversation_read_model',
  };
}

function routeWorkflowCoordinationKinds(
  contract: AgentWorkflowRouteContract,
  missingContextKinds: readonly string[],
): ConversationRouteWorkflowCoordinationKind[] {
  const governanceOutcome = routeGovernanceOutcomeForContract(contract);
  return [
    governanceOutcome.status === 'blocked' ? 'governance_blocked' : undefined,
    governanceOutcome.status === 'review_required' ? 'review_required' : undefined,
    contract.approvalPolicy.required ? 'approval_required' : undefined,
    missingContextKinds.length > 0 ? 'missing_context' : undefined,
    contract.topology === 'parallel' || contract.topology === 'orchestrator_worker'
      ? 'multi_agent_topology'
      : undefined,
    contract.topology === 'human_interrupt' ? 'human_interrupt_topology' : undefined,
  ].filter((kind): kind is ConversationRouteWorkflowCoordinationKind => kind !== undefined);
}

function routeWorkflowRequiredEvidenceKinds(
  contract: AgentWorkflowRouteContract,
  missingContextKinds: readonly string[],
): string[] {
  const governanceOutcome = routeGovernanceOutcomeForContract(contract);
  return [
    'route_contract',
    'route_trace',
    `governance:${governanceOutcome.status}`,
    governanceOutcome.stopCondition
      ? `stop_condition:${governanceOutcome.stopCondition}`
      : undefined,
    ...contract.trace.evidenceIds.map(id => `trace:${id}`),
    ...contract.trace.policyRuleIds.map(id => `policy:${id}`),
    ...governanceOutcome.requiredActions.map(action => `required_action:${action}`),
    ...missingContextKinds.map(kind => `missing_context:${kind}`),
  ].filter((kind): kind is string => kind !== undefined);
}

function routeWorkflowOutputContractKinds(
  contract: AgentWorkflowRouteContract,
  missingContextKinds: readonly string[],
): string[] {
  const governanceOutcome = routeGovernanceOutcomeForContract(contract);
  return [
    'route_workflow_expectation',
    contract.selectedAgents.length > 0 ? 'agent_role_expectation' : undefined,
    governanceOutcome.status === 'blocked' ? 'route_stop_condition' : undefined,
    governanceOutcome.status === 'review_required' ? 'review_requirement' : undefined,
    contract.approvalPolicy.required ? 'approval_requirement' : undefined,
    missingContextKinds.length > 0 ? 'context_requirement' : undefined,
    contract.controlPlane.artifactExpectations.length > 0 ? 'artifact_expectation' : undefined,
  ].filter((kind): kind is string => kind !== undefined);
}

export type ConversationCoordinationEvidenceStatus =
  | 'waiting_for_coordination'
  | 'ready_for_resume'
  | 'closed_without_resume';

export interface ConversationCoordinationEvidenceSnapshot {
  readonly coordinationId: string;
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly orchestratorRunId: string;
  readonly subAgentRunIds: readonly string[];
  readonly kind: CoordinationRequest['kind'];
  readonly settlementStatus: CoordinationRequest['status'];
  readonly requiredDecision: CoordinationRequest['requiredDecision'];
  readonly recommendedAction: CoordinationRequest['recommendedAction'];
  readonly proposalCount: number;
  readonly responseCount: number;
  readonly artifactExpectationCount: number;
  readonly hasAdjustment: boolean;
  readonly adjustmentRequestId?: string;
  readonly approvalRequestId?: string;
  readonly resolvedAt?: number;
  readonly evidenceStatus: ConversationCoordinationEvidenceStatus;
  readonly canResumeFromConversationEvidence: boolean;
  readonly resumeEvidenceRefs: readonly string[];
  readonly source: 'conversation_read_model';
}

export function projectConversationCoordinationEvidence(input: {
  readonly coordination: CoordinationRequest;
  readonly settlement?: CoordinationSettlementStateSnapshot;
}): ConversationCoordinationEvidenceSnapshot {
  const { coordination } = input;
  const settlement = input.settlement ?? settlementFromCoordination(coordination);
  const evidenceStatus = projectCoordinationEvidenceStatus(settlement);
  return {
    coordinationId: coordination.id,
    requestRefId: coordination.requestRefId,
    taskRefId: coordination.taskRefId,
    orchestratorRunId: coordination.orchestratorRunId,
    subAgentRunIds: [...coordination.subAgentRunIds],
    kind: coordination.kind,
    settlementStatus: settlement.status,
    requiredDecision: coordination.requiredDecision,
    recommendedAction: settlement.recommendedAction,
    proposalCount: settlement.proposalCount,
    responseCount: settlement.responseCount,
    artifactExpectationCount: coordination.artifactExpectations?.length ?? 0,
    hasAdjustment: coordination.adjustment !== undefined,
    adjustmentRequestId: coordination.adjustmentRequestId,
    approvalRequestId: coordination.approvalRequestId,
    resolvedAt: settlement.resolvedAt,
    evidenceStatus,
    canResumeFromConversationEvidence: evidenceStatus === 'ready_for_resume',
    resumeEvidenceRefs: coordinationResumeEvidenceRefs(coordination),
    source: 'conversation_read_model',
  };
}

function settlementFromCoordination(
  coordination: CoordinationRequest,
): CoordinationSettlementStateSnapshot {
  return {
    coordinationId: coordination.id,
    status: coordination.status,
    recommendedAction: coordination.recommendedAction,
    proposalCount: coordination.proposals.length,
    responseCount: coordination.responses.length,
    resolvedAt: coordination.resolvedAt,
  };
}

function projectCoordinationEvidenceStatus(
  settlement: CoordinationSettlementStateSnapshot,
): ConversationCoordinationEvidenceStatus {
  if (settlement.status === 'resolved') return 'ready_for_resume';
  if (settlement.status === 'open') return 'waiting_for_coordination';
  return 'closed_without_resume';
}

function coordinationResumeEvidenceRefs(coordination: CoordinationRequest): readonly string[] {
  return [
    coordination.id,
    coordination.requestRefId,
    coordination.taskRefId,
    coordination.adjustmentRequestId,
    coordination.approvalRequestId,
  ].filter((ref): ref is string => ref !== undefined);
}

export type { ContinuationSignal } from './domain/input/continuation-signal.js';
export type {
  ConversationControlKind,
  ConversationPurpose,
  ConversationPurposeDecision,
} from './domain/input/conversation-purpose.js';
export type {
  InstructionIntent,
  InstructionIntentKind,
  InstructionSignalProfile,
} from './domain/input/instruction-intent.js';
export type {
  AgentRoutingCapability,
  AgentWorkflowActionAuthority,
  AgentWorkflowPrimaryIntent,
  AgentWorkflowRouteContract,
  AgentWorkflowTopology,
  LlmRouteJudgement,
  RouteGovernanceOutcome,
  RouteGovernanceOutcomeStatus,
} from './domain/execution/agent-workflow-route-contract.js';
export type {
  ConversationInstructionRoute,
  ConversationRequestRef,
  ConversationTaskRef,
} from './domain/execution/instruction-correlation.js';
export type {
  WorkflowArtifactExpectation,
  WorkflowControlSurface,
} from './domain/execution/workflow-control-surface.js';
export type { RoutingObservation } from './domain/execution/routing-recommendation.js';
export type { CoordinationApprovalDecision } from './domain/execution/coordination-approval.js';
export type {
  AgentCoordinationProposal,
  AgentCoordinationStance,
  CoordinationRequest,
  CoordinationRequestKind,
  CoordinationRequestStatus,
  CoordinationRequiredDecision,
  CoordinationResolution,
  CoordinationResolutionAction,
  CoordinationResponse,
} from './domain/execution/coordination-request.js';
export type {
  AdjustmentResponse,
  AdjustmentSurfaceSnapshot,
  CoordinationField,
  CoordinationKind,
  CoordinationOption,
} from './domain/execution/adjustment-surface.js';
export type { AgentKind } from './domain/execution/execution.js';
export type { WorkflowDefinition, WorkflowStep } from './domain/workflow/workflow-definition.js';
