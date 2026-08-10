import {
  createAgentRuntimeDriverForModel,
  createDefaultAgentRuntimeDriverFactoryDependencies,
  type AgentRuntimeDriverFactoryDependencies,
  type ShadowModelCostSelectionRunner,
  type WorkflowAIClientFactory,
} from '../adapters/outbound/model-execution/agent-runtime-driver-factory.js';
import { resolve } from 'node:path';
import { createSqliteSessionStore } from '../adapters/outbound/session-store/sqlite-session-store.js';
import {
  createSqliteModelCostSessionStore,
  type SqliteModelCostSessionStore,
} from '../adapters/outbound/session-store/sqlite-model-cost-session-store.js';
import { createWorkflowAIClientForModel } from '../adapters/outbound/model-execution/workflow-ai-client-factory.js';
import { OpenAiGpt56ProviderCatalogAdapter } from '../adapters/outbound/model-execution/openai-gpt-5-6-provider-catalog-adapter.js';
import { ShadowModelCostSelectionUseCase } from '../application/model-execution/shadow-model-cost-selection.js';
import type {
  ModelCostRoutingClock,
  ShadowModelCostDecisionObserver,
} from '../application/ports/outbound/model-cost-routing-ports.js';
import type { RuntimeDriverSessionCollaborators } from '../application/runtime-driver-session.js';
import type {
  AgentExecutionSelection,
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
import {
  Phase6CanaryExecutionRejectedError,
  type Phase6AttemptEvidence,
  type Phase6CanaryAttemptDisposition,
  type Phase6CanaryExecutionInput,
  Phase6ModelCostRoutingCoordinator,
} from '../application/model-execution/phase6-model-cost-routing-coordinator.js';
import {
  MODEL_COST_ROUTING_ROLLOUT_ENV,
  parseModelCostRoutingRollout,
  type Phase6CanaryPersistenceContext,
} from '../application/model-execution/bounded-model-cost-routing-rollout.js';
import type { CreateAgentRuntimeDriverInput } from '../adapters/outbound/model-execution/agent-runtime-driver-factory.js';
import type { ShadowModelCostSelectionInput } from '../application/model-execution/shadow-model-cost-selection.js';
import {
  takeOpenAIAgentsTerminalEvidence,
  type OpenAIAgentsTerminalEvidence,
} from '../adapters/outbound/model-execution/openai-agents-runtime-driver.js';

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

function phase6CoordinatedDriver(input: {
  readonly legacyDriver: AgentRuntimeDriver;
  readonly legacySelection: AgentExecutionSelection;
  readonly policyDriver: AgentRuntimeDriver;
  readonly policySelection: AgentExecutionSelection;
  readonly prepare: (executionInput: AgentRuntimeDriverExecutionInput) => Promise<{
    readonly coordinator: Phase6ModelCostRoutingCoordinator;
    readonly preparation: Awaited<ReturnType<Phase6ModelCostRoutingCoordinator['prepare']>>;
  }>;
}): AgentRuntimeDriver {
  const assertCompletion = (disposition: Phase6CanaryAttemptDisposition): void => {
    if (disposition.action !== 'complete')
      throw new Phase6CanaryExecutionRejectedError(
        'reason' in disposition ? disposition.reason : disposition.action,
      );
  };
  const selectedInput = (
    executionInput: AgentRuntimeDriverExecutionInput,
    selection: AgentExecutionSelection,
  ): AgentRuntimeDriverExecutionInput => ({ ...executionInput, selection });
  return {
    surface: input.legacyDriver.surface,
    capabilities: input.legacyDriver.capabilities,
    async *stream(executionInput) {
      const { coordinator, preparation } = await input.prepare(executionInput);
      if (preparation.status === 'legacy') {
        yield* input.legacyDriver.stream(selectedInput(executionInput, input.legacySelection));
        return;
      }
      const policyExecution = selectedInput(executionInput, input.policySelection);
      const policyIterator = input.policyDriver.stream(policyExecution)[Symbol.asyncIterator]();
      let reconciled = false;
      try {
        while (true) {
          const next = await policyIterator.next();
          if (next.done) break;
          const event = next.value;
          if (event.type === 'output_created') {
            reconciled = true;
            const disposition = await coordinator.completeAttempt(
              preparation.token,
              phase6AttemptEvidence(
                takeOpenAIAgentsTerminalEvidence(policyExecution),
                preparation.token.requestedModelId,
              ),
            );
            assertCompletion(disposition);
          }
          yield event;
        }
        if (!reconciled) {
          reconciled = true;
          const disposition = await coordinator.completeAttempt(
            preparation.token,
            phase6AttemptEvidence(
              takeOpenAIAgentsTerminalEvidence(policyExecution),
              preparation.token.requestedModelId,
            ),
          );
          assertCompletion(disposition);
        }
      } catch (error) {
        if (!reconciled) {
          reconciled = true;
          await coordinator.completeAttempt(
            preparation.token,
            phase6AttemptEvidence(
              takeOpenAIAgentsTerminalEvidence(policyExecution),
              preparation.token.requestedModelId,
            ),
          );
        }
        throw error;
      } finally {
        await policyIterator.return?.();
        if (!reconciled) {
          reconciled = true;
          const disposition = await coordinator.completeAttempt(
            preparation.token,
            phase6AttemptEvidence(
              takeOpenAIAgentsTerminalEvidence(policyExecution),
              preparation.token.requestedModelId,
            ),
          );
          assertCompletion(disposition);
        }
      }
    },
    async run(executionInput) {
      const { coordinator, preparation } = await input.prepare(executionInput);
      if (preparation.status === 'legacy') {
        return input.legacyDriver.run(selectedInput(executionInput, input.legacySelection));
      }
      const policyExecution = selectedInput(executionInput, input.policySelection);
      let result: AgentRuntimeDriverResult;
      try {
        result = await input.policyDriver.run(policyExecution);
      } catch (error) {
        const evidence = phase6AttemptEvidence(
          takeOpenAIAgentsTerminalEvidence(policyExecution),
          preparation.token.requestedModelId,
        );
        await coordinator.completeAttempt(preparation.token, evidence);
        throw error;
      }
      const evidence = phase6AttemptEvidence(
        takeOpenAIAgentsTerminalEvidence(policyExecution),
        preparation.token.requestedModelId,
      );
      const disposition = await coordinator.completeAttempt(preparation.token, evidence);
      assertCompletion(disposition);
      return result;
    },
  };
}

interface Phase6Runtime {
  readonly coordinator: Phase6ModelCostRoutingCoordinator;
  readonly store: SqliteModelCostSessionStore;
}

function phase6AttemptEvidence(
  terminal: OpenAIAgentsTerminalEvidence | undefined,
  requestedModelId: string,
): Phase6AttemptEvidence | undefined {
  if (!terminal?.normalizedUsage) return undefined;
  return {
    observedAt: new Date().toISOString(),
    normalizedUsage: Object.freeze({
      ...terminal.normalizedUsage,
      requestedModelId,
    }),
    outputContractPassed: terminal.outcome === 'succeeded',
    validationPassed: terminal.outcome === 'succeeded',
    evidenceRefs: Object.freeze([
      'runtime:openai_agents_terminal_evidence',
      `provider_attempt:${terminal.paidAttempt ? 'paid' : 'unattributed'}`,
      `provider_outcome:${terminal.outcome}`,
    ]),
  };
}

function createRuntimeModelAdapters(
  options: RuntimeModelAdapterCollaborators & {
    readonly compatibilityPreflight?: RuntimeExecutionCompatibilityPreflight;
  },
): RuntimeModelAdapters {
  const workflowAIClientFactory = options.workflowAIClientFactory;
  const preflight = options.compatibilityPreflight;
  const phase6Runtimes = new Map<string, Phase6Runtime>();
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
      const dependencies = {
        ...defaultDependencies,
        ...options.agentRuntimeDriverFactoryDependencies,
        ...overrides,
      };
      const legacy = createAgentRuntimeDriverForModel(input, dependencies);
      if (!legacy.ok) return legacy;
      if (legacy.selection.surface !== 'openai_agents_sdk') {
        return { ...legacy, driver: guardedDriver(legacy.driver, preflight, carrier) };
      }
      const phase6 = phase6PolicyPreview();
      if (!phase6 || phase6.shadowResult.status !== 'decision_created') {
        return { ...legacy, driver: guardedDriver(legacy.driver, preflight, carrier) };
      }
      const decision = phase6.shadowResult.decision;
      const effort = decision.canonicalReasoningEffort;
      if (effort !== 'low' && effort !== 'medium' && effort !== 'high') {
        return { ...legacy, driver: guardedDriver(legacy.driver, preflight, carrier) };
      }
      const policyInput: CreateAgentRuntimeDriverInput = {
        ...input,
        preferredProviderId: decision.providerId,
        preferredModel: decision.modelId,
        preferredReasoningEffort: effort,
        shadowModelCostSelectionInput: phase6.shadowInput,
      };
      const policy = createAgentRuntimeDriverForModel(policyInput, {
        ...dependencies,
        shadowModelCostSelection: { conduct: () => phase6.shadowResult },
      });
      if (!policy.ok) {
        return { ...legacy, driver: guardedDriver(legacy.driver, preflight, carrier) };
      }
      if (
        policy.selection.surface !== 'openai_agents_sdk' ||
        policy.selection.modelProviderId !== decision.providerId ||
        policy.selection.model !== decision.modelId ||
        policy.selection.reasoningEffort !== effort
      ) {
        return { ...legacy, driver: guardedDriver(legacy.driver, preflight, carrier) };
      }
      const coordinated = phase6CoordinatedDriver({
        legacyDriver: legacy.driver,
        legacySelection: legacy.selection,
        policyDriver: policy.driver,
        policySelection: policy.selection,
        prepare: executionInput =>
          prepareTrustedPhase6Execution({
            executionInput,
            runtimes: phase6Runtimes,
            effectiveSelection: policy.selection,
          }),
      });
      return { ...legacy, driver: guardedDriver(coordinated, preflight, carrier) };
    },
  };
}

function phase6PolicyPreview() {
  const rolloutValue = parseModelCostRoutingRollout(process.env[MODEL_COST_ROUTING_ROLLOUT_ENV]);
  if (rolloutValue !== 'communication') return undefined;
  const context: Phase6CanaryPersistenceContext = {
    sessionId: 'phase6:preview',
    sliceRef: 'phase6:preview',
    runId: 'phase6:preview',
    assignmentId: 'phase6:preview',
    phaseRef: 'phase-6',
    correlationId: 'phase6:preview',
    attemptRef: 'phase6:preview',
    attemptNumber: 1,
    contractRevision: 'model-execution-cost-policy/v1',
    catalogRevision: 'openai-gpt-5-6/catalog-v1',
    pricingRevision: 'openai-gpt-5-6/pricing-v1',
    projectionRevision: 6,
  };
  const shadowInput = phase6ShadowInput(context, 1_000);
  const shadowResult = createModelCostRoutingShadowSelectionForComposition({
    observer: { observe() {} },
  }).conduct(shadowInput);
  return { shadowInput, shadowResult };
}

async function prepareTrustedPhase6Execution(input: {
  readonly executionInput: AgentRuntimeDriverExecutionInput;
  readonly runtimes: Map<string, Phase6Runtime>;
  readonly effectiveSelection: AgentExecutionSelection;
}) {
  const rolloutValue = parseModelCostRoutingRollout(process.env[MODEL_COST_ROUTING_ROLLOUT_ENV]);
  const execution = input.executionInput;
  const workspaceRoot = resolve(execution.manifest.workspacePath ?? process.cwd());
  const dbPath = resolve(workspaceRoot, '.collab', 'memory', 'session.db');
  let runtime = input.runtimes.get(dbPath);
  if (!runtime) {
    // Open the ordinary canonical session API first so the shared v4 schema is
    // present, then attach the strict model-cost append/read façade.
    createSqliteSessionStore({ dbPath });
    const store = createSqliteModelCostSessionStore({ dbPath });
    runtime = { store, coordinator: new Phase6ModelCostRoutingCoordinator(store) };
    input.runtimes.set(dbPath, runtime);
  }
  const context: Phase6CanaryPersistenceContext = {
    sessionId: execution.requestRefId,
    sliceRef: execution.manifest.id,
    runId: execution.runId,
    assignmentId: execution.runId,
    phaseRef: 'phase-6',
    correlationId: execution.requestRefId,
    attemptRef: execution.requestRefId,
    attemptNumber: 1,
    contractRevision: 'model-execution-cost-policy/v1',
    catalogRevision: 'openai-gpt-5-6/catalog-v1',
    pricingRevision: 'openai-gpt-5-6/pricing-v1',
    projectionRevision: 6,
  };
  const shadowInput = phase6ShadowInput(context, execution.instruction.length);
  const shadowResult = createModelCostRoutingShadowSelectionForComposition({
    observer: { observe() {} },
  }).conduct(shadowInput);
  const phase6Execution: Phase6CanaryExecutionInput = {
    admissionInput: {
      rolloutValue,
      cohort: 'communication' as const,
      risk:
        execution.route === 'model_response' || execution.route === 'status_query'
          ? ('low' as const)
          : ('high' as const),
      // These values are deliberately non-authoritative placeholders. The
      // coordinator replaces them from the decision and canonical history.
      estimatedCallCostMicrousd: undefined,
      actualAssignmentCostMicrousd: null,
      actualPhaseCostMicrousd: null,
      priorAttemptFingerprints: [],
      automaticEscalations: 0,
      persistence: context,
    },
    shadowInput,
    shadowResult,
    effectiveSelection: input.effectiveSelection,
    routedByPolicy:
      shadowResult.status === 'decision_created' &&
      input.effectiveSelection.surface === 'openai_agents_sdk' &&
      input.effectiveSelection.modelProviderId === shadowResult.decision.providerId &&
      input.effectiveSelection.model === shadowResult.decision.modelId &&
      input.effectiveSelection.reasoningEffort === shadowResult.decision.canonicalReasoningEffort,
  };
  return {
    coordinator: runtime.coordinator,
    preparation: await runtime.coordinator.prepare(phase6Execution),
  };
}

function phase6ShadowInput(
  context: Phase6CanaryPersistenceContext,
  contentLength: number,
): ShadowModelCostSelectionInput {
  const expectedInputTokens = Math.max(1, Math.ceil(contentLength / 4));
  return {
    decisionRef: `${context.correlationId}:phase6:decision`,
    observationRef: `${context.correlationId}:phase6:observation`,
    escalationPolicyRef: 'phase6:one-escalation-then-hitl',
    workload: {
      workloadRef: `${context.correlationId}:phase6:workload`,
      sliceRef: context.sliceRef,
      assignmentRef: context.assignmentId,
      taskClass: 'communication',
      outputContractRef: 'contract:text',
      riskClass: 'low',
      uncertaintyClass: 'low',
      reversibility: 'reversible',
      expectedInputTokens,
      expectedCachedInputTokens: 0,
      expectedCacheWriteTokens: 0,
      expectedOutputTokens: 256,
      contextClass: 'short',
      latencyClass: 'normal',
      endpointRequirements: ['responses'],
      toolRequirements: [],
      modalityRequirements: ['text'],
      structuredOutputRequirements: [],
      requestShapeRequirements: [],
      acceptanceRequirements: [],
      requiresStateReuse: false,
      deferredExecutionAllowed: false,
      validationStrength: 'deterministic',
      priorAttemptFingerprintRefs: [],
      evidenceRefs: ['runtime:trusted-composition'],
    },
    roleBounds: {
      roleRef: 'role:communication',
      allowedQualityClasses: ['balanced'],
      allowedReasoningEfforts: ['medium'],
      allowedServiceClasses: ['standard'],
    },
    envelope: {
      envelopeRef: 'phase6:communication:envelope',
      currency: 'USD',
      maxEstimatedCostPerCall: 0.02,
      maxActualCostPerAssignment: 0.04,
      maxActualCostPerPhase: 5,
      maxAttempts: 2,
      maxAutomaticEscalations: 1,
      allowedQualityClasses: ['balanced'],
      allowedReasoningEfforts: ['medium'],
      allowedServiceClasses: ['standard'],
      warningThresholdRatio: 0.75,
      budgetOwner: 'judangs',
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
