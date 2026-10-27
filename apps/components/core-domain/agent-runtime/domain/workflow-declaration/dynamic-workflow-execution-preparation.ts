import { HandoffPackage, type HandoffPackageSnapshot } from '../handoff/index.js';
import { MaterializedWorkflowOverview } from './dynamic-workflow-materialization.js';
import type {
  DynamicAgentDescriptor,
  DynamicWorkflowMaterializationEdge,
  DynamicWorkflowMaterializationExpectedOutput,
  DynamicWorkflowMaterializationNodeSource,
  DynamicWorkflowMaterializationNodeTier,
  DynamicWorkflowValidationFinding,
  DynamicWorkflowValidationReport,
  MaterializedDynamicWorkflowNode,
  MaterializedDynamicWorkflowPlan,
} from './dynamic-workflow-materialization.js';
import { MissionGoalExecutionPlan } from './mission-goal-execution.js';

export interface DynamicWorkflowContextSeed {
  readonly kind: string;
  readonly label: string;
  readonly path?: string;
  readonly excerpt?: string;
  readonly content?: string;
  readonly required?: boolean;
}

export interface PrimaryAgentRunSummary {
  readonly runId: string;
  readonly label: string;
  readonly instruction: string;
  readonly outputSummary?: string;
  readonly outputContent?: string;
}

export interface DynamicWorkflowExecutionPreparationInput {
  readonly id: string;
  readonly requestRefId: string;
  readonly route:
    | 'status_query'
    | 'workspace_edit_plan'
    | 'model_response'
    | 'context_request'
    | 'approval_flow'
    | 'agent_configuration'
    | 'workflow_management'
    | 'failure_recovery';
  readonly routeRequirement?: DynamicWorkflowExecutionRouteRequirementSource;
  readonly routeProducesWorkspaceEditPlan?: boolean;
  readonly workflow?: MaterializedDynamicWorkflowPlan;
  readonly primaryRun: PrimaryAgentRunSummary;
  readonly contextSeeds: readonly DynamicWorkflowContextSeed[];
}

export interface DynamicWorkflowExecutionRouteRequirementSource {
  producesWorkspaceEditPlan(): boolean;
}

export interface DynamicWorkflowPreparedOutput {
  readonly summary: string;
  readonly content: string;
  readonly data: {
    readonly scaffoldOnly: true;
    readonly workflowPlanId: string;
    readonly materializedWorkflowId: string;
    readonly nodeId: string;
    readonly expectedOutput: DynamicWorkflowMaterializationExpectedOutput;
    readonly dynamicAgent?: DynamicAgentDescriptor;
    readonly handoffPackage: HandoffPackageSnapshot;
  };
}

export interface DynamicWorkflowCompanionHandoff {
  readonly workflowPlanId: string;
  readonly materializedWorkflowId: string;
  readonly nodeId: string;
  readonly upstreamRunId: string;
  readonly incomingEdges: readonly DynamicWorkflowMaterializationEdge[];
  readonly initialContext: readonly DynamicWorkflowContextSeed[];
  readonly package: HandoffPackageSnapshot;
}

export interface DynamicWorkflowCompanionRunPlan {
  readonly nodeId: string;
  readonly agentId?: string;
  readonly tier: DynamicWorkflowMaterializationNodeTier;
  readonly role: string;
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
  readonly expectedOutput: DynamicWorkflowMaterializationExpectedOutput;
  readonly source: DynamicWorkflowMaterializationNodeSource;
  readonly providerId?: string;
  readonly model?: string;
  readonly dynamicAgent?: DynamicAgentDescriptor;
  readonly handoff: DynamicWorkflowCompanionHandoff;
  readonly contextAssembly: {
    readonly requiredContextKinds: readonly string[];
    readonly contextCount: number;
  };
  readonly preparedOutput: DynamicWorkflowPreparedOutput;
}

export interface DynamicWorkflowExecutionPreparation {
  readonly id: string;
  readonly workflowPlanId: string;
  readonly materializedWorkflowId: string;
  readonly status: 'prepared' | 'skipped';
  readonly companionRunPlans: readonly DynamicWorkflowCompanionRunPlan[];
}

export type DynamicWorkflowPreparedExecutionSnapshot = DynamicWorkflowExecutionPreparation;

export interface DynamicWorkflowCompanionRunPlanSetSnapshot {
  readonly companionRunPlans: readonly DynamicWorkflowCompanionRunPlan[];
  readonly companionRunCount: number;
  readonly nodeIds: readonly string[];
  readonly roles: readonly string[];
  readonly dynamicAgentIds: readonly string[];
}

export interface DynamicWorkflowPreparedExecutionStateSnapshot {
  readonly id: string;
  readonly workflowPlanId: string;
  readonly materializedWorkflowId: string;
  readonly status: DynamicWorkflowExecutionPreparation['status'];
  readonly prepared: boolean;
  readonly skipped: boolean;
  readonly companionRunCount: number;
}

export class DynamicWorkflowCompanionRunPlanSet {
  private constructor(private readonly plansValue: readonly DynamicWorkflowCompanionRunPlan[]) {}

  static from(
    plans: readonly DynamicWorkflowCompanionRunPlan[],
  ): DynamicWorkflowCompanionRunPlanSet {
    return new DynamicWorkflowCompanionRunPlanSet(plans.map(cloneCompanionRunPlan));
  }

  companionRunPlans(): readonly DynamicWorkflowCompanionRunPlan[] {
    return this.plansValue.map(cloneCompanionRunPlan);
  }

  companionRunCount(): number {
    return this.plansValue.length;
  }

  nodeIds(): readonly string[] {
    return this.plansValue.map(plan => plan.nodeId);
  }

  roles(): readonly string[] {
    return this.plansValue.map(plan => plan.role);
  }

  dynamicAgentIds(): readonly string[] {
    return this.plansValue
      .map(plan => plan.dynamicAgent?.id)
      .filter((id): id is string => id !== undefined);
  }

  snapshot(): DynamicWorkflowCompanionRunPlanSetSnapshot {
    return {
      companionRunPlans: this.companionRunPlans(),
      companionRunCount: this.companionRunCount(),
      nodeIds: this.nodeIds(),
      roles: this.roles(),
      dynamicAgentIds: this.dynamicAgentIds(),
    };
  }
}

export class DynamicWorkflowPreparedExecutionState {
  private constructor(private readonly value: DynamicWorkflowPreparedExecutionStateSnapshot) {}

  static from(input: {
    readonly id: string;
    readonly workflowPlanId: string;
    readonly materializedWorkflowId: string;
    readonly status: DynamicWorkflowExecutionPreparation['status'];
    readonly companionRunCount: number;
  }): DynamicWorkflowPreparedExecutionState {
    return new DynamicWorkflowPreparedExecutionState({
      id: input.id,
      workflowPlanId: input.workflowPlanId,
      materializedWorkflowId: input.materializedWorkflowId,
      status: input.status,
      prepared: input.status === 'prepared',
      skipped: input.status === 'skipped',
      companionRunCount: input.companionRunCount,
    });
  }

  id(): string {
    return this.value.id;
  }

  workflowPlanId(): string {
    return this.value.workflowPlanId;
  }

  materializedWorkflowId(): string {
    return this.value.materializedWorkflowId;
  }

  status(): DynamicWorkflowExecutionPreparation['status'] {
    return this.value.status;
  }

  prepared(): boolean {
    return this.value.prepared;
  }

  skipped(): boolean {
    return this.value.skipped;
  }

  companionRunCount(): number {
    return this.value.companionRunCount;
  }

  snapshot(): DynamicWorkflowPreparedExecutionStateSnapshot {
    return { ...this.value };
  }
}

export interface ExecutionPreparationReadinessSnapshot {
  readonly workflowPlanId: string;
  readonly materializedWorkflowId: string;
  readonly workflowMaterialized: boolean;
  readonly companionNodeCount: number;
  readonly canPrepareCompanionRuns: boolean;
  readonly status: DynamicWorkflowExecutionPreparation['status'];
}

export class ExecutionPreparationReadiness {
  private constructor(private readonly value: ExecutionPreparationReadinessSnapshot) {}

  static from(input: {
    readonly workflow?: MaterializedDynamicWorkflowPlan;
    readonly companionNodeCount?: number;
  }): ExecutionPreparationReadiness {
    const overview = input.workflow ? MaterializedWorkflowOverview.from(input.workflow) : undefined;
    const workflowMaterialized = overview?.materialized() ?? false;
    const companionNodeCount = workflowMaterialized ? (input.companionNodeCount ?? 0) : 0;
    return new ExecutionPreparationReadiness({
      workflowPlanId: overview?.workflowPlanId() ?? '',
      materializedWorkflowId: overview?.id() ?? '',
      workflowMaterialized,
      companionNodeCount,
      canPrepareCompanionRuns: workflowMaterialized && companionNodeCount > 0,
      status: workflowMaterialized && companionNodeCount > 0 ? 'prepared' : 'skipped',
    });
  }

  workflowPlanId(): string {
    return this.value.workflowPlanId;
  }

  materializedWorkflowId(): string {
    return this.value.materializedWorkflowId;
  }

  workflowMaterialized(): boolean {
    return this.value.workflowMaterialized;
  }

  canPrepareCompanionRuns(): boolean {
    return this.value.canPrepareCompanionRuns;
  }

  status(): DynamicWorkflowExecutionPreparation['status'] {
    return this.value.status;
  }

  snapshot(): ExecutionPreparationReadinessSnapshot {
    return { ...this.value };
  }
}

const cloneContextSeeds = (
  contexts: readonly DynamicWorkflowContextSeed[],
): DynamicWorkflowContextSeed[] => contexts.map(context => ({ ...context }));

const clonePrimaryRun = (primaryRun: PrimaryAgentRunSummary): PrimaryAgentRunSummary => ({
  ...primaryRun,
});

const cloneEdges = (
  edges: readonly DynamicWorkflowMaterializationEdge[],
): DynamicWorkflowMaterializationEdge[] => edges.map(edge => ({ ...edge }));

const cloneDynamicAgent = (agent: DynamicAgentDescriptor): DynamicAgentDescriptor => ({
  ...agent,
  allowedContextKinds: [...agent.allowedContextKinds],
  allowedTools: [...agent.allowedTools],
  deniedCapabilities: [...agent.deniedCapabilities],
  runtimeSkills: agent.runtimeSkills?.map(skill => ({
    ...skill,
    knowledgeRefs: [...(skill.knowledgeRefs ?? [])],
    successEvidence: [...skill.successEvidence],
    stopConditions: [...skill.stopConditions],
    effectClaims: skill.effectClaims.map(claim => ({ ...claim })),
  })),
});

const cloneMaterializedWorkflowNode = (
  node: MaterializedDynamicWorkflowNode,
): MaterializedDynamicWorkflowNode => ({
  ...node,
  requiredContextKinds: [...node.requiredContextKinds],
  dynamicAgent: node.dynamicAgent ? cloneDynamicAgent(node.dynamicAgent) : undefined,
});

const cloneValidationFinding = (
  finding: DynamicWorkflowValidationFinding,
): DynamicWorkflowValidationFinding => ({ ...finding });

const cloneValidationReport = (
  report: DynamicWorkflowValidationReport,
): DynamicWorkflowValidationReport => ({
  status: report.status,
  findings: report.findings.map(cloneValidationFinding),
  acceptedNodeIds: [...report.acceptedNodeIds],
  blockedNodeIds: [...report.blockedNodeIds],
});

const cloneMaterializedWorkflow = (
  workflow: MaterializedDynamicWorkflowPlan,
): MaterializedDynamicWorkflowPlan => ({
  ...workflow,
  nodes: workflow.nodes.map(cloneMaterializedWorkflowNode),
  edges: cloneEdges(workflow.edges),
  validation: cloneValidationReport(workflow.validation),
});

const clonePreparationInput = (
  input: DynamicWorkflowExecutionPreparationInput,
): DynamicWorkflowExecutionPreparationInput => ({
  ...input,
  workflow: input.workflow ? cloneMaterializedWorkflow(input.workflow) : undefined,
  primaryRun: clonePrimaryRun(input.primaryRun),
  contextSeeds: cloneContextSeeds(input.contextSeeds),
});

const cloneHandoffPackage = (snapshot: HandoffPackageSnapshot): HandoffPackageSnapshot =>
  HandoffPackage.fromSnapshot(snapshot).toSnapshot();

const cloneCompanionRunPlan = (
  plan: DynamicWorkflowCompanionRunPlan,
): DynamicWorkflowCompanionRunPlan => ({
  ...plan,
  dynamicAgent: plan.dynamicAgent ? cloneDynamicAgent(plan.dynamicAgent) : undefined,
  handoff: {
    ...plan.handoff,
    incomingEdges: cloneEdges(plan.handoff.incomingEdges),
    initialContext: cloneContextSeeds(plan.handoff.initialContext),
    package: cloneHandoffPackage(plan.handoff.package),
  },
  contextAssembly: {
    requiredContextKinds: [...plan.contextAssembly.requiredContextKinds],
    contextCount: plan.contextAssembly.contextCount,
  },
  preparedOutput: {
    summary: plan.preparedOutput.summary,
    content: plan.preparedOutput.content,
    data: {
      ...plan.preparedOutput.data,
      dynamicAgent: plan.preparedOutput.data.dynamicAgent
        ? cloneDynamicAgent(plan.preparedOutput.data.dynamicAgent)
        : undefined,
      handoffPackage: cloneHandoffPackage(plan.preparedOutput.data.handoffPackage),
    },
  },
});

export class DynamicWorkflowPreparedExecution {
  private constructor(private readonly value: DynamicWorkflowPreparedExecutionSnapshot) {}

  static from(
    snapshot: DynamicWorkflowPreparedExecutionSnapshot,
  ): DynamicWorkflowPreparedExecution {
    return new DynamicWorkflowPreparedExecution({
      id: snapshot.id,
      workflowPlanId: snapshot.workflowPlanId,
      materializedWorkflowId: snapshot.materializedWorkflowId,
      status: snapshot.status,
      companionRunPlans: snapshot.companionRunPlans.map(cloneCompanionRunPlan),
    });
  }

  status(): DynamicWorkflowExecutionPreparation['status'] {
    return this.executionState().status();
  }

  prepared(): boolean {
    return this.executionState().prepared();
  }

  executionState(): DynamicWorkflowPreparedExecutionState {
    return DynamicWorkflowPreparedExecutionState.from({
      id: this.value.id,
      workflowPlanId: this.value.workflowPlanId,
      materializedWorkflowId: this.value.materializedWorkflowId,
      status: this.value.status,
      companionRunCount: this.companionRuns().companionRunCount(),
    });
  }

  companionRuns(): DynamicWorkflowCompanionRunPlanSet {
    return DynamicWorkflowCompanionRunPlanSet.from(this.value.companionRunPlans);
  }

  companionRunCount(): number {
    return this.executionState().companionRunCount();
  }

  companionRunPlans(): readonly DynamicWorkflowCompanionRunPlan[] {
    return this.companionRuns().companionRunPlans();
  }

  snapshot(): DynamicWorkflowExecutionPreparation {
    return {
      id: this.value.id,
      workflowPlanId: this.value.workflowPlanId,
      materializedWorkflowId: this.value.materializedWorkflowId,
      status: this.value.status,
      companionRunPlans: this.companionRuns().companionRunPlans(),
    };
  }
}

function isPrimaryNode(node: MaterializedDynamicWorkflowNode): boolean {
  return node.nodeId === 'node-primary' || node.role === 'primary';
}

function primaryOutputSeed(
  primaryRun: PrimaryAgentRunSummary,
): DynamicWorkflowContextSeed | undefined {
  if (!primaryRun.outputSummary && !primaryRun.outputContent) return undefined;
  return {
    kind: 'sub_agent_run',
    label: `${primaryRun.label} output`,
    excerpt: primaryRun.outputSummary,
    content: primaryRun.outputContent,
    required: true,
  };
}

export class DynamicWorkflowExecutionPreparationPlan {
  private constructor(private readonly input: DynamicWorkflowExecutionPreparationInput) {}

  static from(
    input: DynamicWorkflowExecutionPreparationInput,
  ): DynamicWorkflowExecutionPreparationPlan {
    return new DynamicWorkflowExecutionPreparationPlan(clonePreparationInput(input));
  }

  preparedExecution(): DynamicWorkflowPreparedExecution {
    const readiness = this.readiness();
    const workflow = this.materializedWorkflow();
    if (!readiness.canPrepareCompanionRuns() || workflow === undefined) {
      return DynamicWorkflowPreparedExecution.from({
        id: this.input.id,
        workflowPlanId: readiness.workflowPlanId(),
        materializedWorkflowId: readiness.materializedWorkflowId(),
        status: readiness.status(),
        companionRunPlans: [],
      });
    }

    const initialContext = this.initialContext();
    const companionRunPlans = this.companionNodesFor(workflow).map(node =>
      this.companionRunPlan(node, initialContext, workflow),
    );
    const preparedReadiness = ExecutionPreparationReadiness.from({
      workflow,
      companionNodeCount: companionRunPlans.length,
    });

    return DynamicWorkflowPreparedExecution.from({
      id: this.input.id,
      workflowPlanId: preparedReadiness.workflowPlanId(),
      materializedWorkflowId: preparedReadiness.materializedWorkflowId(),
      status: preparedReadiness.status(),
      companionRunPlans,
    });
  }

  prepare(): DynamicWorkflowExecutionPreparation {
    return this.preparedExecution().snapshot();
  }

  readiness(): ExecutionPreparationReadiness {
    const materializedWorkflow = this.materializedWorkflow();
    return ExecutionPreparationReadiness.from({
      workflow: materializedWorkflow,
      companionNodeCount:
        materializedWorkflow === undefined
          ? 0
          : this.companionNodesFor(materializedWorkflow).length,
    });
  }

  private materializedWorkflow(): MaterializedDynamicWorkflowPlan | undefined {
    const missionPlan = MissionGoalExecutionPlan.fromContextSeeds(this.input.contextSeeds);
    // Execution preparation is a readiness projection, not the effect boundary.
    // Preserve a blocked Mission/Goal workflow as a skipped preparation instead
    // of throwing after the primary model response has already been generated.
    if (missionPlan) return missionPlan.snapshot().workflow;
    const workflow = this.input.workflow;
    return workflow;
  }

  private companionNodesFor(
    workflow: MaterializedDynamicWorkflowPlan,
  ): readonly MaterializedDynamicWorkflowNode[] {
    return workflow.nodes.filter(node => this.isCompanionNode(node));
  }

  private initialContext(): readonly DynamicWorkflowContextSeed[] {
    const primarySeed = primaryOutputSeed(this.input.primaryRun);
    return primarySeed ? [...this.input.contextSeeds, primarySeed] : [...this.input.contextSeeds];
  }

  private companionRunPlan(
    node: MaterializedDynamicWorkflowNode,
    initialContext: readonly DynamicWorkflowContextSeed[],
    workflow: MaterializedDynamicWorkflowPlan,
  ): DynamicWorkflowCompanionRunPlan {
    const incomingEdges = this.incomingEdgesFor(node, workflow);
    const handoffPackage = this.handoffPackageFor(node, initialContext, incomingEdges, workflow);
    return {
      nodeId: node.nodeId,
      agentId: node.agentId,
      tier: node.tier,
      role: node.role,
      label: node.label,
      purpose: `[Dynamic workflow] ${node.purpose}`,
      instruction: node.instruction,
      expectedOutput: node.expectedOutput,
      source: node.source,
      providerId: node.providerId,
      model: node.model,
      dynamicAgent: node.dynamicAgent,
      handoff: {
        workflowPlanId: workflow.workflowPlanId,
        materializedWorkflowId: workflow.id,
        nodeId: node.nodeId,
        upstreamRunId: this.input.primaryRun.runId,
        incomingEdges,
        initialContext,
        package: handoffPackage,
      },
      contextAssembly: {
        requiredContextKinds: node.requiredContextKinds,
        contextCount: initialContext.length,
      },
      preparedOutput: this.preparedOutputFor(node, handoffPackage, workflow),
    };
  }

  private handoffPackageFor(
    node: MaterializedDynamicWorkflowNode,
    initialContext: readonly DynamicWorkflowContextSeed[],
    incomingEdges: readonly DynamicWorkflowMaterializationEdge[],
    workflow: MaterializedDynamicWorkflowPlan,
  ): HandoffPackageSnapshot {
    const contextStrategy = this.contextStrategyFor(incomingEdges);
    return HandoffPackage.forCompanion({
      packageId: `handoff-${this.input.id}-${node.nodeId}`,
      workflowDeclarationId: workflow.workflowPlanId,
      requestRefId: this.input.requestRefId,
      route: this.input.route,
      routeProducesWorkspaceEditPlan: this.routeProducesWorkspaceEditPlan(),
      nodeId: node.nodeId,
      toAgentId: node.agentId ?? node.dynamicAgent?.id,
      instruction: node.instruction,
      role: node.role,
      expectedOutput: node.expectedOutput,
      nodeSource: node.source,
      allowedTools: node.dynamicAgent?.allowedTools,
      selectedSkills: node.dynamicAgent?.runtimeSkills?.map(skill => skill.name),
      contextStrategy,
      initialContext,
    }).toSnapshot();
  }

  private isCompanionNode(node: MaterializedDynamicWorkflowNode): boolean {
    return !isPrimaryNode(node);
  }

  private incomingEdgesFor(
    node: MaterializedDynamicWorkflowNode,
    workflow: MaterializedDynamicWorkflowPlan,
  ): readonly DynamicWorkflowMaterializationEdge[] {
    return workflow.edges.filter(edge => edge.toNodeId === node.nodeId);
  }

  private contextStrategyFor(
    incomingEdges: readonly DynamicWorkflowMaterializationEdge[],
  ): DynamicWorkflowMaterializationEdge['handoffStrategy'] {
    return incomingEdges[0]?.handoffStrategy ?? 'selected_context';
  }

  private routeProducesWorkspaceEditPlan(): boolean {
    return (
      this.input.routeRequirement?.producesWorkspaceEditPlan() ??
      Boolean(this.input.routeProducesWorkspaceEditPlan)
    );
  }

  private preparedOutputFor(
    node: MaterializedDynamicWorkflowNode,
    handoffPackage: HandoffPackageSnapshot,
    workflow: MaterializedDynamicWorkflowPlan,
  ): DynamicWorkflowPreparedOutput {
    const content = [
      'Dynamic workflow companion run이 준비되었습니다.',
      `역할: ${node.role}`,
      `목적: ${node.purpose}`,
      `기대 산출물: ${node.expectedOutput}`,
      `Upstream run: ${this.input.primaryRun.label} (${this.input.primaryRun.runId})`,
      node.dynamicAgent
        ? `Dynamic agent descriptor: ${node.dynamicAgent.id}, ttl=${node.dynamicAgent.ttl}, denied=${node.dynamicAgent.deniedCapabilities.join(', ')}`
        : `Registered agent: ${node.agentId ?? 'unknown'}`,
      '아직 이 companion run의 LLM 실행은 시작하지 않았습니다. 다음 단계에서 이 instruction과 handoff context를 사용해 실제 agent turn을 수행합니다.',
    ].join('\n');
    return {
      summary: `${node.role} companion run prepared`,
      content,
      data: {
        scaffoldOnly: true,
        workflowPlanId: workflow.workflowPlanId,
        materializedWorkflowId: workflow.id,
        nodeId: node.nodeId,
        expectedOutput: node.expectedOutput,
        dynamicAgent: node.dynamicAgent,
        handoffPackage,
      },
    };
  }
}
