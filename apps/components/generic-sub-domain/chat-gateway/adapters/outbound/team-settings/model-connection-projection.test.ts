import { describe, expect, it } from 'vitest';
import {
  mergeConnectionModelsIntoProviders,
  projectModelConnectionsForChat,
} from './model-connection-projection.js';

describe('Chat Gateway model connection projection', () => {
  it('accepts only a server-ready, text-capable, allowlisted local CLI model', () => {
    const [connection] = projectModelConnectionsForChat([
      {
        providerId: 'codex',
        connectionRef: 'model-connection:owner:codex:cli',
        connectionMethod: 'cli',
        credentialStatus: 'ready',
        capabilities: ['text.generate', 'code.generate'],
        selectedModel: 'gpt-account-model',
        availableModels: ['gpt-account-model'],
        authenticated: false,
        apiKey: 'must-not-cross-the-public-catalog',
      },
    ]);

    expect(connection).toMatchObject({
      providerId: 'codex',
      connectionMethod: 'cli',
      credentialStatus: 'ready',
      authenticated: true,
      selectedModel: 'gpt-account-model',
    });
    expect(connection).not.toHaveProperty('apiKey');
  });

  it('does not trust a client-style authenticated claim or a redacted API-key row', () => {
    const projected = projectModelConnectionsForChat([
      {
        providerId: 'codex',
        connectionMethod: 'cli',
        credentialStatus: 'not_authenticated',
        capabilities: ['text.generate'],
        selectedModel: 'gpt-test',
        availableModels: ['gpt-test'],
        authenticated: true,
      },
      {
        providerId: 'openai',
        connectionMethod: 'apiKey',
        credentialStatus: 'ready',
        capabilities: ['text.generate', 'image.generate'],
        selectedModel: 'gpt-api-model',
        availableModels: ['gpt-api-model'],
        authenticated: true,
        apiKey: 'redacted-or-legacy-value',
      },
    ]);

    expect(projected.map(connection => connection.authenticated)).toEqual([false, false]);
    expect(JSON.stringify(projected)).not.toContain('redacted-or-legacy-value');
  });

  it('merges the authenticated server catalog model into the provider roster', () => {
    const connections = projectModelConnectionsForChat([
      {
        providerId: 'codex',
        connectionMethod: 'cli',
        credentialStatus: 'ready',
        capabilities: ['text.generate'],
        selectedModel: 'gpt-account-model',
        availableModels: ['gpt-account-model'],
      },
    ]);
    const providers = mergeConnectionModelsIntoProviders(
      [{ id: 'codex', kind: 'openai', models: ['static-fallback'] }],
      connections,
    );

    expect(providers[0]?.models).toEqual(['static-fallback', 'gpt-account-model']);
  });

  it('projects only allowlisted personal harness policy values', () => {
    const [connection] = projectModelConnectionsForChat([
      {
        providerId: 'codex',
        connectionMethod: 'cli',
        credentialStatus: 'ready',
        capabilities: ['text.generate'],
        selectedModel: 'gpt-account-model',
        availableModels: ['gpt-account-model'],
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
          unexpected: 'must-not-cross',
        },
      },
    ]);

    expect(connection?.toolPolicy).toEqual({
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
    expect(connection?.toolPolicy).not.toHaveProperty('unexpected');
  });
});
