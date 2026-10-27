import type { ModelAuthEntry, ModelProvider } from '../../../domain/prompt-run/index.js';

const CONNECTION_METHODS = new Set<NonNullable<ModelAuthEntry['connectionMethod']>>([
  'apiKey',
  'cli',
  'cloudSignin',
  'localHttp',
]);

const CAPABILITIES = new Set<NonNullable<ModelAuthEntry['capabilities']>[number]>([
  'text.generate',
  'code.generate',
  'image.generate',
  'image.edit',
  'image.evaluate',
]);

/**
 * Anti-corruption projection for Admin's public model-connection catalog.
 *
 * Chat Gateway never accepts a browser-authored `authenticated` flag and never
 * consumes a public API-key value. Only a server-redacted ready connection with
 * the text capability and an allowlisted model becomes executable. API-key
 * execution needs a separate server-side credential lease; a redacted catalog
 * row alone is intentionally insufficient.
 */
export function projectModelConnectionsForChat(value: unknown): ModelAuthEntry[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(candidate => {
    if (!candidate || typeof candidate !== 'object') return [];
    const source = candidate as Record<string, unknown>;
    const providerId = stringValue(source.providerId);
    if (!providerId) return [];

    const connectionMethod = CONNECTION_METHODS.has(
      source.connectionMethod as NonNullable<ModelAuthEntry['connectionMethod']>,
    )
      ? (source.connectionMethod as NonNullable<ModelAuthEntry['connectionMethod']>)
      : undefined;
    const connectionRef = stringValue(source.connectionRef);
    const selectedModel = stringValue(source.selectedModel);
    const selectedReasoningEffort = reasoningEffort(source.reasoningEffort);
    const projectedToolPolicy = toolPolicy(source.toolPolicy);
    const checkedAt = stringValue(source.checkedAt);
    const baseUrl = stringValue(source.baseUrl);
    const availableModels = stringArray(source.availableModels);
    const capabilities = Array.isArray(source.capabilities)
      ? source.capabilities.filter(
          (capability): capability is NonNullable<ModelAuthEntry['capabilities']>[number] =>
            typeof capability === 'string' &&
            CAPABILITIES.has(capability as NonNullable<ModelAuthEntry['capabilities']>[number]),
        )
      : [];
    const readyForSelectedTextModel =
      source.credentialStatus === 'ready' &&
      capabilities.includes('text.generate') &&
      selectedModel !== undefined &&
      availableModels.includes(selectedModel);
    const localCredential = connectionMethod === 'cli' || connectionMethod === 'cloudSignin';

    return [
      {
        providerId,
        ...(connectionRef ? { connectionRef } : {}),
        ...(selectedModel ? { selectedModel } : {}),
        ...(selectedReasoningEffort ? { reasoningEffort: selectedReasoningEffort } : {}),
        ...(connectionMethod ? { connectionMethod } : {}),
        credentialStatus: credentialStatus(source.credentialStatus),
        capabilities,
        availableModels,
        authenticated: readyForSelectedTextModel && localCredential,
        ...(connectionMethod === 'localHttp' && baseUrl ? { baseUrl } : {}),
        ...(checkedAt ? { checkedAt } : {}),
        ...(projectedToolPolicy ? { toolPolicy: projectedToolPolicy } : {}),
      },
    ];
  });
}

export function mergeConnectionModelsIntoProviders(
  providers: readonly ModelProvider[],
  connections: readonly ModelAuthEntry[],
): ModelProvider[] {
  return providers.map(provider => {
    const connectionModels = connections.flatMap(connection =>
      providerAliases(provider).includes(connection.providerId) &&
      connection.credentialStatus === 'ready' &&
      connection.capabilities?.includes('text.generate')
        ? (connection.availableModels ?? [])
        : [],
    );
    return {
      ...provider,
      models: [...new Set([...provider.models, ...connectionModels])],
    };
  });
}

function providerAliases(provider: ModelProvider): readonly string[] {
  if (provider.kind === 'anthropic') return [provider.id, 'claude', 'anthropic'];
  if (provider.kind === 'openai') return [provider.id, 'codex', 'openai'];
  return [provider.id, 'ollama', 'ollama-local'];
}

function credentialStatus(value: unknown): NonNullable<ModelAuthEntry['credentialStatus']> {
  return value === 'ready' ||
    value === 'not_authenticated' ||
    value === 'missing' ||
    value === 'invalid' ||
    value === 'unavailable' ||
    value === 'migration_required'
    ? value
    : 'unknown';
}

function reasoningEffort(value: unknown): ModelAuthEntry['reasoningEffort'] {
  return value === 'low' || value === 'medium' || value === 'high' ? value : undefined;
}

function stringValue(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  return value.trim() || undefined;
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(stringValue).filter((item): item is string => Boolean(item)))];
}

function toolPolicy(value: unknown): ModelAuthEntry['toolPolicy'] | undefined {
  if (!isRecord(value)) return undefined;
  return {
    executionProfile: enumValue(value.executionProfile, ['strict', 'guided', 'loosePersonal']),
    webSearch: enumValue(value.webSearch, ['disabled', 'allowed']),
    browserFetch: enumValue(value.browserFetch, ['disabled', 'allowed']),
    fileRead: enumValue(value.fileRead, ['disabled', 'workspaceOnly', 'allowedRoots']),
    shellCommand: enumValue(value.shellCommand, ['disabled', 'readOnly', 'allowed']),
    workspaceEdit: enumValue(value.workspaceEdit, ['disabled', 'proposalOnly', 'allowed']),
    providerNativeTools: enumValue(value.providerNativeTools, ['disabled', 'allowed']),
    approvedRoots: boundedStringArray(value.approvedRoots),
    blockedPatterns: boundedStringArray(value.blockedPatterns),
  };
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
      .map(stringValue)
      .filter((item): item is string => typeof item === 'string' && item.length <= 512)
      .slice(0, 64),
  )];
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}
