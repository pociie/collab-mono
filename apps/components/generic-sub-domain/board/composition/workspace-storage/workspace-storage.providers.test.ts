import { describe, expect, it } from 'vitest';
import { releaseWorkspaceStorageStatus } from './workspace-storage.providers.js';

describe('released Workspace storage status', () => {
  it('drops raw provider messages, URLs, identifiers, paths, and extra detail', () => {
    const released = releaseWorkspaceStorageStatus({
      current: 'notion',
      available: ['obsidian', 'notion'],
      obsidianConfigured: true,
      notionConfigured: true,
      revision: 'revision-1',
      itemCount: 1,
      refreshMs: 5_000,
      error:
        'provider https://provider.invalid/db-secret request req-secret token tok_secret /private/vault',
      obsidianApiUrl: 'https://provider.invalid/private',
      notionDocumentsUrl: 'https://notion.invalid/db-secret',
      details: { providerBody: 'canary-body' },
    } as never);

    expect(released.error).toBeUndefined();
    expect(released).not.toHaveProperty('details');
    expect(JSON.stringify(released)).not.toContain('provider.invalid');
    expect(JSON.stringify(released)).not.toContain('db-secret');
    expect(JSON.stringify(released)).not.toContain('req-secret');
    expect(JSON.stringify(released)).not.toContain('tok_secret');
    expect(JSON.stringify(released)).not.toContain('/private/vault');
    expect(JSON.stringify(released)).not.toContain('canary-body');
  });

  it.each(['storage.unavailable', 'storage.unconfigured'] as const)(
    'preserves only the bounded %s status code',
    error => {
      expect(
        releaseWorkspaceStorageStatus({
          available: [],
          obsidianConfigured: false,
          notionConfigured: false,
          revision: 'unloaded',
          itemCount: 0,
          refreshMs: 5_000,
          error,
        }).error,
      ).toBe(error);
    },
  );
});
