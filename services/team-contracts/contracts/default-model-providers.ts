import type { ModelProvider } from './agent-settings.js';

export const DEFAULT_MODEL_PROVIDERS: readonly ModelProvider[] = [
  {
    id: 'claude',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    models: ['claude-sonnet-4-6', 'claude-opus-4-8', 'claude-haiku-4-5-20251001'],
  },
  {
    id: 'codex',
    kind: 'openai',
    models: ['gpt-5.5', 'codex-mini-latest', 'o3', 'o4-mini'],
  },
  {
    id: 'ollama',
    kind: 'ollama',
    models: [
      'gemma4:31b-cloud',
    ],
  },
] as const;

export function defaultModelProviders(): ModelProvider[] {
  return DEFAULT_MODEL_PROVIDERS.map(provider => ({
    ...provider,
    models: [...provider.models],
  }));
}
