import { describe, expect, it } from 'vitest';
import {
  ExecutableModelResolver,
  resolveExecutableModel,
  type ExecutableModelSelectionInputAssembly,
} from './model-settings-resolver.js';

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

    expect(received).toEqual([expect.objectContaining({
      preferredProviderId: 'openai-main',
      preferredModel: 'gpt-5.5',
    })]);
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
