import type { WorkflowAIReasoningEffort } from '../ports/outbound/workflow-ai-client.js';

export type ModelProviderKind = 'anthropic' | 'openai' | 'ollama';

export type ModelConnectionMethod = 'apiKey' | 'cli' | 'cloudSignin' | 'localHttp';

export interface ModelExecutionProvider {
  readonly id: string;
  readonly kind: ModelProviderKind;
  readonly baseUrl?: string;
  readonly models: readonly string[];
}

export interface ModelExecutionCredential {
  readonly providerId: string;
  readonly apiKey?: string;
  readonly baseUrl?: string;
  readonly organization?: string;
  readonly selectedModel?: string;
  readonly connectionMethod?: ModelConnectionMethod;
  readonly authenticated?: boolean;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
}

export type ExecutableModelConnection =
  | {
      readonly method: 'apiKey';
      readonly apiKey: string;
      readonly baseUrl?: string;
      readonly organization?: string;
    }
  | {
      readonly method: 'localHttp';
      readonly baseUrl: string;
      readonly apiKey?: string;
    }
  | {
      readonly method: 'cli' | 'cloudSignin';
      readonly authenticated: true;
    };

export interface ExecutableModelConfig {
  readonly providerId: string;
  readonly providerKind: ModelProviderKind;
  readonly model: string;
  readonly connection: ExecutableModelConnection;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
}

export type ModelSettingsResolution =
  | { readonly ok: true; readonly config: ExecutableModelConfig }
  | { readonly ok: false; readonly reason: string; readonly message: string };

export interface ResolveExecutableModelInput {
  readonly providers: readonly ModelExecutionProvider[];
  readonly credentials: readonly ModelExecutionCredential[];
  readonly preferredProviderId?: string;
  readonly preferredModel?: string;
  readonly preferredReasoningEffort?: WorkflowAIReasoningEffort;
}

const DEFAULT_OLLAMA_BASE_URL = 'http://localhost:11434/v1';

function providerDefaultConnectionMethod(
  provider: ModelExecutionProvider,
  credential: ModelExecutionCredential | undefined,
): ModelConnectionMethod | undefined {
  if (credential?.connectionMethod) return credential.connectionMethod;
  if (credential?.apiKey) return 'apiKey';
  if (credential?.authenticated) {
    return provider.kind === 'ollama' ? 'cloudSignin' : 'cli';
  }
  if (provider.kind === 'ollama' || credential?.baseUrl || provider.baseUrl) return 'localHttp';
  return undefined;
}

function resolveConnection(
  provider: ModelExecutionProvider,
  credential: ModelExecutionCredential | undefined,
): ExecutableModelConnection | undefined {
  const method = providerDefaultConnectionMethod(provider, credential);

  if (method === 'apiKey' && credential?.apiKey) {
    return {
      method,
      apiKey: credential.apiKey,
      baseUrl: credential.baseUrl ?? provider.baseUrl,
      organization: credential.organization,
    };
  }

  if (method === 'localHttp') {
    return {
      method,
      baseUrl: credential?.baseUrl ?? provider.baseUrl ?? DEFAULT_OLLAMA_BASE_URL,
      apiKey: credential?.apiKey,
    };
  }

  if ((method === 'cli' || method === 'cloudSignin') && credential?.authenticated) {
    return { method, authenticated: true };
  }

  return undefined;
}

function modelSelected(
  provider: ModelExecutionProvider,
  credential: ModelExecutionCredential | undefined,
  preferredModel: string | undefined,
): string | undefined {
  const candidate = preferredModel ?? credential?.selectedModel ?? provider.models[0];
  if (!candidate) return undefined;
  return provider.models.includes(candidate) ? candidate : provider.models[0];
}

function providerCredentialAliases(provider: ModelExecutionProvider): readonly string[] {
  if (provider.kind === 'anthropic') return [provider.id, 'claude', 'anthropic'];
  if (provider.kind === 'openai') return [provider.id, 'codex', 'openai'];
  if (provider.kind === 'ollama') return [provider.id, 'ollama', 'ollama-local'];
  return [provider.id];
}

function credentialFor(
  provider: ModelExecutionProvider,
  credentials: readonly ModelExecutionCredential[],
): ModelExecutionCredential | undefined {
  const aliases = providerCredentialAliases(provider);
  return credentials.find(entry => aliases.includes(entry.providerId));
}

function executableModelResolved(
  provider: ModelExecutionProvider,
  credential: ModelExecutionCredential | undefined,
  input: ResolveExecutableModelInput,
): ModelSettingsResolution {
  const connection = resolveConnection(provider, credential);
  if (!connection) {
    return {
      ok: false,
      reason: 'model_connection_unavailable',
      message: `${provider.id} 모델 연결이 인증되지 않았습니다.`,
    };
  }

  const model = modelSelected(provider, credential, input.preferredModel);
  if (!model) {
    return {
      ok: false,
      reason: 'model_not_configured',
      message: `${provider.id} 모델 목록이 비어 있습니다.`,
    };
  }

  return {
    ok: true,
    config: {
      providerId: provider.id,
      providerKind: provider.kind,
      model,
      connection,
      reasoningEffort: input.preferredReasoningEffort ?? credential?.reasoningEffort,
    },
  };
}

export function resolveExecutableModel(input: ResolveExecutableModelInput): ModelSettingsResolution {
  const preferredProvider = input.preferredProviderId
    ? input.providers.find(provider => provider.id === input.preferredProviderId)
    : undefined;

  const providers = preferredProvider
    ? [preferredProvider]
    : input.providers;

  if (providers.length === 0) {
    return {
      ok: false,
      reason: 'provider_not_configured',
      message: 'Preset 설정에서 AI 모델 제공자를 구성해 주세요.',
    };
  }

  let lastFailure: ModelSettingsResolution | undefined;

  for (const provider of providers) {
    const credential = credentialFor(provider, input.credentials);
    const resolved = executableModelResolved(provider, credential, input);
    if (resolved.ok) return resolved;
    lastFailure = resolved;
  }

  return lastFailure ?? {
    ok: false,
    reason: 'model_connection_unavailable',
    message: '실행 가능한 AI 모델 연결을 찾지 못했습니다.',
  };
}
