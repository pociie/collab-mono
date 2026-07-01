import type { WorkflowAIToolPolicy } from './ports/outbound/workflow-ai-client.js';
import type {
  HandoffReloadPlan,
  HandoffPackagePlanSnapshot,
  HandoffPackageSnapshot,
  SessionContinuationState,
} from '../domain/handoff/index.js';
import {
  HandoffPackagePlanManifest,
} from '../domain/handoff/index.js';
import {
  ToolCapabilityLoadMaterial,
} from '../domain/tooling/index.js';
import {
  RuntimeSelectedCapabilities,
} from './runtime-capability-load-planning.js';
import {
  RuntimeAssemblyPolicy,
  RuntimeExecutionPlan,
  type RuntimeExecutionPlanSnapshot,
} from '../domain/runtime-session/index.js';
import {
  RuntimeConfidencePreparationPolicy,
} from '../domain/confidence/index.js';
import {
  ContextPackage,
  type ContextPackageLoadPlanRef,
  type ContextPackageSnapshot,
  type ChatRuntimeContextRef,
} from '../domain/context-package/index.js';
import type {
  BuildHandoffContextPackageUseCase,
} from './ports/inbound/build-handoff-context-package.js';
import {
  chatRuntimeRouteOf,
  type ChatRuntimeRoute,
} from './chat-runtime-policy.js';

export type ContextLoadPlanItem = ContextPackageLoadPlanRef;

export type RuntimeDecisionStatus =
  | 'candidate'
  | 'selected'
  | 'blocked_by_policy'
  | 'requires_approval'
  | 'loaded'
  | 'executed'
  | 'allowed'
  | 'blocked'
  | 'modified'
  | 'warned'
  | 'failed'
  | 'promoted';

export type RuntimeDecisionPlanItem = {
  readonly id: string;
  readonly name: string;
  readonly source: 'team-settings' | 'compiled-artifact' | 'runtime-builtin' | 'local-inventory' | 'dynamic-fallback';
  readonly reason: string;
  readonly status: RuntimeDecisionStatus;
};

export type ToolLoadPlanItem = RuntimeDecisionPlanItem & {
  readonly capability: string;
};

export type SkillLoadPlanItem = RuntimeDecisionPlanItem & {
  readonly loadMode: 'descriptor' | 'progressive' | 'body' | 'script';
  readonly packageRef?: string;
  readonly descriptorPath?: string;
  readonly description?: string;
  readonly policyOverlay?: unknown;
};

export type McpLoadPlanItem = RuntimeDecisionPlanItem & {
  readonly transport?: string;
  readonly command?: string;
  readonly serverName?: string;
  readonly capabilitySnapshot?: {
    readonly tools: readonly string[];
    readonly resources: readonly string[];
    readonly prompts: readonly string[];
    readonly requiresConsent?: boolean;
    readonly descriptorHash?: string;
    readonly approvedDescriptorHash?: string;
    readonly source?: string;
    readonly approvedSource?: string;
    readonly version?: string;
    readonly approvedVersion?: string;
  };
  readonly description?: string;
  readonly requiresApproval: boolean;
};

export type RuntimePolicyHookLoadPlanItem = RuntimeDecisionPlanItem & {
  readonly event:
    | 'before_context_assembly'
    | 'before_subagent_start'
    | 'before_tool_use'
    | 'after_tool_result'
    | 'before_workspace_edit'
    | 'before_response_commit'
    | 'after_run_completed';
};

export type AssistantHookLoadPlanItem = RuntimeDecisionPlanItem & {
  readonly trigger: 'manual' | 'workflow_event' | 'tool_assist';
  readonly loadMode: 'descriptor' | 'script';
  readonly path?: string;
  readonly description?: string;
  readonly policyOverlay?: unknown;
};

export type HandoffContextPackagePlan = HandoffPackagePlanSnapshot;

export type HandoffContextPackage = HandoffPackageSnapshot;

export type ContextAssemblyPlan = {
  readonly id: string;
  readonly requestRefId: string;
  readonly route: ChatRuntimeRoute;
  readonly workspacePath?: string;
  readonly orchestrator: {
    readonly workAreaIds: readonly string[];
    readonly boundFlowIds: readonly string[];
    readonly primaryFlowId: string;
  };
  readonly agentClaim?: {
    readonly agentId: string;
    readonly name?: string;
    readonly tier: 'team' | 'personal' | 'dynamic';
    readonly scope: readonly string[];
    readonly source: 'compiled-artifact' | 'team-settings' | 'dynamic-fallback';
    readonly projectPath?: string;
  };
  readonly contextLoads: readonly ContextLoadPlanItem[];
  readonly toolLoads: readonly ToolLoadPlanItem[];
  readonly skillLoads: readonly SkillLoadPlanItem[];
  readonly mcpLoads: readonly McpLoadPlanItem[];
  readonly assistantHookLoads: readonly AssistantHookLoadPlanItem[];
  readonly runtimePolicyHookLoads: readonly RuntimePolicyHookLoadPlanItem[];
  readonly handoff?: HandoffContextPackagePlan;
  readonly budget: {
    readonly limits: Readonly<Record<string, number>>;
    readonly expectedUsage?: Readonly<Record<string, number>>;
  };
  readonly outputContract: {
    readonly kind: 'text' | 'structured' | 'workspace_edit_plan';
    readonly schemaName?: string;
    readonly requiresVerification: boolean;
  };
  readonly policy: {
    readonly toolPolicy: WorkflowAIToolPolicy;
    readonly confidenceThreshold?: number;
    readonly spawnBudgetHint?: number;
    readonly lowConfidenceAction?: 'request_context' | 'add_review_agent' | 'request_approval' | 'stop';
  };
  readonly runtimeExecution: RuntimeExecutionPlanSnapshot<WorkflowAIToolPolicy>;
  readonly contextPackage: ContextPackageSnapshot;
};

export type ContextAssemblyAgentInput = {
  readonly id: string;
  readonly name?: string;
  readonly tier?: 'team' | 'personal';
  readonly scope?: readonly string[];
  readonly skills?: readonly string[];
  readonly mcps?: readonly string[];
  readonly assistantHooks?: readonly string[];
  readonly skillRefs?: readonly {
    readonly name: string;
    readonly packageRef?: string;
    readonly standard?: string;
    readonly descriptorPath?: string;
    readonly description?: string;
    readonly loadMode?: SkillLoadPlanItem['loadMode'];
    readonly policyOverlay?: unknown;
  }[];
  readonly mcpRefs?: readonly {
    readonly name: string;
    readonly transport?: string;
    readonly command?: string;
    readonly serverName?: string;
    readonly description?: string;
    readonly requiresApproval?: boolean;
    readonly capabilitySnapshot?: McpLoadPlanItem['capabilitySnapshot'];
  }[];
  readonly assistantHookRefs?: readonly {
    readonly name: string;
    readonly path?: string;
    readonly description?: string;
    readonly trigger?: AssistantHookLoadPlanItem['trigger'];
    readonly loadMode?: AssistantHookLoadPlanItem['loadMode'];
    readonly policyOverlay?: unknown;
  }[];
};

export type ContextAssemblyHandoffInput = {
  readonly id: string;
  readonly fromAgentId?: string;
  readonly toAgentId?: string;
  readonly spec?: {
    readonly trigger?: string;
    readonly context?: string;
  };
  readonly policy?: {
    readonly maxSessionWait?: string;
    readonly maxCoordination?: number;
  };
  readonly confidencePolicy?: {
    readonly threshold: number;
    readonly spawnBudgetHint: number;
    readonly lowConfidenceAction: 'request_context' | 'add_review_agent' | 'request_approval' | 'stop';
  };
};

export type CreateContextAssemblyPlanInput = {
  readonly id: string;
  readonly requestRefId: string;
  readonly route: ChatRuntimeRoute;
  readonly workspacePath?: string;
  readonly content: string;
  readonly workAreaIds: readonly string[];
  readonly boundFlowIds: readonly string[];
  readonly primaryFlowId: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly agent?: ContextAssemblyAgentInput;
  readonly agentSource?: 'compiled-artifact' | 'team-settings' | 'dynamic-fallback';
  readonly contextRefs?: readonly ChatRuntimeContextRef[];
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly handoffFlow?: ContextAssemblyHandoffInput;
  readonly continuationState?: SessionContinuationState;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly budget?: {
    readonly limits?: Readonly<Record<string, number>>;
    readonly expectedUsage?: Readonly<Record<string, number>>;
  };
};

export type ContextAssemblyManifestProjection = {
  readonly planId: string;
  readonly artifactSource?: 'compiled-artifact' | 'team-settings' | 'dynamic-fallback';
  readonly selectedSkillNames: readonly string[];
  readonly selectedMcpNames: readonly string[];
  readonly selectedAssistantHookNames: readonly string[];
  readonly selectedRuntimePolicyHookNames: readonly string[];
  readonly handoffPackageId?: string;
  readonly handoffStatus?: 'ready' | 'blocked' | 'needs_context' | 'needs_approval';
  readonly blockedToolCapabilities: readonly string[];
  readonly requiredApprovals: readonly string[];
};

export interface ContextAssemblyContextLoadPlanner {
  plan(input: CreateContextAssemblyPlanInput): readonly ContextLoadPlanItem[];
}

export interface ContextAssemblyCapabilityLoadPlan {
  readonly toolLoads: readonly ToolLoadPlanItem[];
  readonly skillLoads: readonly SkillLoadPlanItem[];
  readonly mcpLoads: readonly McpLoadPlanItem[];
  readonly assistantHookLoads: readonly AssistantHookLoadPlanItem[];
  readonly runtimePolicyHookLoads: readonly RuntimePolicyHookLoadPlanItem[];
}

export interface ContextAssemblyCapabilityLoadPlanner {
  plan(input: {
    readonly route: ChatRuntimeRoute;
    readonly toolPolicy: WorkflowAIToolPolicy;
    readonly handoffFlow?: ContextAssemblyHandoffInput;
    readonly agent?: ContextAssemblyAgentInput;
    readonly agentSource?: 'compiled-artifact' | 'team-settings' | 'dynamic-fallback';
  }): ContextAssemblyCapabilityLoadPlan;
}

function outputContractForRoute(route: ChatRuntimeRoute): ContextAssemblyPlan['outputContract'] {
  return chatRuntimeRouteOf(route).outputContract();
}

export class ContextAssemblyPlanBuilder {
  constructor(
    private readonly contextLoadPlanner: ContextAssemblyContextLoadPlanner,
    private readonly capabilityLoadPlanner: ContextAssemblyCapabilityLoadPlanner,
    private readonly handoffPackageUseCase: BuildHandoffContextPackageUseCase,
  ) {}

  build(input: CreateContextAssemblyPlanInput): ContextAssemblyPlan {
    const agent = input.agent;
    const contextLoads = this.contextLoadPlanner.plan(input);
    const capabilityLoads = this.capabilityLoadPlanner.plan({
      route: input.route,
      toolPolicy: input.toolPolicy,
      handoffFlow: input.handoffFlow,
      agent,
      agentSource: input.agentSource,
    });
    const handoff = this.handoffPlanFor(
      input,
      contextLoads,
      this.selectedCapabilities(capabilityLoads),
    );
    return ContextAssemblyPlanBuildMaterial.from({
      input,
      contextLoads,
      capabilityLoads,
      handoff,
      agent,
    }).plan();
  }

  private handoffPlanFor(
    input: CreateContextAssemblyPlanInput,
    contextLoads: readonly ContextLoadPlanItem[],
    selectedCapabilities: HandoffContextPackagePlan['selectedCapabilities'],
  ): HandoffContextPackagePlan | undefined {
    return this.handoffPackageUseCase.plan({
      assemblyInput: input,
      contextLoads,
      outputContract: outputContractForRoute(input.route),
      selectedCapabilities,
    }).plan;
  }

  private selectedCapabilities(
    capabilityLoads: ContextAssemblyCapabilityLoadPlan,
  ): HandoffContextPackagePlan['selectedCapabilities'] {
    return RuntimeSelectedCapabilities.fromLoads(capabilityLoads).toHandoffSelection();
  }
}

class ContextAssemblyPlanBuildMaterial {
  private constructor(private readonly input: {
    readonly input: CreateContextAssemblyPlanInput;
    readonly contextLoads: readonly ContextLoadPlanItem[];
    readonly capabilityLoads: ContextAssemblyCapabilityLoadPlan;
    readonly handoff?: HandoffContextPackagePlan;
    readonly agent?: ContextAssemblyAgentInput;
  }) {}

  static from(input: {
    readonly input: CreateContextAssemblyPlanInput;
    readonly contextLoads: readonly ContextLoadPlanItem[];
    readonly capabilityLoads: ContextAssemblyCapabilityLoadPlan;
    readonly handoff?: HandoffContextPackagePlan;
    readonly agent?: ContextAssemblyAgentInput;
  }): ContextAssemblyPlanBuildMaterial {
    return new ContextAssemblyPlanBuildMaterial(input);
  }

  plan(): ContextAssemblyPlan {
    const outputContract = outputContractForRoute(this.input.input.route);
    const runtimeExecutionPlan = this.runtimeExecutionPlan(outputContract);
    const contextPackage = this.contextPackage();
    return {
      id: this.input.input.id,
      requestRefId: this.input.input.requestRefId,
      route: this.input.input.route,
      workspacePath: this.input.input.workspacePath,
      orchestrator: runtimeExecutionPlan.orchestrationScope().executionSnapshot(),
      agentClaim: runtimeExecutionPlan.agentClaim(),
      contextLoads: this.input.contextLoads,
      toolLoads: this.input.capabilityLoads.toolLoads,
      skillLoads: this.input.capabilityLoads.skillLoads,
      mcpLoads: this.input.capabilityLoads.mcpLoads,
      assistantHookLoads: this.input.capabilityLoads.assistantHookLoads,
      runtimePolicyHookLoads: this.input.capabilityLoads.runtimePolicyHookLoads,
      handoff: this.input.handoff,
      budget: contextPackage.budget().snapshot(),
      outputContract,
      policy: this.policy(),
      runtimeExecution: runtimeExecutionPlan.toSnapshot(),
      contextPackage: contextPackage.toSnapshot(),
    };
  }

  private runtimeExecutionPlan(
    outputContract: ContextAssemblyPlan['outputContract'],
  ): RuntimeExecutionPlan<WorkflowAIToolPolicy> {
    return RuntimeExecutionPlan.fromAssembly<WorkflowAIToolPolicy>({
      planId: this.input.input.id,
      requestRefId: this.input.input.requestRefId,
      route: this.input.input.route,
      workspacePath: this.input.input.workspacePath,
      workAreaIds: this.input.input.workAreaIds,
      boundFlowIds: this.input.input.boundFlowIds,
      primaryFlowId: this.input.input.primaryFlowId,
      providerId: this.input.input.providerId,
      model: this.input.input.model,
      agent: this.input.agent,
      agentSource: this.input.input.agentSource,
      outputContract,
      toolPolicy: this.input.input.toolPolicy,
    });
  }

  private policy(): ContextAssemblyPlan['policy'] {
    return RuntimeAssemblyPolicy.from({
      toolPolicy: this.input.input.toolPolicy,
      confidencePolicy: RuntimeConfidencePreparationPolicy.fromHandoff(this.input.input.handoffFlow),
    }).snapshot();
  }

  private contextPackage(): ContextPackage {
    return ContextPackage.fromAssembly({
      planId: this.input.input.id,
      requestRefId: this.input.input.requestRefId,
      contextLoads: this.input.contextLoads,
      handoff: this.input.handoff,
      budget: this.input.input.budget,
    });
  }
}

export class ContextAssemblyManifestProjector {
  project(plan: ContextAssemblyPlan): ContextAssemblyManifestProjection {
    return ContextAssemblyManifestMaterial.from(plan).projection();
  }
}

class ContextAssemblyManifestMaterial {
  private constructor(
    private readonly plan: ContextAssemblyPlan,
    private readonly handoffManifest: HandoffPackagePlanManifest | undefined,
    private readonly access: ReturnType<typeof capabilityAccessFor>,
  ) {}

  static from(plan: ContextAssemblyPlan): ContextAssemblyManifestMaterial {
    const handoffManifest = HandoffPackagePlanManifest.fromOptionalPlan(plan.handoff);
    const access = capabilityAccessFor(plan, {
      handoffApproval: handoffManifest,
    });
    return new ContextAssemblyManifestMaterial(plan, handoffManifest, access);
  }

  projection(): ContextAssemblyManifestProjection {
    const selected = this.access.selectedCapabilities();
    return {
      planId: this.plan.id,
      artifactSource: this.plan.agentClaim?.source,
      selectedSkillNames: selected.skills,
      selectedMcpNames: selected.mcps,
      selectedAssistantHookNames: selected.assistantHooks,
      selectedRuntimePolicyHookNames: selected.runtimePolicyHooks,
      handoffPackageId: this.handoffManifest?.handoffPackageId(),
      handoffStatus: this.handoffManifest?.status(),
      blockedToolCapabilities: this.access.blockedToolCapabilities(),
      requiredApprovals: this.access.requiredApprovals(),
    };
  }
}

function capabilityAccessFor(
  loads: ContextAssemblyCapabilityLoadPlan,
  input?: {
    readonly handoffApproval?: {
      requiresApproval(): boolean;
    };
  },
) {
  return ToolCapabilityLoadMaterial.fromLoads({
    toolLoads: loads.toolLoads,
    skillLoads: loads.skillLoads,
    mcpLoads: loads.mcpLoads,
    assistantHookLoads: loads.assistantHookLoads,
    runtimePolicyHookLoads: loads.runtimePolicyHookLoads,
  }).capabilityAccess(input);
}

export class ContextAssemblyHandoffPackageMaterializer {
  constructor(
    private readonly handoffPackageUseCase: BuildHandoffContextPackageUseCase,
  ) {}

  materialize(plan: ContextAssemblyPlan): HandoffContextPackage | undefined {
    return this.handoffPackageUseCase.materialize({ assemblyPlan: plan });
  }
}

export function createContextAssemblyPlan(
  input: CreateContextAssemblyPlanInput,
  builder: ContextAssemblyPlanBuilder,
): ContextAssemblyPlan {
  return builder.build(input);
}

export function contextAssemblyManifestProjection(
  plan: ContextAssemblyPlan,
): ContextAssemblyManifestProjection {
  return new ContextAssemblyManifestProjector().project(plan);
}

export function materializeHandoffContextPackage(
  plan: ContextAssemblyPlan,
  materializer: ContextAssemblyHandoffPackageMaterializer,
): HandoffContextPackage | undefined {
  return materializer.materialize(plan);
}
