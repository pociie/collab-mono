import {
  createAgentRuntimeDriverForModel,
  createDefaultAgentRuntimeDriverFactoryDependencies,
  type AgentRuntimeDriverFactoryDependencies,
  type ShadowModelCostSelectionRunner,
  type WorkflowAIClientFactory,
} from '../adapters/outbound/model-execution/agent-runtime-driver-factory.js';
import { createWorkflowAIClientForModel } from '../adapters/outbound/model-execution/workflow-ai-client-factory.js';
import { OpenAiGpt56ProviderCatalogAdapter } from '../adapters/outbound/model-execution/openai-gpt-5-6-provider-catalog-adapter.js';
import { ShadowModelCostSelectionUseCase } from '../application/model-execution/shadow-model-cost-selection.js';
import type {
  ModelCostRoutingClock,
  ShadowModelCostDecisionObserver,
} from '../application/ports/outbound/model-cost-routing-ports.js';
import type { RuntimeDriverSessionCollaborators } from '../application/runtime-driver-session.js';
import type {
  AgentRuntimeDriver,
  AgentRuntimeDriverExecutionInput,
  AgentRuntimeDriverResult,
} from '../application/ports/outbound/agent-runtime-driver.js';
import type {
  WorkflowAIChatInput,
  WorkflowAIClient,
  WorkflowAIClientInput,
  WorkflowAIStreamEvent,
} from '../application/ports/outbound/workflow-ai-client.js';
import {
  RuntimeExecutionCompatibilityError,
  type RuntimeRouteSession,
} from '../domain/execution-configuration/runtime-route-session.js';
import type { RuntimeExecutionCompatibilityPreflight } from '../application/runtime-execution-compatibility-preflight.js';

export interface RuntimeModelAdapters {
  readonly createWorkflowAIClient: typeof createWorkflowAIClientForModel;
  readonly createAgentRuntimeDriver: typeof createAgentRuntimeDriverForModel;
}

/**
 * Caller-supplied collaborators are intentionally limited to ordinary test
 * doubles.  The authority/preflight is not part of this public option shape.
 */
export interface RuntimeModelAdapterCollaborators {
  readonly workflowAIClientFactory?: WorkflowAIClientFactory;
  readonly runtimeSession?: RuntimeDriverSessionCollaborators;
  readonly agentRuntimeDriverFactoryDependencies?: Partial<AgentRuntimeDriverFactoryDependencies>;
  /** Optional private, report-only shadow policy runner. */
  readonly shadowModelCostSelection?: ShadowModelCostSelectionRunner;
  /** Default-off private composition for the built-in report-only catalog. */
  readonly modelCostRoutingShadow?: ModelCostRoutingShadowCompositionOptions;
}

export type RuntimeModelAdaptersOptions = RuntimeModelAdapterCollaborators;

/** Internal composition-only collaborators; absent means no shadow policy is constructed. */
export interface ModelCostRoutingShadowCompositionOptions {
  readonly observer: ShadowModelCostDecisionObserver;
  readonly clock?: ModelCostRoutingClock;
}

interface RuntimeModelAdaptersCompositionOptions extends RuntimeModelAdapterCollaborators {
  /** Composition-private validation façade shared with preparation. */
  readonly compatibilityPreflight: RuntimeExecutionCompatibilityPreflight;
}

type SessionCarrier = {
  readonly session: RuntimeRouteSession;
};

const systemModelCostRoutingClock: ModelCostRoutingClock = {
  now: () => new Date(),
};

/**
 * This module is not a package entry. The factory is intentionally opt-in and
 * creates report-only evidence with the pinned, real provider catalog.
 */
export function createModelCostRoutingShadowSelectionForComposition(
  options: ModelCostRoutingShadowCompositionOptions,
): ShadowModelCostSelectionRunner {
  return new ShadowModelCostSelectionUseCase({
    catalog: new OpenAiGpt56ProviderCatalogAdapter(),
    clock: options.clock ?? systemModelCostRoutingClock,
    observer: options.observer,
  });
}

function unavailableCreation() {
  return {
    ok: false as const,
    reason: 'runtime_execution_compatibility_unavailable',
    message: 'Runtime execution compatibility is unavailable.',
  };
}

function sessionCarrier(input: {
  readonly runtimeRouteSession?: RuntimeRouteSession;
}): SessionCarrier | undefined {
  return input.runtimeRouteSession ? { session: input.runtimeRouteSession } : undefined;
}

function guardedRouteClient(
  client: WorkflowAIClient,
  preflight: RuntimeExecutionCompatibilityPreflight,
  carrier: SessionCarrier,
): WorkflowAIClient {
  return {
    async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
      preflight.assertRoute({ session: carrier.session, edge: 'route_model_generate_structured' });
      return client.generateStructured<T>(input);
    },
    async generateText(input: WorkflowAIChatInput): Promise<string> {
      preflight.assertRoute({ session: carrier.session, edge: 'route_model_generate_text' });
      return client.generateText(input);
    },
    streamText: client.streamText
      ? async function* streamText(
          input: WorkflowAIChatInput,
        ): AsyncIterable<WorkflowAIStreamEvent> {
          // Async-generator bodies begin on first advancement, which is the
          // required final edge for a lazily created stream.
          preflight.assertRoute({ session: carrier.session, edge: 'route_model_stream_text' });
          yield* client.streamText!(input);
        }
      : undefined,
  };
}

function guardedFullClient(
  client: WorkflowAIClient,
  preflight: RuntimeExecutionCompatibilityPreflight,
  carrier: SessionCarrier,
): WorkflowAIClient {
  return {
    async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
      preflight.assertFull({ session: carrier.session, edge: 'model_host_invoke' });
      return client.generateStructured<T>(input);
    },
    async generateText(input: WorkflowAIChatInput): Promise<string> {
      preflight.assertFull({ session: carrier.session, edge: 'model_host_invoke' });
      return client.generateText(input);
    },
    streamText: client.streamText
      ? async function* streamText(
          input: WorkflowAIChatInput,
        ): AsyncIterable<WorkflowAIStreamEvent> {
          preflight.assertFull({ session: carrier.session, edge: 'model_host_invoke' });
          yield* client.streamText!(input);
        }
      : undefined,
  };
}

function guardedDriver(
  driver: AgentRuntimeDriver,
  preflight: RuntimeExecutionCompatibilityPreflight,
  carrier: SessionCarrier,
): AgentRuntimeDriver {
  const assertInput = (
    input: AgentRuntimeDriverExecutionInput,
    edge: 'driver_stream' | 'driver_run',
  ) => {
    if (input.runtimeRouteSession !== carrier.session)
      throw new RuntimeExecutionCompatibilityError();
    preflight.assertFull({ session: carrier.session, edge });
  };
  return {
    surface: driver.surface,
    capabilities: driver.capabilities,
    async *stream(input: AgentRuntimeDriverExecutionInput) {
      assertInput(input, 'driver_stream');
      yield* driver.stream(input);
    },
    async run(input: AgentRuntimeDriverExecutionInput): Promise<AgentRuntimeDriverResult> {
      assertInput(input, 'driver_run');
      // `driver.run()` may call its own stream directly, so preserve the
      // independent stream admission before it can collect/advance anything.
      assertInput(input, 'driver_stream');
      return driver.run(input);
    },
  };
}

function createRuntimeModelAdapters(
  options: RuntimeModelAdapterCollaborators & {
    readonly compatibilityPreflight?: RuntimeExecutionCompatibilityPreflight;
  },
): RuntimeModelAdapters {
  const workflowAIClientFactory = options.workflowAIClientFactory;
  const preflight = options.compatibilityPreflight;
  const createWorkflowAIClient = (
    input: Parameters<typeof createWorkflowAIClientForModel>[0],
    mode: 'route' | 'full',
  ) => {
    if (!preflight) return unavailableCreation();
    const carrier = sessionCarrier(input);
    if (!carrier) return unavailableCreation();
    try {
      if (mode === 'route') {
        preflight.assertRoute({ session: carrier.session, edge: 'route_model_client_create' });
      } else {
        preflight.assertFull({ session: carrier.session, edge: 'workflow_ai_client_create' });
      }
      const creation = workflowAIClientFactory
        ? workflowAIClientFactory.create(input)
        : createWorkflowAIClientForModel(input);
      if (!creation.ok) return creation;
      return mode === 'route'
        ? { ...creation, client: guardedRouteClient(creation.client, preflight, carrier) }
        : { ...creation, client: guardedFullClient(creation.client, preflight, carrier) };
    } catch (error) {
      if (error instanceof RuntimeExecutionCompatibilityError) return unavailableCreation();
      throw error;
    }
  };
  return {
    createWorkflowAIClient: input => createWorkflowAIClient(input, 'route'),
    createAgentRuntimeDriver(input, overrides = {}) {
      if (!preflight) return unavailableCreation();
      const carrier = sessionCarrier(input);
      if (!carrier) return unavailableCreation();
      try {
        preflight.assertFull({ session: carrier.session, edge: 'outer_driver_create' });
      } catch (error) {
        if (error instanceof RuntimeExecutionCompatibilityError) return unavailableCreation();
        throw error;
      }
      const defaultDependencies = createDefaultAgentRuntimeDriverFactoryDependencies({
        workflowAIClientFactory: { create: nested => createWorkflowAIClient(nested, 'full') },
        runtimeSession: options.runtimeSession,
        shadowModelCostSelection:
          options.modelCostRoutingShadow === undefined
            ? options.shadowModelCostSelection
            : createModelCostRoutingShadowSelectionForComposition(options.modelCostRoutingShadow),
      });
      const creation = createAgentRuntimeDriverForModel(input, {
        ...defaultDependencies,
        ...options.agentRuntimeDriverFactoryDependencies,
        ...overrides,
      });
      return creation.ok
        ? { ...creation, driver: guardedDriver(creation.driver, preflight, carrier) }
        : creation;
    },
  };
}

/**
 * Existing standalone composition intentionally has no authority scope and is
 * therefore strict-unavailable. It cannot accept an injected preflight.
 */
export function runtimeModelAdapters(
  options: RuntimeModelAdaptersOptions = {},
): RuntimeModelAdapters {
  return createRuntimeModelAdapters(options);
}

/**
 * Internal-only bridge used by runtime-execution-preparation composition. This
 * module is not a package entry; only Agent Runtime creates the preflight.
 */
export function runtimeModelAdaptersForComposition(
  options: RuntimeModelAdaptersCompositionOptions,
): RuntimeModelAdapters {
  return createRuntimeModelAdapters(options);
}
