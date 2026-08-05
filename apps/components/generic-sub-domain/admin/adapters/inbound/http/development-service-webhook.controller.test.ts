import { describe, expect, it, vi } from 'vitest';
import {
  createDevelopmentWebhookEnvelope,
  receiveDevelopmentWebhookHttpRequest,
} from '@collab/app-infra/development-webhook';
import { createAdminDevelopmentWebhookReceiver } from './development-service-webhook.controller.js';
import { ReadTeamAgentSettingsQuery } from '../cqrs/team-agent-settings/index.js';
import { ReadPersonalAgentSettingsQuery } from '../cqrs/personal-workspace-settings/index.js';

const env = { NODE_ENV: 'development', COLLAB_DEV_SERVICE_WEBHOOKS: '1' };

describe('Admin development service webhook receiver', () => {
  it('maps the allowlisted read-only operation to existing query use cases', async () => {
    const execute = vi.fn(async (query: unknown) => {
      if (query instanceof ReadTeamAgentSettingsQuery) {
        return { defaultModel: 'gpt-5.6-sol', modelProviders: [], entries: [] };
      }
      if (query instanceof ReadPersonalAgentSettingsQuery) {
        return { modelAuth: {} };
      }
      throw new Error('unexpected query');
    });
    const receiver = createAdminDevelopmentWebhookReceiver({
      queryBus: { execute },
      env,
      secret: 'session-secret',
    });
    const signed = createDevelopmentWebhookEnvelope(
      {
        correlationId: 'request-1',
        idempotencyKey: 'team-settings:request-1',
        source: { service: 'chat-gateway', instance: 'local-1' },
        target: { service: 'admin', operation: 'team-settings.read' },
        trace: { requestId: 'request-1' },
        payload: { teamId: 'team-a', userId: 'user-a' },
      },
      'session-secret',
    );

    const response = await receiveDevelopmentWebhookHttpRequest({
      body: signed.envelope,
      signature: signed.signature,
      receiver,
    });
    expect(response).toMatchObject({
      statusCode: 200,
      body: {
        ok: true,
        result: {
          agentSettings: { defaultModel: 'gpt-5.6-sol' },
          personalSettings: { modelAuth: {} },
        },
      },
    });
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it('rejects an unregistered source and payload fields before querying', async () => {
    const execute = vi.fn();
    const receiver = createAdminDevelopmentWebhookReceiver({
      queryBus: { execute },
      env,
      secret: 'session-secret',
    });
    const unregistered = createDevelopmentWebhookEnvelope(
      {
        correlationId: 'request-2',
        idempotencyKey: 'team-settings:request-2',
        source: { service: 'unknown-service', instance: 'local-1' },
        target: { service: 'admin', operation: 'team-settings.read' },
        payload: { teamId: 'team-a', userId: 'user-a' },
      },
      'session-secret',
    );
    const sourceResponse = await receiveDevelopmentWebhookHttpRequest({
      body: unregistered.envelope,
      signature: unregistered.signature,
      receiver,
    });
    expect(sourceResponse).toMatchObject({
      statusCode: 403,
      body: { code: 'source-not-registered' },
    });

    const credentialPayload = createDevelopmentWebhookEnvelope(
      {
        correlationId: 'request-3',
        idempotencyKey: 'team-settings:request-3',
        source: { service: 'chat-gateway', instance: 'local-1' },
        target: { service: 'admin', operation: 'team-settings.read' },
        payload: { teamId: 'team-a', userId: 'user-a', token: 'must-not-cross' },
      },
      'session-secret',
    );
    const payloadResponse = await receiveDevelopmentWebhookHttpRequest({
      body: credentialPayload.envelope,
      signature: credentialPayload.signature,
      receiver,
    });
    expect(payloadResponse).toMatchObject({
      statusCode: 400,
      body: { code: 'payload-rejected' },
    });
    expect(JSON.stringify(payloadResponse)).not.toContain('must-not-cross');
    expect(execute).not.toHaveBeenCalled();
  });
});
