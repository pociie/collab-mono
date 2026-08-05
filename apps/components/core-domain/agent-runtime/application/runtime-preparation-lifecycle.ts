import {
  ExecutionConfidenceGateMaterial,
} from '../domain/confidence/index.js';
import {
  type Gate,
  type GateFactory,
  GateGuardrailMaterial,
  type GateMaterialPreparation,
  RuntimeEnforcementPostureError,
  RuntimeEnforcementPosturePolicy,
} from '../domain/decision-gate/index.js';
import {
  type CapabilityGrantSource,
  CapabilityGrantSourceSet,
  type Configuration,
  type ConfigurationFactory,
  type ConfigurationMaterialPreparation,
} from '../domain/execution-configuration/index.js';
import type {
  RuntimePreparation,
  RuntimePreparationFactory,
  RuntimePreparationMaterialPlanInput,
  RuntimePreparationMaterialPreparation,
} from '../domain/runtime-preparation/index.js';
import {
  RuntimeExecutionPlan,
} from '../domain/runtime-session/index.js';
import type {
  RuntimeAccessPreparer,
  RuntimeAssemblyPreparation,
  RuntimeConfidencePreparation,
  RuntimeDynamicWorkflowPreparation,
  RuntimeGuardrailPreparation,
  RuntimePreparationLifecyclePreparer,
} from './use-cases/prepare-runtime-execution-use-case.js';
import type {
  RuntimeAccessPreparationInput,
  RuntimePolicyEvaluationSnapshot,
  RuntimeExecutionPreparation,
  RuntimeExecutionPreparationInput,
} from './ports/inbound/prepare-runtime-execution.js';
import {
  RuntimeFilesystemSandbox,
  RuntimeFilesystemSandboxPolicyResolver,
} from './runtime-filesystem-sandbox.js';
import type {
  WorkflowAIToolPolicy,
} from './ports/outbound/workflow-ai-client.js';
import {
  SystemRuntimeClock,
  type RuntimeClock,
} from './runtime-clock.js';
import type {
  RuntimeExecutionCompatibilityPreflight,
} from './runtime-execution-compatibility-preflight.js';

const RUNTIME_ACCESS_INPUT_KEYS = [
  'artifactRoot',
  'posture',
  'sessionRoot',
  'surface',
  'tempRoot',
  'workspaceRoot',
] as const;

type RuntimeAccessInputMaterial = {
  readonly posture?: unknown;
  readonly workspaceRoot?: string;
  readonly artifactRoot?: string;
  readonly sessionRoot?: string;
  readonly tempRoot?: string;
  readonly surface?: RuntimeAccessPreparationInput['surface'];
};

function cloneToolPolicy(policy: WorkflowAIToolPolicy): WorkflowAIToolPolicy {
  return {
    ...policy,
    approvedRoots: policy.approvedRoots ? [...policy.approvedRoots] : undefined,
    blockedPatterns: policy.blockedPatterns ? [...policy.blockedPatterns] : undefined,
  };
}

function cloneGuardrail(
  guardrail: RuntimeGuardrailPreparation['blockingGuardrail'],
): RuntimeGuardrailPreparation['blockingGuardrail'] {
  return guardrail
    ? {
        ...guardrail,
        traceLabels: [...guardrail.traceLabels],
      }
    : undefined;
}

function isPlainRecord(value: unknown): value is Record<PropertyKey, unknown> {
  return typeof value === 'object'
    && value !== null
    && Reflect.getPrototypeOf(value) === Object.prototype;
}

function optionalOwnString(record: object, key: string): string | undefined {
  const descriptor = Reflect.getOwnPropertyDescriptor(record, key);
  if (!descriptor) return undefined;
  if (!('value' in descriptor) || typeof descriptor.value !== 'string' || !descriptor.value.trim()) {
    throw new RuntimeEnforcementPostureError('runtime_access_material_malformed');
  }
  return descriptor.value.trim();
}

function runtimeAccessInput(value: unknown): RuntimeAccessInputMaterial {
  if (value === undefined) return {};
  try {
    if (!isPlainRecord(value)) {
      throw new RuntimeEnforcementPostureError('runtime_access_material_malformed');
    }
    const keys = Reflect.ownKeys(value);
    if (keys.some(key => (
      typeof key !== 'string'
      || !RUNTIME_ACCESS_INPUT_KEYS.some(allowed => allowed === key)
    ))) {
      throw new RuntimeEnforcementPostureError('runtime_access_material_malformed');
    }
    const postureDescriptor = Reflect.getOwnPropertyDescriptor(value, 'posture');
    if (postureDescriptor && !('value' in postureDescriptor)) {
      throw new RuntimeEnforcementPostureError('runtime_access_material_malformed');
    }
    const surface = optionalOwnString(value, 'surface');
    if (
      surface !== undefined
      && surface !== 'local_cli'
      && surface !== 'openai_agents_sdk'
      && surface !== 'strands_agents_sdk'
      && surface !== 'workflow_ai_client'
    ) {
      throw new RuntimeEnforcementPostureError('runtime_access_material_malformed');
    }
    return {
      posture: postureDescriptor && 'value' in postureDescriptor
        ? postureDescriptor.value
        : undefined,
      workspaceRoot: optionalOwnString(value, 'workspaceRoot'),
      artifactRoot: optionalOwnString(value, 'artifactRoot'),
      sessionRoot: optionalOwnString(value, 'sessionRoot'),
      tempRoot: optionalOwnString(value, 'tempRoot'),
      surface,
    };
  } catch (error) {
    if (error instanceof RuntimeEnforcementPostureError) throw error;
    throw new RuntimeEnforcementPostureError('runtime_access_material_malformed');
  }
}

function guardrailEvaluation(input: {
  readonly guardrail: RuntimeGuardrailPreparation['guardrails'][number];
  readonly enforcementMode: RuntimePolicyEvaluationSnapshot['enforcementMode'];
  readonly observedAt: number;
  readonly scopeRefs: readonly string[];
}): RuntimePolicyEvaluationSnapshot {
  const evaluatedDecision = input.guardrail.decision === 'block'
    ? 'block'
    : input.guardrail.decision === 'warn'
      ? 'warn'
      : 'allow';
  const effectiveDecision = evaluatedDecision === 'warn'
    ? 'allow_with_warning'
    : evaluatedDecision;
  return {
    ruleId: `runtime.hook.${input.guardrail.hookName}`,
    target: input.guardrail.hookName === 'validateHandoffPackage' ? 'handoff' : 'hook',
    strength: 'hard_safety',
    enforcementMode: input.enforcementMode,
    evaluatedDecision,
    effectiveDecision,
    wouldBlock: evaluatedDecision === 'block',
    reason: input.guardrail.decision === 'modify'
      ? 'runtime_guardrail_modification_preserved'
      : 'runtime_guardrail_decision_preserved',
    scopeRefs: [...input.scopeRefs],
    observedAt: input.observedAt,
  };
}

export class DefaultRuntimeAccessPreparer implements RuntimeAccessPreparer {
  constructor(
    private readonly posturePolicy: RuntimeEnforcementPosturePolicy =
      new RuntimeEnforcementPosturePolicy(),
    private readonly sandboxResolver: RuntimeFilesystemSandboxPolicyResolver =
      new RuntimeFilesystemSandboxPolicyResolver(),
    private readonly clock: RuntimeClock = new SystemRuntimeClock(),
  ) {}

  preflight(
    request: RuntimeExecutionPreparationInput,
  ): RuntimeExecutionPreparation['runtimeAccess'] {
    const observedAt = this.clock.nowMs();
    const access = runtimeAccessInput(request.runtimeAccess);
    const posture = this.posturePolicy.evaluate(access.posture, observedAt);
    const workspaceRoot = this.workspaceRootFor({
      requestWorkspacePath: request.workspacePath,
      accessWorkspaceRoot: access.workspaceRoot,
    });
    this.assertDevelopmentOpenRoot({
      posture: posture.posture,
      workspaceRoot,
    });
    const sandbox = RuntimeFilesystemSandbox.resolve({
      workspaceRoot,
      artifactRoot: access.artifactRoot,
      sessionRoot: access.sessionRoot,
      tempRoot: access.tempRoot,
      toolPolicy: request.toolPolicy,
      surface: access.surface,
    }, this.sandboxResolver).snapshot();
    const scopeRefs = [...posture.scopeRefs];
    return {
      posture: posture.posture,
      effectiveToolPolicy: cloneToolPolicy(request.toolPolicy),
      sandbox,
      evaluations: [
        {
          ruleId: posture.ruleId,
          target: 'posture',
          strength: 'development_gate',
          enforcementMode: posture.posture.mode,
          evaluatedDecision: 'allow',
          effectiveDecision: 'allow',
          wouldBlock: false,
          reason: posture.reason,
          scopeRefs,
          observedAt,
        },
        {
          ruleId: 'runtime.tool_policy.strict_parity',
          target: 'tool',
          strength: 'hard_safety',
          enforcementMode: posture.posture.mode,
          evaluatedDecision: 'allow',
          effectiveDecision: 'allow',
          wouldBlock: false,
          reason: 'runtime_tool_policy_preserved',
          scopeRefs,
          observedAt,
        },
        {
          ruleId: 'runtime.sandbox.strict_parity',
          target: 'sandbox',
          strength: 'hard_safety',
          enforcementMode: posture.posture.mode,
          evaluatedDecision: 'allow',
          effectiveDecision: 'allow',
          wouldBlock: false,
          reason: 'runtime_sandbox_policy_preserved',
          scopeRefs,
          observedAt,
        },
      ],
    };
  }

  settle(input: {
    readonly runtimeAccess: RuntimeExecutionPreparation['runtimeAccess'];
    readonly guardrails: RuntimeGuardrailPreparation;
  }): RuntimeExecutionPreparation['runtimeAccess'] {
    const posture = input.runtimeAccess.posture;
    const scopeRefs = posture.mode === 'development_open'
      ? posture.activation.scopeRefs
      : [];
    const observedAt = input.runtimeAccess.evaluations[0]?.observedAt ?? this.clock.nowMs();
    const effectiveBlockingGuardrail = cloneGuardrail(input.guardrails.blockingGuardrail);
    return {
      posture: posture.mode === 'development_open'
        ? {
            ...posture,
            activation: {
              ...posture.activation,
              scopeRefs: [...posture.activation.scopeRefs],
              approvedWorkspaceRoots: [...posture.activation.approvedWorkspaceRoots],
            },
          }
        : { ...posture },
      effectiveToolPolicy: cloneToolPolicy(input.runtimeAccess.effectiveToolPolicy),
      sandbox: RuntimeFilesystemSandbox.from(input.runtimeAccess.sandbox).snapshot(),
      evaluations: [
        ...input.runtimeAccess.evaluations.map(evaluation => ({
          ...evaluation,
          scopeRefs: [...evaluation.scopeRefs],
        })),
        ...input.guardrails.guardrails.map(guardrail => guardrailEvaluation({
          guardrail,
          enforcementMode: posture.mode,
          observedAt,
          scopeRefs,
        })),
      ],
      ...(effectiveBlockingGuardrail ? { effectiveBlockingGuardrail } : {}),
    };
  }

  private workspaceRootFor(input: {
    readonly requestWorkspacePath?: string;
    readonly accessWorkspaceRoot?: string;
  }): string | undefined {
    const requestRoot = this.canonicalRoot(input.requestWorkspacePath);
    const accessRoot = this.canonicalRoot(input.accessWorkspaceRoot);
    if (requestRoot && accessRoot && requestRoot !== accessRoot) {
      throw new RuntimeEnforcementPostureError('runtime_workspace_root_mismatch');
    }
    return accessRoot ?? requestRoot;
  }

  private assertDevelopmentOpenRoot(input: {
    readonly posture: ReturnType<RuntimeEnforcementPosturePolicy['evaluate']>['posture'];
    readonly workspaceRoot?: string;
  }): void {
    if (input.posture.mode !== 'development_open') return;
    if (!input.workspaceRoot) {
      throw new RuntimeEnforcementPostureError('runtime_workspace_root_required');
    }
    const approvedRoots = input.posture.activation.approvedWorkspaceRoots
      .map(root => this.canonicalRoot(root));
    if (!approvedRoots.includes(input.workspaceRoot)) {
      throw new RuntimeEnforcementPostureError('runtime_workspace_root_not_approved');
    }
  }

  private canonicalRoot(path: string | undefined): string | undefined {
    if (!path) return undefined;
    return this.sandboxResolver.resolve({ workspaceRoot: path }).workspaceRoot;
  }
}

export class DefaultRuntimePreparationLifecyclePreparer implements RuntimePreparationLifecyclePreparer {
  constructor(
    private readonly runtimePreparationFactory: RuntimePreparationFactory,
    private readonly configurationPreparer: RuntimeConfigurationPreparer,
    private readonly gatePreparer: RuntimeGatePreparer,
    private readonly materialPreparation: RuntimePreparationMaterialPreparation,
    private readonly materialPlanInputAssembler: RuntimePreparationMaterialPlanInputAssembly =
      new DefaultRuntimePreparationMaterialPlanInputAssembler(),
    private readonly compatibilityPreflight?: RuntimeExecutionCompatibilityPreflight,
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

    if (input.request.runtimeRouteSession) {
      if (!this.compatibilityPreflight) {
        throw new Error('Runtime execution compatibility is unavailable.');
      }
      this.compatibilityPreflight.bindFullExecution({
        session: input.request.runtimeRouteSession,
        configuration,
      });
    }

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
