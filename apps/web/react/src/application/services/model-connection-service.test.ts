import { describe, expect, it } from 'vitest';
import { cliModelCatalogPatch, initialConnection } from './model-connection-service.js';

describe('cliModelCatalogPatch', () => {
  it('replaces a stale static Codex model with the account catalog default', () => {
    expect(
      cliModelCatalogPatch('codex', initialConnection('codex'), {
        found: true,
        authenticated: true,
        modelCatalog: {
          availableModels: ['gpt-account-default', 'gpt-account-option'],
          selectedModel: 'gpt-account-default',
          revision: 'catalog-1',
        },
      }),
    ).toEqual({
      availableModels: ['gpt-account-default', 'gpt-account-option'],
      selectedModel: 'gpt-account-default',
      modelCatalogRevision: 'catalog-1',
    });
  });

  it('preserves an explicit selection only while the account catalog still exposes it', () => {
    expect(
      cliModelCatalogPatch(
        'codex',
        { ...initialConnection('codex'), selectedModel: 'gpt-account-option' },
        {
          found: true,
          authenticated: true,
          modelCatalog: {
            availableModels: ['gpt-account-default', 'gpt-account-option'],
            selectedModel: 'gpt-account-default',
            revision: 'catalog-2',
          },
        },
      ).selectedModel,
    ).toBe('gpt-account-option');
  });
});
