export type DynamicWorkflowPlanningTrigger =
  | 'low_confidence'
  | 'risk'
  | 'output_contract'
  | 'complex_task';

export type DynamicWorkflowPlanningDecision =
  | 'single_agent'
  | 'use_registered_agents'
  | 'create_dynamic_agents'
  | 'request_context'
  | 'request_approval'
  | 'stop';

export type DynamicWorkflowPlanningChoiceReason =
  | 'confidence_stop'
  | 'context_requested_without_nodes'
  | 'approval_requested_without_nodes'
  | 'dynamic_agent_required'
  | 'registered_agents_required'
  | 'rejected_options_require_context'
  | 'single_agent_sufficient';

export interface DynamicWorkflowPlanningChoiceSnapshot {
  readonly decision: DynamicWorkflowPlanningDecision;
  readonly reason: DynamicWorkflowPlanningChoiceReason;
  readonly nodeCount: number;
  readonly rejectedOptionCount: number;
}

export interface DynamicWorkflowPlanExecutionPolicySnapshot {
  readonly spawnBudget: number;
  readonly requiresApproval: boolean;
  readonly maxParallelism: number;
}

export type DynamicWorkflowPlanningEdge = {
  readonly fromNodeId: string;
  readonly toNodeId: string;
  readonly handoffStrategy: 'selected_context' | 'output_summary';
  readonly reason: string;
};

export type DynamicWorkflowPlanningNode = {
  readonly nodeId: string;
  readonly agentId?: string;
  readonly tier?: string;
  readonly role: string;
  readonly purpose?: string;
  readonly source?: string;
  readonly requiredContextKinds?: readonly string[];
  readonly expectedOutput: string;
};

export interface DynamicWorkflowPlanningPolicy {
  readonly primaryCoverageThreshold: number;
  readonly registeredCoverageThreshold: number;
}

export type DynamicWorkflowLowConfidenceAction =
  | 'request_context'
  | 'add_review_agent'
  | 'request_approval'
  | 'stop';

export interface DynamicWorkflowReviewEscalationDecisionSnapshot {
  readonly shouldPlanReview: boolean;
  readonly reason:
    | 'review_agent_requested'
    | 'blocked_by_guardrail'
    | 'confidence_sufficient'
    | 'different_low_confidence_action';
}

export interface DynamicWorkflowReviewEscalationOutcome<T> {
  reviewAgentRequested(): T;
  blockedByGuardrail(): T;
  confidenceSufficient(): T;
  differentLowConfidenceAction(): T;
}

export interface ReviewEscalationConfidenceThresholdSource {
  readonly score: number;
  readonly threshold: number;
}

export interface ReviewEscalationConfidencePostureSource {
  belowThreshold(): boolean;
}

export type ReviewEscalationConfidenceSource =
  | ReviewEscalationConfidenceThresholdSource
  | ReviewEscalationConfidencePostureSource;

export interface ReviewEscalationGuardrailFlagSource {
  readonly hasBlockingGuardrail: boolean;
}

export interface ReviewEscalationGuardrailPostureSource {
  blocksPreparation(): boolean;
}

export type ReviewEscalationGuardrailSource =
  | ReviewEscalationGuardrailFlagSource
  | ReviewEscalationGuardrailPostureSource;

export interface DynamicWorkflowReviewEscalationSource {
  readonly guardrail: ReviewEscalationGuardrailSource;
  readonly confidence: ReviewEscalationConfidenceSource;
  readonly lowConfidenceAction?: DynamicWorkflowLowConfidenceAction;
}

export interface DynamicWorkflowTriggerConfidenceThresholdSource {
  readonly score: number;
  readonly threshold: number;
  readonly risks: readonly unknown[];
}

export interface DynamicWorkflowTriggerConfidencePostureSource {
  belowThreshold(): boolean;
  hasRisks(): boolean;
}

export type DynamicWorkflowTriggerConfidenceSource =
  | DynamicWorkflowTriggerConfidenceThresholdSource
  | DynamicWorkflowTriggerConfidencePostureSource;

export interface DynamicWorkflowPlanningConfidenceDecisionSource {
  decision(): string;
}

export type DynamicWorkflowPlanningConfidenceDecisionInput =
  | string
  | DynamicWorkflowPlanningConfidenceDecisionSource;

export interface DynamicWorkflowApprovalRequirementSource {
  requiresApproval(): boolean;
}

export interface DynamicWorkflowNodeCountSource {
  count(): number;
}

export interface DynamicWorkflowPlanningNodesSource extends DynamicWorkflowNodeCountSource {
  requiresDynamicAgents(): boolean;
}

export interface DynamicWorkflowPlanningNodePresenceSnapshot {
  readonly nodeCount: number;
  readonly empty: boolean;
  readonly requiresRegisteredAgentWorkflow: boolean;
}

export class DynamicWorkflowPlanningNodePresence {
  private constructor(private readonly value: DynamicWorkflowPlanningNodePresenceSnapshot) {}

  static from(source: DynamicWorkflowNodeCountSource): DynamicWorkflowPlanningNodePresence {
    const nodeCount = source.count();
    return new DynamicWorkflowPlanningNodePresence({
      nodeCount,
      empty: nodeCount === 0,
      requiresRegisteredAgentWorkflow: nodeCount > 1,
    });
  }

  empty(): boolean {
    return this.value.empty;
  }

  requiresRegisteredAgentWorkflow(): boolean {
    return this.value.requiresRegisteredAgentWorkflow;
  }

  snapshot(): DynamicWorkflowPlanningNodePresenceSnapshot {
    return { ...this.value };
  }
}

export interface DynamicWorkflowPlanningRejectedOptionsSource {
  count(): number;
  hasRejectedOptions(): boolean;
}

export const DEFAULT_DYNAMIC_WORKFLOW_PLANNING_POLICY: DynamicWorkflowPlanningPolicy = {
  primaryCoverageThreshold: 0.7,
  registeredCoverageThreshold: 0.7,
};

export class DynamicWorkflowPlanningPolicyMaterial {
  private constructor(private readonly value: DynamicWorkflowPlanningPolicy) {}

  static defaults(): DynamicWorkflowPlanningPolicyMaterial {
    return DynamicWorkflowPlanningPolicyMaterial.from();
  }

  static from(
    policy?: Partial<DynamicWorkflowPlanningPolicy>,
  ): DynamicWorkflowPlanningPolicyMaterial {
    return new DynamicWorkflowPlanningPolicyMaterial({
      ...DEFAULT_DYNAMIC_WORKFLOW_PLANNING_POLICY,
      ...policy,
    });
  }

  snapshot(): DynamicWorkflowPlanningPolicy {
    return { ...this.value };
  }
}

export class DynamicWorkflowSpawnBudget {
  private constructor(private readonly limit: number) {}

  static from(input: {
    readonly spawnBudget?: number;
    readonly confidence: { readonly spawnBudget?: number };
  }): DynamicWorkflowSpawnBudget {
    return new DynamicWorkflowSpawnBudget(Math.max(1, input.spawnBudget ?? input.confidence.spawnBudget ?? 1));
  }

  value(): number {
    return this.limit;
  }

  maxCompanionNodes(): number {
    return Math.max(0, this.limit - 1);
  }

  parallelismForNodeCount(nodeCount: number): number {
    return Math.max(1, Math.min(this.limit, Math.max(1, nodeCount)));
  }

  canAddCompanion(input: {
    readonly currentNodeCount: number;
    readonly hasPrimaryAgent: boolean;
  }): boolean {
    const companionCount = input.currentNodeCount - (input.hasPrimaryAgent ? 1 : 0);
    return companionCount < this.maxCompanionNodes();
  }

  rejectionReason(): string {
    return `spawn budget ${this.limit}을 초과합니다.`;
  }
}

export class DynamicWorkflowPlanningRationale {
  private constructor(private readonly nodeCountValue: number) {}

  static fromNodeCount(nodeCount: number): DynamicWorkflowPlanningRationale {
    const normalizedNodeCount = Math.trunc(nodeCount);

    if (!Number.isFinite(normalizedNodeCount) || normalizedNodeCount < 0) {
      throw new Error('Workflow node count must be a finite non-negative number.');
    }

    return new DynamicWorkflowPlanningRationale(normalizedNodeCount);
  }

  static fromWorkflowNodes(nodes: DynamicWorkflowNodeCountSource): DynamicWorkflowPlanningRationale {
    return DynamicWorkflowPlanningRationale.fromNodeCount(nodes.count());
  }

  text(): string {
    if (this.requiresMultipleWorkflowNodes()) {
      return `${this.nodeCountValue}개 workflow node가 현재 작업 맥락에 필요합니다.`;
    }

    return '등록 agent 하나로 처리 가능한 작업으로 판단했습니다.';
  }

  requiresMultipleWorkflowNodes(): boolean {
    return this.nodeCountValue > 1;
  }

  nodeCount(): number {
    return this.nodeCountValue;
  }
}

export class DynamicWorkflowPlanExecutionPolicy {
  private constructor(private readonly value: DynamicWorkflowPlanExecutionPolicySnapshot) {}

  static from(input: {
    readonly nodeCount: number;
    readonly spawnBudget: DynamicWorkflowSpawnBudget;
    readonly confidence: DynamicWorkflowApprovalRequirementSource;
    readonly planningDecision: DynamicWorkflowApprovalRequirementSource;
  }): DynamicWorkflowPlanExecutionPolicy {
    return new DynamicWorkflowPlanExecutionPolicy({
      spawnBudget: input.spawnBudget.value(),
      requiresApproval: input.confidence.requiresApproval() || input.planningDecision.requiresApproval(),
      maxParallelism: input.spawnBudget.parallelismForNodeCount(input.nodeCount),
    });
  }

  static fromWorkflowNodes(input: {
    readonly workflowNodes: DynamicWorkflowNodeCountSource;
    readonly spawnBudget: DynamicWorkflowSpawnBudget;
    readonly confidence: DynamicWorkflowApprovalRequirementSource;
    readonly planningDecision: DynamicWorkflowApprovalRequirementSource;
  }): DynamicWorkflowPlanExecutionPolicy {
    return DynamicWorkflowPlanExecutionPolicy.from({
      nodeCount: input.workflowNodes.count(),
      spawnBudget: input.spawnBudget,
      confidence: input.confidence,
      planningDecision: input.planningDecision,
    });
  }

  requiresApproval(): boolean {
    return this.value.requiresApproval;
  }

  maxParallelism(): number {
    return this.value.maxParallelism;
  }

  snapshot(): DynamicWorkflowPlanExecutionPolicySnapshot {
    return { ...this.value };
  }
}

export class DynamicWorkflowTriggerPolicy {
  triggerFor(input: {
    readonly confidence: DynamicWorkflowTriggerConfidenceSource;
    readonly assemblyPlan: {
      readonly outputContract: { readonly requiresVerification?: boolean };
    };
  }): DynamicWorkflowPlanningTrigger {
    const confidence = DynamicWorkflowTriggerConfidence.from(input.confidence);
    if (confidence.belowThreshold()) return 'low_confidence';
    if (confidence.hasRisks()) return 'risk';
    if (input.assemblyPlan.outputContract.requiresVerification) return 'output_contract';
    return 'complex_task';
  }
}

export class DynamicWorkflowTriggerConfidence {
  private constructor(
    private readonly belowThresholdValue: boolean,
    private readonly hasRisksValue: boolean,
  ) {}

  static from(source: DynamicWorkflowTriggerConfidenceSource): DynamicWorkflowTriggerConfidence {
    if ('hasRisks' in source) {
      return new DynamicWorkflowTriggerConfidence(source.belowThreshold(), source.hasRisks());
    }

    return new DynamicWorkflowTriggerConfidence(
      source.score < source.threshold,
      source.risks.length > 0,
    );
  }

  belowThreshold(): boolean {
    return this.belowThresholdValue;
  }

  hasRisks(): boolean {
    return this.hasRisksValue;
  }
}

export class DynamicWorkflowReviewEscalationDecision {
  private constructor(private readonly value: DynamicWorkflowReviewEscalationDecisionSnapshot) {}

  static reviewAgentRequested(): DynamicWorkflowReviewEscalationDecision {
    return new DynamicWorkflowReviewEscalationDecision({
      shouldPlanReview: true,
      reason: 'review_agent_requested',
    });
  }

  static blockedByGuardrail(): DynamicWorkflowReviewEscalationDecision {
    return new DynamicWorkflowReviewEscalationDecision({
      shouldPlanReview: false,
      reason: 'blocked_by_guardrail',
    });
  }

  static confidenceSufficient(): DynamicWorkflowReviewEscalationDecision {
    return new DynamicWorkflowReviewEscalationDecision({
      shouldPlanReview: false,
      reason: 'confidence_sufficient',
    });
  }

  static differentLowConfidenceAction(): DynamicWorkflowReviewEscalationDecision {
    return new DynamicWorkflowReviewEscalationDecision({
      shouldPlanReview: false,
      reason: 'different_low_confidence_action',
    });
  }

  shouldPlanReview(): boolean {
    return this.value.shouldPlanReview;
  }

  selectOutcome<T>(outcome: DynamicWorkflowReviewEscalationOutcome<T>): T {
    if (this.value.reason === 'review_agent_requested') return outcome.reviewAgentRequested();
    if (this.value.reason === 'blocked_by_guardrail') return outcome.blockedByGuardrail();
    if (this.value.reason === 'confidence_sufficient') return outcome.confidenceSufficient();
    return outcome.differentLowConfidenceAction();
  }

  reason(): DynamicWorkflowReviewEscalationDecisionSnapshot['reason'] {
    return this.value.reason;
  }

  snapshot(): DynamicWorkflowReviewEscalationDecisionSnapshot {
    return { ...this.value };
  }
}

export class ReviewEscalationConfidence {
  private constructor(private readonly belowThresholdValue: boolean) {}

  static from(source: ReviewEscalationConfidenceSource): ReviewEscalationConfidence {
    if ('belowThreshold' in source) {
      return new ReviewEscalationConfidence(source.belowThreshold());
    }

    return new ReviewEscalationConfidence(source.score < source.threshold);
  }

  belowThreshold(): boolean {
    return this.belowThresholdValue;
  }
}

export class ReviewEscalationGuardrail {
  private constructor(private readonly blocksPreparationValue: boolean) {}

  static from(source: ReviewEscalationGuardrailSource): ReviewEscalationGuardrail {
    if ('blocksPreparation' in source) {
      return new ReviewEscalationGuardrail(source.blocksPreparation());
    }

    return new ReviewEscalationGuardrail(source.hasBlockingGuardrail);
  }

  blocksPreparation(): boolean {
    return this.blocksPreparationValue;
  }
}

export class DynamicWorkflowReviewEscalationMaterial {
  private constructor(
    private readonly guardrailValue: ReviewEscalationGuardrail,
    private readonly confidenceValue: ReviewEscalationConfidence,
    private readonly lowConfidenceActionValue?: DynamicWorkflowLowConfidenceAction,
  ) {}

  static from(source: DynamicWorkflowReviewEscalationSource): DynamicWorkflowReviewEscalationMaterial {
    return new DynamicWorkflowReviewEscalationMaterial(
      ReviewEscalationGuardrail.from(source.guardrail),
      ReviewEscalationConfidence.from(source.confidence),
      source.lowConfidenceAction,
    );
  }

  escalationSource(): DynamicWorkflowReviewEscalationSource {
    return {
      guardrail: this.guardrailValue,
      confidence: this.confidenceValue,
      lowConfidenceAction: this.lowConfidenceActionValue,
    };
  }

  guardrail(): ReviewEscalationGuardrail {
    return this.guardrailValue;
  }

  confidence(): ReviewEscalationConfidence {
    return this.confidenceValue;
  }

  lowConfidenceAction(): DynamicWorkflowLowConfidenceAction | undefined {
    return this.lowConfidenceActionValue;
  }
}

export class DynamicWorkflowReviewEscalationPolicy {
  decisionFor(input: DynamicWorkflowReviewEscalationSource): DynamicWorkflowReviewEscalationDecision {
    const confidence = ReviewEscalationConfidence.from(input.confidence);
    const guardrail = ReviewEscalationGuardrail.from(input.guardrail);
    if (guardrail.blocksPreparation()) return DynamicWorkflowReviewEscalationDecision.blockedByGuardrail();
    if (!confidence.belowThreshold()) return DynamicWorkflowReviewEscalationDecision.confidenceSufficient();
    if (!this.requestsReviewAgent(input.lowConfidenceAction)) {
      return DynamicWorkflowReviewEscalationDecision.differentLowConfidenceAction();
    }
    return DynamicWorkflowReviewEscalationDecision.reviewAgentRequested();
  }

  shouldPlanReview(input: DynamicWorkflowReviewEscalationSource): boolean {
    return this.decisionFor(input).shouldPlanReview();
  }

  private requestsReviewAgent(action: DynamicWorkflowLowConfidenceAction | undefined): boolean {
    return action === 'add_review_agent';
  }
}

export class DynamicWorkflowDecisionPolicy {
  choiceForCollaboration(input: {
    readonly workflowNodes: DynamicWorkflowPlanningNodesSource;
    readonly rejectedOptions: DynamicWorkflowPlanningRejectedOptionsSource;
    readonly confidenceDecision: DynamicWorkflowPlanningConfidenceDecisionInput;
  }): DynamicWorkflowPlanningChoice {
    const confidenceDecision = DynamicWorkflowPlanningConfidenceDecision.from(input.confidenceDecision);
    const nodePresence = DynamicWorkflowPlanningNodePresence.from(input.workflowNodes);
    if (confidenceDecision.stopsExecution()) {
      return DynamicWorkflowPlanningChoice.fromCounts({
        workflowNodes: input.workflowNodes,
        rejectedOptions: input.rejectedOptions,
        decision: 'stop',
        reason: 'confidence_stop',
      });
    }
    if (confidenceDecision.requestsContext() && nodePresence.empty()) {
      return DynamicWorkflowPlanningChoice.fromCounts({
        workflowNodes: input.workflowNodes,
        rejectedOptions: input.rejectedOptions,
        decision: 'request_context',
        reason: 'context_requested_without_nodes',
      });
    }
    if (confidenceDecision.requestsApproval() && nodePresence.empty()) {
      return DynamicWorkflowPlanningChoice.fromCounts({
        workflowNodes: input.workflowNodes,
        rejectedOptions: input.rejectedOptions,
        decision: 'request_approval',
        reason: 'approval_requested_without_nodes',
      });
    }
    if (input.workflowNodes.requiresDynamicAgents()) {
      return DynamicWorkflowPlanningChoice.fromCounts({
        workflowNodes: input.workflowNodes,
        rejectedOptions: input.rejectedOptions,
        decision: 'create_dynamic_agents',
        reason: 'dynamic_agent_required',
      });
    }
    if (nodePresence.requiresRegisteredAgentWorkflow()) {
      return DynamicWorkflowPlanningChoice.fromCounts({
        workflowNodes: input.workflowNodes,
        rejectedOptions: input.rejectedOptions,
        decision: 'use_registered_agents',
        reason: 'registered_agents_required',
      });
    }
    if (input.rejectedOptions.hasRejectedOptions()) {
      return DynamicWorkflowPlanningChoice.fromCounts({
        workflowNodes: input.workflowNodes,
        rejectedOptions: input.rejectedOptions,
        decision: 'request_context',
        reason: 'rejected_options_require_context',
      });
    }
    return DynamicWorkflowPlanningChoice.fromCounts({
      workflowNodes: input.workflowNodes,
      rejectedOptions: input.rejectedOptions,
      decision: 'single_agent',
      reason: 'single_agent_sufficient',
    });
  }

  choiceFor(input: {
    readonly nodes: readonly { readonly tier?: string }[];
    readonly rejected: readonly unknown[];
    readonly confidenceDecision: DynamicWorkflowPlanningConfidenceDecisionInput;
  }): DynamicWorkflowPlanningChoice {
    return this.choiceForCollaboration({
      workflowNodes: {
        count: () => input.nodes.length,
        requiresDynamicAgents: () => input.nodes.some(node => node.tier === 'dynamic'),
      },
      rejectedOptions: {
        count: () => input.rejected.length,
        hasRejectedOptions: () => input.rejected.length > 0,
      },
      confidenceDecision: input.confidenceDecision,
    });
  }

  decide(input: {
    readonly nodes: readonly { readonly tier?: string }[];
    readonly rejected: readonly unknown[];
    readonly confidenceDecision: DynamicWorkflowPlanningConfidenceDecisionInput;
  }): DynamicWorkflowPlanningDecision {
    return this.choiceFor(input).decision();
  }
}

export class DynamicWorkflowPlanningConfidenceDecision {
  private constructor(private readonly value: string) {}

  static from(source: DynamicWorkflowPlanningConfidenceDecisionInput): DynamicWorkflowPlanningConfidenceDecision {
    return typeof source === 'string'
      ? new DynamicWorkflowPlanningConfidenceDecision(source)
      : new DynamicWorkflowPlanningConfidenceDecision(source.decision());
  }

  stopsExecution(): boolean {
    return this.value === 'stop';
  }

  requestsContext(): boolean {
    return this.value === 'request_context';
  }

  requestsApproval(): boolean {
    return this.value === 'request_approval';
  }

  requiresApproval(): boolean {
    return this.requestsApproval();
  }
}

export class DynamicWorkflowPlanningChoice {
  private constructor(private readonly value: DynamicWorkflowPlanningChoiceSnapshot) {}

  static from(input: {
    readonly decision: DynamicWorkflowPlanningDecision;
    readonly reason: DynamicWorkflowPlanningChoiceReason;
    readonly nodes: readonly unknown[];
    readonly rejected: readonly unknown[];
  }): DynamicWorkflowPlanningChoice {
    return DynamicWorkflowPlanningChoice.fromCounts({
      decision: input.decision,
      reason: input.reason,
      workflowNodes: {
        count: () => input.nodes.length,
      },
      rejectedOptions: {
        count: () => input.rejected.length,
      },
    });
  }

  static fromCounts(input: {
    readonly decision: DynamicWorkflowPlanningDecision;
    readonly reason: DynamicWorkflowPlanningChoiceReason;
    readonly workflowNodes: DynamicWorkflowNodeCountSource;
    readonly rejectedOptions: { count(): number };
  }): DynamicWorkflowPlanningChoice {
    return new DynamicWorkflowPlanningChoice({
      decision: input.decision,
      reason: input.reason,
      nodeCount: input.workflowNodes.count(),
      rejectedOptionCount: input.rejectedOptions.count(),
    });
  }

  decision(): DynamicWorkflowPlanningDecision {
    return this.value.decision;
  }

  reason(): DynamicWorkflowPlanningChoiceReason {
    return this.value.reason;
  }

  requestsContext(): boolean {
    return this.value.decision === 'request_context';
  }

  requestsApproval(): boolean {
    return this.value.decision === 'request_approval';
  }

  requiresApproval(): boolean {
    return this.requestsApproval();
  }

  createsDynamicAgents(): boolean {
    return this.value.decision === 'create_dynamic_agents';
  }

  usesRegisteredAgents(): boolean {
    return this.value.decision === 'use_registered_agents';
  }

  snapshot(): DynamicWorkflowPlanningChoiceSnapshot {
    return { ...this.value };
  }
}

export class DynamicWorkflowEdgePolicy {
  edgesFor(nodes: readonly DynamicWorkflowPlanningNode[]): readonly DynamicWorkflowPlanningEdge[] {
    const primaryNodeId = this.primaryNodeId(nodes);
    return primaryNodeId
      ? nodes.slice(1).map(node => ({
        fromNodeId: primaryNodeId,
        toNodeId: node.nodeId,
        handoffStrategy: this.handoffStrategyFor(node),
        reason: `${node.role}가 ${node.expectedOutput} 산출물을 만들 수 있도록 task-specific handoff package를 전달합니다.`,
      }))
      : [];
  }

  private handoffStrategyFor(node: DynamicWorkflowPlanningNode): DynamicWorkflowPlanningEdge['handoffStrategy'] {
    return node.expectedOutput === 'test_plan' || node.expectedOutput === 'risk_review'
      ? 'output_summary'
      : 'selected_context';
  }

  private primaryNodeId(nodes: readonly DynamicWorkflowPlanningNode[]): string | undefined {
    return nodes[0]?.nodeId;
  }
}
