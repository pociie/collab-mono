import { describe, expect, it } from 'vitest';
import { ModelCredentialVault } from './model-credential-vault.js';

describe('ModelCredentialVault', () => {
  it('keeps credentials owner-scoped, write-only and revocable', () => {
    const vault = new ModelCredentialVault();
    const stored = vault.storeOpenAiApiKey({
      userId: 'user-1',
      apiKey: ' sentinel-secret ',
      selectedModel: 'image-model',
      additionalModels: ['vision-model', 'image-model'],
      verification: {
        capabilities: ['image.generate', 'image.edit', 'image.evaluate'],
        availableModels: ['image-model', 'vision-model'],
        checkedAt: '2026-08-05T00:00:00.000Z',
        revision: 'model-access-1',
      },
    });

    expect(JSON.stringify(stored)).not.toContain('sentinel-secret');
    expect(vault.resolve('user-2', stored.connectionRef)).toBeUndefined();
    expect(vault.resolve('user-1', stored.connectionRef)?.secret).toBe('sentinel-secret');
    expect(vault.resolve('user-1', stored.connectionRef)?.availableModels).toEqual([
      'image-model',
      'vision-model',
    ]);
    expect(vault.resolve('user-1', stored.connectionRef)).toMatchObject({
      verified: true,
      capabilities: ['image.generate', 'image.edit', 'image.evaluate'],
      modelCatalogRevision: 'model-access-1',
    });
    vault.revoke('user-1', stored.connectionRef);
    expect(vault.resolve('user-1', stored.connectionRef)).toBeUndefined();
  });

  it('keeps an unprobed legacy credential unavailable to capability routing', () => {
    const vault = new ModelCredentialVault();
    const stored = vault.storeOpenAiApiKey({
      userId: 'user-1',
      apiKey: 'legacy-secret',
      selectedModel: 'legacy-model',
    });
    expect(vault.resolve('user-1', stored.connectionRef)).toMatchObject({
      verified: false,
      capabilities: [],
    });
  });
});
