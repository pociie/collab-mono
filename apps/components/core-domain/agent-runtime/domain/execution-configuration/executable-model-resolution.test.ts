import { describe, expect, it } from 'vitest';
import { ExecutableModelSelection } from './executable-model-resolution.js';

describe('ExecutableModelSelection', () => {
  it('selects the first executable provider without exposing mutable connection material', () => {
    const selection = ExecutableModelSelection.from({
      providers: [
        {
          id: 'anthropic-main',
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
          providerId: 'openai',
          apiKey: 'secret',
          reasoningEffort: 'high',
        },
      ],
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    });

    const snapshot = selection.snapshot();
    expect(snapshot).toMatchObject({
      accepted: true,
      providerId: 'openai-main',
      providerKind: 'openai',
      model: 'gpt-5.5',
      connection: {
        method: 'apiKey',
        apiKey: 'secret',
      },
      reasoningEffort: 'high',
    });

    if (snapshot.accepted && snapshot.connection.method === 'apiKey') {
      (snapshot.connection as { apiKey: string }).apiKey = 'mutated';
    }

    expect(selection.snapshot()).toMatchObject({
      accepted: true,
      connection: {
        method: 'apiKey',
        apiKey: 'secret',
      },
    });
  });

  it('uses preferred provider and preferred model when executable', () => {
    const selection = ExecutableModelSelection.from({
      providers: [
        {
          id: 'openai-main',
          kind: 'openai',
          models: ['gpt-5.1', 'gpt-5.5'],
        },
        {
          id: 'ollama-main',
          kind: 'ollama',
          models: ['qwen'],
        },
      ],
      credentials: [
        {
          providerId: 'codex',
          authenticated: true,
        },
      ],
      preferredProviderId: 'openai-main',
      preferredModel: 'gpt-5.5',
      preferredReasoningEffort: 'high',
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    });

    expect(selection.snapshot()).toEqual({
      accepted: true,
      providerId: 'openai-main',
      providerKind: 'openai',
      model: 'gpt-5.5',
      connection: {
        method: 'cli',
        authenticated: true,
      },
      reasoningEffort: 'high',
    });
  });

  it('keeps an executable preferred provider narrow instead of falling back to another provider', () => {
    const selection = ExecutableModelSelection.from({
      providers: [
        {
          id: 'anthropic-main',
          kind: 'anthropic',
          models: ['claude-opus-4-8'],
        },
        {
          id: 'openai-main',
          kind: 'openai',
          models: ['gpt-5.5'],
        },
      ],
      credentials: [
        {
          providerId: 'anthropic',
          apiKey: 'anthropic-key',
        },
      ],
      preferredProviderId: 'openai',
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    });

    expect(selection.snapshot()).toEqual({
      accepted: false,
      reason: 'model_connection_unavailable',
      message: 'openai-main 모델 연결이 인증되지 않았습니다.',
    });
  });

  it('keeps configured provider order when the preferred provider is unknown', () => {
    const selection = ExecutableModelSelection.from({
      providers: [
        {
          id: 'anthropic-main',
          kind: 'anthropic',
          models: ['claude-opus-4-8'],
        },
        {
          id: 'openai-main',
          kind: 'openai',
          models: ['gpt-5.5'],
        },
      ],
      credentials: [
        {
          providerId: 'anthropic',
          apiKey: 'anthropic-key',
        },
        {
          providerId: 'openai',
          apiKey: 'openai-key',
        },
      ],
      preferredProviderId: 'unknown-provider',
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    });

    expect(selection.snapshot()).toMatchObject({
      accepted: true,
      providerId: 'anthropic-main',
      model: 'claude-opus-4-8',
    });
  });

  it('uses the first matching credential in configured order', () => {
    const selection = ExecutableModelSelection.from({
      providers: [
        {
          id: 'openai-main',
          kind: 'openai',
          models: ['o3', 'gpt-5.5'],
        },
      ],
      credentials: [
        {
          providerId: 'openai',
          apiKey: 'first-key',
          selectedModel: 'o3',
          reasoningEffort: 'low',
        },
        {
          providerId: 'openai-main',
          apiKey: 'later-exact-key',
          selectedModel: 'gpt-5.5',
          reasoningEffort: 'high',
        },
      ],
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    });

    expect(selection.snapshot()).toEqual({
      accepted: true,
      providerId: 'openai-main',
      providerKind: 'openai',
      model: 'o3',
      connection: {
        method: 'apiKey',
        apiKey: 'first-key',
        baseUrl: undefined,
        organization: undefined,
      },
      reasoningEffort: 'low',
    });
  });

  it('falls back to the first roster model when a requested model is unavailable', () => {
    const selection = ExecutableModelSelection.from({
      providers: [
        {
          id: 'openai-main',
          kind: 'openai',
          models: ['o3', 'gpt-5.5'],
        },
      ],
      credentials: [
        {
          providerId: 'codex',
          authenticated: true,
          selectedModel: 'gpt-5.5',
        },
      ],
      preferredModel: 'unavailable-model',
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    });

    expect(selection.snapshot()).toMatchObject({
      accepted: true,
      model: 'o3',
    });
  });

  it('selects accepted and rejected executable model paths without exposing flag branching to callers', () => {
    type SelectionPath =
      | {
          readonly path: 'accepted';
          readonly providerId: string;
          readonly model?: string;
        }
      | {
          readonly path: 'rejected';
          readonly reason: string;
          readonly message?: string;
        };

    const accepted = ExecutableModelSelection.from({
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
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    }).select<SelectionPath>({
      accepted: snapshot => ({
        path: 'accepted' as const,
        providerId: snapshot.providerId,
        model: snapshot.model,
      }),
      rejected: snapshot => ({
        path: 'rejected' as const,
        reason: snapshot.reason,
      }),
    });

    const rejected = ExecutableModelSelection.from({
      providers: [],
      credentials: [],
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    }).select<SelectionPath>({
      accepted: snapshot => ({
        path: 'accepted' as const,
        providerId: snapshot.providerId,
      }),
      rejected: snapshot => ({
        path: 'rejected' as const,
        reason: snapshot.reason,
        message: snapshot.message,
      }),
    });

    expect(accepted).toEqual({
      path: 'accepted',
      providerId: 'openai-main',
      model: 'gpt-5.5',
    });
    expect(rejected).toEqual({
      path: 'rejected',
      reason: 'provider_not_configured',
      message: 'Preset 설정에서 AI 모델 제공자를 구성해 주세요.',
    });
  });

  it('describes missing provider configuration as selection failure material', () => {
    const selection = ExecutableModelSelection.from({
      providers: [],
      credentials: [],
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    });

    expect(selection.snapshot()).toEqual({
      accepted: false,
      reason: 'provider_not_configured',
      message: 'Preset 설정에서 AI 모델 제공자를 구성해 주세요.',
    });
  });

  it('keeps the last provider failure when no executable model is found', () => {
    const selection = ExecutableModelSelection.from({
      providers: [
        {
          id: 'openai-main',
          kind: 'openai',
          models: ['gpt-5.5'],
        },
        {
          id: 'anthropic-main',
          kind: 'anthropic',
          models: [],
        },
      ],
      credentials: [
        {
          providerId: 'anthropic',
          authenticated: true,
        },
      ],
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    });

    expect(selection.snapshot()).toEqual({
      accepted: false,
      reason: 'model_not_configured',
      message: 'anthropic-main 모델 목록이 비어 있습니다.',
    });
  });
});
