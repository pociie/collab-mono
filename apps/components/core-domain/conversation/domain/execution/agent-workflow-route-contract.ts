import type { InstructionIntent, InstructionSignalProfile } from '../input/instruction-intent.js';
import type { RequestSurfaceSignal } from '../input/request-surface-signal.js';
import type { ContinuationSignal } from '../input/continuation-signal.js';
import type { WorkflowControlPlane } from './workflow-control-surface.js';
import type {
  ConversationInstructionRoute,
  ConversationRequestRef,
} from './instruction-correlation.js';
import { governRouteDecision } from './agent-workflow-route-governance.domain-policy.js';
import { composeWorkflowControlPlane } from './route-control-plane.domain-policy.js';

export type AgentWorkflowPrimaryIntent =
  | 'answer'
  | 'explain'
  | 'plan'
  | 'review'
  | 'edit_workspace'
  | 'continue_task'
  | 'inspect_status'
  | 'request_context'
  | 'configure_agent'
  | 'manage_workflow'
  | 'approve_or_reject'
  | 'recover_failure';

export type AgentWorkflowTopology =
  | 'direct'
  | 'chain'
  | 'parallel'
  | 'orchestrator_worker'
  | 'evaluator_optimizer'
  | 'human_interrupt'
  | 'configuration_update';

export type AgentWorkflowActionAuthority =
  | 'read_only'
  | 'plan_only'
  | 'write_after_approval'
  | 'write_granted'
  | 'configuration_after_approval';

export interface LlmRouteJudgement {
  readonly primaryIntent: AgentWorkflowPrimaryIntent;
  readonly workflowTopology: AgentWorkflowTopology;
  readonly actionAuthority: AgentWorkflowActionAuthority;
  readonly complexity: 'simple' | 'compound' | 'open_ended';
  readonly risk: 'low' | 'medium' | 'high';
  readonly needsHumanDecision: boolean;
  readonly needsMoreContext: boolean;
  readonly selectedAgentIds: readonly string[];
  readonly requiredCapabilities: readonly string[];
  readonly requiredContextKinds: readonly string[];
  readonly recommendedModelTier: 'small' | 'default' | 'strong';
  readonly confidence: number;
  readonly reasoning: string;
}

export interface GovernedRouteDecision {
  readonly judgement: LlmRouteJudgement;
  readonly allowed: boolean;
  readonly finalAuthority: AgentWorkflowActionAuthority;
  readonly policyAdjustments: readonly {
    readonly ruleId: string;
    readonly from: string;
    readonly to: string;
    readonly reason: string;
  }[];
  readonly blockedReason?: string;
}

export type RouteGovernanceOutcomeStatus =
  | 'ready'
  | 'needs_context'
  | 'needs_approval'
  | 'review_required'
  | 'blocked';

export interface RouteGovernanceOutcome {
  readonly allowed: boolean;
  readonly status: RouteGovernanceOutcomeStatus;
  readonly blockedReason?: string;
  readonly stopCondition?: string;
  readonly requiredActions: readonly string[];
  readonly policyRuleIds: readonly string[];
}

export interface AgentRoutingCapability {
  readonly agentId: string;
  readonly label: string;
  readonly role: string;
  readonly capabilities: readonly string[];
  readonly preferredTopologies: readonly string[];
  readonly defaultModel?: string;
  readonly modelTier?: 'small' | 'default' | 'strong';
  readonly toolPolicyHints: readonly string[];
  readonly contextRequirements: readonly string[];
  readonly qualityScore?: number;
}

export interface AgentWorkflowRouteContract {
  readonly id: string;
  readonly requestRefId: string;
  readonly routeKind: ConversationInstructionRoute;
  readonly topology: AgentWorkflowTopology;
  readonly selectedAgents: readonly {
    readonly agentId: string;
    readonly role: string;
    readonly reason: string;
  }[];
  readonly modelSelection: {
    readonly tier: 'small' | 'default' | 'strong';
    readonly providerId?: string;
    readonly modelId?: string;
  };
  readonly contextPlan: {
    readonly requiredKinds: readonly string[];
    readonly optionalKinds: readonly string[];
    readonly missingKinds: readonly string[];
  };
  readonly toolPolicy: {
    readonly workspaceEdit: 'disabled' | 'approval_required' | 'enabled';
    readonly webSearch: 'disabled' | 'allowed';
    readonly localTools: 'disabled' | 'guided' | 'allowed';
  };
  readonly approvalPolicy: {
    readonly required: boolean;
    readonly reason?: string;
    readonly approvalKind?: 'workspace_edit' | 'agent_config' | 'external_tool' | 'high_risk';
  };
  readonly governanceOutcome?: RouteGovernanceOutcome;
  readonly controlPlane: WorkflowControlPlane;
  readonly trace: {
    readonly classifier: 'llm_structured' | 'deterministic' | 'profile_cache' | 'fallback';
    readonly confidence: number;
    readonly reasoning: string;
    readonly evidenceIds: readonly string[];
    readonly policyRuleIds: readonly string[];
  };
}

export type RouteExecutionExpectationSnapshot = {
  readonly routeId: string;
  readonly routeKind: ConversationInstructionRoute;
  readonly topology: AgentWorkflowTopology;
  readonly selectedAgentIds: readonly string[];
  readonly modelTier: 'small' | 'default' | 'strong';
  readonly missingContextKinds: readonly string[];
  readonly approvalRequired: boolean;
  readonly governanceAllowed: boolean;
  readonly governanceStatus: RouteGovernanceOutcomeStatus;
  readonly blockedReason?: string;
  readonly stopCondition?: string;
  readonly requiredActions: readonly string[];
  readonly workspaceEdit: AgentWorkflowRouteContract['toolPolicy']['workspaceEdit'];
  readonly webSearch: AgentWorkflowRouteContract['toolPolicy']['webSearch'];
  readonly localTools: AgentWorkflowRouteContract['toolPolicy']['localTools'];
  readonly canExecuteWithoutHumanDecision: boolean;
};

export class RouteExecutionExpectation {
  private constructor(private readonly snapshot: RouteExecutionExpectationSnapshot) {}

  static from(contract: AgentWorkflowRouteContract): RouteExecutionExpectation {
    const governanceOutcome = routeGovernanceOutcomeForContract(contract);
    return new RouteExecutionExpectation({
      routeId: contract.id,
      routeKind: contract.routeKind,
      topology: contract.topology,
      selectedAgentIds: contract.selectedAgents.map(agent => agent.agentId),
      modelTier: contract.modelSelection.tier,
      missingContextKinds: [...contract.contextPlan.missingKinds],
      approvalRequired: contract.approvalPolicy.required,
      governanceAllowed: governanceOutcome.allowed,
      governanceStatus: governanceOutcome.status,
      blockedReason: governanceOutcome.blockedReason,
      stopCondition: governanceOutcome.stopCondition,
      requiredActions: [...governanceOutcome.requiredActions],
      workspaceEdit: contract.toolPolicy.workspaceEdit,
      webSearch: contract.toolPolicy.webSearch,
      localTools: contract.toolPolicy.localTools,
      canExecuteWithoutHumanDecision:
        governanceOutcome.allowed && governanceOutcome.status === 'ready',
    });
  }

  canExecuteWithoutHumanDecision(): boolean {
    return this.snapshot.canExecuteWithoutHumanDecision;
  }

  missingContextKinds(): string[] {
    return [...this.snapshot.missingContextKinds];
  }

  toSnapshot(): RouteExecutionExpectationSnapshot {
    return {
      ...this.snapshot,
      selectedAgentIds: [...this.snapshot.selectedAgentIds],
      missingContextKinds: this.missingContextKinds(),
      requiredActions: [...this.snapshot.requiredActions],
    };
  }
}

export function routeGovernanceOutcomeForContract(
  contract: AgentWorkflowRouteContract,
): RouteGovernanceOutcome {
  if (contract.governanceOutcome) {
    return {
      allowed: contract.governanceOutcome.allowed,
      status: contract.governanceOutcome.status,
      blockedReason: contract.governanceOutcome.blockedReason,
      stopCondition: contract.governanceOutcome.stopCondition,
      requiredActions: [...contract.governanceOutcome.requiredActions],
      policyRuleIds: [...contract.governanceOutcome.policyRuleIds],
    };
  }
  return RouteGovernanceOutcomeProjection.from({
    governed: {
      judgement: {
        primaryIntent: 'answer',
        workflowTopology: contract.topology,
        actionAuthority: contract.approvalPolicy.required ? 'write_after_approval' : 'read_only',
        complexity: 'simple',
        risk: contract.approvalPolicy.required ? 'medium' : 'low',
        needsHumanDecision: false,
        needsMoreContext: contract.contextPlan.missingKinds.length > 0,
        selectedAgentIds: contract.selectedAgents.map(agent => agent.agentId),
        requiredCapabilities: [],
        requiredContextKinds: contract.contextPlan.requiredKinds,
        recommendedModelTier: contract.modelSelection.tier,
        confidence: contract.trace.confidence,
        reasoning: contract.trace.reasoning,
      },
      allowed: true,
      finalAuthority: contract.approvalPolicy.required ? 'write_after_approval' : 'read_only',
      policyAdjustments: contract.trace.policyRuleIds.map(ruleId => ({
        ruleId,
        from: 'read_only',
        to: contract.approvalPolicy.required ? 'write_after_approval' : 'read_only',
        reason: 'preserved legacy route contract policy ref',
      })),
    },
    routeKind: contract.routeKind,
    topology: contract.topology,
    missingKinds: contract.contextPlan.missingKinds,
    approvalRequired: contract.approvalPolicy.required,
  });
}

export class AgentWorkflowRoute {
  private constructor(private readonly contract: AgentWorkflowRouteContract) {}

  static fromContract(contract: AgentWorkflowRouteContract): AgentWorkflowRoute {
    return new AgentWorkflowRoute(contract);
  }

  executionExpectation(): RouteExecutionExpectation {
    return RouteExecutionExpectation.from(this.contract);
  }
}

export type RouteContractCompilerInput = {
  readonly intent: InstructionIntent;
  readonly route: ConversationInstructionRoute;
  readonly requestRef: ConversationRequestRef;
  readonly continuationSignal?: ContinuationSignal;
  readonly workspacePath?: string;
  readonly hasWriteAccess?: boolean;
  readonly availableAgents?: readonly AgentRoutingCapability[];
  readonly contextRefKinds?: readonly string[];
  readonly providerId?: string;
  readonly modelId?: string;
  readonly classifier?: AgentWorkflowRouteContract['trace']['classifier'];
  readonly judgement?: LlmRouteJudgement;
  readonly signalProfile?: InstructionSignalProfile;
  readonly requestSurface?: RequestSurfaceSignal;
};

export function compileAgentWorkflowRouteContract(
  input: RouteContractCompilerInput,
): AgentWorkflowRouteContract {
  return RouteContractCompiler.compile(input);
}

export interface AgentWorkflowRouteCompilation {
  readonly routeContract: AgentWorkflowRouteContract;
  readonly governedDecision: GovernedRouteDecision;
}

export function compileAgentWorkflowRouteDecision(
  input: RouteContractCompilerInput,
): AgentWorkflowRouteCompilation {
  return RouteContractCompiler.compileDecision(input);
}

export class RouteContractCompiler {
  static compile(input: RouteContractCompilerInput): AgentWorkflowRouteContract {
    return RouteContractCompiler.compileDecision(input).routeContract;
  }

  static compileDecision(input: RouteContractCompilerInput): AgentWorkflowRouteCompilation {
    const requestSurface = input.requestSurface ?? input.signalProfile?.surface;
    const judgement =
      input.judgement ??
      DeterministicRouteJudgement.from({
        intent: input.intent,
        route: input.route,
        availableAgents: input.availableAgents ?? [],
      }).toSnapshot();
    const governed = governRouteDecision({
      judgement,
      intent: input.intent,
      route: input.route,
      hasWorkspacePath: Boolean(input.workspacePath?.trim()),
      hasWriteAccess: input.hasWriteAccess ?? Boolean(input.workspacePath?.trim()),
    });
    const governedRoute = GovernedRoute.from(input.route, governed);
    const routeKind = governedRoute.routeKind();
    const contextPlan = RouteContextPlan.from({
      intent: input.intent,
      route: input.route,
      baseRequiredKinds: governed.judgement.requiredContextKinds,
      continuationSignal: input.continuationSignal,
      availableContextKinds: input.contextRefKinds ?? [],
    });
    const executionPolicy = RouteExecutionPolicy.from(governed);
    const toolPolicy = executionPolicy.toolPolicy();
    const approvalPolicy = executionPolicy.approvalPolicy();
    const governanceOutcome = RouteGovernanceOutcomeProjection.from({
      governed,
      routeKind,
      topology: governedRoute.topology(),
      missingKinds: contextPlan.missingKinds(),
      approvalRequired: approvalPolicy.required,
    });
    const controlPlane = composeWorkflowControlPlane({
      intent: input.intent,
      signalProfile: input.signalProfile,
      requestSurface,
      judgement: governed.judgement,
      routeKind,
      toolPolicy,
      approvalPolicy,
      missingKinds: contextPlan.missingKinds(),
      requestRef: input.requestRef,
    });
    const routeContract: AgentWorkflowRouteContract = {
      id: `route-${input.requestRef.id}`,
      requestRefId: input.requestRef.id,
      routeKind,
      topology: governedRoute.topology(),
      selectedAgents: AgentSelection.from(
        governed.judgement,
        input.availableAgents ?? [],
      ).toSnapshot(),
      modelSelection: {
        tier: governed.judgement.recommendedModelTier,
        providerId: input.providerId,
        modelId: input.modelId,
      },
      contextPlan: contextPlan.toSnapshot(),
      toolPolicy,
      approvalPolicy,
      governanceOutcome,
      controlPlane,
      trace: {
        classifier: input.classifier ?? 'deterministic',
        confidence: governed.judgement.confidence,
        reasoning: governed.judgement.reasoning,
        evidenceIds: evidenceIdsFor(input.intent, requestSurface),
        policyRuleIds: governed.policyAdjustments.map(adjustment => adjustment.ruleId),
      },
    };
    return {
      routeContract,
      governedDecision: governed,
    };
  }
}

export class RouteGovernanceOutcomeProjection {
  static from(input: {
    readonly governed: GovernedRouteDecision;
    readonly routeKind: ConversationInstructionRoute;
    readonly topology: AgentWorkflowTopology;
    readonly missingKinds: readonly string[];
    readonly approvalRequired: boolean;
  }): RouteGovernanceOutcome {
    const policyRuleIds = input.governed.policyAdjustments.map(adjustment => adjustment.ruleId);
    const status = routeGovernanceStatus(input);
    return {
      allowed: input.governed.allowed,
      status,
      blockedReason: input.governed.blockedReason,
      stopCondition: routeGovernanceStopCondition({
        status,
        blockedReason: input.governed.blockedReason,
      }),
      requiredActions: routeGovernanceRequiredActions({
        status,
        missingKinds: input.missingKinds,
        policyRuleIds,
      }),
      policyRuleIds,
    };
  }
}

function routeGovernanceStatus(input: {
  readonly governed: GovernedRouteDecision;
  readonly routeKind: ConversationInstructionRoute;
  readonly topology: AgentWorkflowTopology;
  readonly missingKinds: readonly string[];
  readonly approvalRequired: boolean;
}): RouteGovernanceOutcomeStatus {
  if (!input.governed.allowed) return 'blocked';
  if (input.missingKinds.length > 0 || input.governed.judgement.needsMoreContext) {
    return 'needs_context';
  }
  if (input.approvalRequired) return 'needs_approval';
  if (
    input.governed.judgement.needsHumanDecision ||
    input.topology === 'human_interrupt' ||
    input.routeKind === 'workflow_management' ||
    input.routeKind === 'failure_recovery'
  ) {
    return 'review_required';
  }
  return 'ready';
}

function routeGovernanceStopCondition(input: {
  readonly status: RouteGovernanceOutcomeStatus;
  readonly blockedReason?: string;
}): string | undefined {
  if (input.status === 'ready') return undefined;
  if (input.status === 'blocked') {
    return input.blockedReason ?? 'route_governance_blocked';
  }
  return `route_governance_${input.status}`;
}

function routeGovernanceRequiredActions(input: {
  readonly status: RouteGovernanceOutcomeStatus;
  readonly missingKinds: readonly string[];
  readonly policyRuleIds: readonly string[];
}): readonly string[] {
  switch (input.status) {
    case 'needs_context':
      return input.missingKinds.length > 0
        ? input.missingKinds.map(kind => `provide_context:${kind}`)
        : ['provide_context'];
    case 'needs_approval':
      return ['settle_approval'];
    case 'review_required':
      return ['record_human_or_reviewer_decision'];
    case 'blocked':
      return input.policyRuleIds.length > 0
        ? input.policyRuleIds.map(ruleId => `resolve_policy:${ruleId}`)
        : ['resolve_blocked_route'];
    case 'ready':
      return [];
  }
}

export class DeterministicRouteJudgement {
  private constructor(
    private readonly intent: InstructionIntent,
    private readonly route: ConversationInstructionRoute,
    private readonly availableAgents: readonly AgentRoutingCapability[],
  ) {}

  static from(input: {
    readonly intent: InstructionIntent;
    readonly route: ConversationInstructionRoute;
    readonly availableAgents: readonly AgentRoutingCapability[];
  }): DeterministicRouteJudgement {
    return new DeterministicRouteJudgement(input.intent, input.route, input.availableAgents);
  }

  toSnapshot(): LlmRouteJudgement {
    const risk = this.risk();
    return {
      primaryIntent: this.primaryIntent(),
      workflowTopology: this.topology(),
      actionAuthority: this.actionAuthority(),
      complexity: this.complexity(),
      risk,
      needsHumanDecision:
        this.intent.kind === 'confirmation_requested' ||
        this.intent.kind === 'agent_configuration_requested' ||
        risk === 'high',
      needsMoreContext: this.route === 'context_request',
      selectedAgentIds: this.agentsForIntent(),
      requiredCapabilities: this.requiredCapabilities(),
      requiredContextKinds: this.requiredContextKinds(),
      recommendedModelTier:
        risk === 'high' || this.intent.kind === 'review_requested'
          ? 'strong'
          : this.intent.kind === 'status_requested'
            ? 'small'
            : 'default',
      confidence: this.intent.confidence,
      reasoning: this.intent.reason,
    };
  }

  private primaryIntent(): AgentWorkflowPrimaryIntent {
    switch (this.intent.kind) {
      case 'status_requested':
        return 'inspect_status';
      case 'context_requested':
        return 'request_context';
      case 'explanation_requested':
        return 'explain';
      case 'plan_requested':
        return 'plan';
      case 'workspace_change_requested':
        return 'edit_workspace';
      case 'review_requested':
        return 'review';
      case 'confirmation_requested':
        return 'approve_or_reject';
      case 'cancel_requested':
        return 'manage_workflow';
      case 'agent_configuration_requested':
        return 'configure_agent';
      case 'workflow_management_requested':
        return 'continue_task';
      case 'failure_recovery_requested':
        return 'recover_failure';
      default:
        return 'answer';
    }
  }

  private topology(): AgentWorkflowTopology {
    if (this.route === 'agent_configuration') return 'configuration_update';
    if (this.route === 'approval_flow' || this.intent.kind === 'confirmation_requested')
      return 'human_interrupt';
    if (this.route === 'workspace_edit_plan') {
      if (this.intent.targetType === 'ui' || this.intent.targetType === 'workspace')
        return 'orchestrator_worker';
      return 'evaluator_optimizer';
    }
    if (this.intent.kind === 'review_requested') return 'parallel';
    if (this.route === 'workflow_management' || this.route === 'failure_recovery') return 'chain';
    return 'direct';
  }

  private actionAuthority(): AgentWorkflowActionAuthority {
    if (this.intent.writePermission === 'denied') {
      return this.intent.kind === 'plan_requested' ? 'plan_only' : 'read_only';
    }
    if (this.route === 'agent_configuration') return 'configuration_after_approval';
    if (this.route === 'workspace_edit_plan') {
      return this.intent.writePermission === 'granted' ? 'write_granted' : 'write_after_approval';
    }
    if (this.route === 'approval_flow') return 'write_after_approval';
    if (this.intent.kind === 'plan_requested' || this.intent.kind === 'review_requested')
      return 'plan_only';
    return 'read_only';
  }

  private complexity(): LlmRouteJudgement['complexity'] {
    if (
      this.route === 'workspace_edit_plan' &&
      (this.intent.targetType === 'ui' || this.intent.targetType === 'workspace')
    ) {
      return 'compound';
    }
    if (this.route === 'workflow_management' || this.route === 'failure_recovery')
      return 'open_ended';
    if (this.intent.kind === 'review_requested') return 'compound';
    return 'simple';
  }

  private risk(): LlmRouteJudgement['risk'] {
    if (this.route === 'agent_configuration' || this.route === 'failure_recovery') return 'high';
    if (this.route === 'workspace_edit_plan' && this.intent.evidence.hasHighRiskAction > 0)
      return 'high';
    if (this.route === 'workspace_edit_plan' || this.intent.kind === 'review_requested')
      return 'medium';
    return 'low';
  }

  private requiredCapabilities(): string[] {
    if (this.route === 'workspace_edit_plan') return ['workspace.read', 'workspace.edit.proposal'];
    if (this.route === 'agent_configuration') return ['agent.configure.proposal'];
    if (this.intent.kind === 'review_requested') return ['review.structured', 'quality.evaluate'];
    if (this.route === 'workflow_management') return ['workflow.inspect', 'workflow.transition'];
    if (this.route === 'failure_recovery') return ['workflow.inspect', 'workflow.retry'];
    return ['conversation.respond'];
  }

  private requiredContextKinds(): string[] {
    if (this.route === 'context_request')
      return this.intent.targetRefs.length > 0 ? ['workspace_path'] : ['context_ref'];
    if (this.route === 'workspace_edit_plan') return ['workspace_path'];
    if (this.intent.kind === 'review_requested') return ['target_diff_or_files'];
    if (this.route === 'failure_recovery') return ['run_trace'];
    return [];
  }

  private agentsForIntent(): string[] {
    const capabilities = new Set(this.requiredCapabilities());
    return this.availableAgents
      .filter(agent => agent.capabilities.some(capability => capabilities.has(capability)))
      .sort((left, right) => (right.qualityScore ?? 0) - (left.qualityScore ?? 0))
      .slice(0, this.intent.kind === 'review_requested' ? 3 : 1)
      .map(agent => agent.agentId);
  }
}

export class RouteContextPlan {
  private constructor(
    private readonly required: readonly string[],
    private readonly optional: readonly string[],
    private readonly missing: readonly string[],
  ) {}

  static from(input: {
    readonly intent: InstructionIntent;
    readonly route: ConversationInstructionRoute;
    readonly baseRequiredKinds: readonly string[];
    readonly continuationSignal?: ContinuationSignal;
    readonly availableContextKinds: readonly string[];
  }): RouteContextPlan {
    const required = RouteContextPlan.requiredKinds(
      input.baseRequiredKinds,
      input.continuationSignal,
      input.route,
    );
    const optional = RouteContextPlan.optionalKinds(
      RouteContextPlan.optionalKindsFor(input.intent),
      input.continuationSignal,
      input.route,
    );
    const missing = required.filter(kind => !input.availableContextKinds.includes(kind));
    return new RouteContextPlan(required, optional, missing);
  }

  requiredKinds(): string[] {
    return [...this.required];
  }

  optionalKinds(): string[] {
    return [...this.optional];
  }

  missingKinds(): string[] {
    return [...this.missing];
  }

  toSnapshot(): AgentWorkflowRouteContract['contextPlan'] {
    return {
      requiredKinds: this.requiredKinds(),
      optionalKinds: this.optionalKinds(),
      missingKinds: this.missingKinds(),
    };
  }

  private static requiredKinds(
    baseKinds: readonly string[],
    continuationSignal: ContinuationSignal | undefined,
    route: ConversationInstructionRoute,
  ): string[] {
    if (!continuationSignal?.present) return unique(baseKinds);
    if (route === 'workflow_management' || route === 'failure_recovery') {
      return unique([...baseKinds, 'session_continuation']);
    }
    return unique(baseKinds);
  }

  private static optionalKinds(
    baseKinds: readonly string[],
    continuationSignal: ContinuationSignal | undefined,
    route: ConversationInstructionRoute,
  ): string[] {
    if (!continuationSignal?.present) return unique(baseKinds);
    if (route === 'workflow_management' || route === 'failure_recovery') return unique(baseKinds);
    return unique([...baseKinds, 'session_continuation']);
  }

  private static optionalKindsFor(intent: InstructionIntent): string[] {
    if (intent.targetRefs.length > 0) return ['target_files', 'session_recall'];
    if (intent.kind === 'status_requested') return ['run_status_snapshot'];
    return ['session_recall'];
  }
}

export class AgentSelection {
  private constructor(
    private readonly judgement: LlmRouteJudgement,
    private readonly agents: readonly AgentRoutingCapability[],
  ) {}

  static from(
    judgement: LlmRouteJudgement,
    agents: readonly AgentRoutingCapability[],
  ): AgentSelection {
    return new AgentSelection(judgement, agents);
  }

  toSnapshot(): AgentWorkflowRouteContract['selectedAgents'] {
    const availableSelections = this.judgement.selectedAgentIds
      .map(agentId => this.agents.find(candidate => candidate.agentId === agentId))
      .filter((agent): agent is AgentRoutingCapability => Boolean(agent));
    const fallbackAgent = this.agents.find(
      agent =>
        this.judgement.requiredCapabilities.length > 0 &&
        this.judgement.requiredCapabilities.some(capability =>
          agent.capabilities.includes(capability),
        ),
    );

    if (availableSelections.length === 0 && fallbackAgent) {
      return [
        {
          agentId: fallbackAgent.agentId,
          role: fallbackAgent.role,
          reason: `${fallbackAgent.label} capability가 route 요구사항과 일치해 대체 선택했습니다.`,
        },
      ];
    }

    if (this.judgement.selectedAgentIds.length === 0) {
      return [
        {
          agentId: 'runtime-dynamic',
          role: 'dynamic-fallback',
          reason: '사용 가능한 agent capability가 없어 runtime 동적 계획으로 위임합니다.',
        },
      ];
    }
    if (availableSelections.length === 0) {
      return [
        {
          agentId: 'runtime-dynamic',
          role: 'dynamic-fallback',
          reason: `선택된 agent(${this.judgement.selectedAgentIds.join(', ')})를 사용할 수 없어 runtime 동적 계획으로 위임합니다.`,
        },
      ];
    }
    return availableSelections.map(agent => ({
      agentId: agent.agentId,
      role: agent.role,
      reason: `${agent.label} capability가 요청과 일치합니다.`,
    }));
  }
}

export class GovernedRoute {
  private constructor(
    private readonly route: ConversationInstructionRoute,
    private readonly governed: GovernedRouteDecision,
  ) {}

  static from(route: ConversationInstructionRoute, governed: GovernedRouteDecision): GovernedRoute {
    return new GovernedRoute(route, governed);
  }

  routeKind(): ConversationInstructionRoute {
    if (this.route === 'workspace_edit_plan' && this.governed.finalAuthority === 'plan_only') {
      return 'context_request';
    }
    return this.route;
  }

  topology(): AgentWorkflowTopology {
    if (this.governed.finalAuthority === 'configuration_after_approval')
      return 'configuration_update';
    if (
      this.governed.judgement.risk === 'high' ||
      this.governed.finalAuthority === 'write_after_approval'
    ) {
      return 'human_interrupt';
    }
    return this.governed.judgement.workflowTopology;
  }
}

export class RouteExecutionPolicy {
  private constructor(private readonly governed: GovernedRouteDecision) {}

  static from(governed: GovernedRouteDecision): RouteExecutionPolicy {
    return new RouteExecutionPolicy(governed);
  }

  toolPolicy(): AgentWorkflowRouteContract['toolPolicy'] {
    const workspaceEdit = this.workspaceEditPolicy();
    return {
      workspaceEdit,
      webSearch:
        this.governed.judgement.primaryIntent === 'request_context' ? 'allowed' : 'disabled',
      localTools:
        this.governed.finalAuthority === 'read_only'
          ? 'guided'
          : workspaceEdit === 'disabled'
            ? 'disabled'
            : 'allowed',
    };
  }

  approvalPolicy(): AgentWorkflowRouteContract['approvalPolicy'] {
    if (this.governed.finalAuthority === 'configuration_after_approval') {
      return {
        required: true,
        approvalKind: 'agent_config',
        reason: '에이전트 설정 변경은 적용 전 승인이 필요합니다.',
      };
    }
    if (this.governed.finalAuthority === 'write_after_approval') {
      return {
        required: true,
        approvalKind: this.governed.judgement.risk === 'high' ? 'high_risk' : 'workspace_edit',
        reason:
          this.governed.judgement.risk === 'high'
            ? '고위험 route로 분류되어 human interrupt가 필요합니다.'
            : '워크스페이스 쓰기는 승인 후 실행합니다.',
      };
    }
    return { required: false };
  }

  private workspaceEditPolicy(): AgentWorkflowRouteContract['toolPolicy']['workspaceEdit'] {
    if (this.governed.finalAuthority === 'write_granted') return 'enabled';
    if (this.governed.finalAuthority === 'write_after_approval') return 'approval_required';
    return 'disabled';
  }
}

function evidenceIdsFor(
  intent: InstructionIntent,
  requestSurface?: RequestSurfaceSignal,
): string[] {
  const legacyIds = Object.entries(intent.evidence)
    .filter(([, value]) => (typeof value === 'number' ? value > 0 : value === true))
    .map(([key]) => key);
  if (!requestSurface) return legacyIds;
  const surfaceIds = [
    ...Object.entries(requestSurface.authorityEvidence)
      .filter(([, value]) => value > 0)
      .map(([key]) => `surface.authority.${key}`),
    ...Object.entries(requestSurface.safetyEvidence)
      .filter(([, value]) => value > 0)
      .map(([key]) => `surface.safety.${key}`),
    ...Object.entries(requestSurface.targetEvidence)
      .filter(([, value]) => (typeof value === 'number' ? value > 0 : value === true))
      .map(([key]) => `surface.target.${key}`),
  ];
  return unique([...legacyIds, ...surfaceIds]);
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}
