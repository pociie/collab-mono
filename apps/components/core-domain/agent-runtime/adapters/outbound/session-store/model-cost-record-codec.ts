import {
  MODEL_COST_SESSION_RECORD_KINDS,
  type ModelCostSessionRecord,
  type ModelCostSessionRecordKind,
  type ModelCostSummaryScope,
  type StoredModelCostSessionRecord,
} from '../../../application/ports/outbound/model-cost-session-store.js';

const CLASSIFICATIONS = new Set(['exact', 'estimated', 'inferred', 'unknown']);
const SCOPES = new Set<ModelCostSummaryScope>(['assignment', 'phase', 'session']);
const FORBIDDEN_KEYS = new Set([
  'prompt',
  'rawPrompt',
  'credentials',
  'credential',
  'apiKey',
  'secret',
  'privateReasoning',
  'providerOutput',
  'authorityToken',
  'accessToken',
  'refreshToken',
  'replayToken',
]);

const FACT_KEYS: Record<ModelCostSessionRecordKind, ReadonlySet<string>> = {
  model_workload_facts: new Set([
    'workloadRef',
    'taskClass',
    'riskClass',
    'uncertaintyClass',
    'reversibility',
    'expectedInputTokens',
    'expectedCachedInputTokens',
    'expectedCacheWriteTokens',
    'expectedOutputTokens',
    'contextClass',
    'validationStrength',
    'evidenceRefs',
  ]),
  model_cost_envelope: new Set([
    'envelopeRef',
    'currency',
    'maxEstimatedCallCostMicrousd',
    'maxActualAssignmentCostMicrousd',
    'maxActualPhaseCostMicrousd',
    'warningThresholdMillionths',
    'maxAttempts',
    'maxAutomaticEscalations',
    'budgetOwnerRef',
    'roleBoundsRef',
    'overrideState',
  ]),
  model_policy_decision: new Set([
    'decisionRef',
    'workloadRef',
    'envelopeRef',
    'selectedCandidateRef',
    'selectedProviderId',
    'selectedModelId',
    'selectedQualityClass',
    'selectedReasoningEffort',
    'selectedServiceClass',
    'selectedEndpoint',
    'rejectedCandidateRefs',
    'reasonCodes',
    'authorityEffect',
  ]),
  model_usage_observation: new Set([
    'attemptRef',
    'requestedModelId',
    'returnedModelId',
    'serviceClass',
    'inputTokens',
    'cachedInputTokens',
    'cacheWriteTokens',
    'outputTokens',
    'reasoningTokens',
    'latencyMs',
    'outputContractPassed',
    'validationPassed',
    'failureFingerprintRef',
    'unknownFields',
  ]),
  model_cost_outcome: new Set([
    'attemptRef',
    'action',
    'outputContractPassed',
    'validationPassed',
    'failureFingerprintRef',
    'escalationCount',
    'evidenceRefs',
    'authorityEffect',
  ]),
  model_cost_summary: new Set([
    'paidAttemptCount',
    'acceptedTaskCount',
    'costPerAcceptedTaskMicrousd',
    'conservative',
    'authorityEffect',
  ]),
};

const REQUIRED_FACT_KEYS: Record<ModelCostSessionRecordKind, ReadonlySet<string>> = {
  model_workload_facts: FACT_KEYS.model_workload_facts,
  model_cost_envelope: FACT_KEYS.model_cost_envelope,
  model_policy_decision: FACT_KEYS.model_policy_decision,
  model_usage_observation: new Set([
    'attemptRef',
    'requestedModelId',
    'outputContractPassed',
    'validationPassed',
    'unknownFields',
  ]),
  model_cost_outcome: new Set([
    'attemptRef',
    'action',
    'outputContractPassed',
    'validationPassed',
    'escalationCount',
    'evidenceRefs',
    'authorityEffect',
  ]),
  model_cost_summary: new Set([
    'paidAttemptCount',
    'acceptedTaskCount',
    'conservative',
    'authorityEffect',
  ]),
};

export interface EncodedModelCostSessionRecord {
  readonly recordId: string;
  readonly sessionId: string;
  readonly sliceRef: string;
  readonly runId: string;
  readonly assignmentId: string;
  readonly phaseRef: string;
  readonly kind: ModelCostSessionRecordKind;
  readonly scopeKind: ModelCostSummaryScope;
  readonly scopeRef: string;
  readonly correlationId: string;
  readonly causationId: string | null;
  readonly contractRevision: string;
  readonly catalogRevision: string | null;
  readonly pricingRevision: string | null;
  readonly projectionRevision: number;
  readonly classification: string | null;
  readonly partial: number | null;
  readonly estimatedCostMicrousd: number | null;
  readonly actualCostMicrousd: number | null;
  readonly sourceHighWaterOffset: number | null;
  readonly payloadJson: string;
  readonly createdAt: string;
}

export function encodeModelCostSessionRecord(
  record: ModelCostSessionRecord,
): EncodedModelCostSessionRecord {
  validateRecord(record);
  return {
    recordId: record.recordId,
    sessionId: record.sessionId,
    sliceRef: record.sliceRef,
    runId: record.runId,
    assignmentId: record.assignmentId,
    phaseRef: record.phaseRef,
    kind: record.kind,
    scopeKind: record.scopeKind,
    scopeRef: record.scopeRef,
    correlationId: record.correlationId,
    causationId: record.causationId ?? null,
    contractRevision: record.contractRevision,
    catalogRevision: record.catalogRevision ?? null,
    pricingRevision: record.pricingRevision ?? null,
    projectionRevision: record.projectionRevision,
    classification: 'classification' in record ? record.classification : null,
    partial: 'classification' in record ? Number(record.partial) : null,
    estimatedCostMicrousd:
      record.kind === 'model_policy_decision' ? (record.estimatedCostMicrousd ?? null) : null,
    actualCostMicrousd:
      record.kind === 'model_usage_observation' ||
      record.kind === 'model_cost_outcome' ||
      record.kind === 'model_cost_summary'
        ? (record.actualCostMicrousd ?? null)
        : null,
    sourceHighWaterOffset:
      record.kind === 'model_cost_summary' ? record.sourceHighWaterOffset : null,
    payloadJson: canonicalJson(record.facts),
    createdAt: record.createdAt,
  };
}

export function decodeModelCostSessionRecord(
  row: Record<string, unknown>,
): StoredModelCostSessionRecord {
  const kind = String(row['kind']) as ModelCostSessionRecordKind;
  const facts = JSON.parse(String(row['payload_json'])) as Record<string, unknown>;
  const base = {
    recordId: String(row['record_id']),
    sessionId: String(row['session_id']),
    sliceRef: String(row['slice_ref']),
    runId: String(row['run_id']),
    assignmentId: String(row['assignment_id']),
    phaseRef: String(row['phase_ref']),
    scopeKind: String(row['scope_kind']) as ModelCostSummaryScope,
    scopeRef: String(row['scope_ref']),
    correlationId: String(row['correlation_id']),
    ...(row['causation_id'] == null ? {} : { causationId: String(row['causation_id']) }),
    contractRevision: String(row['contract_revision']),
    ...(row['catalog_revision'] == null
      ? {}
      : { catalogRevision: String(row['catalog_revision']) }),
    ...(row['pricing_revision'] == null
      ? {}
      : { pricingRevision: String(row['pricing_revision']) }),
    projectionRevision: Number(row['projection_revision']),
    createdAt: String(row['created_at']),
  };
  const classification = row['classification'] == null ? undefined : String(row['classification']);
  const actualCostMicrousd =
    row['actual_cost_microusd'] == null ? undefined : Number(row['actual_cost_microusd']);

  const record = (() => {
    switch (kind) {
      case 'model_workload_facts':
      case 'model_cost_envelope':
        return { ...base, kind, facts };
      case 'model_policy_decision':
        return {
          ...base,
          kind,
          classification,
          partial: Boolean(row['partial']),
          ...(row['estimated_cost_microusd'] == null
            ? {}
            : { estimatedCostMicrousd: Number(row['estimated_cost_microusd']) }),
          facts,
        };
      case 'model_usage_observation':
      case 'model_cost_outcome':
        return {
          ...base,
          kind,
          classification,
          partial: Boolean(row['partial']),
          ...(actualCostMicrousd === undefined ? {} : { actualCostMicrousd }),
          facts,
        };
      case 'model_cost_summary':
        return {
          ...base,
          kind,
          classification,
          partial: Boolean(row['partial']),
          ...(actualCostMicrousd === undefined ? {} : { actualCostMicrousd }),
          sourceHighWaterOffset: Number(row['source_high_water_offset']),
          facts,
        };
    }
  })() as ModelCostSessionRecord;

  validateRecord(record);
  return { offset: Number(row['record_offset']), record };
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalValue(value));
}

function canonicalValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalValue);
  if (!value || typeof value !== 'object') return value;
  const record = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.keys(record)
      .sort()
      .map(key => [key, canonicalValue(record[key])]),
  );
}

function validateRecord(record: ModelCostSessionRecord): void {
  if (!MODEL_COST_SESSION_RECORD_KINDS.includes(record.kind)) {
    throw new Error(`Unsupported model-cost record kind: ${String(record.kind)}`);
  }
  for (const [name, value] of Object.entries({
    recordId: record.recordId,
    sessionId: record.sessionId,
    sliceRef: record.sliceRef,
    runId: record.runId,
    assignmentId: record.assignmentId,
    phaseRef: record.phaseRef,
    scopeRef: record.scopeRef,
    correlationId: record.correlationId,
    contractRevision: record.contractRevision,
    createdAt: record.createdAt,
  })) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`${name} must be a non-empty value-safe reference.`);
    }
  }
  for (const [name, value] of Object.entries({
    causationId: record.causationId,
    catalogRevision: record.catalogRevision,
    pricingRevision: record.pricingRevision,
  })) {
    if (value !== undefined && (typeof value !== 'string' || value.trim().length === 0)) {
      throw new Error(`${name} must be omitted or a non-empty value-safe reference.`);
    }
  }
  if (!SCOPES.has(record.scopeKind)) throw new Error('Unsupported model-cost summary scope.');
  nonNegativeInteger(record.projectionRevision, 'projectionRevision', false);
  if (Number.isNaN(Date.parse(record.createdAt)))
    throw new Error('createdAt must be ISO-compatible.');

  const factRecord = record.facts as unknown as Record<string, unknown>;
  const allowedKeys = FACT_KEYS[record.kind];
  for (const key of Object.keys(factRecord)) {
    if (!allowedKeys.has(key)) throw new Error(`Unsafe or unsupported ${record.kind} fact: ${key}`);
  }
  for (const key of REQUIRED_FACT_KEYS[record.kind]) {
    if (!Object.prototype.hasOwnProperty.call(factRecord, key)) {
      throw new Error(`Missing required ${record.kind} fact: ${key}`);
    }
  }
  rejectForbiddenMaterial(factRecord);
  validateFacts(record.kind, factRecord);

  if ('classification' in record) {
    if (!CLASSIFICATIONS.has(record.classification))
      throw new Error('Invalid cost classification.');
    const cost =
      record.kind === 'model_policy_decision'
        ? record.estimatedCostMicrousd
        : record.actualCostMicrousd;
    if (cost !== undefined) nonNegativeInteger(cost, 'costMicrousd', true);
    if (record.classification === 'unknown' && cost !== undefined) {
      throw new Error('Unknown cost must remain null rather than being persisted as a number.');
    }
    if (record.classification !== 'unknown' && cost === undefined) {
      throw new Error('Known cost classifications require a scaled-integer cost.');
    }
    if (typeof record.partial !== 'boolean') throw new Error('partial must be boolean.');
    if (record.classification === 'exact' && record.partial) {
      throw new Error('Exact cost cannot be partial.');
    }
    if (record.classification === 'unknown' && !record.partial) {
      throw new Error('Unknown cost must be marked partial.');
    }
  }
  if (record.kind === 'model_cost_summary') {
    nonNegativeInteger(record.sourceHighWaterOffset, 'sourceHighWaterOffset', true);
  }
}

function rejectForbiddenMaterial(value: unknown): void {
  if (value === undefined || typeof value === 'bigint' || typeof value === 'function') {
    throw new Error('Model-cost facts must be JSON value-safe.');
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new Error('Model-cost numeric facts must be finite.');
  }
  if (Array.isArray(value)) {
    for (const item of value) rejectForbiddenMaterial(item);
    return;
  }
  if (!value || typeof value !== 'object') return;
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key)) throw new Error(`Forbidden model-cost material: ${key}`);
    rejectForbiddenMaterial(nested);
  }
}

function validateFacts(kind: ModelCostSessionRecordKind, facts: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(facts)) {
    if (typeof value === 'number') nonNegativeInteger(value, key, true);
    if (Array.isArray(value)) stringArray(value, key);
  }
  switch (kind) {
    case 'model_workload_facts':
      oneOf(facts['riskClass'], ['low', 'medium', 'high', 'critical'], 'riskClass');
      oneOf(facts['uncertaintyClass'], ['low', 'medium', 'high'], 'uncertaintyClass');
      oneOf(facts['reversibility'], ['reversible', 'bounded', 'irreversible'], 'reversibility');
      oneOf(facts['contextClass'], ['short', 'long'], 'contextClass');
      oneOf(
        facts['validationStrength'],
        ['deterministic', 'model_review', 'human'],
        'validationStrength',
      );
      break;
    case 'model_cost_envelope':
      oneOf(facts['currency'], ['USD'], 'currency');
      oneOf(facts['overrideState'], ['none', 'narrowed', 'approved'], 'overrideState');
      if (facts['maxAutomaticEscalations'] !== 0 && facts['maxAutomaticEscalations'] !== 1) {
        throw new Error('maxAutomaticEscalations must be zero or one.');
      }
      if (Number(facts['warningThresholdMillionths']) > 1_000_000) {
        throw new Error('warningThresholdMillionths cannot exceed one million.');
      }
      break;
    case 'model_policy_decision':
      oneOf(facts['selectedQualityClass'], ['economy', 'balanced', 'frontier'], 'qualityClass');
      oneOf(
        facts['selectedReasoningEffort'],
        ['none', 'low', 'medium', 'high', 'xhigh', 'max'],
        'reasoningEffort',
      );
      oneOf(facts['selectedServiceClass'], ['standard', 'batch', 'flex', 'fast'], 'serviceClass');
      oneOf(facts['authorityEffect'], ['none'], 'authorityEffect');
      break;
    case 'model_usage_observation':
      optionalOneOf(facts['serviceClass'], ['standard', 'batch', 'flex', 'fast'], 'serviceClass');
      boolean(facts['outputContractPassed'], 'outputContractPassed');
      boolean(facts['validationPassed'], 'validationPassed');
      break;
    case 'model_cost_outcome':
      oneOf(
        facts['action'],
        ['accept', 'deescalate_next', 'escalate_once', 'ask_human', 'allow_degraded', 'stop'],
        'action',
      );
      boolean(facts['outputContractPassed'], 'outputContractPassed');
      boolean(facts['validationPassed'], 'validationPassed');
      if (facts['escalationCount'] !== 0 && facts['escalationCount'] !== 1) {
        throw new Error('escalationCount must be zero or one.');
      }
      oneOf(facts['authorityEffect'], ['none'], 'authorityEffect');
      break;
    case 'model_cost_summary':
      boolean(facts['conservative'], 'conservative');
      oneOf(facts['authorityEffect'], ['none'], 'authorityEffect');
      break;
  }
  for (const [key, value] of Object.entries(facts)) {
    if (
      !Array.isArray(value) &&
      typeof value !== 'number' &&
      typeof value !== 'boolean' &&
      typeof value !== 'string' &&
      value !== undefined
    ) {
      throw new Error(`${key} must be a scalar or string-array fact.`);
    }
    if (typeof value === 'string' && value.trim().length === 0) {
      throw new Error(`${key} must not be empty.`);
    }
  }
}

function stringArray(value: readonly unknown[], name: string): void {
  if (!value.every(item => typeof item === 'string' && item.trim().length > 0)) {
    throw new Error(`${name} must contain only non-empty value-safe references.`);
  }
}

function boolean(value: unknown, name: string): void {
  if (typeof value !== 'boolean') throw new Error(`${name} must be boolean.`);
}

function oneOf(value: unknown, allowed: readonly string[], name: string): void {
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new Error(`${name} has an unsupported value.`);
  }
}

function optionalOneOf(value: unknown, allowed: readonly string[], name: string): void {
  if (value !== undefined) oneOf(value, allowed, name);
}

function nonNegativeInteger(value: number, name: string, allowZero: boolean): void {
  const minimum = allowZero ? 0 : 1;
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new Error(`${name} must be a safe integer >= ${minimum}.`);
  }
}
