import type {
  PrepareRuntimeModeModelExecution,
  RuntimeModeModelPreparationInput,
  RuntimeModeModelPreparationReady,
  RuntimeModeModelPreparationResult,
  RuntimeModeModelProviderId,
  RuntimeRouteSession,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  ModelAuthEntry,
  ModelProvider,
  TeamModelSettings,
} from '../../../../../domain/prompt-run/runtime/prompt-run-runtime-settings.js';

const MAXIMUM_PROVIDER_COUNT = 32;
const MAXIMUM_MODELS_PER_PROVIDER = 64;
const MAXIMUM_TOTAL_MODEL_COUNT = 256;
const MAXIMUM_AUTH_ENTRY_COUNT = 64;
const MAXIMUM_MESSAGE_COUNT = 256;
const MAXIMUM_IDENTIFIER_UTF8_BYTES = 256;
const MAXIMUM_TRANSCRIPT_ITEM_UTF8_BYTES = 8_001;
const MAXIMUM_API_KEY_UTF8_BYTES = 4_096;
const MAXIMUM_BASE_URL_UTF8_BYTES = 2_048;
const MAXIMUM_OPTIONAL_TEXT_UTF8_BYTES = 512;

const AUTH_KEYS = [
  'providerId',
  'selectedModel',
  'reasoningEffort',
  'toolPolicy',
  'connectionMethod',
  'authenticated',
  'apiKey',
  'baseUrl',
  'organization',
  'checkedAt',
] as const;
const MESSAGE_KEYS = ['role', 'content'] as const;
const READY_KEYS = [
  'status',
  'policyVersion',
  'catalogVersion',
  'providerId',
  'providerKind',
  'modelId',
  'modelTier',
  'reasoningEffort',
  'workflow',
  'enforcementPosture',
  'workspace',
  'capabilityIds',
  'limits',
  'zeroGrant',
  'hardSafety',
  'finalEdgeEnforcement',
] as const;
const UNAVAILABLE_KEYS = ['status', 'reason', 'policyVersion', 'catalogVersion'] as const;

type OwnerInput = RuntimeModeModelPreparationInput;
type OwnerReadyDecision = RuntimeModeModelPreparationReady;
type ProviderKind = ModelProvider['kind'];
type ProviderSlotId = RuntimeModeModelProviderId;

export interface PromptRunCommunicationTranscriptMessage {
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

export interface PromptRunCommunicationTranscript {
  readonly system?: string;
  readonly messages: readonly PromptRunCommunicationTranscriptMessage[];
}

export interface PromptRunCommunicationModelPreparationInput {
  readonly profile: OwnerInput['profile'];
  readonly modelProviders: TeamModelSettings['modelProviders'];
  readonly modelAuth: TeamModelSettings['modelAuth'];
  readonly transcript: PromptRunCommunicationTranscript;
}

export type PromptRunCommunicationModelPreparationUnavailableReason =
  | 'input_material_invalid'
  | 'provider_material_invalid'
  | 'auth_material_invalid'
  | 'transcript_material_invalid'
  | 'owner_preparation_unavailable'
  | 'owner_result_invalid';

export interface PromptRunCommunicationModelPreparationUnavailable {
  readonly status: 'unavailable';
  readonly reason: PromptRunCommunicationModelPreparationUnavailableReason;
}

interface StrictProvider {
  readonly configuredId: string;
  readonly kind: ProviderKind;
  readonly modelIds: readonly string[];
  readonly baseUrl?: string;
}

interface StrictAuthEntry {
  readonly providerId: string;
  readonly connectionMethod?: ModelAuthEntry['connectionMethod'];
  readonly authenticated?: boolean;
  readonly apiKey?: string;
  readonly baseUrl?: string;
  readonly organization?: string;
}

interface SelectedPrivateMaterial {
  readonly configuredId: string;
  readonly kind: 'openai';
  readonly modelId: OwnerReadyDecision['modelId'];
  readonly apiKey: string;
  readonly baseUrl?: string;
  readonly organization?: string;
  readonly transcript: PromptRunCommunicationTranscript;
}

interface SafeOpenAIConnectionMaterial {
  readonly apiKey: string;
  readonly baseUrl?: string;
  readonly organization?: string;
}

declare const promptRunCommunicationModelSelectionReceiptBrand: unique symbol;

export interface PromptRunCommunicationModelSelectionReceipt {
  readonly [promptRunCommunicationModelSelectionReceiptBrand]: 'prompt-run-communication-model-selection';
}

export interface PromptRunCommunicationSelectedModelMaterial {
  readonly providers: readonly [
    Readonly<{
      readonly id: string;
      readonly kind: 'openai';
      readonly models: readonly [OwnerReadyDecision['modelId']];
      readonly baseUrl?: string;
    }>,
  ];
  readonly auth: readonly [
    Readonly<{
      readonly providerId: string;
      readonly connectionMethod: 'apiKey';
      readonly authenticated: true;
      readonly apiKey: string;
      readonly baseUrl?: string;
      readonly organization?: string;
    }>,
  ];
  readonly preferredProviderId: string;
  readonly preferredModel: OwnerReadyDecision['modelId'];
  readonly preferredReasoningEffort: 'low';
  readonly transcript: PromptRunCommunicationTranscript;
  readonly runtimeRouteSession: RuntimeRouteSession;
}

export class PreparedPromptRunCommunicationModel {
  readonly status = 'ready' as const;
  readonly ownerDecision: OwnerReadyDecision;
  readonly selectionReceipt: PromptRunCommunicationModelSelectionReceipt;

  private constructor(
    ownerDecision: OwnerReadyDecision,
    selectionReceipt: PromptRunCommunicationModelSelectionReceipt,
  ) {
    this.ownerDecision = ownerDecision;
    this.selectionReceipt = selectionReceipt;
    Object.freeze(this);
  }

  static create(
    ownerDecision: OwnerReadyDecision,
    selectionReceipt: PromptRunCommunicationModelSelectionReceipt,
  ): PreparedPromptRunCommunicationModel {
    return new PreparedPromptRunCommunicationModel(ownerDecision, selectionReceipt);
  }
}

export type PromptRunCommunicationModelPreparationResult =
  | PreparedPromptRunCommunicationModel
  | PromptRunCommunicationModelPreparationUnavailable;

export class PromptRunCommunicationModelPreparation {
  private readonly pendingSelections = new WeakMap<
    PromptRunCommunicationModelSelectionReceipt,
    SelectedPrivateMaterial
  >();

  private constructor(private readonly owner: PrepareRuntimeModeModelExecution) {}

  static from(owner: PrepareRuntimeModeModelExecution): PromptRunCommunicationModelPreparation {
    return new PromptRunCommunicationModelPreparation(owner);
  }

  claimSelectedModelMaterialForRuntimeRouteSession(
    selectionReceipt: PromptRunCommunicationModelSelectionReceipt,
    runtimeRouteSession: RuntimeRouteSession,
    consume: (material: PromptRunCommunicationSelectedModelMaterial) => unknown,
  ): boolean {
    try {
      if (
        typeof selectionReceipt !== 'object' ||
        selectionReceipt === null ||
        typeof runtimeRouteSession !== 'object' ||
        runtimeRouteSession === null ||
        !Object.isFrozen(runtimeRouteSession) ||
        typeof consume !== 'function'
      ) {
        return false;
      }
      const selected = this.pendingSelections.get(selectionReceipt);
      if (!selected) return false;
      this.pendingSelections.delete(selectionReceipt);
      consume(selectedModelMaterialFrom(selected, runtimeRouteSession));
      return true;
    } catch {
      return false;
    }
  }

  prepare(
    input: PromptRunCommunicationModelPreparationInput,
  ): PromptRunCommunicationModelPreparationResult {
    try {
      const material = strictRecordSnapshot(input, [
        'profile',
        'modelProviders',
        'modelAuth',
        'transcript',
      ]);
      if (!material) return unavailable('input_material_invalid');

      const providers = providersFrom(material.modelProviders);
      if (!providers) return unavailable('provider_material_invalid');
      const auth = authFrom(material.modelAuth);
      if (!auth) return unavailable('auth_material_invalid');
      const transcriptMaterial = transcriptMaterialFrom(material.transcript);
      if (!transcriptMaterial) return unavailable('transcript_material_invalid');

      const mapping = providerMappingFrom(providers, auth);
      let ownerResult: RuntimeModeModelPreparationResult;
      try {
        ownerResult = this.owner.conduct(
          Object.freeze({
            schemaVersion: 1,
            profile: material.profile as OwnerInput['profile'],
            providerRoster: mapping.roster,
            inputUtf8Bytes: transcriptMaterial.inputUtf8Bytes,
          }),
        );
      } catch {
        return unavailable('owner_preparation_unavailable');
      }

      const unavailableDecision = strictRecordSnapshot(ownerResult, UNAVAILABLE_KEYS);
      if (unavailableDecision) {
        return validOwnerUnavailable(unavailableDecision)
          ? unavailable('owner_preparation_unavailable')
          : unavailable('owner_result_invalid');
      }

      const decision = ownerReadyDecisionFrom(ownerResult);
      if (!decision) return unavailable('owner_result_invalid');
      const selected = mapping.bySlot.get(decision.providerId);
      if (
        !selected ||
        selected.provider.kind !== decision.providerKind ||
        !selected.provider.modelIds.includes(decision.modelId) ||
        !selected.connectionAvailable ||
        !selected.apiKey ||
        decision.providerKind !== 'openai' ||
        transcriptMaterial.inputUtf8Bytes > decision.limits.maximumInputUtf8Bytes
      ) {
        return unavailable('owner_result_invalid');
      }

      const selectionReceipt = Object.freeze({}) as PromptRunCommunicationModelSelectionReceipt;
      this.pendingSelections.set(
        selectionReceipt,
        Object.freeze({
          configuredId: selected.provider.configuredId,
          kind: 'openai',
          modelId: decision.modelId,
          apiKey: selected.apiKey,
          ...(selected.baseUrl === undefined ? {} : { baseUrl: selected.baseUrl }),
          ...(selected.organization === undefined ? {} : { organization: selected.organization }),
          transcript: transcriptMaterial.transcript,
        }),
      );
      return PreparedPromptRunCommunicationModel.create(decision, selectionReceipt);
    } catch {
      return unavailable('input_material_invalid');
    }
  }
}

function providersFrom(value: unknown): readonly StrictProvider[] | undefined {
  const input = strictArraySnapshot(value, MAXIMUM_PROVIDER_COUNT);
  if (!input) return undefined;
  const providers: StrictProvider[] = [];
  const providerIds = new Set<string>();
  let totalModelCount = 0;
  for (let providerIndex = 0; providerIndex < input.length; providerIndex += 1) {
    const record = strictRecordSnapshot(
      input[providerIndex],
      ['id', 'kind', 'models'],
      ['baseUrl'],
    );
    if (!record) return undefined;
    if (
      !isIdentifier(record.id) ||
      !isProviderKind(record.kind) ||
      providerIds.has(record.id) ||
      (hasOwn(record, 'baseUrl') &&
        !isOptionalBoundedText(record.baseUrl, MAXIMUM_BASE_URL_UTF8_BYTES))
    ) {
      return undefined;
    }
    const models = strictArraySnapshot(record.models, MAXIMUM_MODELS_PER_PROVIDER);
    if (!models) return undefined;
    const modelIds: string[] = [];
    const uniqueModels = new Set<string>();
    for (let modelIndex = 0; modelIndex < models.length; modelIndex += 1) {
      const modelId = models[modelIndex];
      if (!isIdentifier(modelId) || uniqueModels.has(modelId)) return undefined;
      uniqueModels.add(modelId);
      modelIds.push(modelId);
    }
    totalModelCount += modelIds.length;
    if (totalModelCount > MAXIMUM_TOTAL_MODEL_COUNT) return undefined;
    providerIds.add(record.id);
    providers.push(
      Object.freeze({
        configuredId: record.id,
        kind: record.kind,
        modelIds: Object.freeze(modelIds.sort(compareCodePoints)),
        ...(record.baseUrl === undefined ? {} : { baseUrl: record.baseUrl as string }),
      }),
    );
  }
  return Object.freeze(
    providers.sort(
      (left, right) =>
        compareCodePoints(left.kind, right.kind) ||
        compareCodePoints(left.configuredId, right.configuredId),
    ),
  );
}

function authFrom(value: unknown): readonly StrictAuthEntry[] | undefined {
  const input = strictArraySnapshot(value, MAXIMUM_AUTH_ENTRY_COUNT);
  if (!input) return undefined;
  const auth: StrictAuthEntry[] = [];
  for (let authIndex = 0; authIndex < input.length; authIndex += 1) {
    const record = strictRecordSnapshot(input[authIndex], ['providerId'], AUTH_KEYS.slice(1));
    if (!record || !isIdentifier(record.providerId)) return undefined;
    if (
      (hasOwn(record, 'selectedModel') && !isOptionalIdentifier(record.selectedModel)) ||
      (hasOwn(record, 'reasoningEffort') &&
        record.reasoningEffort !== undefined &&
        !isReasoningEffort(record.reasoningEffort)) ||
      (hasOwn(record, 'connectionMethod') &&
        record.connectionMethod !== undefined &&
        !isConnectionMethod(record.connectionMethod)) ||
      (hasOwn(record, 'authenticated') &&
        record.authenticated !== undefined &&
        typeof record.authenticated !== 'boolean') ||
      (hasOwn(record, 'apiKey') && !isOptionalApiKey(record.apiKey)) ||
      (hasOwn(record, 'baseUrl') &&
        !isOptionalBoundedText(record.baseUrl, MAXIMUM_BASE_URL_UTF8_BYTES)) ||
      (hasOwn(record, 'organization') &&
        !isOptionalBoundedText(record.organization, MAXIMUM_OPTIONAL_TEXT_UTF8_BYTES)) ||
      (hasOwn(record, 'checkedAt') &&
        !isOptionalBoundedText(record.checkedAt, MAXIMUM_OPTIONAL_TEXT_UTF8_BYTES))
    ) {
      return undefined;
    }
    auth.push(
      Object.freeze({
        providerId: record.providerId,
        ...(hasOwn(record, 'connectionMethod')
          ? { connectionMethod: record.connectionMethod as ModelAuthEntry['connectionMethod'] }
          : {}),
        ...(hasOwn(record, 'authenticated')
          ? { authenticated: record.authenticated as boolean }
          : {}),
        ...(hasOwn(record, 'apiKey') ? { apiKey: record.apiKey as string } : {}),
        ...(hasOwn(record, 'baseUrl') ? { baseUrl: record.baseUrl as string } : {}),
        ...(hasOwn(record, 'organization') ? { organization: record.organization as string } : {}),
      }),
    );
  }
  return Object.freeze(auth);
}

function providerMappingFrom(
  providers: readonly StrictProvider[],
  auth: readonly StrictAuthEntry[],
) {
  const roster: Array<OwnerInput['providerRoster'][number]> = [];
  const bySlot = new Map<
    ProviderSlotId,
    Readonly<{
      provider: StrictProvider;
      connectionAvailable: boolean;
      apiKey?: string;
      baseUrl?: string;
      organization?: string;
    }>
  >();
  for (let index = 0; index < providers.length; index += 1) {
    const provider = providers[index] as StrictProvider;
    const providerId = `provider:slot:${index + 1}` as ProviderSlotId;
    const matchingAuth = auth.filter(entry => entry.providerId === provider.configuredId);
    const selectedAuth = matchingAuth.length === 1 ? matchingAuth[0] : undefined;
    const connection = safeOpenAIConnectionFrom(provider, selectedAuth);
    const connectionAvailable = connection !== undefined;
    roster.push(
      Object.freeze({
        providerId,
        providerKind: provider.kind,
        modelIds: provider.modelIds,
        connectionAvailable,
      }),
    );
    bySlot.set(
      providerId,
      Object.freeze({
        provider,
        connectionAvailable,
        ...(connection === undefined ? {} : connection),
      }),
    );
  }
  return Object.freeze({ roster: Object.freeze(roster), bySlot });
}

function safeOpenAIConnectionFrom(
  provider: StrictProvider,
  auth: StrictAuthEntry | undefined,
): SafeOpenAIConnectionMaterial | undefined {
  if (
    provider.kind !== 'openai' ||
    auth?.connectionMethod !== 'apiKey' ||
    auth.authenticated !== true ||
    !isSafeApiKey(auth.apiKey)
  ) {
    return undefined;
  }
  const providerEndpoint = safeHttpsEndpointFrom(provider.baseUrl);
  const authEndpoint = safeHttpsEndpointFrom(auth.baseUrl);
  if (
    !providerEndpoint.valid ||
    !authEndpoint.valid ||
    (providerEndpoint.value !== undefined &&
      authEndpoint.value !== undefined &&
      providerEndpoint.value !== authEndpoint.value)
  ) {
    return undefined;
  }
  if (auth.organization !== undefined && !isSafeOrganization(auth.organization)) {
    return undefined;
  }
  const baseUrl = providerEndpoint.value ?? authEndpoint.value;
  return Object.freeze({
    apiKey: auth.apiKey,
    ...(baseUrl === undefined ? {} : { baseUrl }),
    ...(auth.organization === undefined ? {} : { organization: auth.organization }),
  });
}

function safeHttpsEndpointFrom(
  value: string | undefined,
): Readonly<{ readonly valid: boolean; readonly value?: string }> {
  if (value === undefined) return Object.freeze({ valid: true });
  if (
    value.length === 0 ||
    value !== value.trim() ||
    utf8ByteLength(value) > MAXIMUM_BASE_URL_UTF8_BYTES ||
    hasControlCharacter(value)
  ) {
    return Object.freeze({ valid: false });
  }
  try {
    const endpoint = new URL(value);
    if (
      endpoint.protocol !== 'https:' ||
      endpoint.username !== '' ||
      endpoint.password !== '' ||
      endpoint.hostname === '' ||
      isNonGlobalHostname(endpoint.hostname)
    ) {
      return Object.freeze({ valid: false });
    }
    return Object.freeze({ valid: true, value });
  } catch {
    return Object.freeze({ valid: false });
  }
}

function isNonGlobalHostname(value: string): boolean {
  const hostname = value.toLowerCase().replace(/^\[/u, '').replace(/\]$/u, '').replace(/\.$/u, '');
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Address = ipv4AddressFrom(hostname);
  if (ipv4Address !== undefined) return !isGlobalIpv4Address(ipv4Address);
  if (!hostname.includes(':')) return false;
  const ipv6Groups = ipv6GroupsFrom(hostname);
  return ipv6Groups === undefined || !isGlobalIpv6Address(ipv6Groups);
}

function ipv4AddressFrom(value: string): number | undefined {
  const octets = value.split('.');
  if (octets.length !== 4 || octets.some(octet => !/^\d{1,3}$/u.test(octet))) return undefined;
  const numbers = octets.map(Number);
  if (numbers.some(octet => octet < 0 || octet > 255)) return undefined;
  return (
    (numbers[0] as number) * 2 ** 24 +
    (numbers[1] as number) * 2 ** 16 +
    (numbers[2] as number) * 2 ** 8 +
    (numbers[3] as number)
  );
}

function isGlobalIpv4Address(address: number): boolean {
  const nonGlobalPrefixes: readonly (readonly [number, number])[] = [
    [0x00000000, 8],
    [0x0a000000, 8],
    [0x64400000, 10],
    [0x7f000000, 8],
    [0xa9fe0000, 16],
    [0xac100000, 12],
    [0xc0000000, 24],
    [0xc0000200, 24],
    [0xc0586300, 24],
    [0xc0a80000, 16],
    [0xc6120000, 15],
    [0xc6336400, 24],
    [0xcb007100, 24],
    [0xe0000000, 4],
    [0xf0000000, 4],
  ];
  return !nonGlobalPrefixes.some(([base, prefixLength]) =>
    addressMatchesIpv4Prefix(address, base, prefixLength),
  );
}

function addressMatchesIpv4Prefix(address: number, base: number, prefixLength: number): boolean {
  const blockSize = 2 ** (32 - prefixLength);
  return Math.floor(address / blockSize) === Math.floor(base / blockSize);
}

function ipv6GroupsFrom(value: string): readonly number[] | undefined {
  if (!/^[0-9a-f:]+$/u.test(value) || value.indexOf('::') !== value.lastIndexOf('::')) {
    return undefined;
  }
  const compressionIndex = value.indexOf('::');
  if (compressionIndex < 0) return ipv6ExplicitGroupsFrom(value, 8);
  const left = ipv6ExplicitGroupsFrom(value.slice(0, compressionIndex));
  const right = ipv6ExplicitGroupsFrom(value.slice(compressionIndex + 2));
  if (left === undefined || right === undefined) return undefined;
  const omittedGroupCount = 8 - left.length - right.length;
  if (omittedGroupCount < 1) return undefined;
  return [...left, ...Array.from({ length: omittedGroupCount }, () => 0), ...right];
}

function ipv6ExplicitGroupsFrom(
  value: string,
  expectedCount?: number,
): readonly number[] | undefined {
  if (value === '') return expectedCount === undefined ? [] : undefined;
  const groups = value.split(':');
  if (
    (expectedCount !== undefined && groups.length !== expectedCount) ||
    groups.some(group => !/^[0-9a-f]{1,4}$/u.test(group))
  ) {
    return undefined;
  }
  return groups.map(group => Number.parseInt(group, 16));
}

function isGlobalIpv6Address(groups: readonly number[]): boolean {
  if (groups.length !== 8) return false;
  const first = groups[0] as number;
  const second = groups[1] as number;
  if (first < 0x2000 || first > 0x3fff) return false;
  if (first === 0x2001 && (second <= 0x01ff || second === 0x0db8)) return false;
  if (first === 0x2002) return false;
  if (first === 0x3fff && second <= 0x0fff) return false;
  return true;
}

function isSafeApiKey(value: string | undefined): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value === value.trim() &&
    utf8ByteLength(value) <= MAXIMUM_API_KEY_UTF8_BYTES &&
    !hasControlCharacter(value)
  );
}

function isSafeOrganization(value: string): boolean {
  return (
    value.length > 0 &&
    value === value.trim() &&
    utf8ByteLength(value) <= MAXIMUM_OPTIONAL_TEXT_UTF8_BYTES &&
    !hasControlCharacter(value)
  );
}

function selectedModelMaterialFrom(
  selected: SelectedPrivateMaterial,
  runtimeRouteSession: RuntimeRouteSession,
): PromptRunCommunicationSelectedModelMaterial {
  const provider = Object.freeze({
    id: selected.configuredId,
    kind: selected.kind,
    models: Object.freeze([selected.modelId] as const),
    ...(selected.baseUrl === undefined ? {} : { baseUrl: selected.baseUrl }),
  });
  const auth = Object.freeze({
    providerId: selected.configuredId,
    connectionMethod: 'apiKey' as const,
    authenticated: true as const,
    apiKey: selected.apiKey,
    ...(selected.baseUrl === undefined ? {} : { baseUrl: selected.baseUrl }),
    ...(selected.organization === undefined ? {} : { organization: selected.organization }),
  });
  return Object.freeze({
    providers: Object.freeze([provider] as const),
    auth: Object.freeze([auth] as const),
    preferredProviderId: selected.configuredId,
    preferredModel: selected.modelId,
    preferredReasoningEffort: 'low' as const,
    transcript: selected.transcript,
    runtimeRouteSession,
  });
}

function transcriptMaterialFrom(value: unknown):
  | Readonly<{
      readonly transcript: PromptRunCommunicationTranscript;
      readonly inputUtf8Bytes: number;
    }>
  | undefined {
  const transcript = strictRecordSnapshot(value, ['messages'], ['system']);
  if (!transcript) return undefined;
  let total = 0;
  if (hasOwn(transcript, 'system')) {
    if (transcript.system !== undefined) {
      if (!isTranscriptText(transcript.system)) return undefined;
      total += utf8ByteLength(transcript.system);
    }
  }
  const messages = strictArraySnapshot(transcript.messages, MAXIMUM_MESSAGE_COUNT);
  if (!messages) return undefined;
  const canonicalMessages: PromptRunCommunicationTranscriptMessage[] = [];
  for (let messageIndex = 0; messageIndex < messages.length; messageIndex += 1) {
    const message = strictRecordSnapshot(messages[messageIndex], MESSAGE_KEYS);
    if (
      !message ||
      (message.role !== 'user' && message.role !== 'assistant') ||
      !isTranscriptText(message.content)
    ) {
      return undefined;
    }
    total += utf8ByteLength(message.content);
    canonicalMessages.push(
      Object.freeze({
        role: message.role,
        content: message.content,
      }),
    );
  }
  if (!Number.isSafeInteger(total)) return undefined;
  const canonicalTranscript = Object.freeze({
    ...(hasOwn(transcript, 'system') ? { system: transcript.system as string | undefined } : {}),
    messages: Object.freeze(canonicalMessages),
  });
  return Object.freeze({ transcript: canonicalTranscript, inputUtf8Bytes: total });
}

function ownerReadyDecisionFrom(value: unknown): OwnerReadyDecision | undefined {
  const ready = strictRecordSnapshot(value, READY_KEYS);
  if (!ready) return undefined;
  const workspace = strictRecordSnapshot(ready.workspace, ['status']);
  const capabilityIds = strictArraySnapshot(ready.capabilityIds, 1);
  const limits = strictRecordSnapshot(ready.limits, [
    'maximumInputUtf8Bytes',
    'maximumChargedModelInvocationAttempts',
    'maximumRetryCount',
    'maximumWorkerCount',
    'maximumLoopCount',
    'maximumParallelism',
    'invocationAllowanceConsumption',
    'cancellationRefund',
    'fallbackGeneration',
  ]);
  if (
    ready.status !== 'ready' ||
    ready.policyVersion !== 'runtime-mode-policy-v1' ||
    ready.catalogVersion !== 'runtime-mode-model-catalog-v1' ||
    !isProviderSlotId(ready.providerId) ||
    (ready.providerKind !== 'anthropic' && ready.providerKind !== 'openai') ||
    !isCatalogModelId(ready.modelId) ||
    ready.modelTier !== 'small' ||
    ready.reasoningEffort !== 'low' ||
    ready.workflow !== 'direct' ||
    ready.enforcementPosture !== 'enforced' ||
    workspace?.status !== 'not_requested' ||
    capabilityIds?.length !== 1 ||
    capabilityIds[0] !== 'model.generate' ||
    !limits ||
    limits.maximumInputUtf8Bytes !== 8_000 ||
    limits.maximumChargedModelInvocationAttempts !== 1 ||
    limits.maximumRetryCount !== 0 ||
    limits.maximumWorkerCount !== 0 ||
    limits.maximumLoopCount !== 0 ||
    limits.maximumParallelism !== 1 ||
    limits.invocationAllowanceConsumption !== 'immediately_before_conduct' ||
    limits.cancellationRefund !== 'forbidden' ||
    limits.fallbackGeneration !== 'forbidden' ||
    ready.zeroGrant !== true ||
    ready.hardSafety !== 'preserved' ||
    ready.finalEdgeEnforcement !== 'required'
  ) {
    return undefined;
  }
  return Object.freeze({
    status: 'ready',
    policyVersion: 'runtime-mode-policy-v1',
    catalogVersion: 'runtime-mode-model-catalog-v1',
    providerId: ready.providerId,
    providerKind: ready.providerKind,
    modelId: ready.modelId,
    modelTier: 'small',
    reasoningEffort: 'low',
    workflow: 'direct',
    enforcementPosture: 'enforced',
    workspace: Object.freeze({ status: 'not_requested' }),
    capabilityIds: Object.freeze(['model.generate'] as const),
    limits: Object.freeze({
      maximumInputUtf8Bytes: 8_000,
      maximumChargedModelInvocationAttempts: 1,
      maximumRetryCount: 0,
      maximumWorkerCount: 0,
      maximumLoopCount: 0,
      maximumParallelism: 1,
      invocationAllowanceConsumption: 'immediately_before_conduct',
      cancellationRefund: 'forbidden',
      fallbackGeneration: 'forbidden',
    }),
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  });
}

function validOwnerUnavailable(value: Readonly<Record<string, unknown>>): boolean {
  return (
    value.status === 'unavailable' &&
    value.policyVersion === 'runtime-mode-policy-v1' &&
    value.catalogVersion === 'runtime-mode-model-catalog-v1' &&
    (value.reason === 'input_material_invalid' ||
      value.reason === 'owner_profile_invalid' ||
      value.reason === 'provider_roster_invalid' ||
      value.reason === 'input_limit_exceeded' ||
      value.reason === 'catalog_model_unavailable')
  );
}

function unavailable(
  reason: PromptRunCommunicationModelPreparationUnavailableReason,
): PromptRunCommunicationModelPreparationUnavailable {
  return Object.freeze({ status: 'unavailable', reason });
}

function strictRecordSnapshot(
  value: unknown,
  requiredKeys: readonly string[],
  optionalKeys: readonly string[] = [],
): Readonly<Record<string, unknown>> | undefined {
  if (
    typeof value !== 'object' ||
    value === null ||
    Reflect.getPrototypeOf(value) !== Object.prototype
  ) {
    return undefined;
  }
  const keys = Reflect.ownKeys(value);
  const allowed = [...requiredKeys, ...optionalKeys];
  if (
    keys.some(key => typeof key !== 'string' || !allowed.includes(key)) ||
    requiredKeys.some(key => !keys.includes(key))
  ) {
    return undefined;
  }
  const snapshot: Record<string, unknown> = {};
  for (const key of keys) {
    if (typeof key !== 'string') return undefined;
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

function hasOwn(value: Readonly<Record<string, unknown>>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function isProviderKind(value: unknown): value is ProviderKind {
  return value === 'anthropic' || value === 'openai' || value === 'ollama';
}

function isConnectionMethod(
  value: unknown,
): value is NonNullable<ModelAuthEntry['connectionMethod']> {
  return value === 'apiKey' || value === 'cli' || value === 'cloudSignin' || value === 'localHttp';
}

function isReasoningEffort(
  value: unknown,
): value is NonNullable<ModelAuthEntry['reasoningEffort']> {
  return value === 'low' || value === 'medium' || value === 'high';
}

function isProviderSlotId(value: unknown): value is ProviderSlotId {
  if (typeof value !== 'string' || !value.startsWith('provider:slot:')) return false;
  const slot = Number(value.slice('provider:slot:'.length));
  return (
    Number.isInteger(slot) &&
    slot >= 1 &&
    slot <= MAXIMUM_PROVIDER_COUNT &&
    value === `provider:slot:${slot}`
  );
}

function isCatalogModelId(value: unknown): value is OwnerReadyDecision['modelId'] {
  return (
    value === 'claude-haiku-4-5-20251001' || value === 'codex-mini-latest' || value === 'o4-mini'
  );
}

function isIdentifier(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value === value.trim() &&
    utf8ByteLength(value) <= MAXIMUM_IDENTIFIER_UTF8_BYTES &&
    !hasControlCharacter(value)
  );
}

function isOptionalIdentifier(value: unknown): value is string | undefined {
  return value === undefined || isIdentifier(value);
}

function isOptionalApiKey(value: unknown): value is string | undefined {
  return (
    value === undefined ||
    (typeof value === 'string' && utf8ByteLength(value) <= MAXIMUM_API_KEY_UTF8_BYTES)
  );
}

function isOptionalBoundedText(
  value: unknown,
  maximumUtf8Bytes: number,
): value is string | undefined {
  return (
    value === undefined || (typeof value === 'string' && utf8ByteLength(value) <= maximumUtf8Bytes)
  );
}

function isTranscriptText(value: unknown): value is string {
  return typeof value === 'string' && utf8ByteLength(value) <= MAXIMUM_TRANSCRIPT_ITEM_UTF8_BYTES;
}

function hasControlCharacter(value: string): boolean {
  for (const character of value) {
    const codePoint = character.codePointAt(0);
    if (codePoint !== undefined && (codePoint <= 0x1f || codePoint === 0x7f)) return true;
  }
  return false;
}

function compareCodePoints(left: string, right: string): number {
  let leftOffset = 0;
  let rightOffset = 0;
  while (leftOffset < left.length && rightOffset < right.length) {
    const leftCodePoint = left.codePointAt(leftOffset) as number;
    const rightCodePoint = right.codePointAt(rightOffset) as number;
    if (leftCodePoint !== rightCodePoint) return leftCodePoint - rightCodePoint;
    leftOffset += leftCodePoint > 0xffff ? 2 : 1;
    rightOffset += rightCodePoint > 0xffff ? 2 : 1;
  }
  return left.length - right.length;
}

function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}
