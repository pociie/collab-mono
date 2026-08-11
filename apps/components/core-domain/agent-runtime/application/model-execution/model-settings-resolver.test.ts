import { describe, expect, it } from 'vitest';
import {
  ExecutableModelResolver,
  resolveExecutableModel,
  type ExecutableModelSelectionInputAssembly,
} from './model-settings-resolver.js';

// Compatibility observations only: these historical ids are not model-policy
// classifications and do not establish a runtime default.
const historicalModelFixtures = [
  {
    provider: {
      id: 'claude',
      kind: 'anthropic' as const,
      models: ['claude-sonnet-4-6', 'claude-opus-4-8', 'claude-haiku-4-5-20251001'],
    },
    credential: {
      providerId: 'anthropic',
      apiKey: 'anthropic-key',
      selectedModel: 'claude-opus-4-8',
    },
    expectedModel: 'claude-opus-4-8',
  },
  {
    provider: {
      id: 'codex',
      kind: 'openai' as const,
      models: ['gpt-5.5', 'codex-mini-latest', 'o3', 'o4-mini'],
    },
    credential: {
      providerId: 'openai',
      authenticated: true,
      selectedModel: 'gpt-5.5',
    },
    expectedModel: 'gpt-5.5',
  },
  {
    provider: {
      id: 'ollama',
      kind: 'ollama' as const,
      models: ['gemma4:31b-cloud'],
    },
    credential: {
      providerId: 'ollama-local',
      selectedModel: 'gemma4:31b-cloud',
    },
    expectedModel: 'gemma4:31b-cloud',
  },
] as const;

describe('resolveExecutableModel', () => {
  it('keeps the executable model resolution contract while delegating selection material to the domain', () => {
    const resolution = resolveExecutableModel({
      providers: [
        {
          id: 'openai-main',
          kind: 'openai',
          models: ['gpt-5.1', 'gpt-5.5'],
        },
      ],
      credentials: [
        {
          providerId: 'codex',
          authenticated: true,
          selectedModel: 'gpt-5.1',
          reasoningEffort: 'medium',
        },
      ],
      preferredModel: 'gpt-5.5',
      preferredReasoningEffort: 'high',
    });

    expect(resolution).toEqual({
      ok: true,
      config: {
        providerId: 'openai-main',
        providerKind: 'openai',
        model: 'gpt-5.5',
        connection: {
          method: 'cli',
          authenticated: true,
        },
        reasoningEffort: 'high',
      },
    });
  });

  it('keeps unavailable model resolution failures in the public application contract', () => {
    const resolution = resolveExecutableModel({
      providers: [
        {
          id: 'openai-main',
          kind: 'openai',
          models: ['gpt-5.5'],
        },
      ],
      credentials: [],
    });

    expect(resolution).toEqual({
      ok: false,
      reason: 'model_connection_unavailable',
      message: 'openai-main 모델 연결이 인증되지 않았습니다.',
    });
  });

  it('keeps missing-provider and empty-model failures in the public application contract', () => {
    expect(
      resolveExecutableModel({
        providers: [],
        credentials: [],
      }),
    ).toEqual({
      ok: false,
      reason: 'provider_not_configured',
      message: 'Preset 설정에서 AI 모델 제공자를 구성해 주세요.',
    });

    expect(
      resolveExecutableModel({
        providers: [
          {
            id: 'openai-main',
            kind: 'openai',
            models: [],
          },
        ],
        credentials: [
          {
            providerId: 'codex',
            authenticated: true,
          },
        ],
      }),
    ).toEqual({
      ok: false,
      reason: 'model_not_configured',
      message: 'openai-main 모델 목록이 비어 있습니다.',
    });
  });

  it('resolves a preferred provider alias before earlier configured providers', () => {
    const resolution = resolveExecutableModel({
      providers: [
        {
          id: 'claude-main',
          kind: 'anthropic',
          models: ['claude-opus'],
        },
        {
          id: 'openai-main',
          kind: 'openai',
          models: ['gpt-5.5'],
        },
      ],
      credentials: [
        {
          providerId: 'claude',
          apiKey: 'anthropic-key',
        },
        {
          providerId: 'openai',
          authenticated: true,
        },
      ],
      preferredProviderId: 'openai',
      preferredModel: 'gpt-5.5',
    });

    expect(resolution).toEqual({
      ok: true,
      config: {
        providerId: 'openai-main',
        providerKind: 'openai',
        model: 'gpt-5.5',
        connection: {
          method: 'cli',
          authenticated: true,
        },
      },
    });
  });

  it('uses configured reasoning only when no requested effort is supplied', () => {
    const configured = resolveExecutableModel({
      providers: [
        {
          id: 'openai-main',
          kind: 'openai',
          models: ['gpt-5.5'],
        },
      ],
      credentials: [
        {
          providerId: 'codex',
          authenticated: true,
          reasoningEffort: 'low',
        },
      ],
    });

    expect(configured).toMatchObject({
      ok: true,
      config: {
        reasoningEffort: 'low',
      },
    });

    const omitted = resolveExecutableModel({
      providers: [
        {
          id: 'openai-main',
          kind: 'openai',
          models: ['gpt-5.5'],
        },
      ],
      credentials: [
        {
          providerId: 'codex',
          authenticated: true,
        },
      ],
    });

    expect(omitted).toEqual({
      ok: true,
      config: {
        providerId: 'openai-main',
        providerKind: 'openai',
        model: 'gpt-5.5',
        connection: {
          method: 'cli',
          authenticated: true,
        },
        reasoningEffort: undefined,
      },
    });
  });

  it.each(historicalModelFixtures)(
    'preserves historical $provider.kind model ids without inferring a default',
    ({ provider, credential, expectedModel }) => {
      const resolution = resolveExecutableModel({
        providers: [provider],
        credentials: [credential],
      });

      expect(resolution).toMatchObject({
        ok: true,
        config: {
          providerId: provider.id,
          providerKind: provider.kind,
          model: expectedModel,
        },
      });
    },
  );

  it('resolves executable model through an injected selection input assembler', () => {
    const received: unknown[] = [];
    const inputAssembler: ExecutableModelSelectionInputAssembly = {
      assemble(input) {
        received.push(input);
        return {
          providers: input.providers,
          credentials: input.credentials,
          preferredProviderId: 'ollama-local',
          preferredModel: 'llama3.1',
          defaultLocalBaseUrl: 'http://127.0.0.1:11434',
        };
      },
    };

    const resolution = new ExecutableModelResolver(inputAssembler).resolve({
      providers: [
        {
          id: 'openai-main',
          kind: 'openai',
          models: ['gpt-5.5'],
        },
        {
          id: 'ollama-local',
          kind: 'ollama',
          models: ['llama3.1'],
        },
      ],
      credentials: [],
      preferredProviderId: 'openai-main',
      preferredModel: 'gpt-5.5',
    });

    expect(received).toEqual([
      expect.objectContaining({
        preferredProviderId: 'openai-main',
        preferredModel: 'gpt-5.5',
      }),
    ]);
    expect(resolution).toEqual({
      ok: true,
      config: {
        providerId: 'ollama-local',
        providerKind: 'ollama',
        model: 'llama3.1',
        connection: {
          method: 'localHttp',
          baseUrl: 'http://127.0.0.1:11434',
        },
      },
    });
  });
});
