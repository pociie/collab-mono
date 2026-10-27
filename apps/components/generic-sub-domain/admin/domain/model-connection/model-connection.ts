import type {
  ModelAuthEntry,
  WorkflowAIToolPolicy,
} from '../agent-settings/agent-settings.js';

export type ModelConnectionCapability = NonNullable<ModelAuthEntry['capabilities']>[number];

export function normalizePersistedModelAuthUpdate(input: {
  userId: string;
  existing: readonly ModelAuthEntry[];
  incoming: readonly ModelAuthEntry[];
}): ModelAuthEntry[] {
  const updated = input.incoming.map(incoming => {
    const previous = input.existing.find(
      entry =>
        entry.providerId === incoming.providerId &&
        (entry.connectionMethod ?? 'cli') === (incoming.connectionMethod ?? 'cli'),
    );
    const connectionMethod = incoming.connectionMethod ?? previous?.connectionMethod ?? 'cli';
    return {
      providerId: incoming.providerId,
      connectionRef:
        previous?.connectionRef ??
        modelConnectionRef(input.userId, incoming.providerId, connectionMethod),
      selectedModel: incoming.selectedModel ?? previous?.selectedModel,
      reasoningEffort: incoming.reasoningEffort ?? previous?.reasoningEffort,
      toolPolicy: normalizeWorkflowAIToolPolicy(incoming.toolPolicy ?? previous?.toolPolicy),
      connectionMethod,
      baseUrl: incoming.baseUrl ?? previous?.baseUrl,
      organization: incoming.organization ?? previous?.organization,
    };
  });
  const updatedKeys = new Set(updated.map(connectionKey));
  return [...updated, ...input.existing.filter(entry => !updatedKeys.has(connectionKey(entry)))];
}

export function normalizeWorkflowAIToolPolicy(value: unknown): WorkflowAIToolPolicy | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const source = value as Record<string, unknown>;
  return {
    executionProfile: enumValue(source.executionProfile, ['strict', 'guided', 'loosePersonal']),
    webSearch: enumValue(source.webSearch, ['disabled', 'allowed']),
    browserFetch: enumValue(source.browserFetch, ['disabled', 'allowed']),
    fileRead: enumValue(source.fileRead, ['disabled', 'workspaceOnly', 'allowedRoots']),
    shellCommand: enumValue(source.shellCommand, ['disabled', 'readOnly', 'allowed']),
    workspaceEdit: enumValue(source.workspaceEdit, ['disabled', 'proposalOnly', 'allowed']),
    providerNativeTools: enumValue(source.providerNativeTools, ['disabled', 'allowed']),
    approvedRoots: boundedStringArray(source.approvedRoots),
    blockedPatterns: boundedStringArray(source.blockedPatterns),
  };
}

export function redactModelAuthEntries(
  userId: string,
  entries: readonly ModelAuthEntry[],
): ModelAuthEntry[] {
  return entries.map(entry => {
    const { apiKey: _apiKey, ...publicEntry } = entry;
    const capabilities = capabilitiesFor(entry);
    const credentialStatus = credentialStatusFor(entry);
    return {
      ...publicEntry,
      connectionRef:
        entry.connectionRef ??
        modelConnectionRef(userId, entry.providerId, entry.connectionMethod ?? 'cli'),
      credentialStatus,
      capabilities,
      authenticated: credentialStatus === 'ready',
      availableModels: entry.availableModels ?? (entry.selectedModel ? [entry.selectedModel] : []),
    };
  });
}

export function modelConnectionRef(
  userId: string,
  providerId: string,
  method: NonNullable<ModelAuthEntry['connectionMethod']>,
): string {
  const owner = stableIdentifier(userId);
  return `model-connection:${owner}:${providerId}:${method}`;
}

export function capabilitiesFor(entry: ModelAuthEntry): ModelConnectionCapability[] {
  const method = entry.connectionMethod ?? 'cli';
  if (method === 'apiKey' && entry.providerId === 'openai' && cleanSecret(entry.apiKey)) {
    return [...new Set(entry.capabilities ?? [])];
  }
  if (method === 'cli') return ['text.generate', 'code.generate'];
  if (method === 'cloudSignin' || method === 'localHttp') return ['text.generate'];
  return [];
}

function credentialStatusFor(
  entry: ModelAuthEntry,
): NonNullable<ModelAuthEntry['credentialStatus']> {
  const method = entry.connectionMethod ?? 'cli';
  if (entry.credentialStatus === 'unavailable' || entry.credentialStatus === 'unknown') {
    return entry.credentialStatus;
  }
  if (method === 'apiKey') return cleanSecret(entry.apiKey) ? 'ready' : 'missing';
  if (entry.authenticated === true) return 'ready';
  if (entry.authenticated === false) return 'not_authenticated';
  return 'unknown';
}

function cleanSecret(value: string | undefined): string | undefined {
  const normalized = value?.trim();
  return normalized || undefined;
}

function connectionKey(entry: ModelAuthEntry): string {
  return `${entry.providerId}\u0000${entry.connectionMethod ?? 'cli'}`;
}

function stableIdentifier(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function enumValue<const TValue extends string>(
  value: unknown,
  allowed: readonly TValue[],
): TValue | undefined {
  return typeof value === 'string' && allowed.includes(value as TValue)
    ? (value as TValue)
    : undefined;
}

function boundedStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return [...new Set(
    value
      .filter((entry): entry is string => typeof entry === 'string')
      .map(entry => entry.trim())
      .filter(entry => entry.length > 0 && entry.length <= 512)
      .slice(0, 64),
  )];
}
