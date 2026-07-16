import {
  RuntimeWorkspaceRequirement,
} from './runtime-workspace-requirement.js';
import {
  runtimeOutputContractOf,
  type RuntimeAgentOutput,
  RuntimeOutputEvidence,
  type RuntimeOutputContractSnapshot,
  type RuntimeOutputRequirement,
  type RuntimeTaskProfileOutputMaterial,
} from './runtime-output-contract.js';

export type RuntimeExecutionRoute =
  | 'status_query'
  | 'workspace_edit_plan'
  | 'model_response'
  | 'context_request'
  | 'approval_flow'
  | 'agent_configuration'
  | 'workflow_management'
  | 'failure_recovery';

export interface RuntimeExecutionRefSnapshot {
  readonly id: string;
  readonly requestRefId: string;
  readonly route: RuntimeExecutionRoute;
}

export interface RuntimeExecutionAgentClaim {
  readonly agentId: string;
  readonly name?: string;
  readonly tier: 'team' | 'personal' | 'dynamic';
  readonly scope: readonly string[];
  readonly source: 'compiled-artifact' | 'team-settings' | 'dynamic-fallback';
  readonly projectPath?: string;
}

export interface RuntimeAgentAssignmentSnapshot {
  readonly assignedAgentId?: string;
  readonly claim?: RuntimeExecutionAgentClaim;
  readonly dynamicFallback: boolean;
}

export class RuntimeAgentAssignmentOrigin {
  private constructor(private readonly sourceValue?: RuntimeExecutionAgentClaim['source']) {}

  static fromClaim(
    claim: RuntimeExecutionAgentClaim | undefined,
  ): RuntimeAgentAssignmentOrigin {
    return new RuntimeAgentAssignmentOrigin(claim?.source);
  }

  dynamicFallback(): boolean {
    return this.sourceValue === 'dynamic-fallback';
  }

  source(): RuntimeExecutionAgentClaim['source'] | undefined {
    return this.sourceValue;
  }
}

export interface RuntimeExecutionModelSelection {
  readonly providerId?: string;
  readonly model?: string;
}

export interface RuntimeModelChoiceSnapshot {
  readonly providerId?: string;
  readonly model?: string;
  readonly hasProvider: boolean;
  readonly hasModel: boolean;
}

export class RuntimeModelChoicePresence {
  private constructor(private readonly value: {
    readonly hasProvider: boolean;
    readonly hasModel: boolean;
  }) {}

  static from(selection: RuntimeExecutionModelSelection): RuntimeModelChoicePresence {
    return new RuntimeModelChoicePresence({
      hasProvider: selection.providerId !== undefined,
      hasModel: selection.model !== undefined,
    });
  }

  hasProvider(): boolean {
    return this.value.hasProvider;
  }

  hasModel(): boolean {
    return this.value.hasModel;
  }
}

export interface RuntimeOrchestrationScopeSnapshot {
  readonly workAreaIds: readonly string[];
  readonly boundFlowIds: readonly string[];
  readonly primaryFlowId: string;
  readonly hasWorkAreas: boolean;
  readonly hasBoundFlows: boolean;
}

export class RuntimeOrchestrationScopePresence {
  private constructor(private readonly value: {
    readonly hasWorkAreas: boolean;
    readonly hasBoundFlows: boolean;
  }) {}

  static from(input: {
    readonly workAreaIds: readonly string[];
    readonly boundFlowIds: readonly string[];
  }): RuntimeOrchestrationScopePresence {
    return new RuntimeOrchestrationScopePresence({
      hasWorkAreas: input.workAreaIds.length > 0,
      hasBoundFlows: input.boundFlowIds.length > 0,
    });
  }

  hasWorkAreas(): boolean {
    return this.value.hasWorkAreas;
  }

  hasBoundFlows(): boolean {
    return this.value.hasBoundFlows;
  }
}

export interface RuntimeExecutionOutputContract {
  readonly kind: 'text' | 'structured' | 'workspace_edit_plan';
  readonly summary?: string;
  readonly schemaName?: string;
  readonly schema?: Record<string, unknown>;
  readonly requiresApproval?: boolean;
  readonly requiresVerification: boolean;
}

export interface RuntimeExecutionOutputSnapshot {
  readonly contract: RuntimeExecutionOutputContract;
  readonly requirement: ReturnType<RuntimeOutputRequirement['snapshot']>;
}

export interface RuntimeExecutionToolPolicySnapshot<TToolPolicy = unknown> {
  readonly policy: TToolPolicy;
}

export type RuntimeExecutionReadinessIssue =
  | 'workspace_required_without_path';

export interface RuntimeExecutionReadinessSnapshot {
  readonly canStartRuntimeRequest: boolean;
  readonly issues: readonly RuntimeExecutionReadinessIssue[];
  readonly agent: RuntimeAgentAssignmentSnapshot;
  readonly model: RuntimeModelChoiceSnapshot;
  readonly workspace: ReturnType<RuntimeWorkspaceRequirement['snapshot']>;
  readonly output: RuntimeExecutionOutputSnapshot;
}

export class RuntimeExecutionReadinessIssues {
  private constructor(private readonly values: readonly RuntimeExecutionReadinessIssue[]) {}

  static fromWorkspace(
    workspace: RuntimeWorkspaceRequirement,
  ): RuntimeExecutionReadinessIssues {
    if (workspace.missingRequiredPath()) {
      return new RuntimeExecutionReadinessIssues(['workspace_required_without_path']);
    }

    return new RuntimeExecutionReadinessIssues([]);
  }

  canStartRuntimeRequest(): boolean {
    return this.values.length === 0;
  }

  issueCodes(): readonly RuntimeExecutionReadinessIssue[] {
    return [...this.values];
  }
}

export interface RuntimeExecutionProfileSnapshot {
  readonly requestRefId: string;
  readonly route: RuntimeExecutionRoute;
  readonly agent: RuntimeAgentAssignmentSnapshot;
  readonly model: RuntimeModelChoiceSnapshot;
  readonly workspace: ReturnType<RuntimeWorkspaceRequirement['snapshot']>;
  readonly output: RuntimeExecutionOutputSnapshot;
  readonly orchestrator: RuntimeOrchestrationScopeSnapshot;
}

export interface RuntimeExecutionPlanSnapshot<TToolPolicy = unknown> {
  readonly id: string;
  readonly requestRefId: string;
  readonly route: RuntimeExecutionRoute;
  readonly workspacePath?: string;
  readonly orchestrator: {
    readonly workAreaIds: readonly string[];
    readonly boundFlowIds: readonly string[];
    readonly primaryFlowId: string;
  };
  readonly agentClaim?: RuntimeExecutionAgentClaim;
  readonly modelSelection: RuntimeExecutionModelSelection;
  readonly outputContract: RuntimeExecutionOutputContract;
  readonly toolPolicy: TToolPolicy;
}

export interface RuntimeExecutionAssemblyAgent {
  readonly id: string;
  readonly name?: string;
  readonly tier?: 'team' | 'personal';
  readonly scope?: readonly string[];
}

export interface RuntimeExecutionAssemblyInput<TToolPolicy = unknown> {
  readonly planId: string;
  readonly requestRefId: string;
  readonly route: RuntimeExecutionRoute;
  readonly workspacePath?: string;
  readonly workAreaIds: readonly string[];
  readonly boundFlowIds: readonly string[];
  readonly primaryFlowId: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly agent?: RuntimeExecutionAssemblyAgent;
  readonly agentSource?: RuntimeExecutionAgentClaim['source'];
  readonly outputContract: RuntimeExecutionOutputContract;
  readonly toolPolicy: TToolPolicy;
}

const cloneAgentClaim = (
  agent: RuntimeExecutionAgentClaim | undefined,
): RuntimeExecutionAgentClaim | undefined => agent
  ? {
      ...agent,
      scope: [...agent.scope],
    }
  : undefined;

export class RuntimeExecutionRef {
  private constructor(private readonly value: RuntimeExecutionRefSnapshot) {}

  static from(input: RuntimeExecutionRefSnapshot): RuntimeExecutionRef {
    return new RuntimeExecutionRef({ ...input });
  }

  id(): string {
    return this.value.id;
  }

  requestRefId(): string {
    return this.value.requestRefId;
  }

  route(): RuntimeExecutionRoute {
    return this.value.route;
  }

  snapshot(): RuntimeExecutionRefSnapshot {
    return { ...this.value };
  }
}

export class RuntimeAgentAssignment {
  private constructor(private readonly value: RuntimeAgentAssignmentSnapshot) {}

  static from(claim: RuntimeExecutionAgentClaim | undefined): RuntimeAgentAssignment {
    const cloned = cloneAgentClaim(claim);
    const origin = RuntimeAgentAssignmentOrigin.fromClaim(cloned);

    return new RuntimeAgentAssignment({
      assignedAgentId: cloned?.agentId,
      claim: cloned,
      dynamicFallback: origin.dynamicFallback(),
    });
  }

  assignedAgentId(): string | undefined {
    return this.value.assignedAgentId;
  }

  claim(): RuntimeExecutionAgentClaim | undefined {
    return cloneAgentClaim(this.value.claim);
  }

  dynamicFallback(): boolean {
    return this.value.dynamicFallback;
  }

  snapshot(): RuntimeAgentAssignmentSnapshot {
    return {
      assignedAgentId: this.value.assignedAgentId,
      claim: cloneAgentClaim(this.value.claim),
      dynamicFallback: this.value.dynamicFallback,
    };
  }
}

export class RuntimeModelChoice {
  private constructor(private readonly value: RuntimeModelChoiceSnapshot) {}

  static from(selection: RuntimeExecutionModelSelection): RuntimeModelChoice {
    const presence = RuntimeModelChoicePresence.from(selection);

    return new RuntimeModelChoice({
      providerId: selection.providerId,
      model: selection.model,
      hasProvider: presence.hasProvider(),
      hasModel: presence.hasModel(),
    });
  }

  providerId(): string | undefined {
    return this.value.providerId;
  }

  model(): string | undefined {
    return this.value.model;
  }

  hasProvider(): boolean {
    return this.value.hasProvider;
  }

  hasModel(): boolean {
    return this.value.hasModel;
  }

  presence(): RuntimeModelChoicePresence {
    return RuntimeModelChoicePresence.from(this.selection());
  }

  selection(): RuntimeExecutionModelSelection {
    return {
      providerId: this.value.providerId,
      model: this.value.model,
    };
  }

  snapshot(): RuntimeModelChoiceSnapshot {
    return { ...this.value };
  }
}

export class RuntimeOrchestrationScope {
  private constructor(private readonly value: RuntimeOrchestrationScopeSnapshot) {}

  static from(input: {
    readonly workAreaIds: readonly string[];
    readonly boundFlowIds: readonly string[];
    readonly primaryFlowId: string;
  }): RuntimeOrchestrationScope {
    const presence = RuntimeOrchestrationScopePresence.from(input);

    return new RuntimeOrchestrationScope({
      workAreaIds: [...input.workAreaIds],
      boundFlowIds: [...input.boundFlowIds],
      primaryFlowId: input.primaryFlowId,
      hasWorkAreas: presence.hasWorkAreas(),
      hasBoundFlows: presence.hasBoundFlows(),
    });
  }

  workAreaIds(): readonly string[] {
    return [...this.value.workAreaIds];
  }

  boundFlowIds(): readonly string[] {
    return [...this.value.boundFlowIds];
  }

  primaryFlowId(): string {
    return this.value.primaryFlowId;
  }

  hasWorkAreas(): boolean {
    return this.value.hasWorkAreas;
  }

  hasBoundFlows(): boolean {
    return this.value.hasBoundFlows;
  }

  presence(): RuntimeOrchestrationScopePresence {
    return RuntimeOrchestrationScopePresence.from({
      workAreaIds: this.workAreaIds(),
      boundFlowIds: this.boundFlowIds(),
    });
  }

  snapshot(): RuntimeOrchestrationScopeSnapshot {
    return {
      workAreaIds: this.workAreaIds(),
      boundFlowIds: this.boundFlowIds(),
      primaryFlowId: this.value.primaryFlowId,
      hasWorkAreas: this.value.hasWorkAreas,
      hasBoundFlows: this.value.hasBoundFlows,
    };
  }

  executionSnapshot(): RuntimeExecutionPlanSnapshot['orchestrator'] {
    return {
      workAreaIds: this.workAreaIds(),
      boundFlowIds: this.boundFlowIds(),
      primaryFlowId: this.value.primaryFlowId,
    };
  }
}

export class RuntimeExecutionOutput {
  private constructor(private readonly value: RuntimeExecutionOutputSnapshot) {}

  static from(contract: RuntimeOutputContractSnapshot): RuntimeExecutionOutput {
    const clonedContract = normalizeOutputContract(contract);
    return new RuntimeExecutionOutput({
      contract: clonedContract,
      requirement: runtimeOutputContractOf(clonedContract).requirement().snapshot(),
    });
  }

  contract(): RuntimeExecutionOutputContract {
    return cloneOutputContract(this.value.contract);
  }

  requirement(): RuntimeOutputRequirement {
    return runtimeOutputContractOf(this.value.contract).requirement();
  }

  kindLabel(): RuntimeOutputContractSnapshot['kind'] {
    return runtimeOutputContractOf(this.value.contract).outputKindLabel();
  }

  declaresContract(): boolean {
    return runtimeOutputContractOf(this.value.contract).declaresOutputContract();
  }

  taskProfileMaterial(): RuntimeTaskProfileOutputMaterial {
    return RuntimeOutputEvidence.fromContract(this.value.contract).taskProfileMaterial();
  }

  workflowExpectedOutput(): ReturnType<RuntimeOutputRequirement['workflowExpectedOutput']> {
    return this.requirement().workflowExpectedOutput();
  }

  requiresVerification(): boolean {
    return this.requirement().requiresVerification();
  }

  outputFromText(text: string): RuntimeAgentOutput {
    return runtimeOutputContractOf(this.value.contract).outputFromText(text);
  }

  snapshot(): RuntimeExecutionOutputSnapshot {
    return {
      contract: this.contract(),
      requirement: { ...this.value.requirement },
    };
  }
}

export class RuntimeExecutionToolPolicy<TToolPolicy = unknown> {
  private constructor(private readonly policyValue: TToolPolicy) {}

  static from<TToolPolicy>(policy: TToolPolicy): RuntimeExecutionToolPolicy<TToolPolicy> {
    return new RuntimeExecutionToolPolicy(cloneToolPolicy(policy));
  }

  policy(): TToolPolicy {
    return cloneToolPolicy(this.policyValue);
  }

  snapshot(): RuntimeExecutionToolPolicySnapshot<TToolPolicy> {
    return {
      policy: this.policy(),
    };
  }
}

export class RuntimeExecutionReadiness {
  private constructor(private readonly value: RuntimeExecutionReadinessSnapshot) {}

  static from(input: {
    readonly agent: RuntimeAgentAssignment;
    readonly model: RuntimeModelChoice;
    readonly workspace: RuntimeWorkspaceRequirement;
    readonly output: RuntimeExecutionOutput;
  }): RuntimeExecutionReadiness {
    const workspace = input.workspace;
    const issues = RuntimeExecutionReadinessIssues.fromWorkspace(workspace);
    const workspaceSnapshot = workspace.snapshot();
    return new RuntimeExecutionReadiness({
      canStartRuntimeRequest: issues.canStartRuntimeRequest(),
      issues: issues.issueCodes(),
      agent: input.agent.snapshot(),
      model: input.model.snapshot(),
      workspace: workspaceSnapshot,
      output: input.output.snapshot(),
    });
  }

  canStartRuntimeRequest(): boolean {
    return this.value.canStartRuntimeRequest;
  }

  issues(): readonly RuntimeExecutionReadinessIssue[] {
    return [...this.value.issues];
  }

  requiresWorkspace(): boolean {
    return this.value.workspace.required;
  }

  usesDynamicFallbackAgent(): boolean {
    return this.value.agent.dynamicFallback;
  }

  requiresVerification(): boolean {
    return this.value.output.requirement.requiresVerification;
  }

  snapshot(): RuntimeExecutionReadinessSnapshot {
    return {
      canStartRuntimeRequest: this.value.canStartRuntimeRequest,
      issues: this.issues(),
      agent: {
        assignedAgentId: this.value.agent.assignedAgentId,
        claim: cloneAgentClaim(this.value.agent.claim),
        dynamicFallback: this.value.agent.dynamicFallback,
      },
      model: { ...this.value.model },
      workspace: {
        ...this.value.workspace,
        reasons: [...this.value.workspace.reasons],
      },
      output: {
        contract: cloneOutputContract(this.value.output.contract),
        requirement: { ...this.value.output.requirement },
      },
    };
  }
}

export class RuntimeExecutionProfile {
  private constructor(private readonly value: RuntimeExecutionProfileSnapshot) {}

  static from(input: {
    readonly requestRefId: string;
    readonly route: RuntimeExecutionRoute;
    readonly agent: RuntimeAgentAssignment;
    readonly model: RuntimeModelChoice;
    readonly workspace: RuntimeWorkspaceRequirement;
    readonly output: RuntimeExecutionOutput;
    readonly orchestrator: RuntimeOrchestrationScope;
  }): RuntimeExecutionProfile {
    return new RuntimeExecutionProfile({
      requestRefId: input.requestRefId,
      route: input.route,
      agent: input.agent.snapshot(),
      model: input.model.snapshot(),
      workspace: input.workspace.snapshot(),
      output: input.output.snapshot(),
      orchestrator: input.orchestrator.snapshot(),
    });
  }

  requestRefId(): string {
    return this.value.requestRefId;
  }

  route(): RuntimeExecutionRoute {
    return this.value.route;
  }

  assignedAgentId(): string | undefined {
    return this.value.agent.assignedAgentId;
  }

  usesDynamicFallbackAgent(): boolean {
    return this.value.agent.dynamicFallback;
  }

  modelSelection(): RuntimeExecutionModelSelection {
    return {
      providerId: this.value.model.providerId,
      model: this.value.model.model,
    };
  }

  requiresWorkspace(): boolean {
    return this.value.workspace.required;
  }

  workflowExpectedOutput(): ReturnType<RuntimeOutputRequirement['workflowExpectedOutput']> {
    return this.value.output.requirement.workflowExpectedOutput;
  }

  requiresVerification(): boolean {
    return this.value.output.requirement.requiresVerification;
  }

  executionOrchestrator(): RuntimeExecutionPlanSnapshot['orchestrator'] {
    return {
      workAreaIds: [...this.value.orchestrator.workAreaIds],
      boundFlowIds: [...this.value.orchestrator.boundFlowIds],
      primaryFlowId: this.value.orchestrator.primaryFlowId,
    };
  }

  agentClaim(): RuntimeExecutionAgentClaim | undefined {
    return cloneAgentClaim(this.value.agent.claim);
  }

  outputContract(): RuntimeExecutionOutputContract {
    return cloneOutputContract(this.value.output.contract);
  }

  snapshot(): RuntimeExecutionProfileSnapshot {
    return {
      requestRefId: this.value.requestRefId,
      route: this.value.route,
      agent: {
        assignedAgentId: this.value.agent.assignedAgentId,
        claim: cloneAgentClaim(this.value.agent.claim),
        dynamicFallback: this.value.agent.dynamicFallback,
      },
      model: { ...this.value.model },
      workspace: {
        ...this.value.workspace,
        reasons: [...this.value.workspace.reasons],
      },
      output: {
        contract: cloneOutputContract(this.value.output.contract),
        requirement: { ...this.value.output.requirement },
      },
      orchestrator: {
        workAreaIds: [...this.value.orchestrator.workAreaIds],
        boundFlowIds: [...this.value.orchestrator.boundFlowIds],
        primaryFlowId: this.value.orchestrator.primaryFlowId,
        hasWorkAreas: this.value.orchestrator.hasWorkAreas,
        hasBoundFlows: this.value.orchestrator.hasBoundFlows,
      },
    };
  }
}

export class RuntimeExecutionPlan<TToolPolicy = unknown> {
  private constructor(private readonly state: RuntimeExecutionPlanSnapshot<TToolPolicy>) {}

  static fromAssembly<TToolPolicy>(
    input: RuntimeExecutionAssemblyInput<TToolPolicy>,
  ): RuntimeExecutionPlan<TToolPolicy> {
    return RuntimeExecutionPlan.fromSnapshot({
      id: `${input.planId}-runtime`,
      requestRefId: input.requestRefId,
      route: input.route,
      workspacePath: input.workspacePath,
      orchestrator: {
        workAreaIds: input.workAreaIds,
        boundFlowIds: input.boundFlowIds,
        primaryFlowId: input.primaryFlowId,
      },
      agentClaim: RuntimeExecutionPlan.agentClaimFor(input.agent, input.agentSource),
      modelSelection: {
        providerId: input.providerId,
        model: input.model,
      },
      outputContract: input.outputContract,
      toolPolicy: input.toolPolicy,
    });
  }

  static fromSnapshot<TToolPolicy>(
    snapshot: RuntimeExecutionPlanSnapshot<TToolPolicy>,
  ): RuntimeExecutionPlan<TToolPolicy> {
    return new RuntimeExecutionPlan({
      ...snapshot,
      orchestrator: {
        workAreaIds: [...snapshot.orchestrator.workAreaIds],
        boundFlowIds: [...snapshot.orchestrator.boundFlowIds],
        primaryFlowId: snapshot.orchestrator.primaryFlowId,
      },
      agentClaim: cloneAgentClaim(snapshot.agentClaim),
      modelSelection: { ...snapshot.modelSelection },
      outputContract: cloneOutputContract(snapshot.outputContract),
      toolPolicy: cloneToolPolicy(snapshot.toolPolicy),
    });
  }

  ref(): RuntimeExecutionRef {
    return RuntimeExecutionRef.from({
      id: this.state.id,
      requestRefId: this.state.requestRefId,
      route: this.state.route,
    });
  }

  agentAssignment(): RuntimeAgentAssignment {
    return RuntimeAgentAssignment.from(this.state.agentClaim);
  }

  assignedAgentId(): string | undefined {
    return this.agentAssignment().assignedAgentId();
  }

  agentClaim(): RuntimeExecutionAgentClaim | undefined {
    return this.agentAssignment().claim();
  }

  modelChoice(): RuntimeModelChoice {
    return RuntimeModelChoice.from(this.state.modelSelection);
  }

  modelSelection(): RuntimeExecutionModelSelection {
    return this.executionProfile().modelSelection();
  }

  orchestrationScope(): RuntimeOrchestrationScope {
    return RuntimeOrchestrationScope.from(this.state.orchestrator);
  }

  outputContract(): RuntimeExecutionOutputContract {
    return this.executionProfile().outputContract();
  }

  output(): RuntimeExecutionOutput {
    return RuntimeExecutionOutput.from(this.state.outputContract);
  }

  outputRequirement(): RuntimeOutputRequirement {
    return this.output().requirement();
  }

  toolPolicy(): RuntimeExecutionToolPolicy<TToolPolicy> {
    return RuntimeExecutionToolPolicy.from(this.state.toolPolicy);
  }

  toolPolicySnapshot(): TToolPolicy {
    return this.toolPolicy().policy();
  }

  workspaceRequirement(): RuntimeWorkspaceRequirement {
    return RuntimeWorkspaceRequirement.from({
      route: this.state.route,
      workspacePath: this.state.workspacePath,
    });
  }

  executionReadiness(): RuntimeExecutionReadiness {
    return RuntimeExecutionReadiness.from({
      agent: this.agentAssignment(),
      model: this.modelChoice(),
      workspace: this.workspaceRequirement(),
      output: this.output(),
    });
  }

  executionProfile(): RuntimeExecutionProfile {
    return RuntimeExecutionProfile.from({
      requestRefId: this.state.requestRefId,
      route: this.state.route,
      agent: this.agentAssignment(),
      model: this.modelChoice(),
      workspace: this.workspaceRequirement(),
      output: this.output(),
      orchestrator: this.orchestrationScope(),
    });
  }

  requiresWorkspace(): boolean {
    return this.executionProfile().requiresWorkspace();
  }

  toSnapshot(): RuntimeExecutionPlanSnapshot<TToolPolicy> {
    const profile = this.executionProfile();
    return {
      ...this.state,
      orchestrator: profile.executionOrchestrator(),
      agentClaim: profile.agentClaim(),
      modelSelection: profile.modelSelection(),
      outputContract: profile.outputContract(),
      toolPolicy: this.toolPolicySnapshot(),
    };
  }

  private static agentClaimFor(
    agent: RuntimeExecutionAssemblyAgent | undefined,
    source: RuntimeExecutionAgentClaim['source'] | undefined,
  ): RuntimeExecutionAgentClaim {
    return agent ? {
      agentId: agent.id,
      name: agent.name,
      tier: agent.tier ?? 'team',
      scope: agent.scope ?? [],
      source: source ?? 'team-settings',
    } : {
      agentId: 'dynamic',
      tier: 'dynamic',
      scope: [],
      source: 'dynamic-fallback',
    };
  }
}

const cloneToolPolicy = <TToolPolicy>(toolPolicy: TToolPolicy): TToolPolicy =>
  cloneUnknown(toolPolicy) as TToolPolicy;

const cloneOutputContract = (
  contract: RuntimeExecutionOutputContract,
): RuntimeExecutionOutputContract => ({
  ...contract,
  schema: contract.schema ? cloneRecord(contract.schema) : undefined,
});

const normalizeOutputContract = (
  contract: RuntimeOutputContractSnapshot,
): RuntimeExecutionOutputContract => ({
  kind: contract.kind,
  summary: contract.summary,
  schemaName: contract.schemaName,
  schema: contract.schema ? cloneRecord(contract.schema) : undefined,
  requiresApproval: contract.requiresApproval,
  requiresVerification: Boolean(contract.requiresVerification),
});

function cloneRecord(record: Record<string, unknown>): Record<string, unknown> {
  return cloneUnknown(record) as Record<string, unknown>;
}

const cloneUnknown = (value: unknown): unknown => {
  if (value instanceof Date) {
    return new Date(value.getTime());
  }
  if (Array.isArray(value)) {
    return value.map(item => cloneUnknown(item));
  }
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, cloneUnknown(entry)]),
    );
  }
  return value;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object';
