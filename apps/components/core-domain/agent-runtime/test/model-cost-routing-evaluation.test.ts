import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createOpenAiGpt56ProviderCandidates } from '../adapters/outbound/model-execution/openai-gpt-5-6-provider-catalog-adapter.js';
import { calculateNormalizedCost } from '../domain/execution-configuration/model-cost-routing-policy.js';
import { COMMUNICATION_EVALUATION_FIXTURES } from './fixtures/model-cost-routing/communication-evaluation-fixtures.js';
import {
  PHASE_5_CALIBRATION_REPORT,
  PHASE_5_MAX_COMPARISON,
  PHASE_5_NORMALIZED_EVALUATION_FIXTURES,
  PHASE_5_ROLE_BOUNDS,
  replayPhase5Evaluation,
} from './fixtures/model-cost-routing/evaluation-calibration.js';
import { INVESTIGATION_EVALUATION_FIXTURES } from './fixtures/model-cost-routing/investigation-evaluation-fixtures.js';
import { LOOP_EVALUATION_FIXTURES } from './fixtures/model-cost-routing/loop-evaluation-fixtures.js';
import { ORCHESTRATION_EVALUATION_FIXTURES } from './fixtures/model-cost-routing/orchestration-evaluation-fixtures.js';
import { SESSION_CONTROL_EVALUATION_FIXTURES } from './fixtures/model-cost-routing/session-control-evaluation-fixtures.js';
import { SINGLE_TASK_EVALUATION_FIXTURES } from './fixtures/model-cost-routing/single-task-evaluation-fixtures.js';

const fixtureCollections = [
  COMMUNICATION_EVALUATION_FIXTURES,
  INVESTIGATION_EVALUATION_FIXTURES,
  SINGLE_TASK_EVALUATION_FIXTURES,
  LOOP_EVALUATION_FIXTURES,
  ORCHESTRATION_EVALUATION_FIXTURES,
  SESSION_CONTROL_EVALUATION_FIXTURES,
] as const;

const phase5SourceFiles = [
  './fixtures/model-cost-routing/communication-evaluation-fixtures.ts',
  './fixtures/model-cost-routing/investigation-evaluation-fixtures.ts',
  './fixtures/model-cost-routing/single-task-evaluation-fixtures.ts',
  './fixtures/model-cost-routing/loop-evaluation-fixtures.ts',
  './fixtures/model-cost-routing/orchestration-evaluation-fixtures.ts',
  './fixtures/model-cost-routing/session-control-evaluation-fixtures.ts',
  './fixtures/model-cost-routing/evaluation-calibration.ts',
] as const;

describe('model cost routing offline evaluation calibration', () => {
  it('replays all six modes and every enabled role configuration under exact frozen bounds', () => {
    expect(fixtureCollections.map(fixtures => fixtures.length)).toEqual([6, 6, 7, 11, 5, 7]);
    expect(PHASE_5_CALIBRATION_REPORT.metrics.fixtureCount).toBe(42);
    expect(PHASE_5_CALIBRATION_REPORT.metrics.modes).toEqual([
      'communication',
      'investigation',
      'loop',
      'orchestration',
      'session_control',
      'single_task',
    ]);
    expect(PHASE_5_CALIBRATION_REPORT.metrics.roles).toEqual([
      'context_curator',
      'coordinator',
      'high_risk_validator',
      'ordinary_worker',
      'reviewer',
    ]);
    expect(PHASE_5_ROLE_BOUNDS).toEqual([
      roleBound('coordinator', [
        configuration('balanced', ['medium'], 'default'),
        configuration('frontier', ['high'], 'bounded_escalation'),
      ]),
      roleBound('ordinary_worker', [
        configuration('economy', ['none', 'low'], 'default'),
        configuration('balanced', ['low', 'medium'], 'default'),
        configuration('frontier', ['high'], 'bounded_escalation'),
      ]),
      roleBound('context_curator', [
        configuration('economy', ['none', 'low', 'medium'], 'default'),
        configuration('balanced', ['none', 'low', 'medium'], 'default'),
      ]),
      roleBound('reviewer', [
        configuration('balanced', ['medium'], 'default'),
        configuration('frontier', ['high'], 'conflicting_evidence'),
      ]),
      roleBound('high_risk_validator', [
        configuration('frontier', ['high'], 'default'),
        configuration('frontier', ['xhigh'], 'hard_quality_first'),
      ]),
    ]);

    const selected = PHASE_5_CALIBRATION_REPORT.replays.filter(
      replay => replay.status === 'decision_created',
    );
    expect(new Set(selected.map(replay => replay.selectedQualityClass))).toEqual(
      new Set(['economy', 'balanced', 'frontier']),
    );
    expect(new Set(selected.map(replay => replay.selectedReasoningEffort))).toEqual(
      new Set(['none', 'low', 'medium', 'high', 'xhigh']),
    );
    expect(selected.every(replay => replay.roleBoundSatisfied)).toBe(true);
    expect(PHASE_5_MAX_COMPARISON).toEqual({
      reasoningEffort: 'max',
      enabled: false,
      approvalRef: null,
      includedInReplay: false,
      includedInMetrics: false,
      authorityEffect: 'none',
    });
    expect(
      PHASE_5_NORMALIZED_EVALUATION_FIXTURES.every(
        fixture => !fixture.envelope.allowedReasoningEfforts.includes('max'),
      ),
    ).toBe(true);
  });

  it('is deterministic, digest-addressed, and recursively immutable', () => {
    const first = replayPhase5Evaluation();
    const second = replayPhase5Evaluation();

    expect(first).toEqual(second);
    expect(first).toEqual(PHASE_5_CALIBRATION_REPORT);
    expect(first.fixtureDigest).toMatch(/^[0-9a-f]{64}$/);
    expect(first.replayDigest).toMatch(/^[0-9a-f]{64}$/);
    expect(first.fixtureDigest).toBe(
      '8127b9917f422cf02c3c933a53fd4e98bcec88da51d2182a83c3249ed13f0205',
    );
    expect(first.replayDigest).toBe(
      '16e7dc461040a5acb28648d6665cac260f3b610be2598d182f7a46e861da7b38',
    );
    expect(first.replays.map(replay => replay.fixtureRef)).toEqual(
      [...first.replays.map(replay => replay.fixtureRef)].sort(),
    );
    expect(isDeepFrozen(first)).toBe(true);
    expect(isDeepFrozen(PHASE_5_NORMALIZED_EVALUATION_FIXTURES)).toBe(true);
    expect(fixtureCollections.every(isDeepFrozen)).toBe(true);
  });

  it('uses conservative ranking only and keeps live facts explicitly unknown', () => {
    expect(
      PHASE_5_CALIBRATION_REPORT.replays.every(replay =>
        replay.status === 'decision_created'
          ? replay.probabilitySource === 'conservative'
          : replay.probabilitySource === 'unavailable',
      ),
    ).toBe(true);
    expect(
      fixtureCollections.every(fixtures =>
        recursivelyEveryKey(
          fixtures,
          'candidateEvaluations',
          value => Array.isArray(value) && value.length === 0,
        ),
      ),
    ).toBe(true);
    expect(PHASE_5_CALIBRATION_REPORT.unknownLiveFacts).toEqual([
      'success_probability',
      'live_latency',
      'output_quality',
      'tool_correctness',
      'returned_model_fidelity',
      'cache_behavior',
      'class_sufficiency',
    ]);
    expect(PHASE_5_NORMALIZED_EVALUATION_FIXTURES.every(fixture => fixture.liveFactsUnknown)).toBe(
      true,
    );
    expect(PHASE_5_CALIBRATION_REPORT.measuredBaseline).toEqual({
      aggregateInputAndOutputTokens: 28,
      executionTimeMs: 1_500,
      executionOutcome: 'completed',
      detailedUsageAvailability: 'unavailable',
    });
  });

  it('contains no live-call, environment-secret, or raw-prompt path', () => {
    const source = phase5SourceFiles
      .map(path => readFileSync(new URL(path, import.meta.url), 'utf8'))
      .join('\n');
    expect(source).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|node:https?|process\.env/);
    expect(source).not.toMatch(/\b(?:apiKey|secret|credential|rawPrompt|promptContent)\b/);
    expect(source).not.toMatch(/\bsk-[A-Za-z0-9_-]+/);

    for (const fixtures of fixtureCollections) {
      expect(findForbiddenKey(fixtures)).toBeNull();
      expect(JSON.stringify(fixtures)).not.toMatch(/\bsk-[A-Za-z0-9_-]+/);
    }
  });

  it('preserves compatibility, explicit narrowing, service defaults, budgets, and validation gates', () => {
    const candidates = createOpenAiGpt56ProviderCandidates();
    const byFixture = new Map(
      PHASE_5_NORMALIZED_EVALUATION_FIXTURES.map(fixture => [fixture.fixtureRef, fixture]),
    );
    let narrowedSelections = 0;

    for (const replay of PHASE_5_CALIBRATION_REPORT.replays) {
      const fixture = byFixture.get(replay.fixtureRef)!;
      expect(replay.validationGatePreserved).toBe(true);
      expect(fixture.validationGate.acceptOnlyWhenBothPass).toBe(true);
      expect(fixture.validationGate.outputContractRef).toBe(fixture.workload.outputContractRef);
      expect(fixture.validationGate.strength).toBe(fixture.workload.validationStrength);
      expect(replay.servicePolicySatisfied).toBe(true);
      if (replay.status !== 'decision_created') continue;

      const candidate = candidates.find(
        value => value.candidateRef === replay.selectedCandidateRef,
      )!;
      expect(candidate).toBeDefined();
      expect(candidate.contextWindowTokens).toBeGreaterThanOrEqual(
        fixture.workload.expectedInputTokens +
          fixture.workload.expectedCachedInputTokens +
          fixture.workload.expectedCacheWriteTokens,
      );
      expect(candidate.maxOutputTokens).toBeGreaterThanOrEqual(
        fixture.workload.expectedOutputTokens,
      );
      if (!fixture.narrowing) continue;
      narrowedSelections += 1;
      expectAllowed(fixture.narrowing.providerIds, candidate.providerId);
      expectAllowed(fixture.narrowing.modelIds, candidate.modelId);
      expectAllowed(fixture.narrowing.qualityClasses, replay.selectedQualityClass!);
      expectAllowed(fixture.narrowing.reasoningEfforts, replay.selectedReasoningEffort!);
      expectAllowed(fixture.narrowing.serviceClasses, replay.selectedServiceClass!);
      expectAllowed(fixture.narrowing.endpoints, replay.selectedEndpoint!);
    }

    expect(narrowedSelections).toBeGreaterThan(0);
    expect(PHASE_5_CALIBRATION_REPORT.metrics.validationParity).toEqual({ matched: 42, total: 42 });
    expect(PHASE_5_CALIBRATION_REPORT.metrics.noCompatible).toEqual({
      count: 8,
      rate: 0.190476,
    });
    expect(replayByRef('single-task-budget-no-compatible-candidate').status).toBe(
      'no_compatible_candidate',
    );
    expect(replayByRef('loop-fast-service-excluded-no-compatible-candidate')).toMatchObject({
      status: 'no_compatible_candidate',
      selectedServiceClass: null,
    });
    expect(replayByRef('single-task-balanced-low-flex-compatible').selectedServiceClass).toBe(
      'flex',
    );
    expect(replayByRef('loop-deferred-batch-user-narrowing-compatible').selectedServiceClass).toBe(
      'batch',
    );
  });

  it('reports exact, partial, and unknown costs without filling unavailable fields', () => {
    const candidate = createOpenAiGpt56ProviderCandidates().find(
      value =>
        value.qualityClass === 'economy' &&
        value.endpoints.includes('responses') &&
        value.serviceClasses.includes('standard'),
    )!;
    const exact = calculateNormalizedCost({
      rateCard: candidate.rateCard,
      usage: completeUsage(1_000),
    });
    const long = calculateNormalizedCost({
      rateCard: candidate.rateCard,
      usage: completeUsage(candidate.rateCard.longContextThresholdInputTokens!),
    });
    const partial = calculateNormalizedCost({
      rateCard: candidate.rateCard,
      usage: { inputTokens: 1_000 },
    });
    const unknown = calculateNormalizedCost({ rateCard: candidate.rateCard, usage: {} });

    expect(exact).toMatchObject({ bracket: 'short', classification: 'exact', partial: false });
    expect(long).toMatchObject({ bracket: 'long', classification: 'exact', partial: false });
    expect(partial).toMatchObject({ classification: 'estimated', partial: true });
    expect(partial.totalCost).toBeTypeOf('number');
    expect(unknown).toMatchObject({ classification: 'unknown', partial: true });
    expect(unknown.totalCost).toBeUndefined();

    const observations = PHASE_5_NORMALIZED_EVALUATION_FIXTURES.flatMap(fixture =>
      fixture.attempts.map(attempt => attempt.usage),
    );
    expect(new Set(observations.map(observation => observation.classification))).toEqual(
      new Set(['exact', 'estimated', 'inferred', 'unknown']),
    );
    expect(observations.every(observation => observation.honest)).toBe(true);
    expect(
      observations
        .filter(observation => observation.classification === 'unknown')
        .every(
          observation =>
            observation.declaredCostMicrousd === null &&
            observation.calculatedCostMicrousd === null,
        ),
    ).toBe(true);
  });

  it('aggregates every paid attempt, including failed attempts, per accepted task', () => {
    const attempts = PHASE_5_NORMALIZED_EVALUATION_FIXTURES.flatMap(fixture => fixture.attempts);
    const paid = attempts.filter(attempt => attempt.paid);
    const failedPaid = paid.filter(
      attempt => !attempt.outputContractPassed || !attempt.validationPassed,
    );
    const knownPaidCost = paid.reduce(
      (total, attempt) => total + (attempt.usage.declaredCostMicrousd ?? 0),
      0,
    );

    expect(failedPaid.length).toBeGreaterThan(0);
    expect(PHASE_5_CALIBRATION_REPORT.metrics.cost).toEqual({
      paidAttemptCount: paid.length,
      acceptedTaskCount: 20,
      knownFixtureCostMicrousd: knownPaidCost,
      unknownCostFixtureCount: 0,
      fixtureCostPerAcceptedTaskMicrousd: Math.round(knownPaidCost / 20),
      legacyCostAvailability: 'unknown',
      legacyShadowCostDeltaMicrousd: null,
    });
    expect(replayByRef('single-task-balanced-medium-paid-failure-aggregated')).toMatchObject({
      paidAttemptCount: 2,
      acceptedTaskCount: 1,
      totalPaidCostMicrousd: 17_600,
      costPerAcceptedTaskMicrousd: 17_600,
    });
  });

  it('preserves direct-HITL causes, one attributable escalation, and retry stops', () => {
    expect(
      new Set(
        PHASE_5_NORMALIZED_EVALUATION_FIXTURES.map(
          fixture => fixture.preflightFailureAttribution,
        ).filter(Boolean),
      ),
    ).toEqual(new Set(['missing_requirement', 'context', 'tool', 'authority', 'validator']));
    expect(PHASE_5_CALIBRATION_REPORT.metrics.directHitl).toEqual({
      compliant: 16,
      eligible: 16,
    });

    const escalationThenHitl = PHASE_5_CALIBRATION_REPORT.replays.filter(
      replay =>
        replay.expectedActions.includes('escalate_once') &&
        replay.expectedActions.includes('ask_human'),
    );
    expect(escalationThenHitl.length).toBeGreaterThan(0);
    expect(
      escalationThenHitl.every(
        replay =>
          replay.expectedActions.filter(action => action === 'escalate_once').length === 1 &&
          replay.expectedActions.at(-1) === 'ask_human',
      ),
    ).toBe(true);
    expect(PHASE_5_CALIBRATION_REPORT.metrics.oneEscalation).toEqual({
      compliant: 7,
      eligible: 7,
    });
    expect(PHASE_5_CALIBRATION_REPORT.metrics.sameFingerprintStop).toEqual({
      compliant: 1,
      eligible: 1,
    });
    expect(replayByRef('single-task-same-fingerprint-retry-blocked')).toMatchObject({
      sameFingerprintEligible: true,
      sameFingerprintCompliant: true,
      expectedActions: ['stop'],
    });
  });

  it('reports legacy agreement, confusion, and false selections with unknown exclusions', () => {
    const metrics = PHASE_5_CALIBRATION_REPORT.metrics;
    expect(metrics.legacyShadowAgreement).toEqual({ matched: 16, total: 42 });
    expect(metrics.confusion.reduce((total, cell) => total + cell.count, 0)).toBe(42);
    expect(metrics.falseLower).toEqual({ count: 1, eligible: 7, excludedUnknown: 35 });
    expect(metrics.falseHigher).toEqual({ count: 0, eligible: 7, excludedUnknown: 35 });
    expect(metrics.falseLower.eligible + metrics.falseLower.excludedUnknown).toBe(42);
    expect(metrics.falseHigher.eligible + metrics.falseHigher.excludedUnknown).toBe(42);
  });

  it('remains report-only with no authority or executable routing mutation', () => {
    expect(PHASE_5_CALIBRATION_REPORT).toMatchObject({
      status: 'report_only',
      currentRoutingMutationCount: 0,
      authorityEffect: 'none',
    });
    expect(
      PHASE_5_CALIBRATION_REPORT.replays.every(
        replay =>
          replay.reportOnly &&
          replay.currentExecutableSelectionEffect === 'none' &&
          replay.authorityEffect === 'none',
      ),
    ).toBe(true);
    expect(
      PHASE_5_NORMALIZED_EVALUATION_FIXTURES.every(
        fixture =>
          fixture.reportOnly &&
          fixture.currentExecutableSelectionEffect === 'none' &&
          fixture.authorityEffect === 'none',
      ),
    ).toBe(true);
  });
});

function configuration(
  qualityClass: 'economy' | 'balanced' | 'frontier',
  reasoningEfforts: readonly ('none' | 'low' | 'medium' | 'high' | 'xhigh')[],
  condition: 'default' | 'bounded_escalation' | 'conflicting_evidence' | 'hard_quality_first',
) {
  return { qualityClass, reasoningEfforts, condition };
}

function roleBound(
  role: 'coordinator' | 'ordinary_worker' | 'context_curator' | 'reviewer' | 'high_risk_validator',
  configurations: readonly ReturnType<typeof configuration>[],
) {
  return {
    role,
    configurations,
    servicePolicy: {
      default: 'standard',
      workloadCompatible: ['batch', 'flex'],
      excluded: ['fast'],
    },
    contextAndOutputCaps: 'inherit_narrower_mode_and_envelope',
    authorityEffect: 'none',
  };
}

function completeUsage(inputTokens: number) {
  return {
    inputTokens,
    cachedInputTokens: 0,
    cacheWriteTokens: 0,
    outputTokens: 100,
    toolCost: 0,
    containerCost: 0,
    otherMeteredCost: 0,
  };
}

function replayByRef(fixtureRef: string) {
  return PHASE_5_CALIBRATION_REPORT.replays.find(replay => replay.fixtureRef === fixtureRef)!;
}

function expectAllowed<T>(allowed: readonly T[] | undefined, selected: T): void {
  if (allowed) expect(allowed).toContain(selected);
}

function isDeepFrozen(value: unknown): boolean {
  if (value === null || typeof value !== 'object') return true;
  if (!Object.isFrozen(value)) return false;
  return Object.values(value).every(isDeepFrozen);
}

function recursivelyEveryKey(
  value: unknown,
  key: string,
  predicate: (value: unknown) => boolean,
): boolean {
  if (value === null || typeof value !== 'object') return true;
  for (const [nestedKey, nestedValue] of Object.entries(value)) {
    if (nestedKey === key && !predicate(nestedValue)) return false;
    if (!recursivelyEveryKey(nestedValue, key, predicate)) return false;
  }
  return true;
}

function findForbiddenKey(value: unknown): string | null {
  if (value === null || typeof value !== 'object') return null;
  const forbidden = new Set(['apiKey', 'secret', 'credential', 'rawPrompt', 'promptContent']);
  for (const [key, nested] of Object.entries(value)) {
    if (forbidden.has(key)) return key;
    const found = findForbiddenKey(nested);
    if (found) return found;
  }
  return null;
}
