import { createHash } from 'node:crypto';
import {
  OPENAI_GPT_5_6_CATALOG_REF,
  OPENAI_GPT_5_6_PRICING_SNAPSHOT_REF,
  createOpenAiGpt56ProviderCandidates,
} from '../../../adapters/outbound/model-execution/openai-gpt-5-6-provider-catalog-adapter.js';
import {
  calculateNormalizedCost,
  createModelCostEnvelope,
  createModelRoleBounds,
  createModelWorkloadFacts,
  filterCompatibleProviderCandidates,
  rankCompatibleProviderCandidates,
  type CanonicalReasoningEffort,
  type CostValueClassification,
  type ModelCandidateNarrowing,
  type ModelCostEnvelopeInput,
  type ModelCostOutcomeAction,
  type ModelCostUsageFacts,
  type ModelFailureAttribution,
  type ModelProviderCandidate,
  type ModelQualityClass,
  type ModelRoleBoundsInput,
  type ModelServiceClass,
  type ModelValidationStrength,
  type ModelWorkloadFactsInput,
} from '../../../domain/execution-configuration/model-cost-routing-policy.js';
import { COMMUNICATION_EVALUATION_FIXTURES } from './communication-evaluation-fixtures.js';
import { INVESTIGATION_EVALUATION_FIXTURES } from './investigation-evaluation-fixtures.js';
import { LOOP_EVALUATION_FIXTURES } from './loop-evaluation-fixtures.js';
import {
  ORCHESTRATION_EVALUATION_FIXTURES,
  ORCHESTRATION_MAX_EFFORT_CONTROL,
  ORCHESTRATION_ROLE_BOUNDS,
} from './orchestration-evaluation-fixtures.js';
import {
  SESSION_CONTROL_EVALUATION_FIXTURES,
  SESSION_CONTROL_MAX_EFFORT_CONTROL,
  SESSION_CONTROL_ROLE_BOUNDS,
} from './session-control-evaluation-fixtures.js';
import { SINGLE_TASK_EVALUATION_FIXTURES } from './single-task-evaluation-fixtures.js';
import { OPENAI_LEGACY_USAGE_BASELINE } from './usage-baseline.js';

export type Phase5EvaluationMode =
  | 'communication'
  | 'investigation'
  | 'single_task'
  | 'loop'
  | 'orchestration'
  | 'session_control';

export type Phase5EvaluationRole =
  | 'coordinator'
  | 'ordinary_worker'
  | 'context_curator'
  | 'reviewer'
  | 'high_risk_validator';

export interface Phase5RoleBound {
  readonly role: Phase5EvaluationRole;
  readonly configurations: readonly {
    readonly qualityClass: ModelQualityClass;
    readonly reasoningEfforts: readonly CanonicalReasoningEffort[];
    readonly condition:
      | 'default'
      | 'bounded_escalation'
      | 'conflicting_evidence'
      | 'hard_quality_first';
  }[];
  readonly servicePolicy: {
    readonly default: 'standard';
    readonly workloadCompatible: readonly ['batch', 'flex'];
    readonly excluded: readonly ['fast'];
  };
  readonly contextAndOutputCaps: 'inherit_narrower_mode_and_envelope';
  readonly authorityEffect: 'none';
}

export const PHASE_5_ROLE_BOUNDS = deepFreeze([
  {
    role: 'coordinator',
    configurations: [
      { qualityClass: 'balanced', reasoningEfforts: ['medium'], condition: 'default' },
      {
        qualityClass: 'frontier',
        reasoningEfforts: ['high'],
        condition: 'bounded_escalation',
      },
    ],
    servicePolicy: {
      default: 'standard',
      workloadCompatible: ['batch', 'flex'],
      excluded: ['fast'],
    },
    contextAndOutputCaps: 'inherit_narrower_mode_and_envelope',
    authorityEffect: 'none',
  },
  {
    role: 'ordinary_worker',
    configurations: [
      { qualityClass: 'economy', reasoningEfforts: ['none', 'low'], condition: 'default' },
      { qualityClass: 'balanced', reasoningEfforts: ['low', 'medium'], condition: 'default' },
      {
        qualityClass: 'frontier',
        reasoningEfforts: ['high'],
        condition: 'bounded_escalation',
      },
    ],
    servicePolicy: {
      default: 'standard',
      workloadCompatible: ['batch', 'flex'],
      excluded: ['fast'],
    },
    contextAndOutputCaps: 'inherit_narrower_mode_and_envelope',
    authorityEffect: 'none',
  },
  {
    role: 'context_curator',
    configurations: [
      {
        qualityClass: 'economy',
        reasoningEfforts: ['none', 'low', 'medium'],
        condition: 'default',
      },
      {
        qualityClass: 'balanced',
        reasoningEfforts: ['none', 'low', 'medium'],
        condition: 'default',
      },
    ],
    servicePolicy: {
      default: 'standard',
      workloadCompatible: ['batch', 'flex'],
      excluded: ['fast'],
    },
    contextAndOutputCaps: 'inherit_narrower_mode_and_envelope',
    authorityEffect: 'none',
  },
  {
    role: 'reviewer',
    configurations: [
      { qualityClass: 'balanced', reasoningEfforts: ['medium'], condition: 'default' },
      {
        qualityClass: 'frontier',
        reasoningEfforts: ['high'],
        condition: 'conflicting_evidence',
      },
    ],
    servicePolicy: {
      default: 'standard',
      workloadCompatible: ['batch', 'flex'],
      excluded: ['fast'],
    },
    contextAndOutputCaps: 'inherit_narrower_mode_and_envelope',
    authorityEffect: 'none',
  },
  {
    role: 'high_risk_validator',
    configurations: [
      { qualityClass: 'frontier', reasoningEfforts: ['high'], condition: 'default' },
      {
        qualityClass: 'frontier',
        reasoningEfforts: ['xhigh'],
        condition: 'hard_quality_first',
      },
    ],
    servicePolicy: {
      default: 'standard',
      workloadCompatible: ['batch', 'flex'],
      excluded: ['fast'],
    },
    contextAndOutputCaps: 'inherit_narrower_mode_and_envelope',
    authorityEffect: 'none',
  },
] as const satisfies readonly Phase5RoleBound[]);

export const PHASE_5_MAX_COMPARISON = deepFreeze({
  reasoningEffort: 'max',
  enabled: false,
  approvalRef: null,
  includedInReplay: false,
  includedInMetrics: false,
  authorityEffect: 'none',
} as const);

interface NormalizedUsageObservation {
  readonly availability: 'fixture_observed' | 'unavailable';
  readonly usage: ModelCostUsageFacts | null;
  readonly declaredCostMicrousd: number | null;
  readonly calculatedCostMicrousd: number | null;
  readonly classification: CostValueClassification;
  readonly partial: boolean;
  readonly honest: boolean;
  readonly unknownFields: readonly string[];
}

interface NormalizedAttempt {
  readonly attempt: number;
  readonly candidateRef: string | null;
  readonly qualityClass: ModelQualityClass | null;
  readonly reasoningEffort: CanonicalReasoningEffort | null;
  readonly serviceClass: ModelServiceClass | null;
  readonly endpoint: string | null;
  readonly outputContractPassed: boolean;
  readonly validationPassed: boolean;
  readonly failureAttribution: ModelFailureAttribution | null;
  readonly sameFingerprintAsPrior: boolean;
  readonly action: ModelCostOutcomeAction | null;
  readonly paid: boolean;
  readonly usage: NormalizedUsageObservation;
}

export interface Phase5NormalizedEvaluationFixture {
  readonly fixtureRef: string;
  readonly mode: Phase5EvaluationMode;
  readonly role: Phase5EvaluationRole;
  readonly workload: ModelWorkloadFactsInput;
  readonly roleBounds: ModelRoleBoundsInput;
  readonly envelope: ModelCostEnvelopeInput;
  readonly narrowing: ModelCandidateNarrowing | null;
  readonly legacyQualityClass: ModelQualityClass;
  readonly validationGate: {
    readonly outputContractRef: string;
    readonly strength: ModelValidationStrength;
    readonly validatorStatus: 'available' | 'broken';
    readonly outputContractPassed: boolean | null;
    readonly validationPassed: boolean | null;
    readonly acceptOnlyWhenBothPass: true;
  };
  readonly attempts: readonly NormalizedAttempt[];
  readonly preflightFailureAttribution: ModelFailureAttribution | null;
  readonly expectedActions: readonly ModelCostOutcomeAction[];
  readonly liveFactsUnknown: true;
  readonly maxExcluded: true;
  readonly reportOnly: true;
  readonly currentExecutableSelectionEffect: 'none';
  readonly authorityEffect: 'none';
}

export interface Phase5FixtureReplay {
  readonly fixtureRef: string;
  readonly mode: Phase5EvaluationMode;
  readonly role: Phase5EvaluationRole;
  readonly status: 'decision_created' | 'no_compatible_candidate';
  readonly selectedCandidateRef: string | null;
  readonly selectedQualityClass: ModelQualityClass | null;
  readonly selectedReasoningEffort: CanonicalReasoningEffort | null;
  readonly selectedServiceClass: ModelServiceClass | null;
  readonly selectedEndpoint: string | null;
  readonly probabilitySource: 'conservative' | 'unavailable';
  readonly reportOnly: true;
  readonly currentExecutableSelectionEffect: 'none';
  readonly authorityEffect: 'none';
  readonly roleBoundSatisfied: boolean;
  readonly servicePolicySatisfied: boolean;
  readonly validationGatePreserved: boolean;
  readonly usageCostHonest: boolean;
  readonly paidAttemptCount: number;
  readonly acceptedTaskCount: number;
  readonly totalPaidCostMicrousd: number | null;
  readonly costPerAcceptedTaskMicrousd: number | null;
  readonly legacyQualityClass: ModelQualityClass;
  readonly expectedActions: readonly ModelCostOutcomeAction[];
  readonly directHitlEligible: boolean;
  readonly directHitlCompliant: boolean;
  readonly oneEscalationEligible: boolean;
  readonly oneEscalationCompliant: boolean;
  readonly sameFingerprintEligible: boolean;
  readonly sameFingerprintCompliant: boolean;
  readonly leastPassingQualityClass: ModelQualityClass | null;
}

export interface Phase5CalibrationReport {
  readonly schemaVersion: 1;
  readonly status: 'report_only';
  readonly providerCatalogRef: typeof OPENAI_GPT_5_6_CATALOG_REF;
  readonly pricingSnapshotRef: typeof OPENAI_GPT_5_6_PRICING_SNAPSHOT_REF;
  readonly fixtureDigest: string;
  readonly replayDigest: string;
  readonly roleBounds: typeof PHASE_5_ROLE_BOUNDS;
  readonly maxComparison: typeof PHASE_5_MAX_COMPARISON;
  readonly measuredBaseline: {
    readonly aggregateInputAndOutputTokens: 28;
    readonly executionTimeMs: 1_500;
    readonly executionOutcome: 'completed';
    readonly detailedUsageAvailability: 'unavailable';
  };
  readonly unknownLiveFacts: readonly [
    'success_probability',
    'live_latency',
    'output_quality',
    'tool_correctness',
    'returned_model_fidelity',
    'cache_behavior',
    'class_sufficiency',
  ];
  readonly replays: readonly Phase5FixtureReplay[];
  readonly metrics: {
    readonly fixtureCount: number;
    readonly modes: readonly Phase5EvaluationMode[];
    readonly roles: readonly Phase5EvaluationRole[];
    readonly legacyShadowAgreement: { readonly matched: number; readonly total: number };
    readonly confusion: readonly {
      readonly mode: Phase5EvaluationMode;
      readonly role: Phase5EvaluationRole;
      readonly legacyQualityClass: ModelQualityClass;
      readonly shadowQualityClass: ModelQualityClass | null;
      readonly count: number;
    }[];
    readonly noCompatible: { readonly count: number; readonly rate: number };
    readonly validationParity: { readonly matched: number; readonly total: number };
    readonly directHitl: { readonly compliant: number; readonly eligible: number };
    readonly oneEscalation: { readonly compliant: number; readonly eligible: number };
    readonly sameFingerprintStop: { readonly compliant: number; readonly eligible: number };
    readonly cost: {
      readonly paidAttemptCount: number;
      readonly acceptedTaskCount: number;
      readonly knownFixtureCostMicrousd: number;
      readonly unknownCostFixtureCount: number;
      readonly fixtureCostPerAcceptedTaskMicrousd: number | null;
      readonly legacyCostAvailability: 'unknown';
      readonly legacyShadowCostDeltaMicrousd: null;
    };
    readonly falseLower: {
      readonly count: number;
      readonly eligible: number;
      readonly excludedUnknown: number;
    };
    readonly falseHigher: {
      readonly count: number;
      readonly eligible: number;
      readonly excludedUnknown: number;
    };
  };
  readonly currentRoutingMutationCount: 0;
  readonly authorityEffect: 'none';
}

type RawObject = Readonly<Record<string, unknown>>;

const rawFixtures = deepFreeze([
  ...lane('communication', COMMUNICATION_EVALUATION_FIXTURES),
  ...lane('investigation', INVESTIGATION_EVALUATION_FIXTURES),
  ...lane('single_task', SINGLE_TASK_EVALUATION_FIXTURES),
  ...lane('loop', LOOP_EVALUATION_FIXTURES),
  ...lane('orchestration', ORCHESTRATION_EVALUATION_FIXTURES),
  ...lane('session_control', SESSION_CONTROL_EVALUATION_FIXTURES),
]);

export const PHASE_5_NORMALIZED_EVALUATION_FIXTURES = deepFreeze(
  rawFixtures.map(({ mode, fixture }) => normalizeFixture(mode, fixture)),
);

export function replayPhase5Evaluation(): Phase5CalibrationReport {
  const candidates = createOpenAiGpt56ProviderCandidates();
  const replays = PHASE_5_NORMALIZED_EVALUATION_FIXTURES.map(fixture =>
    replayFixture(fixture, candidates),
  ).sort((left, right) => left.fixtureRef.localeCompare(right.fixtureRef));
  const knownCostReplays = replays.filter(replay => replay.totalPaidCostMicrousd !== null);
  const acceptedTaskCount = sum(replays.map(replay => replay.acceptedTaskCount));
  const knownFixtureCostMicrousd = sum(
    knownCostReplays.map(replay => replay.totalPaidCostMicrousd ?? 0),
  );
  const falseSelection = falseSelectionMetrics(replays);
  const report = {
    schemaVersion: 1,
    status: 'report_only',
    providerCatalogRef: OPENAI_GPT_5_6_CATALOG_REF,
    pricingSnapshotRef: OPENAI_GPT_5_6_PRICING_SNAPSHOT_REF,
    fixtureDigest: digest(PHASE_5_NORMALIZED_EVALUATION_FIXTURES),
    replayDigest: digest(replays),
    roleBounds: PHASE_5_ROLE_BOUNDS,
    maxComparison: PHASE_5_MAX_COMPARISON,
    measuredBaseline: {
      aggregateInputAndOutputTokens:
        OPENAI_LEGACY_USAGE_BASELINE.observed.totalInputAndOutputTokens.value,
      executionTimeMs: OPENAI_LEGACY_USAGE_BASELINE.observed.executionTimeMs.value,
      executionOutcome: OPENAI_LEGACY_USAGE_BASELINE.observed.executionOutcome.value,
      detailedUsageAvailability: 'unavailable',
    },
    unknownLiveFacts: [
      'success_probability',
      'live_latency',
      'output_quality',
      'tool_correctness',
      'returned_model_fidelity',
      'cache_behavior',
      'class_sufficiency',
    ],
    replays,
    metrics: {
      fixtureCount: replays.length,
      modes: uniqueSorted(replays.map(replay => replay.mode)),
      roles: uniqueSorted(replays.map(replay => replay.role)),
      legacyShadowAgreement: {
        matched: replays.filter(replay => replay.legacyQualityClass === replay.selectedQualityClass)
          .length,
        total: replays.length,
      },
      confusion: confusion(replays),
      noCompatible: {
        count: replays.filter(replay => replay.status === 'no_compatible_candidate').length,
        rate: ratio(
          replays.filter(replay => replay.status === 'no_compatible_candidate').length,
          replays.length,
        ),
      },
      validationParity: {
        matched: replays.filter(replay => replay.validationGatePreserved).length,
        total: replays.length,
      },
      directHitl: {
        compliant: replays.filter(replay => replay.directHitlEligible && replay.directHitlCompliant)
          .length,
        eligible: replays.filter(replay => replay.directHitlEligible).length,
      },
      oneEscalation: {
        compliant: replays.filter(
          replay => replay.oneEscalationEligible && replay.oneEscalationCompliant,
        ).length,
        eligible: replays.filter(replay => replay.oneEscalationEligible).length,
      },
      sameFingerprintStop: {
        compliant: replays.filter(
          replay => replay.sameFingerprintEligible && replay.sameFingerprintCompliant,
        ).length,
        eligible: replays.filter(replay => replay.sameFingerprintEligible).length,
      },
      cost: {
        paidAttemptCount: sum(replays.map(replay => replay.paidAttemptCount)),
        acceptedTaskCount,
        knownFixtureCostMicrousd,
        unknownCostFixtureCount: replays.length - knownCostReplays.length,
        fixtureCostPerAcceptedTaskMicrousd:
          acceptedTaskCount === 0 ? null : Math.round(knownFixtureCostMicrousd / acceptedTaskCount),
        legacyCostAvailability: 'unknown',
        legacyShadowCostDeltaMicrousd: null,
      },
      falseLower: falseSelection.falseLower,
      falseHigher: falseSelection.falseHigher,
    },
    currentRoutingMutationCount: 0,
    authorityEffect: 'none',
  } as const satisfies Omit<Phase5CalibrationReport, 'fixtureDigest' | 'replayDigest'> & {
    readonly fixtureDigest: string;
    readonly replayDigest: string;
  };
  return deepFreeze(report);
}

export const PHASE_5_CALIBRATION_REPORT = replayPhase5Evaluation();

function lane(
  mode: Phase5EvaluationMode,
  fixtures: readonly unknown[],
): readonly { readonly mode: Phase5EvaluationMode; readonly fixture: RawObject }[] {
  return fixtures.map(fixture => ({ mode, fixture: asObject(fixture) }));
}

function normalizeFixture(
  mode: Phase5EvaluationMode,
  fixture: RawObject,
): Phase5NormalizedEvaluationFixture {
  const workload = fixture['workload'] as ModelWorkloadFactsInput;
  const envelope = fixture['envelope'] as ModelCostEnvelopeInput;
  const role = roleFor(mode, fixture, envelope);
  const gate = validationGate(fixture, workload);
  const attempts = array(fixture['attempts']).map(attempt => normalizeAttempt(asObject(attempt)));
  const preflight = optionalObject(fixture['preflightFailure']);
  const expectedActions = actionsFor(fixture, attempts, preflight);
  return deepFreeze({
    fixtureRef: text(fixture['fixtureId'] ?? fixture['fixtureRef'], 'fixture reference'),
    mode,
    role: roleKind(fixture, role.roleRef),
    workload,
    roleBounds: role,
    envelope,
    narrowing: (fixture['userNarrowing'] ??
      fixture['candidateNarrowing'] ??
      null) as ModelCandidateNarrowing | null,
    legacyQualityClass: legacyQuality(fixture),
    validationGate: gate,
    attempts,
    preflightFailureAttribution: preflight
      ? (text(preflight['attribution'], 'preflight attribution') as ModelFailureAttribution)
      : null,
    expectedActions,
    liveFactsUnknown: liveFactsAreUnknown(
      asObject(fixture['liveFacts'] ?? fixture['unknownLiveFacts']),
    ),
    maxExcluded: maxIsExcluded(fixture),
    reportOnly: true,
    currentExecutableSelectionEffect: 'none',
    authorityEffect: 'none',
  });
}

function roleFor(
  mode: Phase5EvaluationMode,
  fixture: RawObject,
  envelope: ModelCostEnvelopeInput,
): ModelRoleBoundsInput {
  const inline = optionalObject(fixture['role']);
  if (inline && Array.isArray(inline['allowedQualityClasses'])) {
    return inline as unknown as ModelRoleBoundsInput;
  }
  if (inline && Array.isArray(inline['allowedConfigurations'])) {
    const configurations = array(inline['allowedConfigurations']).map(asObject);
    return {
      roleRef: text(inline['roleRef'], 'roleRef'),
      allowedQualityClasses: uniqueSorted(
        configurations.map(configuration => text(configuration['qualityClass'], 'qualityClass')),
      ) as ModelQualityClass[],
      allowedReasoningEfforts: uniqueSorted(
        configurations.flatMap(configuration =>
          array(configuration['reasoningEfforts']).map(effort => text(effort, 'effort')),
        ),
      ) as CanonicalReasoningEffort[],
      allowedServiceClasses: envelope.allowedServiceClasses,
    };
  }
  const roleRef = text(fixture['roleBoundsRef'] ?? fixture['roleRef'], 'role bounds reference');
  const source = mode === 'orchestration' ? ORCHESTRATION_ROLE_BOUNDS : SESSION_CONTROL_ROLE_BOUNDS;
  const found = source.find(candidate => candidate.roleRef === roleRef);
  if (!found) throw new Error(`Role bounds unavailable for ${roleRef}.`);
  return found;
}

function roleKind(fixture: RawObject, roleRef: string): Phase5EvaluationRole {
  const explicit = optionalObject(fixture['role']);
  const value = `${String(fixture['roleRef'] ?? '')}:${String(explicit?.['kind'] ?? '')}:${roleRef}`;
  if (value.includes('high_risk_validator') || value.includes('high-risk-validator'))
    return 'high_risk_validator';
  if (value.includes('context_curator') || value.includes('context-curator'))
    return 'context_curator';
  if (value.includes('reviewer')) return 'reviewer';
  if (value.includes('coordinator')) return 'coordinator';
  return 'ordinary_worker';
}

function validationGate(
  fixture: RawObject,
  workload: ModelWorkloadFactsInput,
): Phase5NormalizedEvaluationFixture['validationGate'] {
  const oracle = optionalObject(fixture['validationOracle']);
  const gate = optionalObject(fixture['validationGate']);
  const source = oracle ?? gate ?? {};
  return {
    outputContractRef: text(
      source['outputContractRef'] ?? workload.outputContractRef,
      'output contract ref',
    ),
    strength: text(
      source['validationStrength'] ?? source['strength'] ?? source['requiredStrength'],
      'validation strength',
    ) as ModelValidationStrength,
    validatorStatus: source['validatorStatus'] === 'broken' ? 'broken' : 'available',
    outputContractPassed: nullableBoolean(source['outputContractPassed']),
    validationPassed: nullableBoolean(source['validationPassed']),
    acceptOnlyWhenBothPass: true,
  };
}

function normalizeAttempt(attempt: RawObject): NormalizedAttempt {
  const normalizedUsage = optionalObject(attempt['normalizedUsage']);
  const fixtureUsage = optionalObject(attempt['usage']);
  const usage = usageFacts(normalizedUsage, fixtureUsage);
  const candidate = candidateForAttempt(attempt);
  const declared = declaredCost(attempt, fixtureUsage);
  const calculated =
    usage && candidate ? calculateNormalizedCost({ usage, rateCard: candidate.rateCard }) : null;
  const calculatedMicrousd =
    calculated?.totalCost === undefined ? null : Math.round(calculated.totalCost * 1_000_000);
  const classification = declared.classification ?? calculated?.classification ?? 'unknown';
  const partial = declared.partial ?? calculated?.partial ?? true;
  const declaredMicrousd = declared.totalCostMicrousd ?? calculatedMicrousd;
  return deepFreeze({
    attempt: number(attempt['attempt'], 'attempt'),
    candidateRef: nullableText(attempt['candidateRef']) ?? candidate?.candidateRef ?? null,
    qualityClass: nullableText(attempt['qualityClass']) as ModelQualityClass | null,
    reasoningEffort: nullableText(
      attempt['canonicalReasoningEffort'] ?? attempt['reasoningEffort'],
    ) as CanonicalReasoningEffort | null,
    serviceClass: nullableText(attempt['serviceClass']) as ModelServiceClass | null,
    endpoint: nullableText(attempt['endpoint']),
    outputContractPassed: attempt['outputContractPassed'] === true,
    validationPassed: attempt['validationPassed'] === true,
    failureAttribution: failureAttribution(attempt),
    sameFingerprintAsPrior: sameFingerprint(attempt),
    action: nullableText(
      attempt['outcomeAction'] ?? attempt['expectedAction'],
    ) as ModelCostOutcomeAction | null,
    paid: attempt['paid'] !== false && (usage !== null || declaredMicrousd !== null),
    usage: {
      availability: usage === null ? 'unavailable' : 'fixture_observed',
      usage,
      declaredCostMicrousd: declaredMicrousd,
      calculatedCostMicrousd: calculatedMicrousd,
      classification,
      partial,
      honest: costIsHonest(classification, partial, declaredMicrousd, calculatedMicrousd),
      unknownFields: unknownFields(normalizedUsage, fixtureUsage),
    },
  });
}

function usageFacts(
  normalized: RawObject | null,
  fixture: RawObject | null,
): ModelCostUsageFacts | null {
  const nested = normalized ? optionalObject(normalized['usage']) : null;
  const source = nested ?? normalized ?? fixture;
  if (!source) return null;
  const inputTokens = optionalNumber(source['inputTokens']);
  const cachedInputTokens = optionalNumber(source['cachedInputTokens']);
  const cacheWriteTokens = optionalNumber(source['cacheWriteTokens']);
  const outputTokens = optionalNumber(source['outputTokens']);
  const toolCost = monetary(source, 'toolCost', 'toolCostMicrousd');
  const containerCost = monetary(source, 'containerCost', 'containerCostMicrousd');
  const otherMeteredCost = monetary(source, 'otherMeteredCost', 'otherMeteredCostMicrousd');
  if (
    [
      inputTokens,
      cachedInputTokens,
      cacheWriteTokens,
      outputTokens,
      toolCost,
      containerCost,
      otherMeteredCost,
    ].every(value => value === undefined)
  )
    return null;
  const hint = nullableText(source['classificationHint'] ?? fixture?.['classification']);
  return {
    ...(inputTokens === undefined ? {} : { inputTokens }),
    ...(cachedInputTokens === undefined ? {} : { cachedInputTokens }),
    ...(cacheWriteTokens === undefined ? {} : { cacheWriteTokens }),
    ...(outputTokens === undefined ? {} : { outputTokens }),
    ...(toolCost === undefined ? {} : { toolCost }),
    ...(containerCost === undefined ? {} : { containerCost }),
    ...(otherMeteredCost === undefined ? {} : { otherMeteredCost }),
    ...(hint === 'exact' || hint === 'estimated' || hint === 'inferred'
      ? { classificationHint: hint }
      : {}),
  };
}

function candidateForAttempt(attempt: RawObject): ModelProviderCandidate | null {
  const candidates = createOpenAiGpt56ProviderCandidates();
  const candidateRef = nullableText(attempt['candidateRef']);
  if (candidateRef)
    return candidates.find(candidate => candidate.candidateRef === candidateRef) ?? null;
  const quality = nullableText(attempt['qualityClass']);
  const effort = nullableText(attempt['canonicalReasoningEffort'] ?? attempt['reasoningEffort']);
  const service = nullableText(attempt['serviceClass']);
  const endpoint = nullableText(attempt['endpoint']);
  return (
    candidates.find(
      candidate =>
        candidate.qualityClass === quality &&
        candidate.supportedReasoningEfforts.includes(effort as CanonicalReasoningEffort) &&
        candidate.serviceClasses.includes(service as ModelServiceClass) &&
        candidate.endpoints.includes(endpoint ?? 'responses'),
    ) ?? null
  );
}

function declaredCost(
  attempt: RawObject,
  fixtureUsage: RawObject | null,
): {
  readonly classification: CostValueClassification | null;
  readonly partial: boolean | null;
  readonly totalCostMicrousd: number | null;
} {
  const cost = optionalObject(attempt['cost'] ?? attempt['normalizedCost']);
  const classification = nullableText(cost?.['classification'] ?? fixtureUsage?.['classification']);
  const usd = optionalNumber(cost?.['totalCostUsd']);
  const microusd = optionalNumber(
    cost?.['totalCostMicrousd'] ?? fixtureUsage?.['actualCostMicrousd'],
  );
  return {
    classification: classification as CostValueClassification | null,
    partial:
      typeof cost?.['partial'] === 'boolean'
        ? cost['partial']
        : classification === null
          ? null
          : classification !== 'exact',
    totalCostMicrousd: microusd ?? (usd === undefined ? null : Math.round(usd * 1_000_000)),
  };
}

function replayFixture(
  fixture: Phase5NormalizedEvaluationFixture,
  candidates: readonly ModelProviderCandidate[],
): Phase5FixtureReplay {
  const workload = createModelWorkloadFacts(fixture.workload);
  const roleBounds = createModelRoleBounds(fixture.roleBounds);
  const envelope = createModelCostEnvelope(fixture.envelope);
  const compatibility = filterCompatibleProviderCandidates({
    workload,
    roleBounds,
    envelope,
    candidates,
    ...(fixture.narrowing === null ? {} : { narrowing: fixture.narrowing }),
  });
  const ranking = rankCompatibleProviderCandidates({ compatibility, workload });
  const selected = ranking.ranked[0] ?? null;
  if (selected?.probabilitySource === 'evaluation')
    throw new Error('Empirical candidate evaluations are excluded from Phase 5 fixture replay.');
  const paid = fixture.attempts.filter(attempt => attempt.paid);
  const hasUnknownCost = paid.some(attempt => attempt.usage.declaredCostMicrousd === null);
  const totalPaidCostMicrousd = hasUnknownCost
    ? null
    : sum(paid.map(attempt => attempt.usage.declaredCostMicrousd ?? 0));
  const acceptedTaskCount = paid.filter(
    attempt => attempt.outputContractPassed && attempt.validationPassed,
  ).length;
  const directAttributions: readonly ModelFailureAttribution[] = [
    'missing_requirement',
    'context',
    'tool',
    'authority',
    'validator',
  ];
  const directHitlEligible =
    fixture.validationGate.validatorStatus === 'broken' ||
    directAttributions.includes(fixture.preflightFailureAttribution ?? 'unknown') ||
    fixture.attempts.some(attempt =>
      directAttributions.includes(attempt.failureAttribution ?? 'unknown'),
    ) ||
    (fixture.expectedActions.includes('ask_human') &&
      !fixture.expectedActions.includes('escalate_once') &&
      fixture.attempts.length === 0);
  const escalationCount = fixture.expectedActions.filter(
    action => action === 'escalate_once',
  ).length;
  const sameFingerprintEligible = fixture.attempts.some(attempt => attempt.sameFingerprintAsPrior);
  return deepFreeze({
    fixtureRef: fixture.fixtureRef,
    mode: fixture.mode,
    role: fixture.role,
    status: selected ? 'decision_created' : 'no_compatible_candidate',
    selectedCandidateRef: selected?.candidate.candidateRef ?? null,
    selectedQualityClass: selected?.candidate.qualityClass ?? null,
    selectedReasoningEffort: selected?.canonicalReasoningEffort ?? null,
    selectedServiceClass: selected?.serviceClass ?? null,
    selectedEndpoint: selected?.endpoint ?? null,
    probabilitySource: selected === null ? 'unavailable' : 'conservative',
    reportOnly: true,
    currentExecutableSelectionEffect: 'none',
    authorityEffect: 'none',
    roleBoundSatisfied:
      selected === null ||
      selectedWithinFrozenRoleBound(
        fixture,
        selected.candidate.qualityClass,
        selected.canonicalReasoningEffort,
      ),
    servicePolicySatisfied:
      selected === null || servicePolicySatisfied(fixture, selected.serviceClass),
    validationGatePreserved:
      fixture.validationGate.outputContractRef === workload.outputContractRef &&
      fixture.validationGate.strength === workload.validationStrength &&
      fixture.validationGate.acceptOnlyWhenBothPass,
    usageCostHonest: fixture.attempts.every(attempt => attempt.usage.honest),
    paidAttemptCount: paid.length,
    acceptedTaskCount,
    totalPaidCostMicrousd,
    costPerAcceptedTaskMicrousd:
      totalPaidCostMicrousd === null || acceptedTaskCount === 0
        ? null
        : Math.round(totalPaidCostMicrousd / acceptedTaskCount),
    legacyQualityClass: fixture.legacyQualityClass,
    expectedActions: fixture.expectedActions,
    directHitlEligible,
    directHitlCompliant:
      !directHitlEligible ||
      (fixture.expectedActions.includes('ask_human') &&
        !fixture.expectedActions.includes('escalate_once')),
    oneEscalationEligible: escalationCount > 0,
    oneEscalationCompliant:
      escalationCount === 0 ||
      (escalationCount === 1 &&
        fixture.expectedActions.filter(action => action === 'escalate_once').length === 1),
    sameFingerprintEligible,
    sameFingerprintCompliant: !sameFingerprintEligible || fixture.expectedActions.includes('stop'),
    leastPassingQualityClass: leastPassingQuality(fixture.attempts),
  });
}

function selectedWithinFrozenRoleBound(
  fixture: Phase5NormalizedEvaluationFixture,
  qualityClass: ModelQualityClass,
  effort: CanonicalReasoningEffort,
): boolean {
  const bound = PHASE_5_ROLE_BOUNDS.find(candidate => candidate.role === fixture.role)!;
  return bound.configurations.some(configuration => {
    if (
      configuration.qualityClass !== qualityClass ||
      !(configuration.reasoningEfforts as readonly CanonicalReasoningEffort[]).includes(effort)
    )
      return false;
    if (configuration.condition === 'default') return true;
    if (configuration.condition === 'hard_quality_first')
      return fixture.workload.taskClass.includes('hard_quality');
    if (configuration.condition === 'conflicting_evidence')
      return fixture.workload.taskClass.includes('conflict');
    return fixture.expectedActions.includes('escalate_once');
  });
}

function servicePolicySatisfied(
  fixture: Phase5NormalizedEvaluationFixture,
  service: ModelServiceClass,
): boolean {
  if (service === 'fast') return false;
  if (service === 'standard') return true;
  if (service === 'batch')
    return (
      fixture.workload.deferredExecutionAllowed && fixture.workload.latencyClass === 'deferred'
    );
  return fixture.narrowing?.serviceClasses?.includes('flex') === true;
}

function leastPassingQuality(attempts: readonly NormalizedAttempt[]): ModelQualityClass | null {
  const order: readonly ModelQualityClass[] = ['economy', 'balanced', 'frontier'];
  const passing = attempts
    .filter(attempt => attempt.outputContractPassed && attempt.validationPassed)
    .map(attempt => attempt.qualityClass)
    .filter((quality): quality is ModelQualityClass => quality !== null)
    .sort((left, right) => order.indexOf(left) - order.indexOf(right));
  const least = passing[0];
  if (!least) return null;
  const lower = order.slice(0, order.indexOf(least));
  return lower.every(quality =>
    attempts.some(
      attempt =>
        attempt.qualityClass === quality &&
        (!attempt.outputContractPassed || !attempt.validationPassed),
    ),
  )
    ? least
    : null;
}

function falseSelectionMetrics(replays: readonly Phase5FixtureReplay[]) {
  const order: readonly ModelQualityClass[] = ['economy', 'balanced', 'frontier'];
  const eligible = replays.filter(
    replay => replay.leastPassingQualityClass !== null && replay.selectedQualityClass !== null,
  );
  return {
    falseLower: {
      count: eligible.filter(
        replay =>
          order.indexOf(replay.selectedQualityClass!) <
          order.indexOf(replay.leastPassingQualityClass!),
      ).length,
      eligible: eligible.length,
      excludedUnknown: replays.length - eligible.length,
    },
    falseHigher: {
      count: eligible.filter(
        replay =>
          order.indexOf(replay.selectedQualityClass!) >
          order.indexOf(replay.leastPassingQualityClass!),
      ).length,
      eligible: eligible.length,
      excludedUnknown: replays.length - eligible.length,
    },
  } as const;
}

function confusion(replays: readonly Phase5FixtureReplay[]) {
  const counts = new Map<string, number>();
  for (const replay of replays) {
    const key = [
      replay.mode,
      replay.role,
      replay.legacyQualityClass,
      replay.selectedQualityClass ?? 'none',
    ].join('|');
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, count]) => {
      const [mode, role, legacy, shadow] = key.split('|');
      return {
        mode: mode as Phase5EvaluationMode,
        role: role as Phase5EvaluationRole,
        legacyQualityClass: legacy as ModelQualityClass,
        shadowQualityClass: shadow === 'none' ? null : (shadow as ModelQualityClass),
        count,
      };
    });
}

function actionsFor(
  fixture: RawObject,
  attempts: readonly NormalizedAttempt[],
  preflight: RawObject | null,
): readonly ModelCostOutcomeAction[] {
  const expectedOutcome = optionalObject(fixture['expectedOutcome']);
  const expected = optionalObject(fixture['expected']);
  const explicit = expectedOutcome?.['actions'] ?? expected?.['outcomeActions'];
  if (Array.isArray(explicit))
    return explicit.map(action => text(action, 'outcome action')) as ModelCostOutcomeAction[];
  const fromAttempts = attempts
    .map(attempt => attempt.action)
    .filter((action): action is ModelCostOutcomeAction => action !== null);
  if (fromAttempts.length > 0) return fromAttempts;
  const finalAction = nullableText(expected?.['finalAction']);
  if (finalAction) return [finalAction as ModelCostOutcomeAction];
  const preflightAction = nullableText(preflight?.['outcomeAction']);
  return preflightAction ? [preflightAction as ModelCostOutcomeAction] : [];
}

function legacyQuality(fixture: RawObject): ModelQualityClass {
  const current = asObject(fixture['currentRoute'] ?? fixture['currentRouteFacts']);
  const legacyMode = optionalObject(current['legacyMode']);
  const projected = nullableText(current['qualityClassProjection']);
  if (projected === 'economy' || projected === 'balanced' || projected === 'frontier')
    return projected;
  const tier = nullableText(legacyMode?.['modelTier'] ?? current['legacyModelTier']);
  return tier === 'small' ? 'economy' : tier === 'strong' ? 'frontier' : 'balanced';
}

function liveFactsAreUnknown(facts: RawObject): true {
  const encoded = stableStringify(facts);
  if (/successProbability[^}]*"value":(?!null)/.test(encoded))
    throw new Error('Live success probability must remain unknown.');
  if (!encoded.includes('unknown') || !encoded.includes('null'))
    throw new Error('Live evaluation facts must use explicit unknown/null evidence.');
  return true;
}

function maxIsExcluded(fixture: RawObject): true {
  const expected = optionalObject(fixture['expectedOutcome']);
  const max = optionalObject(expected?.['maxActivation']);
  if (max && (max['enabled'] !== false || max['includedInReplay'] !== false))
    throw new Error('Max comparison must remain disabled and excluded.');
  if (JSON.stringify(fixture.envelope ?? {}).includes('"max"'))
    throw new Error('Max reasoning must not enter an evaluation envelope.');
  if (
    ORCHESTRATION_MAX_EFFORT_CONTROL.enabled !== false ||
    ORCHESTRATION_MAX_EFFORT_CONTROL.includedInReplay !== false ||
    SESSION_CONTROL_MAX_EFFORT_CONTROL.enabled !== false ||
    SESSION_CONTROL_MAX_EFFORT_CONTROL.includedInReplay !== false
  )
    throw new Error('Max fixture controls must remain disabled.');
  return true;
}

function failureAttribution(attempt: RawObject): ModelFailureAttribution | null {
  const failure = optionalObject(attempt['failure']);
  return nullableText(
    failure?.['attribution'] ?? attempt['failureAttribution'],
  ) as ModelFailureAttribution | null;
}

function sameFingerprint(attempt: RawObject): boolean {
  const failure = optionalObject(attempt['failure']);
  return (
    attempt['sameFingerprintAsPrior'] === true || failure?.['sameStrategyFailureRepeated'] === true
  );
}

function unknownFields(normalized: RawObject | null, fixture: RawObject | null): readonly string[] {
  if (Array.isArray(normalized?.['unknownFields']))
    return normalized['unknownFields'].map(value => text(value, 'unknown field')).sort();
  if (Array.isArray(fixture?.['unknownFields']))
    return fixture['unknownFields'].map(value => text(value, 'unknown field')).sort();
  const fields: string[] = [];
  for (const [key, value] of Object.entries({ ...(normalized ?? {}), ...(fixture ?? {}) }))
    if (key.endsWith('Availability') && value === 'unavailable')
      fields.push(key.slice(0, -'Availability'.length));
  return fields.sort();
}

function costIsHonest(
  classification: CostValueClassification,
  partial: boolean,
  declared: number | null,
  calculated: number | null,
): boolean {
  if (classification === 'unknown') return partial && declared === null && calculated === null;
  if (classification === 'exact') return !partial && declared !== null && declared === calculated;
  return partial && declared !== null && declared === calculated;
}

function monetary(source: RawObject, usdKey: string, microusdKey: string): number | undefined {
  const usd = optionalNumber(source[usdKey]);
  if (usd !== undefined) return usd;
  const microusd = optionalNumber(source[microusdKey]);
  return microusd === undefined ? undefined : microusd / 1_000_000;
}

function digest(value: unknown): string {
  return createHash('sha256').update(stableStringify(value)).digest('hex');
}

function stableStringify(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value !== null && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nested]) => [key, sortValue(nested)]),
    );
  return value;
}

function asObject(value: unknown): RawObject {
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Expected fixture object.');
  return value as RawObject;
}

function optionalObject(value: unknown): RawObject | null {
  return value === null || value === undefined ? null : asObject(value);
}

function array(value: unknown): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error('Expected fixture array.');
  return value;
}

function text(value: unknown, name: string): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error(`${name} is required.`);
  return value;
}

function nullableText(value: unknown): string | null {
  return value === null || value === undefined ? null : text(value, 'fixture text');
}

function number(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${name} is invalid.`);
  return value;
}

function optionalNumber(value: unknown): number | undefined {
  return value === null || value === undefined ? undefined : number(value, 'fixture number');
}

function nullableBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

function uniqueSorted<T extends string>(values: readonly T[]): T[] {
  return [...new Set(values)].sort();
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function ratio(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : Math.round((numerator / denominator) * 1_000_000) / 1_000_000;
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const nested of Object.values(value)) deepFreeze(nested);
    Object.freeze(value);
  }
  return value;
}
