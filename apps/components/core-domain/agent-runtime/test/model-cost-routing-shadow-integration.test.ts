import { describe, expect, it } from 'vitest';
import {
  createAgentRuntimeDriverForModel,
  type ShadowModelCostSelectionRunner,
} from '../adapters/outbound/model-execution/agent-runtime-driver-factory.js';
import type { ShadowModelCostSelectionInput } from '../application/model-execution/shadow-model-cost-selection.js';
import type { ShadowModelCostDecisionObservation } from '../application/ports/outbound/model-cost-routing-ports.js';
import type { AgentRuntimeDriver } from '../application/ports/outbound/agent-runtime-driver.js';
import { createModelCostRoutingShadowSelectionForComposition } from '../composition/runtime-model-adapters.js';

const shadowInput: ShadowModelCostSelectionInput = {
  decisionRef: 'shadow-decision-1',
  observationRef: 'shadow-observation-1',
  escalationPolicyRef: 'shadow-escalation-1',
  workload: {
    workloadRef: 'workload-1',
    sliceRef: 'slice-1',
    taskClass: 'integration-test',
    outputContractRef: 'contract-1',
    riskClass: 'medium',
    uncertaintyClass: 'low',
    reversibility: 'reversible',
    expectedInputTokens: 100,
    expectedCachedInputTokens: 0,
    expectedCacheWriteTokens: 0,
    expectedOutputTokens: 50,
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
    evidenceRefs: [],
  },
  roleBounds: {
    roleRef: 'role-1',
    allowedQualityClasses: ['balanced'],
    allowedReasoningEfforts: ['medium'],
    allowedServiceClasses: ['standard'],
  },
  envelope: {
    envelopeRef: 'envelope-1',
    currency: 'USD',
    maxEstimatedCostPerCall: 1,
    maxActualCostPerAssignment: 2,
    maxActualCostPerPhase: 3,
    maxAttempts: 1,
    maxAutomaticEscalations: 0,
    allowedQualityClasses: ['balanced'],
    allowedReasoningEfforts: ['medium'],
    allowedServiceClasses: ['standard'],
    warningThresholdRatio: 0.8,
    budgetOwner: 'budget-owner',
  },
  modeCostParity: {
    assignmentRef: 'assignment-1',
    legacyMode: {
      mode: 'communication',
      modelTier: 'small',
      reasoningEffort: 'low',
    },
    persistedEvidence: {
      status: 'available',
      assignmentRef: 'assignment-1',
      decisionRef: 'shadow-decision-1',
      classification: 'unknown',
      totalPaidCostMicrousd: null,
    },
    userNarrowing: {
      qualityClasses: ['balanced'],
      reasoningEfforts: ['medium'],
      serviceClasses: ['standard'],
      endpoints: ['responses'],
    },
    budgetStatus: 'within_budget',
  },
};

const fakeDriver: AgentRuntimeDriver = {
  surface: 'strands_agents_sdk',
  capabilities: {
    nativeHandoff: false,
    nativeMcp: false,
    nativeGuardrails: false,
    dynamicWorkflow: false,
    structuredOutput: true,
    streaming: true,
  },
  async *stream() {},
  async run(input) {
    return {
      runId: input.runId,
      surface: 'strands_agents_sdk',
      output: { kind: 'text', content: 'unused' },
      events: [],
    };
  },
};

function dependencies(events: string[], shadow?: ShadowModelCostSelectionRunner) {
  return {
    modelResolver: {
      resolve() {
        events.push('resolve');
        return {
          ok: true as const,
          config: {
            providerId: 'legacy-provider',
            providerKind: 'openai' as const,
            model: 'legacy-model',
            connection: { method: 'apiKey' as const, apiKey: 'test-key' },
          },
        };
      },
    },
    executionSelector: {
      select() {
        events.push('select');
        return {
          surface: 'strands_agents_sdk' as const,
          framework: 'strands' as const,
          modelProviderId: 'legacy-provider',
          model: 'legacy-model',
          fallbackSurfaces: [],
          reason: 'legacy selection',
        };
      },
    },
    driverBuilder: {
      build() {
        events.push('build');
        return { ok: true as const, driver: fakeDriver };
      },
    },
    ...(shadow ? { shadowModelCostSelection: shadow } : {}),
  };
}

describe('model cost routing shadow integration', () => {
  it('runs report-only shadow evidence before the legacy resolver without replacing its selection', () => {
    const events: string[] = [];
    const observations: ShadowModelCostDecisionObservation[] = [];
    const shadowUseCase = createModelCostRoutingShadowSelectionForComposition({
      clock: { now: () => new Date('2026-08-10T01:00:00.000Z') },
      observer: { observe: observation => observations.push(observation) },
    });
    const shadow: ShadowModelCostSelectionRunner = {
      conduct(input) {
        events.push('shadow');
        return shadowUseCase.conduct(input);
      },
    };
    const creation = createAgentRuntimeDriverForModel(
      { providers: [], credentials: [], shadowModelCostSelectionInput: shadowInput },
      dependencies(events, shadow),
    );

    expect(events).toEqual(['shadow', 'resolve', 'select', 'build']);
    expect(creation).toMatchObject({
      ok: true,
      config: { providerId: 'legacy-provider', model: 'legacy-model' },
      selection: { modelProviderId: 'legacy-provider', model: 'legacy-model' },
      shadowModelCostEvidence: {
        status: 'observed',
        usageObservation: 'unavailable_before_execution',
        result: {
          currentExecutableSelectionEffect: 'none',
          authorityEffect: 'none',
          modeCostParity: {
            status: 'matched',
            legacyModeSelectionEffect: 'none',
            currentExecutableSelectionEffect: 'none',
            authorityEffect: 'none',
          },
        },
        currentExecutableSelectionEffect: 'none',
        authorityEffect: 'none',
      },
    });
    expect(observations).toHaveLength(1);
    expect(observations[0]).toMatchObject({
      providerCatalogRef: 'openai-gpt-5.6-provider-catalog/v1@2026-08-10',
      reportOnly: true,
      authorityEffect: 'none',
    });

    const legacyEvents: string[] = [];
    const legacy = createAgentRuntimeDriverForModel(
      { providers: [], credentials: [] },
      dependencies(legacyEvents),
    );
    expect(legacyEvents).toEqual(['resolve', 'select', 'build']);
    expect(legacy).not.toHaveProperty('shadowModelCostEvidence');
    expect(legacy).toMatchObject({
      ok: true,
      config: { providerId: 'legacy-provider', model: 'legacy-model' },
      selection: { modelProviderId: 'legacy-provider', model: 'legacy-model' },
    });
  });

  it('contains a shadow failure and preserves the executable resolver result', () => {
    const events: string[] = [];
    const creation = createAgentRuntimeDriverForModel(
      { providers: [], credentials: [], shadowModelCostSelectionInput: shadowInput },
      dependencies(events, {
        conduct() {
          events.push('shadow');
          throw new Error('shadow observer unavailable');
        },
      }),
    );

    expect(events).toEqual(['shadow', 'resolve', 'select', 'build']);
    expect(creation).toMatchObject({
      ok: true,
      config: { model: 'legacy-model' },
      shadowModelCostEvidence: {
        status: 'failed',
        reason: 'shadow_model_cost_selection_failed',
        currentExecutableSelectionEffect: 'none',
        authorityEffect: 'none',
      },
    });
  });

  it('keeps caller-supplied shadow and rollout-shaped data report-only', () => {
    const events: string[] = [];
    const resolved: unknown[] = [];
    const shadowUseCase = createModelCostRoutingShadowSelectionForComposition({
      observer: { observe() {} },
    });
    const shadow: ShadowModelCostSelectionRunner = {
      conduct: input => shadowUseCase.conduct(input),
    };
    const creation = createAgentRuntimeDriverForModel(
      {
        providers: [],
        credentials: [],
        shadowModelCostSelectionInput: shadowInput,
        // Deliberate spoof probe: this field is no longer part of the input
        // contract and must have no effective-selection authority at runtime.
        phase6CanaryAdmission: {
          rolloutValue: 'communication',
          cohort: 'communication',
          risk: 'low',
          activationRef: 'decision:phase6:activation-approved',
          estimatedCallCostMicrousd: 1,
          actualAssignmentCostMicrousd: 0,
          actualPhaseCostMicrousd: 0,
          priorAttemptFingerprints: [],
          automaticEscalations: 0,
        },
      } as unknown as Parameters<typeof createAgentRuntimeDriverForModel>[0],
      {
        ...dependencies(events, shadow),
        modelResolver: {
          resolve(input) {
            resolved.push(input);
            return { ok: false, reason: 'blocked', message: 'blocked' };
          },
        },
      },
    );
    expect(creation.ok).toBe(false);
    expect(resolved[0]).not.toHaveProperty('preferredProviderId');
    expect(resolved[0]).not.toHaveProperty('preferredModel');
    expect(resolved[0]).not.toHaveProperty('preferredReasoningEffort');
  });

  it('preserves the legacy resolver failure byte-for-byte when shadow is absent', () => {
    const events: string[] = [];
    const creation = createAgentRuntimeDriverForModel(
      { providers: [], credentials: [] },
      {
        ...dependencies(events),
        modelResolver: {
          resolve() {
            events.push('resolve');
            return {
              ok: false as const,
              reason: 'legacy_resolution_failed',
              message: 'legacy resolution failed',
            };
          },
        },
      },
    );

    expect(events).toEqual(['resolve']);
    expect(creation).toEqual({
      ok: false,
      reason: 'legacy_resolution_failed',
      message: 'legacy resolution failed',
    });
  });
});
