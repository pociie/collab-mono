import { describe, expect, it } from 'vitest';
import {
  correlateRuntimeModeModelCostAssignment,
  type RuntimeModeModelCostParityRequest,
} from '../application/model-execution/runtime-mode-model-cost-parity.js';
import {
  HARNESS_EXECUTION_MODES,
  RuntimeModePolicyCatalog,
  type HarnessExecutionMode,
} from '../domain/execution-mode/index.js';
import type {
  CanonicalReasoningEffort,
  ModelQualityClass,
} from '../domain/execution-configuration/model-cost-routing-policy.js';

const qualityClasses: readonly ModelQualityClass[] = ['economy', 'balanced', 'frontier'];
const efforts: readonly CanonicalReasoningEffort[] = [
  'none',
  'low',
  'medium',
  'high',
  'xhigh',
  'max',
];
const parityMatrix = HARNESS_EXECUTION_MODES.flatMap(mode =>
  qualityClasses.flatMap(qualityClass =>
    efforts.map(effort => [mode, qualityClass, effort] as const),
  ),
) as readonly (readonly [HarnessExecutionMode, ModelQualityClass, CanonicalReasoningEffort])[];

describe('runtime mode model-cost parity', () => {
  it.each(parityMatrix)(
    'keeps %s non-authorizing while correlating %s/%s provider-neutral evidence',
    (mode, qualityClass, effort) => {
      const parity = correlateRuntimeModeModelCostAssignment({
        request: requestFor(mode),
        shadow: decisionEvidence(qualityClass, effort),
      });

      expect(parity).toMatchObject({
        assignmentRef: 'assignment:1',
        mode,
        status: 'matched',
        mismatchAxes: [],
        legacyModeSelectionEffect: 'none',
        currentExecutableSelectionEffect: 'none',
        authorityEffect: 'none',
      });
      for (const executionField of [
        'providerId',
        'modelId',
        'canonicalReasoningEffort',
        'serviceClass',
        'endpoint',
        'budget',
      ]) {
        expect(parity).not.toHaveProperty(executionField);
      }
    },
  );

  it('attributes unavailable provider-neutral quality evidence without widening legacy mode values', () => {
    const profile = RuntimeModePolicyCatalog.standard().derive({ mode: 'orchestration' });
    const parity = correlateRuntimeModeModelCostAssignment({
      request: requestFor('orchestration'),
      shadow: { status: 'unavailable', reason: 'quality_class_unavailable' },
    });

    expect(profile.execution).toMatchObject({ modelTier: 'strong', reasoningEffort: 'high' });
    expect(parity).toMatchObject({
      status: 'unavailable',
      mismatchAxes: ['quality_class', 'shadow_decision'],
      reasonCodes: expect.arrayContaining([
        'LEGACY_MODE_COMPATIBILITY_NON_AUTHORIZING',
        'MISMATCH_QUALITY_CLASS',
        'MISMATCH_SHADOW_DECISION',
      ]),
      legacyModeSelectionEffect: 'none',
    });
  });

  it('attributes explicit narrowing and budget outcomes without changing executable selection', () => {
    const narrowed = correlateRuntimeModeModelCostAssignment({
      request: {
        ...requestFor('single_task'),
        userNarrowing: {
          qualityClasses: ['economy'],
          reasoningEfforts: ['none'],
          serviceClasses: ['flex'],
          endpoints: ['chat_completions'],
        },
        budgetStatus: 'exceeded',
      },
      shadow: decisionEvidence('frontier', 'max'),
    });
    const unknownBudget = correlateRuntimeModeModelCostAssignment({
      request: { ...requestFor('single_task'), budgetStatus: 'unknown' },
      shadow: decisionEvidence('balanced', 'medium'),
    });

    expect(narrowed).toMatchObject({
      status: 'mismatch',
      mismatchAxes: ['budget', 'endpoint', 'quality_class', 'reasoning_effort', 'service_class'],
      currentExecutableSelectionEffect: 'none',
    });
    expect(unknownBudget).toMatchObject({
      status: 'unavailable',
      mismatchAxes: ['budget'],
      currentExecutableSelectionEffect: 'none',
    });
  });

  it('attributes persisted assignment and decision mismatches while preserving unknown cost as null', () => {
    const parity = correlateRuntimeModeModelCostAssignment({
      request: {
        ...requestFor('investigation'),
        persistedEvidence: {
          status: 'available',
          assignmentRef: 'assignment:other',
          decisionRef: 'decision:other',
          classification: 'unknown',
          totalPaidCostMicrousd: null,
        },
      },
      shadow: decisionEvidence('balanced', 'medium'),
    });

    expect(parity).toMatchObject({
      status: 'mismatch',
      mismatchAxes: ['assignment_ref', 'decision_ref'],
      currentExecutableSelectionEffect: 'none',
    });
  });
});

function requestFor(mode: HarnessExecutionMode): RuntimeModeModelCostParityRequest {
  const execution = RuntimeModePolicyCatalog.standard().derive({ mode }).execution;
  return {
    assignmentRef: 'assignment:1',
    legacyMode: {
      mode,
      modelTier: execution.modelTier,
      reasoningEffort: execution.reasoningEffort,
    },
    persistedEvidence: {
      status: 'available',
      assignmentRef: 'assignment:1',
      decisionRef: 'decision:1',
      classification: 'unknown',
      totalPaidCostMicrousd: null,
    },
    budgetStatus: 'within_budget',
  };
}

function decisionEvidence(
  qualityClass: ModelQualityClass,
  canonicalReasoningEffort: CanonicalReasoningEffort,
) {
  return {
    status: 'decision_created' as const,
    decision: {
      decisionRef: 'decision:1',
      qualityClass,
      canonicalReasoningEffort,
      serviceClass: 'standard' as const,
      endpoint: 'responses',
      authorityEffect: 'none' as const,
    },
  };
}
