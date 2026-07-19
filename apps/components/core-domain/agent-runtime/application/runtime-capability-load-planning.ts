import type { WorkflowAIToolPolicy } from './ports/outbound/workflow-ai-client.js';
import type {
  AssistantHookLoadPlanItem,
  ContextAssemblyAgentInput,
  ContextAssemblyHandoffInput,
  HandoffContextPackagePlan,
  McpLoadPlanItem,
  RuntimePolicyHookLoadPlanItem,
  SkillLoadPlanItem,
  ToolLoadPlanItem,
} from './chat-runtime-assembly.js';
import {
  McpDescriptorPinPolicy,
  ToolCapabilityHandoffSelection,
  ToolCapabilityLoadMaterial,
  type ToolCapabilityProvisioningInput,
  type ToolCapabilityProvisioningOutcome,
  ToolCapabilityProvisioningRequest,
} from '../domain/tooling/index.js';
import {
  chatRuntimeRouteOf,
  type ChatRuntimeRoute,
  type ChatRuntimeRouteRequirement,
} from './chat-runtime-policy.js';

type RuntimeDecisionSource = ToolLoadPlanItem['source'];

export interface RuntimeCapabilityLoadPlan {
  readonly toolLoads: readonly ToolLoadPlanItem[];
  readonly skillLoads: readonly SkillLoadPlanItem[];
  readonly mcpLoads: readonly McpLoadPlanItem[];
  readonly assistantHookLoads: readonly AssistantHookLoadPlanItem[];
  readonly runtimePolicyHookLoads: readonly RuntimePolicyHookLoadPlanItem[];
}

export { McpDescriptorPinPolicy as RuntimeMcpDescriptorPinPolicy };

export interface RuntimeCapabilityProvisioning {
  provision(input: ToolCapabilityProvisioningInput): ToolCapabilityProvisioningOutcome;
}

export interface RuntimeCapabilityLoadPlanAssembly {
  assemble(input: {
    readonly outcome: ToolCapabilityProvisioningOutcome;
  }): RuntimeCapabilityLoadPlan;
}

export class DefaultRuntimeCapabilityLoadPlanAssembler implements RuntimeCapabilityLoadPlanAssembly {
  assemble(input: {
    readonly outcome: ToolCapabilityProvisioningOutcome;
  }): RuntimeCapabilityLoadPlan {
    return RuntimeCapabilityLoadPlanMaterial.from(input.outcome).loadPlan();
  }
}

export interface RuntimeCapabilityRouteRequirementSource {
  requirementFor(input: Pick<RuntimeCapabilityLoadPlanningInput, 'route'>): ChatRuntimeRouteRequirement;
}

export class ChatRuntimeRouteCapabilityRequirementSource implements RuntimeCapabilityRouteRequirementSource {
  requirementFor(input: Pick<RuntimeCapabilityLoadPlanningInput, 'route'>): ChatRuntimeRouteRequirement {
    return chatRuntimeRouteOf(input.route).requirement();
  }
}

export interface RuntimeCapabilityLoadPlanningInput {
  readonly route: ChatRuntimeRoute;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly handoffFlow?: ContextAssemblyHandoffInput;
  readonly agent?: ContextAssemblyAgentInput;
  readonly agentSource?: RuntimeDecisionSource;
}

export class RuntimeCapabilityLoadPlanner {
  constructor(
    private readonly provisioning: RuntimeCapabilityProvisioning,
    private readonly routeRequirementSource: RuntimeCapabilityRouteRequirementSource =
      new ChatRuntimeRouteCapabilityRequirementSource(),
    private readonly provisioningInputAssembler: RuntimeCapabilityProvisioningInputAssembly =
      new DefaultRuntimeCapabilityProvisioningInputAssembler(),
    private readonly loadPlanAssembler: RuntimeCapabilityLoadPlanAssembly =
      new DefaultRuntimeCapabilityLoadPlanAssembler(),
  ) {}

  plan(input: RuntimeCapabilityLoadPlanningInput): RuntimeCapabilityLoadPlan {
    const outcome = this.provisioning.provision(
      this.provisioningInputAssembler.assemble({
        input,
        routeRequirement: this.routeRequirementSource.requirementFor(input),
      }),
    );
    return this.loadPlanAssembler.assemble({ outcome });
  }
}

export interface RuntimeCapabilityProvisioningInputAssembly {
  assemble(input: {
    readonly input: RuntimeCapabilityLoadPlanningInput;
    readonly routeRequirement: ChatRuntimeRouteRequirement;
  }): ToolCapabilityProvisioningInput;
}

export class DefaultRuntimeCapabilityProvisioningInputAssembler
implements RuntimeCapabilityProvisioningInputAssembly {
  assemble(input: {
    readonly input: RuntimeCapabilityLoadPlanningInput;
    readonly routeRequirement: ChatRuntimeRouteRequirement;
  }): ToolCapabilityProvisioningInput {
    return RuntimeCapabilityProvisioningInputMaterial.from(input).provisioningInput();
  }
}

class RuntimeCapabilityProvisioningInputMaterial {
  private constructor(private readonly material: {
    readonly input: RuntimeCapabilityLoadPlanningInput;
    readonly routeRequirement: ChatRuntimeRouteRequirement;
  }) {}

  static from(material: {
    readonly input: RuntimeCapabilityLoadPlanningInput;
    readonly routeRequirement: ChatRuntimeRouteRequirement;
  }): RuntimeCapabilityProvisioningInputMaterial {
    return new RuntimeCapabilityProvisioningInputMaterial(material);
  }

  provisioningInput(): ToolCapabilityProvisioningInput {
    const input = this.material.input;
    return ToolCapabilityProvisioningRequest.fromRuntimeSources({
      toolPolicy: input.toolPolicy,
      routeRequirement: this.material.routeRequirement,
      handoff: input.handoffFlow,
      agent: input.agent,
      agentSource: input.agentSource,
    }).provisioningInput();
  }
}

class RuntimeCapabilityLoadPlanMaterial {
  private constructor(private readonly outcome: ToolCapabilityProvisioningOutcome) {}

  static from(outcome: ToolCapabilityProvisioningOutcome): RuntimeCapabilityLoadPlanMaterial {
    return new RuntimeCapabilityLoadPlanMaterial(outcome);
  }

  loadPlan(): RuntimeCapabilityLoadPlan {
    return {
      toolLoads: this.outcome.toolLoads(),
      skillLoads: this.outcome.skillLoads(),
      mcpLoads: this.outcome.mcpLoads(),
      assistantHookLoads: this.outcome.assistantHookLoads(),
      runtimePolicyHookLoads: this.outcome.runtimePolicyHookLoads(),
    };
  }
}

export class RuntimeSelectedCapabilities {
  private constructor(private readonly loads: RuntimeCapabilityLoadPlan) {}

  static fromLoads(loads: RuntimeCapabilityLoadPlan): RuntimeSelectedCapabilities {
    return new RuntimeSelectedCapabilities(loads);
  }

  toHandoffSelection(): HandoffContextPackagePlan['selectedCapabilities'] {
    return ToolCapabilityHandoffSelection
      .from(ToolCapabilityLoadMaterial.fromLoads(this.loads))
      .selectedCapabilities();
  }
}
