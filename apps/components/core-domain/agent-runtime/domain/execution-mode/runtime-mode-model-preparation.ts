import {
  RUNTIME_MODE_POLICY_VERSION,
  type EffectiveHarnessExecutionEnvelope,
  type RuntimeModePolicyVersion,
} from './runtime-mode-policy.js';

export const RUNTIME_MODE_MODEL_PREPARATION_SCHEMA_VERSION = 1 as const;
export const RUNTIME_MODE_MODEL_CATALOG_VERSION = 'runtime-mode-model-catalog-v1' as const;
export const RUNTIME_MODE_MODEL_MAXIMUM_INPUT_UTF8_BYTES = 8_000 as const;
export const RUNTIME_MODE_MODEL_MAXIMUM_PROVIDER_COUNT = 32 as const;
export const RUNTIME_MODE_MODEL_MAXIMUM_MODELS_PER_PROVIDER = 64 as const;
export const RUNTIME_MODE_MODEL_MAXIMUM_ROSTER_MODEL_COUNT = 256 as const;

const MAXIMUM_IDENTIFIER_UTF8_BYTES = 256;

export type RuntimeModeModelPreparationSchemaVersion =
  typeof RUNTIME_MODE_MODEL_PREPARATION_SCHEMA_VERSION;
export type RuntimeModeModelCatalogVersion = typeof RUNTIME_MODE_MODEL_CATALOG_VERSION;
export type RuntimeModeModelProviderKind = 'anthropic' | 'openai' | 'ollama';
const PROVIDER_ROUTING_SLOTS = Object.freeze([
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27,
  28, 29, 30, 31, 32,
] as const);
export type RuntimeModeModelProviderSlot = (typeof PROVIDER_ROUTING_SLOTS)[number];
export type RuntimeModeModelProviderId = `provider:slot:${RuntimeModeModelProviderSlot}`;

export interface RuntimeModeModelProviderRosterEntry {
  readonly providerId: RuntimeModeModelProviderId;
  readonly providerKind: RuntimeModeModelProviderKind;
  readonly modelIds: readonly string[];
  readonly connectionAvailable: boolean;
}

export interface RuntimeModeModelPreparationInput {
  readonly schemaVersion: RuntimeModeModelPreparationSchemaVersion;
  readonly profile: EffectiveHarnessExecutionEnvelope;
  readonly providerRoster: readonly RuntimeModeModelProviderRosterEntry[];
  readonly inputUtf8Bytes: number;
}

export interface RuntimeModeModelExecutionLimits {
  readonly maximumInputUtf8Bytes: 8_000;
  readonly maximumChargedModelInvocationAttempts: 1;
  readonly maximumRetryCount: 0;
  readonly maximumWorkerCount: 0;
  readonly maximumLoopCount: 0;
  readonly maximumParallelism: 1;
  readonly invocationAllowanceConsumption: 'immediately_before_conduct';
  readonly cancellationRefund: 'forbidden';
  readonly fallbackGeneration: 'forbidden';
}

export type RuntimeModeModelPreparationUnavailableReason =
  | 'input_material_invalid'
  | 'owner_profile_invalid'
  | 'provider_roster_invalid'
  | 'input_limit_exceeded'
  | 'catalog_model_unavailable';

export interface RuntimeModeModelPreparationReady {
  readonly status: 'ready';
  readonly policyVersion: RuntimeModePolicyVersion;
  readonly catalogVersion: RuntimeModeModelCatalogVersion;
  readonly providerId: RuntimeModeModelProviderId;
  readonly providerKind: 'anthropic' | 'openai';
  readonly modelId: 'claude-haiku-4-5-20251001' | 'codex-mini-latest' | 'o4-mini';
  readonly modelTier: 'small';
  readonly reasoningEffort: 'low';
  readonly workflow: 'direct';
  readonly enforcementPosture: 'enforced';
  readonly workspace: Readonly<{ readonly status: 'not_requested' }>;
  readonly capabilityIds: readonly ['model.generate'];
  readonly limits: RuntimeModeModelExecutionLimits;
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
}

export interface RuntimeModeModelPreparationUnavailable {
  readonly status: 'unavailable';
  readonly reason: RuntimeModeModelPreparationUnavailableReason;
  readonly policyVersion: RuntimeModePolicyVersion;
  readonly catalogVersion: RuntimeModeModelCatalogVersion;
}

export type RuntimeModeModelPreparationResult =
  | RuntimeModeModelPreparationReady
  | RuntimeModeModelPreparationUnavailable;

interface CatalogEntry {
  readonly priority: number;
  readonly providerKind: 'anthropic' | 'openai';
  readonly modelId: RuntimeModeModelPreparationReady['modelId'];
}

interface StrictProviderRosterEntry extends RuntimeModeModelProviderRosterEntry {
  readonly modelIds: readonly string[];
}

const MODEL_CATALOG: readonly CatalogEntry[] = Object.freeze([
  Object.freeze({
    priority: 10,
    providerKind: 'anthropic',
    modelId: 'claude-haiku-4-5-20251001',
  }),
  Object.freeze({
    priority: 20,
    providerKind: 'openai',
    modelId: 'codex-mini-latest',
  }),
  Object.freeze({ priority: 30, providerKind: 'openai', modelId: 'o4-mini' }),
]);

const EXECUTION_LIMITS: RuntimeModeModelExecutionLimits = Object.freeze({
  maximumInputUtf8Bytes: RUNTIME_MODE_MODEL_MAXIMUM_INPUT_UTF8_BYTES,
  maximumChargedModelInvocationAttempts: 1,
  maximumRetryCount: 0,
  maximumWorkerCount: 0,
  maximumLoopCount: 0,
  maximumParallelism: 1,
  invocationAllowanceConsumption: 'immediately_before_conduct',
  cancellationRefund: 'forbidden',
  fallbackGeneration: 'forbidden',
});

const MODEL_GENERATE_CAPABILITY_IDS = Object.freeze(['model.generate'] as const);
const WORKSPACE_NOT_REQUESTED = Object.freeze({ status: 'not_requested' } as const);
const PROVIDER_ROUTING_SLOT_IDS: readonly RuntimeModeModelProviderId[] = Object.freeze(
  PROVIDER_ROUTING_SLOTS.map(slot => `provider:slot:${slot}` as RuntimeModeModelProviderId),
);

export function prepareRuntimeModeModelExecution(
  input: unknown,
): RuntimeModeModelPreparationResult {
  try {
    const material = strictRecordSnapshot(input, [
      'schemaVersion',
      'profile',
      'providerRoster',
      'inputUtf8Bytes',
    ]);
    if (!material) {
      return unavailable('input_material_invalid');
    }
    if (material.schemaVersion !== RUNTIME_MODE_MODEL_PREPARATION_SCHEMA_VERSION) {
      return unavailable('input_material_invalid');
    }
    if (!isExactCommunicationProfile(material.profile)) {
      return unavailable('owner_profile_invalid');
    }

    const providerRoster = providerRosterFrom(material.providerRoster);
    if (!providerRoster) return unavailable('provider_roster_invalid');

    const inputUtf8Bytes = material.inputUtf8Bytes;
    if (!Number.isSafeInteger(inputUtf8Bytes) || (inputUtf8Bytes as number) < 0) {
      return unavailable('input_material_invalid');
    }
    if ((inputUtf8Bytes as number) > RUNTIME_MODE_MODEL_MAXIMUM_INPUT_UTF8_BYTES) {
      return unavailable('input_limit_exceeded');
    }

    const selected = selectCatalogEntry(providerRoster);
    if (!selected) return unavailable('catalog_model_unavailable');

    return Object.freeze({
      status: 'ready',
      policyVersion: RUNTIME_MODE_POLICY_VERSION,
      catalogVersion: RUNTIME_MODE_MODEL_CATALOG_VERSION,
      providerId: selected.providerId,
      providerKind: selected.catalog.providerKind,
      modelId: selected.catalog.modelId,
      modelTier: 'small',
      reasoningEffort: 'low',
      workflow: 'direct',
      enforcementPosture: 'enforced',
      workspace: WORKSPACE_NOT_REQUESTED,
      capabilityIds: MODEL_GENERATE_CAPABILITY_IDS,
      limits: EXECUTION_LIMITS,
      zeroGrant: true,
      hardSafety: 'preserved',
      finalEdgeEnforcement: 'required',
    });
  } catch {
    return unavailable('input_material_invalid');
  }
}

function unavailable(
  reason: RuntimeModeModelPreparationUnavailableReason,
): RuntimeModeModelPreparationUnavailable {
  return Object.freeze({
    status: 'unavailable',
    reason,
    policyVersion: RUNTIME_MODE_POLICY_VERSION,
    catalogVersion: RUNTIME_MODE_MODEL_CATALOG_VERSION,
  });
}

function providerRosterFrom(value: unknown): readonly StrictProviderRosterEntry[] | undefined {
  const roster = strictArraySnapshot(value, RUNTIME_MODE_MODEL_MAXIMUM_PROVIDER_COUNT);
  if (!roster) return undefined;

  const providers: StrictProviderRosterEntry[] = [];
  const providerIds = new Set<RuntimeModeModelProviderId>();
  let modelCount = 0;
  for (let providerIndex = 0; providerIndex < roster.length; providerIndex += 1) {
    const item = strictRecordSnapshot(roster[providerIndex], [
      'providerId',
      'providerKind',
      'modelIds',
      'connectionAvailable',
    ]);
    if (!item) return undefined;
    const providerId = item.providerId;
    const providerKind = item.providerKind;
    const connectionAvailable = item.connectionAvailable;
    const modelIds = strictArraySnapshot(
      item.modelIds,
      RUNTIME_MODE_MODEL_MAXIMUM_MODELS_PER_PROVIDER,
    );
    if (
      !isProviderRoutingSlotId(providerId) ||
      !isProviderKind(providerKind) ||
      typeof connectionAvailable !== 'boolean' ||
      !modelIds ||
      providerIds.has(providerId)
    ) {
      return undefined;
    }
    const uniqueModelIds = new Set<string>();
    const parsedModelIds: string[] = [];
    for (let modelIndex = 0; modelIndex < modelIds.length; modelIndex += 1) {
      const modelId = modelIds[modelIndex];
      if (!isBoundedModelIdentifier(modelId) || uniqueModelIds.has(modelId)) return undefined;
      uniqueModelIds.add(modelId);
      parsedModelIds.push(modelId);
    }
    modelCount += modelIds.length;
    if (modelCount > RUNTIME_MODE_MODEL_MAXIMUM_ROSTER_MODEL_COUNT) return undefined;
    providerIds.add(providerId);
    providers.push({ providerId, providerKind, modelIds: parsedModelIds, connectionAvailable });
  }
  return providers;
}

function selectCatalogEntry(
  providerRoster: readonly StrictProviderRosterEntry[],
): { readonly providerId: RuntimeModeModelProviderId; readonly catalog: CatalogEntry } | undefined {
  const candidates: Array<{
    readonly providerId: RuntimeModeModelProviderId;
    readonly catalog: CatalogEntry;
  }> = [];
  for (const provider of providerRoster) {
    if (!provider.connectionAvailable) continue;
    for (const catalog of MODEL_CATALOG) {
      if (
        provider.providerKind === catalog.providerKind &&
        provider.modelIds.includes(catalog.modelId)
      ) {
        candidates.push({ providerId: provider.providerId, catalog });
      }
    }
  }
  candidates.sort(
    (left, right) =>
      left.catalog.priority - right.catalog.priority ||
      compareCodePoints(left.providerId, right.providerId) ||
      compareCodePoints(left.catalog.modelId, right.catalog.modelId),
  );
  return candidates[0];
}

function compareCodePoints(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function isExactCommunicationProfile(value: unknown): boolean {
  const profile = strictRecordSnapshot(value, [
    'execution',
    'workstreams',
    'enforcementPosture',
    'workspace',
    'capabilityDecision',
    'zeroGrant',
    'hardSafety',
    'finalEdgeEnforcement',
  ]);
  if (!profile) return false;
  const workstreams = strictArraySnapshot(profile.workstreams, 0);
  const workspace = strictRecordSnapshot(profile.workspace, ['status']);
  return (
    profile.enforcementPosture === 'enforced' &&
    profile.zeroGrant === true &&
    profile.hardSafety === 'preserved' &&
    profile.finalEdgeEnforcement === 'required' &&
    workstreams !== undefined &&
    workstreams.length === 0 &&
    workspace?.status === 'not_requested' &&
    isExactCommunicationExecution(profile.execution) &&
    isExactCommunicationCapabilityDecision(profile.capabilityDecision)
  );
}

function isExactCommunicationExecution(value: unknown): boolean {
  const execution = strictRecordSnapshot(value, [
    'policyVersion',
    'mode',
    'modelTier',
    'reasoningEffort',
    'workflow',
    'workspaceRequirement',
    'capabilityRequests',
    'budget',
    'zeroGrant',
    'hardSafety',
    'finalEdgeEnforcement',
  ]);
  if (!execution) return false;
  const capabilityRequests = strictArraySnapshot(execution.capabilityRequests, 0);
  return (
    execution.policyVersion === RUNTIME_MODE_POLICY_VERSION &&
    execution.mode === 'communication' &&
    execution.modelTier === 'small' &&
    execution.reasoningEffort === 'low' &&
    execution.workflow === 'direct' &&
    execution.workspaceRequirement === 'none' &&
    execution.zeroGrant === true &&
    execution.hardSafety === 'preserved' &&
    execution.finalEdgeEnforcement === 'required' &&
    capabilityRequests !== undefined &&
    capabilityRequests.length === 0 &&
    isExactCommunicationBudget(execution.budget)
  );
}

function isExactCommunicationBudget(value: unknown): boolean {
  const budget = strictRecordSnapshot(value, [
    'contextTokenBudget',
    'costBudget',
    'workerBudget',
    'retryBudget',
    'loopBudget',
    'parallelismBudget',
  ]);
  return (
    budget !== undefined &&
    budget.contextTokenBudget === 8_000 &&
    budget.costBudget === 1 &&
    budget.workerBudget === 0 &&
    budget.retryBudget === 0 &&
    budget.loopBudget === 0 &&
    budget.parallelismBudget === 1
  );
}

function isExactCommunicationCapabilityDecision(value: unknown): boolean {
  const decision = strictRecordSnapshot(value, [
    'decision',
    'allowedCapabilityIds',
    'degradedCapabilityIds',
    'deniedCapabilityIds',
    'requiredActions',
    'zeroGrant',
  ]);
  if (!decision) return false;
  const allowed = strictArraySnapshot(decision.allowedCapabilityIds, 0);
  const degraded = strictArraySnapshot(decision.degradedCapabilityIds, 0);
  const denied = strictArraySnapshot(decision.deniedCapabilityIds, 0);
  const requiredActions = strictArraySnapshot(decision.requiredActions, 0);
  return (
    decision.decision === 'allow' &&
    decision.zeroGrant === true &&
    allowed?.length === 0 &&
    degraded?.length === 0 &&
    denied?.length === 0 &&
    requiredActions?.length === 0
  );
}

function strictRecordSnapshot(
  value: unknown,
  keys: readonly string[],
): Readonly<Record<string, unknown>> | undefined {
  if (
    typeof value !== 'object' ||
    value === null ||
    Reflect.getPrototypeOf(value) !== Object.prototype
  ) {
    return undefined;
  }
  const ownKeys = Reflect.ownKeys(value);
  if (
    ownKeys.length !== keys.length ||
    ownKeys.some(key => typeof key !== 'string' || !keys.includes(key))
  ) {
    return undefined;
  }
  const snapshot: Record<string, unknown> = {};
  for (const key of keys) {
    const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !('value' in descriptor) || descriptor.enumerable !== true) {
      return undefined;
    }
    snapshot[key] = descriptor.value;
  }
  return snapshot;
}

function strictArraySnapshot(
  value: unknown,
  maximumLength: number,
): readonly unknown[] | undefined {
  if (!Array.isArray(value) || Reflect.getPrototypeOf(value) !== Array.prototype) return undefined;
  const keys = Reflect.ownKeys(value);
  const lengthDescriptor = Reflect.getOwnPropertyDescriptor(value, 'length');
  const length =
    lengthDescriptor && 'value' in lengthDescriptor ? lengthDescriptor.value : undefined;
  if (
    !lengthDescriptor ||
    !('value' in lengthDescriptor) ||
    typeof length !== 'number' ||
    !Number.isSafeInteger(length) ||
    length < 0 ||
    length > maximumLength ||
    lengthDescriptor.enumerable !== false ||
    keys.length !== length + 1 ||
    keys[keys.length - 1] !== 'length'
  ) {
    return undefined;
  }
  const snapshot: unknown[] = [];
  for (let index = 0; index < length; index += 1) {
    if (keys[index] !== String(index)) return undefined;
    const descriptor = Reflect.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !('value' in descriptor) || descriptor.enumerable !== true) {
      return undefined;
    }
    snapshot.push(descriptor.value);
  }
  return snapshot;
}

function isProviderKind(value: unknown): value is RuntimeModeModelProviderKind {
  return value === 'anthropic' || value === 'openai' || value === 'ollama';
}

function isProviderRoutingSlotId(value: unknown): value is RuntimeModeModelProviderId {
  return (
    typeof value === 'string' && PROVIDER_ROUTING_SLOT_IDS.some(providerId => providerId === value)
  );
}

function isBoundedModelIdentifier(value: unknown): value is string {
  return isBoundedText(value, MAXIMUM_IDENTIFIER_UTF8_BYTES) && !hasControlCharacter(value);
}

function hasControlCharacter(value: string): boolean {
  for (const character of value) {
    const codePoint = character.codePointAt(0);
    if (codePoint !== undefined && (codePoint <= 0x1f || codePoint === 0x7f)) return true;
  }
  return false;
}

function isBoundedText(value: unknown, maximumUtf8Bytes: number): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value === value.trim() &&
    utf8ByteLength(value) <= maximumUtf8Bytes
  );
}

function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}
