import { describe, expect, it } from 'vitest';
import { normalizePersistedModelAuthUpdate, redactModelAuthEntries } from './model-connection.js';

describe('model connection projection', () => {
  it('redacts API credentials while exposing image capabilities for an HTTP connection', () => {
    const projected = redactModelAuthEntries('user-1', [
      {
        providerId: 'openai',
        connectionMethod: 'apiKey',
        selectedModel: 'image-model',
        apiKey: 'sentinel-secret',
        capabilities: ['image.generate', 'image.edit'],
      },
    ]);

    expect(projected[0]).toEqual(
      expect.objectContaining({
        providerId: 'openai',
        credentialStatus: 'ready',
        authenticated: true,
        capabilities: ['image.generate', 'image.edit'],
      }),
    );
    expect(JSON.stringify(projected)).not.toContain('sentinel-secret');
    expect(projected[0]).not.toHaveProperty('apiKey');
  });

  it('never gives a Codex CLI connection an Images HTTP capability', () => {
    const [connection] = redactModelAuthEntries('user-1', [
      {
        providerId: 'codex',
        connectionMethod: 'cli',
        authenticated: true,
      },
    ]);

    expect(connection?.credentialStatus).toBe('ready');
    expect(connection?.capabilities).toEqual(['text.generate', 'code.generate']);
  });

  it('ignores client-authored status and never persists the prior raw credential', () => {
    const [persisted] = normalizePersistedModelAuthUpdate({
      userId: 'user-1',
      existing: [
        {
          providerId: 'openai',
          connectionMethod: 'apiKey',
          apiKey: 'server-secret',
        },
      ],
      incoming: [
        {
          providerId: 'openai',
          connectionMethod: 'apiKey',
          authenticated: true,
          checkedAt: '2099-01-01T00:00:00.000Z',
        },
      ],
    });

    expect(persisted).not.toHaveProperty('apiKey');
    expect(persisted?.authenticated).toBeUndefined();
    expect(persisted?.checkedAt).toBeUndefined();
  });

  it('persists only allowlisted personal harness policy values', () => {
    const [persisted] = normalizePersistedModelAuthUpdate({
      userId: 'user-1',
      existing: [],
      incoming: [
        {
          providerId: 'codex',
          connectionMethod: 'cli',
          toolPolicy: {
            executionProfile: 'loosePersonal',
            webSearch: 'allowed',
            browserFetch: 'allowed',
            fileRead: 'workspaceOnly',
            shellCommand: 'allowed',
            workspaceEdit: 'allowed',
            providerNativeTools: 'allowed',
            approvedRoots: ['/workspace', '/workspace'],
            blockedPatterns: ['**/.env'],
            unexpected: 'must-not-persist',
          } as never,
        },
      ],
    });

    expect(persisted?.toolPolicy).toEqual({
      executionProfile: 'loosePersonal',
      webSearch: 'allowed',
      browserFetch: 'allowed',
      fileRead: 'workspaceOnly',
      shellCommand: 'allowed',
      workspaceEdit: 'allowed',
      providerNativeTools: 'allowed',
      approvedRoots: ['/workspace'],
      blockedPatterns: ['**/.env'],
    });
    expect(persisted?.toolPolicy).not.toHaveProperty('unexpected');
  });
});
