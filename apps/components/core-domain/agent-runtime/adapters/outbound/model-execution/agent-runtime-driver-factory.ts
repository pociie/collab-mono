import type {
  AgentExecutionSelection,
  AgentRuntimeDriver,
  ExecutionSurface,
} from '../../../application/ports/outbound/agent-runtime-driver.js';
import {
  selectAgentExecution,
  type SelectAgentExecutionInput,
} from '../../../application/model-execution/agent-execution-selection.js';
import type { DynamicWorkflowPlan } from '../../../application/ports/inbound/plan-dynamic-workflow.js';
import type { WorkflowAIReasoningEffort } from '../../../application/ports/outbound/workflow-ai-client.js';
import type {
  CreateWorkflowAIClientInput,
  WorkflowAIClientCreation,
} from './workflow-ai-client-factory.js';
import { createWorkflowAIClientForModel } from './workflow-ai-client-factory.js';
import {
  resolveExecutableModel,
  type ModelSettingsResolution,
  type ResolveExecutableModelInput,
} from '../../../application/model-execution/model-settings-resolver.js';
import type { ExecutableModelConfig } from '../../../application/model-execution/model-settings-resolver.js';
import { LocalCliAgentRuntimeDriver } from './local-cli-agent-runtime-driver.js';
import { OpenAIAgentsRuntimeDriver } from './openai-agents-runtime-driver.js';
import { StrandsAgentsRuntimeDriver } from './strands-agents-runtime-driver.js';
import {
  createDefaultRuntimeDriverSessionCollaborators,
  type RuntimeDriverSessionCollaborators,
} from '../../../application/runtime-driver-session.js';
import { admitRuntimeDriverMaterial } from '../../../application/runtime-driver-event-admission.js';
import type {
  ShadowModelCostSelectionInput,
  ShadowModelCostSelectionResult,
} from '../../../application/model-execution/shadow-model-cost-selection.js';

export interface CreateAgentRuntimeDriverInput extends CreateWorkflowAIClientInput {
  readonly preferredSurface?: ExecutionSurface;
  readonly dynamicWorkflowPlan?: DynamicWorkflowPlan;
  readonly requiresNativeHandoff?: boolean;
  readonly requiresNativeMcp?: boolean;
  readonly preferredReasoningEffort?: WorkflowAIReasoningEffort;
  /** Private report-only policy input; it never reaches model resolution. */
  readonly shadowModelCostSelectionInput?: ShadowModelCostSelectionInput;
}

export interface ExecutableModelResolver {
  resolve(input: ResolveExecutableModelInput): ModelSettingsResolution;
}

export interface AgentExecutionSelector {
  select(input: SelectAgentExecutionInput): AgentExecutionSelection;
}

export interface WorkflowAIClientFactory {
  create(input: CreateWorkflowAIClientInput): WorkflowAIClientCreation;
}

export interface AgentRuntimeDriverBuildInput {
  readonly request: CreateAgentRuntimeDriverInput;
  readonly selection: AgentExecutionSelection;
  readonly config: ExecutableModelConfig;
}

export type AgentRuntimeDriverBuildResult =
  | {
      readonly ok: true;
      readonly driver: AgentRuntimeDriver;
    }
  | {
      readonly ok: false;
      readonly reason: string;
      readonly message: string;
    };

export interface AgentRuntimeDriverBuilder {
  build(input: AgentRuntimeDriverBuildInput): AgentRuntimeDriverBuildResult;
}

export interface RuntimeSurfaceDriverBuilder {
  readonly surface: ExecutionSurface;
  build(input: AgentRuntimeDriverBuildInput): AgentRuntimeDriverBuildResult;
}

export interface AgentRuntimeDriverFactoryDependencies {
  readonly modelResolver: ExecutableModelResolver;
  readonly executionSelector: AgentExecutionSelector;
  readonly driverBuilder: AgentRuntimeDriverBuilder;
  readonly shadowModelCostSelection?: ShadowModelCostSelectionRunner;
}

export interface ShadowModelCostSelectionRunner {
  conduct(input: ShadowModelCostSelectionInput): ShadowModelCostSelectionResult;
}

export type ShadowModelCostDriverEvidence =
  | {
      readonly status: 'observed';
      readonly result: ShadowModelCostSelectionResult;
      readonly usageObservation: 'unavailable_before_execution';
      readonly currentExecutableSelectionEffect: 'none';
      readonly authorityEffect: 'none';
    }
  | {
      readonly status: 'failed';
      readonly reason: 'shadow_model_cost_selection_failed';
      readonly usageObservation: 'unavailable_before_execution';
      readonly currentExecutableSelectionEffect: 'none';
      readonly authorityEffect: 'none';
    };

export interface DefaultAgentRuntimeDriverFactoryDependencyOptions {
  readonly workflowAIClientFactory?: WorkflowAIClientFactory;
  readonly runtimeSession?: RuntimeDriverSessionCollaborators;
  readonly driverBuilder?: AgentRuntimeDriverBuilder;
  readonly shadowModelCostSelection?: ShadowModelCostSelectionRunner;
}

export type AgentRuntimeDriverCreation =
  | {
      readonly ok: true;
      readonly driver: AgentRuntimeDriver;
      readonly selection: AgentExecutionSelection;
      readonly config: ExecutableModelConfig;
      readonly shadowModelCostEvidence?: ShadowModelCostDriverEvidence;
    }
  | {
      readonly ok: false;
      readonly reason: string;
      readonly message: string;
      readonly selection?: AgentExecutionSelection;
      readonly config?: ExecutableModelConfig;
      readonly shadowModelCostEvidence?: ShadowModelCostDriverEvidence;
    };

function unsupportedSurface(selection: AgentExecutionSelection): AgentRuntimeDriverBuildResult {
  return {
    ok: false,
    reason: 'execution_surface_not_available',
    message: `${selection.surface} 실행 driver가 아직 구성되지 않았습니다.`,
  };
}

function sdkConnectionOptions(config: ExecutableModelConfig): {
  apiKey?: string;
  baseUrl?: string;
  organization?: string;
} {
  if (config.connection.method === 'apiKey') {
    return {
      apiKey: config.connection.apiKey,
      baseUrl: config.connection.baseUrl,
      organization: config.connection.organization,
    };
  }
  if (config.connection.method === 'localHttp') {
    return {
      apiKey: config.connection.apiKey,
      baseUrl: config.connection.baseUrl,
    };
  }
  return {};
}

export class OpenAIAgentsSurfaceDriverBuilder implements RuntimeSurfaceDriverBuilder {
  readonly surface = 'openai_agents_sdk' as const;

  constructor(private readonly runtimeSession: RuntimeDriverSessionCollaborators) {}

  build(input: AgentRuntimeDriverBuildInput): AgentRuntimeDriverBuildResult {
    if (input.config.providerKind !== 'openai') {
      return unsupportedSurface(input.selection);
    }
    return {
      ok: true,
      driver: new OpenAIAgentsRuntimeDriver({
        ...sdkConnectionOptions(input.config),
        initialEventProjector: this.runtimeSession.initialEventProjector,
        toolProjector: this.runtimeSession.toolProjector,
        outputProjector: this.runtimeSession.outputProjector,
        resultCollector: this.runtimeSession.resultCollector,
      }),
    };
  }
}

export class StrandsSurfaceDriverBuilder implements RuntimeSurfaceDriverBuilder {
  readonly surface = 'strands_agents_sdk' as const;

  constructor(private readonly runtimeSession: RuntimeDriverSessionCollaborators) {}

  build(input: AgentRuntimeDriverBuildInput): AgentRuntimeDriverBuildResult {
    return {
      ok: true,
      driver: new StrandsAgentsRuntimeDriver({
        providerKind: input.config.providerKind,
        ...sdkConnectionOptions(input.config),
        initialEventProjector: this.runtimeSession.initialEventProjector,
        toolProjector: this.runtimeSession.toolProjector,
        outputProjector: this.runtimeSession.outputProjector,
        resultCollector: this.runtimeSession.resultCollector,
      }),
    };
  }
}

export class LocalCliSurfaceDriverBuilder implements RuntimeSurfaceDriverBuilder {
  readonly surface = 'local_cli' as const;

  constructor(
    private readonly workflowAIClientFactory: WorkflowAIClientFactory,
    private readonly runtimeSession: RuntimeDriverSessionCollaborators,
  ) {}

  build(input: AgentRuntimeDriverBuildInput): AgentRuntimeDriverBuildResult {
    const clientCreation = this.workflowAIClientFactory.create(input.request);
    if (!clientCreation.ok) {
      return {
        ok: false,
        reason: clientCreation.reason,
        message: clientCreation.message,
      };
    }

    return {
      ok: true,
      driver: new LocalCliAgentRuntimeDriver({
        client: clientCreation.client,
        initialEventProjector: this.runtimeSession.initialEventProjector,
        toolProjector: this.runtimeSession.toolProjector,
        eventProjector: this.runtimeSession.eventProjector,
        outputProjector: this.runtimeSession.outputProjector,
        resultCollector: this.runtimeSession.resultCollector,
      }),
    };
  }
}

export class AgentRuntimeDriverBuilderRegistry implements AgentRuntimeDriverBuilder {
  private readonly builders: ReadonlyMap<ExecutionSurface, RuntimeSurfaceDriverBuilder>;

  constructor(builders: readonly RuntimeSurfaceDriverBuilder[]) {
    this.builders = new Map(builders.map(builder => [builder.surface, builder]));
  }

  build(input: AgentRuntimeDriverBuildInput): AgentRuntimeDriverBuildResult {
    const builder = this.builders.get(input.selection.surface);
    if (!builder) return unsupportedSurface(input.selection);
    return builder.build(input);
  }
}

export function createDefaultAgentRuntimeDriverBuilder(
  workflowAIClientFactory: WorkflowAIClientFactory = { create: createWorkflowAIClientForModel },
  runtimeSession: RuntimeDriverSessionCollaborators = createDefaultRuntimeDriverSessionCollaborators(),
): AgentRuntimeDriverBuilder {
  return new AgentRuntimeDriverBuilderRegistry([
    new OpenAIAgentsSurfaceDriverBuilder(runtimeSession),
    new StrandsSurfaceDriverBuilder(runtimeSession),
    new LocalCliSurfaceDriverBuilder(workflowAIClientFactory, runtimeSession),
  ]);
}

export function createDefaultAgentRuntimeDriverFactoryDependencies(
  options: DefaultAgentRuntimeDriverFactoryDependencyOptions = {},
): AgentRuntimeDriverFactoryDependencies {
  return {
    modelResolver: { resolve: resolveExecutableModel },
    executionSelector: { select: selectAgentExecution },
    driverBuilder:
      options.driverBuilder ??
      createDefaultAgentRuntimeDriverBuilder(
        options.workflowAIClientFactory,
        options.runtimeSession,
      ),
    shadowModelCostSelection: options.shadowModelCostSelection,
  };
}

export function createAgentRuntimeDriverForModel(
  input: CreateAgentRuntimeDriverInput,
  overrides: Partial<AgentRuntimeDriverFactoryDependencies> = {},
): AgentRuntimeDriverCreation {
  const deps = {
    ...createDefaultAgentRuntimeDriverFactoryDependencies(),
    ...overrides,
  };
  const shadowModelCostEvidence = conductShadowModelCostSelection(
    input.shadowModelCostSelectionInput,
    deps.shadowModelCostSelection,
  );
  const resolution = deps.modelResolver.resolve(input);
  if (!resolution.ok) {
    return {
      ok: false,
      reason: resolution.reason,
      message: resolution.message,
      ...(shadowModelCostEvidence ? { shadowModelCostEvidence } : {}),
    };
  }

  const selection = deps.executionSelector.select({
    config: resolution.config,
    preferredSurface: input.preferredSurface,
    dynamicWorkflowPlan: input.dynamicWorkflowPlan,
    requiresNativeHandoff: input.requiresNativeHandoff,
    requiresNativeMcp: input.requiresNativeMcp,
    reasoningEffort: input.preferredReasoningEffort,
  });

  const driverCreation = deps.driverBuilder.build({
    request: input,
    selection,
    config: resolution.config,
  });
  if (!driverCreation.ok) {
    return {
      ok: false,
      reason: driverCreation.reason,
      message: driverCreation.message,
      selection,
      config: resolution.config,
      ...(shadowModelCostEvidence ? { shadowModelCostEvidence } : {}),
    };
  }

  return {
    ok: true,
    driver: admitRuntimeDriverMaterial(driverCreation.driver),
    selection,
    config: resolution.config,
    ...(shadowModelCostEvidence ? { shadowModelCostEvidence } : {}),
  };
}

function conductShadowModelCostSelection(
  input: ShadowModelCostSelectionInput | undefined,
  runner: ShadowModelCostSelectionRunner | undefined,
): ShadowModelCostDriverEvidence | undefined {
  if (!input || !runner) return undefined;
  try {
    return {
      status: 'observed',
      result: runner.conduct(input),
      usageObservation: 'unavailable_before_execution',
      currentExecutableSelectionEffect: 'none',
      authorityEffect: 'none',
    };
  } catch {
    return {
      status: 'failed',
      reason: 'shadow_model_cost_selection_failed',
      usageObservation: 'unavailable_before_execution',
      currentExecutableSelectionEffect: 'none',
      authorityEffect: 'none',
    };
  }
}
