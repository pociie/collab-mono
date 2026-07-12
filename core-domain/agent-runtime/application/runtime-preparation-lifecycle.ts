import {
  ExecutionConfidenceGateMaterial,
} from '../domain/confidence/index.js';
import {
  type Gate,
  type GateFactory,
  GateGuardrailMaterial,
  type GateMaterialPreparation,
} from '../domain/decision-gate/index.js';
import {
  type CapabilityGrantSource,
  CapabilityGrantSourceSet,
  type Configuration,
  type ConfigurationFactory,
  type ConfigurationMaterialPreparation,
} from '../domain/execution-configuration/index.js';
import {
  type RuntimePreparation,
  type RuntimePreparationFactory,
  type RuntimePreparationMaterialPlanInput,
  type RuntimePreparationMaterialPreparation,
} from '../domain/runtime-preparation/index.js';
import {
  RuntimeExecutionPlan,
} from '../domain/runtime-session/index.js';
import type {
  RuntimeAssemblyPreparation,
  RuntimeConfidencePreparation,
  RuntimeDynamicWorkflowPreparation,
  RuntimeGuardrailPreparation,
  RuntimePreparationLifecyclePreparer,
} from './use-cases/prepare-runtime-execution-use-case.js';
import type {
  RuntimeExecutionPreparationInput,
} from './ports/inbound/prepare-runtime-execution.js';

export class DefaultRuntimePreparationLifecyclePreparer implements RuntimePreparationLifecyclePreparer {
  constructor(
    private readonly runtimePreparationFactory: RuntimePreparationFactory,
    private readonly configurationPreparer: RuntimeConfigurationPreparer,
    private readonly gatePreparer: RuntimeGatePreparer,
    private readonly materialPreparation: RuntimePreparationMaterialPreparation,
    private readonly materialPlanInputAssembler: RuntimePreparationMaterialPlanInputAssembly =
      new DefaultRuntimePreparationMaterialPlanInputAssembler(),
  ) {}

  prepare(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly dynamicWorkflow: RuntimeDynamicWorkflowPreparation;
  }): RuntimePreparation {
    const configuration = this.configurationPreparer.prepare({ assembly: input.assembly });
    const gate = this.gatePreparer.prepare({
      request: input.request,
      guardrails: input.guardrails,
      confidence: input.confidence,
    });
    const material = this.materialPreparation.prepare(
      this.materialPlanInputAssembler.assemble({
        request: input.request,
        assembly: input.assembly,
        dynamicWorkflow: input.dynamicWorkflow,
        configuration,
        gate,
      }),
    );

    const preparation = this.runtimePreparationFactory.create({
      id: material.preparationId(),
      plan: material.plan(),
    });

    preparation.acceptMaterialPlan(material);

    return preparation;
  }
}

export interface RuntimePreparationMaterialPlanInputAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly dynamicWorkflow: RuntimeDynamicWorkflowPreparation;
    readonly configuration: Configuration;
    readonly gate: Gate;
  }): RuntimePreparationMaterialPlanInput;
}

export class DefaultRuntimePreparationMaterialPlanInputAssembler
implements RuntimePreparationMaterialPlanInputAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly dynamicWorkflow: RuntimeDynamicWorkflowPreparation;
    readonly configuration: Configuration;
    readonly gate: Gate;
  }): RuntimePreparationMaterialPlanInput {
    return RuntimePreparationMaterialInput.from(input).materialInput();
  }
}

class RuntimePreparationMaterialInput {
  private constructor(private readonly input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly dynamicWorkflow: RuntimeDynamicWorkflowPreparation;
    readonly configuration: Configuration;
    readonly gate: Gate;
  }) {}

  static from(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly dynamicWorkflow: RuntimeDynamicWorkflowPreparation;
    readonly configuration: Configuration;
    readonly gate: Gate;
  }): RuntimePreparationMaterialInput {
    return new RuntimePreparationMaterialInput(input);
  }

  materialInput(): Parameters<RuntimePreparationMaterialPreparation['prepare']>[0] {
    return {
      preparationId: this.input.request.id,
      planRef: this.input.request.requestRefId,
      contextPackageRef: this.input.assembly.assemblyPlan.contextPackage,
      handoffPackageRef: this.input.assembly.handoffPackage,
      configurationRef: this.input.configuration.ref(),
      capabilityManifest: {
        preparationId: this.input.request.id,
        capabilities: this.input.dynamicWorkflow.capabilityCards,
      },
      gateRef: this.input.gate.ref(),
      clearance: this.input.gate.clearanceReview(),
    };
  }
}

export interface RuntimeConfigurationPreparer {
  prepare(input: {
    readonly assembly: RuntimeAssemblyPreparation;
  }): Configuration;
}

export class DefaultRuntimeConfigurationPreparer implements RuntimeConfigurationPreparer {
  constructor(
    private readonly configurationFactory: ConfigurationFactory,
    private readonly materialPreparation: ConfigurationMaterialPreparation,
    private readonly grantSourcePreparer: RuntimeGrantSourcePreparer,
    private readonly materialInputAssembler: RuntimeConfigurationMaterialInputAssembly =
      new DefaultRuntimeConfigurationMaterialInputAssembler(),
  ) {}

  prepare(input: {
    readonly assembly: RuntimeAssemblyPreparation;
  }): Configuration {
    const grants = this.grantSourcePreparer.prepare(input);
    return this.configurationFactory.create(this.materialPreparation.prepare(
      this.materialInputAssembler.assemble({
        assembly: input.assembly,
        grants,
      }),
    ));
  }
}

export interface RuntimeConfigurationMaterialInputAssembly {
  assemble(input: {
    readonly assembly: RuntimeAssemblyPreparation;
    readonly grants: readonly CapabilityGrantSource[];
  }): Parameters<ConfigurationMaterialPreparation['prepare']>[0];
}

export class DefaultRuntimeConfigurationMaterialInputAssembler
implements RuntimeConfigurationMaterialInputAssembly {
  assemble(input: {
    readonly assembly: RuntimeAssemblyPreparation;
    readonly grants: readonly CapabilityGrantSource[];
  }): Parameters<ConfigurationMaterialPreparation['prepare']>[0] {
    return RuntimeConfigurationMaterialInput.from(input).materialInput();
  }
}

class RuntimeConfigurationMaterialInput {
  private constructor(private readonly input: {
    readonly assembly: RuntimeAssemblyPreparation;
    readonly grants: readonly CapabilityGrantSource[];
  }) {}

  static from(input: {
    readonly assembly: RuntimeAssemblyPreparation;
    readonly grants: readonly CapabilityGrantSource[];
  }): RuntimeConfigurationMaterialInput {
    return new RuntimeConfigurationMaterialInput(input);
  }

  materialInput(): Parameters<ConfigurationMaterialPreparation['prepare']>[0] {
    const runtimeExecutionRef = RuntimeExecutionPlan
      .fromSnapshot(this.input.assembly.assemblyPlan.runtimeExecution)
      .ref();

    return {
      id: runtimeExecutionRef.id(),
      boundary: {
        workspacePath: this.input.assembly.assemblyPlan.workspacePath,
      },
      contract: this.input.assembly.assemblyPlan.outputContract,
      grants: this.input.grants,
      selectedAgentSkillRefs: this.input.assembly.assemblyPlan.skillLoads
        .map(load => load.name),
    };
  }
}

export interface RuntimeGrantSourcePreparer {
  prepare(input: {
    readonly assembly: RuntimeAssemblyPreparation;
  }): readonly CapabilityGrantSource[];
}

export interface RuntimeGrantSourceAssembly {
  assemble(input: {
    readonly assembly: RuntimeAssemblyPreparation;
  }): readonly CapabilityGrantSource[];
}

export class DefaultRuntimeGrantSourceAssembler implements RuntimeGrantSourceAssembly {
  assemble(input: {
    readonly assembly: RuntimeAssemblyPreparation;
  }): readonly CapabilityGrantSource[] {
    return CapabilityGrantSourceSet.fromRuntimeLoads({
      toolLoads: input.assembly.assemblyPlan.toolLoads,
      skillLoads: input.assembly.assemblyPlan.skillLoads,
      mcpLoads: input.assembly.assemblyPlan.mcpLoads,
      assistantHookLoads: input.assembly.assemblyPlan.assistantHookLoads,
      runtimePolicyHookLoads: input.assembly.assemblyPlan.runtimePolicyHookLoads,
    }).sources();
  }
}

export class DefaultRuntimeGrantSourcePreparer implements RuntimeGrantSourcePreparer {
  constructor(
    private readonly grantSourceAssembler: RuntimeGrantSourceAssembly =
      new DefaultRuntimeGrantSourceAssembler(),
  ) {}

  prepare(input: {
    readonly assembly: RuntimeAssemblyPreparation;
  }): readonly CapabilityGrantSource[] {
    return this.grantSourceAssembler.assemble(input);
  }
}

export interface RuntimeGatePreparer {
  prepare(input: {
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly request: RuntimeExecutionPreparationInput;
  }): Gate;
}

export class DefaultRuntimeGatePreparer implements RuntimeGatePreparer {
  constructor(
    private readonly gateFactory: GateFactory,
    private readonly materialPreparation: GateMaterialPreparation,
    private readonly materialInputAssembler: RuntimeGateMaterialInputAssembly =
      new DefaultRuntimeGateMaterialInputAssembler(),
  ) {}

  prepare(input: {
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly request: RuntimeExecutionPreparationInput;
  }): Gate {
    return this.gateFactory.create(this.materialPreparation.prepare(
      this.materialInputAssembler.assemble(input),
    ));
  }
}

export interface RuntimeGateMaterialInputAssembly {
  assemble(input: {
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly request: RuntimeExecutionPreparationInput;
  }): Parameters<GateMaterialPreparation['prepare']>[0];
}

export class DefaultRuntimeGateMaterialInputAssembler implements RuntimeGateMaterialInputAssembly {
  assemble(input: {
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly request: RuntimeExecutionPreparationInput;
  }): Parameters<GateMaterialPreparation['prepare']>[0] {
    return RuntimeGateMaterialInput.from(input).materialInput();
  }
}

class RuntimeGateMaterialInput {
  private constructor(private readonly input: {
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly request: RuntimeExecutionPreparationInput;
  }) {}

  static from(input: {
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly request: RuntimeExecutionPreparationInput;
  }): RuntimeGateMaterialInput {
    return new RuntimeGateMaterialInput(input);
  }

  materialInput(): Parameters<GateMaterialPreparation['prepare']>[0] {
    return {
      runtimePreparationId: this.input.request.id,
      confidence: ExecutionConfidenceGateMaterial.from(this.input.confidence.confidence),
      blockingGuardrail: GateGuardrailMaterial.from(this.input.guardrails.blockingGuardrail),
    };
  }
}
