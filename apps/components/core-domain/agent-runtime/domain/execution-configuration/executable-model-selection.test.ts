import { describe, expect, it } from 'vitest';
import {
  ExecutionModelCandidate,
  ExecutionModelCredentialCatalog,
  ExecutionModelLocalEndpoint,
  ExecutionModelProviderAliases,
  ExecutionModelProviderRoster,
} from './executable-model-selection.js';

describe('ExecutionModelLocalEndpoint', () => {
  it('owns the default local Ollama model endpoint', () => {
    expect(ExecutionModelLocalEndpoint.ollama().baseUrl()).toBe('http://localhost:11434/v1');
  });
});

describe('ExecutionModelProviderAliases', () => {
  it('names OpenAI provider credential aliases without exposing mutable internal aliases', () => {
    const aliases = ExecutionModelProviderAliases.from({
      providerId: 'openai-main',
      providerKind: 'openai',
    });

    expect(aliases.aliases()).toEqual(['openai-main', 'codex', 'openai']);
    expect(aliases.includes('codex')).toBe(true);

    const firstRead = aliases.aliases();
    (firstRead as string[]).push('mutated');

    expect(aliases.aliases()).toEqual(['openai-main', 'codex', 'openai']);
  });

  it('names Anthropic and Ollama provider credential aliases', () => {
    expect(ExecutionModelProviderAliases.from({
      providerId: 'anthropic-main',
      providerKind: 'anthropic',
    }).aliases()).toEqual(['anthropic-main', 'claude', 'anthropic']);

    expect(ExecutionModelProviderAliases.from({
      providerId: 'ollama-main',
      providerKind: 'ollama',
    }).aliases()).toEqual(['ollama-main', 'ollama', 'ollama-local']);
  });
});

describe('ExecutionModelCredentialCatalog', () => {
  it('selects credentials through provider aliases without exposing catalog internals', () => {
    const catalog = ExecutionModelCredentialCatalog.from([
      { providerId: 'codex', selectedModel: 'gpt-5.5' },
      { providerId: 'claude', selectedModel: 'opus' },
    ]);

    const credential = catalog.credentialFor({
      providerId: 'openai-main',
      providerKind: 'openai',
    });
    expect(credential).toEqual({
      providerId: 'codex',
      selectedModel: 'gpt-5.5',
    });

    if (credential) {
      credential.selectedModel = 'mutated';
    }

    expect(catalog.credentialFor({
      providerId: 'openai-main',
      providerKind: 'openai',
    })).toEqual({
      providerId: 'codex',
      selectedModel: 'gpt-5.5',
    });
  });

  it('returns undefined when no credential matches provider aliases', () => {
    const catalog = ExecutionModelCredentialCatalog.from([
      { providerId: 'other-provider' },
    ]);

    expect(catalog.credentialFor({
      providerId: 'anthropic-main',
      providerKind: 'anthropic',
    })).toBeUndefined();
  });
});

describe('ExecutionModelCandidate', () => {
  it('selects the preferred model when it is available', () => {
    const candidate = ExecutionModelCandidate.from({
      availableModels: ['gpt-a', 'gpt-b'],
      preferredModel: 'gpt-b',
      selectedModel: 'gpt-a',
    });

    expect(candidate.configured()).toBe(true);
    expect(candidate.model()).toBe('gpt-b');
  });

  it('falls back to the first available model when the preferred model is unsupported', () => {
    const candidate = ExecutionModelCandidate.from({
      availableModels: ['gpt-a', 'gpt-b'],
      preferredModel: 'gpt-z',
      selectedModel: 'gpt-b',
    });

    expect(candidate.model()).toBe('gpt-a');
  });

  it('uses the credential selected model when no preferred model is given', () => {
    const candidate = ExecutionModelCandidate.from({
      availableModels: ['gpt-a', 'gpt-b'],
      selectedModel: 'gpt-b',
    });

    expect(candidate.model()).toBe('gpt-b');
  });

  it('represents an unconfigured model when no model is available', () => {
    const candidate = ExecutionModelCandidate.from({
      availableModels: [],
    });

    expect(candidate.configured()).toBe(false);
    expect(candidate.model()).toBeUndefined();
  });
});

describe('ExecutionModelProviderRoster', () => {
  const providers = [
    { id: 'openai-main', modelCount: 2 },
    { id: 'anthropic-main', modelCount: 1 },
  ] as const;

  it('narrows candidates to the preferred provider when it is configured', () => {
    const roster = ExecutionModelProviderRoster.from({
      providers,
      preferredProviderId: 'anthropic-main',
    });

    expect(roster.hasCandidates()).toBe(true);
    expect(roster.candidates()).toEqual([
      { id: 'anthropic-main', modelCount: 1 },
    ]);
  });

  it('narrows candidates through provider aliases when the preferred provider is an alias', () => {
    const roster = ExecutionModelProviderRoster.from({
      providers: [
        { id: 'claude-main', kind: 'anthropic', modelCount: 1 },
        { id: 'openai-main', kind: 'openai', modelCount: 2 },
      ],
      preferredProviderId: 'openai',
    });

    expect(roster.candidates()).toEqual([
      { id: 'openai-main', kind: 'openai', modelCount: 2 },
    ]);
  });

  it('keeps all providers when no preferred provider matches current configuration', () => {
    const roster = ExecutionModelProviderRoster.from({
      providers,
      preferredProviderId: 'missing-provider',
    });

    expect(roster.candidates()).toEqual([
      { id: 'openai-main', modelCount: 2 },
      { id: 'anthropic-main', modelCount: 1 },
    ]);
  });

  it('represents missing provider configuration and returns defensive candidate reads', () => {
    const roster = ExecutionModelProviderRoster.from({
      providers: [],
    });

    expect(roster.hasCandidates()).toBe(false);
    expect(roster.candidates()).toEqual([]);

    const configured = ExecutionModelProviderRoster.from({ providers });
    const firstRead = configured.candidates();
    (firstRead as Array<{ id: string; modelCount: number }>).push({
      id: 'mutated',
      modelCount: 99,
    });

    expect(configured.candidates()).toEqual([
      { id: 'openai-main', modelCount: 2 },
      { id: 'anthropic-main', modelCount: 1 },
    ]);
  });
});
