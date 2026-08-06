import type { InstructionIntent } from '../input/instruction-intent.js';
import type { ConversationInstructionRoute } from './instruction-correlation.js';
import {
  routeGovernanceOutcomeForContract,
  type AgentWorkflowActionAuthority,
  type AgentWorkflowRouteContract,
  type GovernedRouteDecision,
  type RouteGovernanceOutcomeStatus,
} from './agent-workflow-route-contract.js';

export type ConversationRouteGovernancePosture =
  | { readonly mode: 'enforced' }
  | { readonly mode: 'development_open' };

export type ConversationRouteDisposition =
  | 'allow'
  | 'require_context'
  | 'require_approval'
  | 'require_review'
  | 'block';

export interface ConversationRouteDecisionSnapshot {
  readonly disposition: ConversationRouteDisposition;
  readonly authority: AgentWorkflowActionAuthority;
  readonly routeContract: AgentWorkflowRouteContract;
}

export interface ConversationRouteRuleEvaluation {
  readonly ruleId: string;
  readonly evaluatedDecision: ConversationRouteDisposition;
  readonly effectiveDecision: ConversationRouteDisposition;
  readonly hardSafety: boolean;
  readonly wouldBlock: boolean;
  readonly reason: string;
}

export interface ConversationRouteGovernanceEvaluation {
  readonly posture: ConversationRouteGovernancePosture;
  readonly evaluatedDecision: ConversationRouteDecisionSnapshot;
  readonly effectiveDecision: ConversationRouteDecisionSnapshot;
  readonly wouldBlock: boolean;
  readonly ruleEvaluations: readonly ConversationRouteRuleEvaluation[];
}

export interface EvaluateConversationRouteGovernanceInput {
  readonly posture?: ConversationRouteGovernancePosture;
  readonly intent: InstructionIntent;
  readonly originalRoute: ConversationInstructionRoute;
  readonly routeContract: AgentWorkflowRouteContract;
  readonly governedDecision: GovernedRouteDecision;
  readonly hasWorkspacePath: boolean;
  readonly hasWriteAccess: boolean;
}

const ENFORCED_POSTURE: ConversationRouteGovernancePosture = Object.freeze({
  mode: 'enforced',
});

export function normalizeConversationRouteGovernancePosture(
  posture?: ConversationRouteGovernancePosture,
): ConversationRouteGovernancePosture {
  if (posture === undefined) return ENFORCED_POSTURE;
  if (
    posture === null ||
    typeof posture !== 'object' ||
    Object.keys(posture).length !== 1 ||
    (posture.mode !== 'enforced' && posture.mode !== 'development_open')
  ) {
    throw new Error('conversation_route_governance_posture_invalid');
  }
  return Object.freeze({ mode: posture.mode });
}

export function evaluateConversationRouteGovernance(
  input: EvaluateConversationRouteGovernanceInput,
): ConversationRouteGovernanceEvaluation {
  const posture = normalizeConversationRouteGovernancePosture(input.posture);
  const disposition = dispositionFor(routeGovernanceOutcomeForContract(input.routeContract).status);
  const evaluatedDecision = decisionSnapshot(input, disposition);
  const effectiveDecision = decisionSnapshot(input, disposition);
  const ruleEvaluations = ruleEvaluationsFor(input, disposition);

  return Object.freeze({
    posture,
    evaluatedDecision,
    effectiveDecision,
    wouldBlock: false,
    ruleEvaluations: freezeArray(ruleEvaluations),
  });
}

function decisionSnapshot(
  input: EvaluateConversationRouteGovernanceInput,
  disposition: ConversationRouteDisposition,
): ConversationRouteDecisionSnapshot {
  return Object.freeze({
    disposition,
    authority: input.governedDecision.finalAuthority,
    routeContract: deepCloneAndFreeze(input.routeContract),
  });
}

function ruleEvaluationsFor(
  input: EvaluateConversationRouteGovernanceInput,
  disposition: ConversationRouteDisposition,
): ConversationRouteRuleEvaluation[] {
  const rules: Array<{
    readonly ruleId: string;
    readonly hardSafety: boolean;
    readonly reason: string;
  }> = [];
  const policyRuleIds = new Set(
    input.governedDecision.policyAdjustments.map(adjustment => adjustment.ruleId),
  );

  if (input.intent.writePermission === 'denied') {
    rules.push({
      ruleId: 'write-denied-cannot-upgrade',
      hardSafety: true,
      reason: 'explicit_user_write_denial_preserved',
    });
  }
  if (
    input.originalRoute === 'workspace_edit_plan' &&
    (!input.hasWorkspacePath || !input.hasWriteAccess)
  ) {
    rules.push({
      ruleId: 'workspace-write-requires-access',
      hardSafety: true,
      reason: 'workspace_write_authority_missing_or_denied',
    });
  }
  if (policyRuleIds.has('agent-config-requires-approval')) {
    rules.push({
      ruleId: 'agent-config-requires-approval',
      hardSafety: true,
      reason: 'agent_configuration_approval_preserved',
    });
  }
  if (policyRuleIds.has('high-risk-requires-human-interrupt')) {
    rules.push({
      ruleId: 'high-risk-requires-human-interrupt',
      hardSafety: true,
      reason: 'high_risk_human_interrupt_preserved',
    });
  }

  const ordinaryWorkspaceApproval =
    input.routeContract.routeKind === 'workspace_edit_plan' &&
    input.routeContract.approvalPolicy.approvalKind === 'workspace_edit' &&
    input.governedDecision.finalAuthority === 'write_after_approval' &&
    input.governedDecision.allowed &&
    input.routeContract.contextPlan.missingKinds.length === 0 &&
    input.intent.writePermission !== 'denied' &&
    input.hasWorkspacePath &&
    input.hasWriteAccess &&
    input.governedDecision.judgement.risk !== 'high';
  if (ordinaryWorkspaceApproval) {
    rules.push({
      ruleId: 'ordinary-workspace-edit-approval',
      hardSafety: false,
      reason: 'development_candidate_observed_strict_approval_preserved',
    });
  }

  const outcomeRule = outcomeRuleFor(disposition, ordinaryWorkspaceApproval);
  rules.push(outcomeRule);

  return rules.map(rule =>
    Object.freeze({
      ...rule,
      evaluatedDecision: disposition,
      effectiveDecision: disposition,
      wouldBlock: false,
    }),
  );
}

function outcomeRuleFor(
  disposition: ConversationRouteDisposition,
  ordinaryWorkspaceApproval: boolean,
): {
  readonly ruleId: string;
  readonly hardSafety: boolean;
  readonly reason: string;
} {
  switch (disposition) {
    case 'allow':
      return {
        ruleId: 'route-ready',
        hardSafety: false,
        reason: 'strict_route_ready_preserved',
      };
    case 'require_context':
      return {
        ruleId: 'route-context-required',
        hardSafety: true,
        reason: 'required_context_preserved',
      };
    case 'require_approval':
      return {
        ruleId: 'route-approval-required',
        hardSafety: !ordinaryWorkspaceApproval,
        reason: ordinaryWorkspaceApproval
          ? 'development_candidate_observed_strict_approval_preserved'
          : 'required_approval_preserved',
      };
    case 'require_review':
      return {
        ruleId: 'route-review-required',
        hardSafety: true,
        reason: 'required_review_preserved',
      };
    case 'block':
      return {
        ruleId: 'route-blocked',
        hardSafety: true,
        reason: 'strict_route_block_preserved',
      };
  }
}

function dispositionFor(status: RouteGovernanceOutcomeStatus): ConversationRouteDisposition {
  switch (status) {
    case 'ready':
      return 'allow';
    case 'needs_context':
      return 'require_context';
    case 'needs_approval':
      return 'require_approval';
    case 'review_required':
      return 'require_review';
    case 'blocked':
      return 'block';
  }
}

function deepCloneAndFreeze<T>(value: T): T {
  if (Array.isArray(value)) {
    return freezeArray(value.map(item => deepCloneAndFreeze(item))) as T;
  }
  if (value !== null && typeof value === 'object') {
    const clone = Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, deepCloneAndFreeze(nested)]),
    );
    return Object.freeze(clone) as T;
  }
  return value;
}

function freezeArray<T>(items: readonly T[]): readonly T[] {
  return Object.freeze([...items]);
}
