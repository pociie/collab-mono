import { describe, expect, it, vi } from 'vitest';
import type { DevelopmentWebhookHttpClient } from '@collab/app-infra/development-webhook';
import {
  createConfiguredTeamModelSettingsReader,
  createDevelopmentWebhookTeamModelSettingsReader,
} from './development-webhook-team-settings-client.js';
import { projectTeamModelSettings } from './team-settings-client.js';

describe('development webhook Team settings adapter', () => {
  it('has projection parity with the production HTTP adapter contract', async () => {
    const result = {
      agentSettings: {
        defaultModel: 'gpt-5.6-sol',
        modelProviders: [{ id: 'codex', kind: 'openai' as const, models: ['gpt-5.6-sol'] }],
        entries: [],
        declarations: [],
      },
      personalSettings: {
        modelAuth: {
          codex: {
            provider: 'codex',
            method: 'cli',
            connectionRef: 'connection-codex',
            credentialStatus: 'ready',
            capabilities: ['text.generate'],
            selectedModel: 'gpt-5.6-sol',
            availableModels: ['gpt-5.6-sol'],
          },
        },
      },
    };
    const invoke = vi.fn(async () => result);
    const reader = createDevelopmentWebhookTeamModelSettingsReader({
      client: { invoke } as DevelopmentWebhookHttpClient,
      createRequestId: () => 'request-1',
    });

    const actual = await reader.read('team-a', 'user-a');
    expect(actual).toEqual(projectTeamModelSettings(result.agentSettings, result.personalSettings));
    expect(invoke).toHaveBeenCalledWith({
      correlationId: 'request-1',
      idempotencyKey: 'team-settings:request-1',
      target: { service: 'admin', operation: 'team-settings.read' },
      trace: { requestId: 'request-1' },
      payload: { teamId: 'team-a', userId: 'user-a' },
    });
  });

  it('requires an explicit transport, endpoint, secret, and development switch', async () => {
    expect(() =>
      createConfiguredTeamModelSettingsReader({
        NODE_ENV: 'development',
        COLLAB_DEV_SERVICE_WEBHOOKS: '1',
        COLLAB_TEAM_SETTINGS_TRANSPORT: 'development-webhook',
      }),
    ).toThrow(/explicit loopback URL and session secret/u);

    const reader = createConfiguredTeamModelSettingsReader({
      NODE_ENV: 'production',
      COLLAB_DEV_SERVICE_WEBHOOKS: '1',
      COLLAB_TEAM_SETTINGS_TRANSPORT: 'development-webhook',
      COLLAB_DEV_TEAM_SETTINGS_WEBHOOK_URL: 'http://127.0.0.1:3403/development/service-webhook',
      COLLAB_DEV_SERVICE_WEBHOOK_SECRET: 'secret',
    });
    await expect(reader.read('team-a', 'user-a')).rejects.toMatchObject({ code: 'disabled' });
  });
});
