import { describe, expect, it, vi } from 'vitest';
import {
  createDevelopmentWebhookHttpClient,
  DevelopmentWebhookHttpError,
  receiveDevelopmentWebhookHttpRequest,
} from './development-webhook-http.js';
import {
  createDevelopmentWebhookEnvelope,
  createDevelopmentWebhookReceiver,
} from './development-webhook.js';

const env = { NODE_ENV: 'development', COLLAB_DEV_SERVICE_WEBHOOKS: '1' };

describe('development webhook HTTP transport', () => {
  it('sends a signed, credential-free request and returns only the receiver result', async () => {
    const fetchFn = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      expect(init?.redirect).toBe('error');
      expect(init?.headers).toMatchObject({
        'content-type': 'application/json',
      });
      expect(JSON.stringify(init?.headers)).not.toContain('Authorization');
      const envelope = JSON.parse(String(init?.body)) as { eventId: string };
      return Response.json({ ok: true, eventId: envelope.eventId, result: { revision: 4 } });
    });
    const client = createDevelopmentWebhookHttpClient({
      endpoint: 'http://127.0.0.1:3403/development/webhooks',
      secret: 'session-secret',
      source: { service: 'chat-gateway', instance: 'local-1' },
      env,
      fetchFn: fetchFn as typeof fetch,
    });

    await expect(
      client.invoke({
        correlationId: 'request-1',
        idempotencyKey: 'team-settings-request-1',
        target: { service: 'admin', operation: 'team-settings.read' },
        payload: { teamId: 'team-a', userId: 'user-a' },
      }),
    ).resolves.toEqual({ revision: 4 });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('rejects external endpoints and credential-shaped payloads before dispatch', async () => {
    expect(() =>
      createDevelopmentWebhookHttpClient({
        endpoint: 'https://example.com/hook',
        secret: 'secret',
        source: { service: 'chat-gateway', instance: 'local-1' },
        env,
      }),
    ).toThrow(/loopback/u);

    const fetchFn = vi.fn();
    const client = createDevelopmentWebhookHttpClient({
      endpoint: 'http://localhost:3403/development/webhooks',
      secret: 'secret',
      source: { service: 'chat-gateway', instance: 'local-1' },
      env,
      fetchFn: fetchFn as typeof fetch,
    });
    await expect(
      client.invoke({
        correlationId: 'request-1',
        idempotencyKey: 'request-1',
        target: { service: 'admin', operation: 'team-settings.read' },
        payload: { apiKey: 'must-never-cross-the-webhook' },
      }),
    ).rejects.toMatchObject({ code: 'payload-rejected' });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('uses one bounded retry for an unavailable receiver', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ ok: false }, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ ok: true, eventId: 'event-1', result: { ok: true } }));
    const client = createDevelopmentWebhookHttpClient({
      endpoint: 'http://127.0.0.1:3403/development/webhooks',
      secret: 'secret',
      source: { service: 'chat-gateway', instance: 'local-1' },
      env,
      fetchFn: fetchFn as typeof fetch,
    });
    await expect(
      client.invoke({
        correlationId: 'request-1',
        idempotencyKey: 'request-1',
        target: { service: 'admin', operation: 'team-settings.read' },
        payload: { teamId: 'team-a' },
      }),
    ).resolves.toEqual({ ok: true });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('maps receiver validation to bounded, redacted HTTP responses', async () => {
    const receiver = createDevelopmentWebhookReceiver({
      secret: 'secret',
      env,
      acceptSource: source => source.service === 'chat-gateway',
      acceptTarget: target =>
        target.service === 'admin' && target.operation === 'team-settings.read',
      handle: async envelope => ({ teamId: (envelope.payload as { teamId: string }).teamId }),
    });
    const signed = createDevelopmentWebhookEnvelope(
      {
        correlationId: 'request-1',
        idempotencyKey: 'request-1',
        source: { service: 'chat-gateway', instance: 'local-1' },
        target: { service: 'admin', operation: 'team-settings.read' },
        payload: { teamId: 'team-a' },
      },
      'secret',
    );

    await expect(
      receiveDevelopmentWebhookHttpRequest({
        body: signed.envelope,
        signature: signed.signature,
        receiver,
      }),
    ).resolves.toEqual({
      statusCode: 200,
      body: { ok: true, eventId: signed.envelope.eventId, result: { teamId: 'team-a' } },
    });

    const rejected = await receiveDevelopmentWebhookHttpRequest({
      body: signed.envelope,
      signature: 'sha256=invalid',
      receiver,
    });
    expect(rejected).toMatchObject({ statusCode: 401, body: { code: 'signature-invalid' } });
    expect(JSON.stringify(rejected)).not.toContain('session-secret');
  });

  it('fails closed when the development switch is absent', async () => {
    const client = createDevelopmentWebhookHttpClient({
      endpoint: 'http://127.0.0.1:3403/development/webhooks',
      secret: 'secret',
      source: { service: 'chat-gateway', instance: 'local-1' },
      env: {},
      fetchFn: vi.fn() as typeof fetch,
    });
    await expect(
      client.invoke({
        correlationId: 'request-1',
        idempotencyKey: 'request-1',
        target: { service: 'admin', operation: 'team-settings.read' },
        payload: {},
      }),
    ).rejects.toBeInstanceOf(DevelopmentWebhookHttpError);
    expect(client.diagnostics()).toMatchObject({
      circuitState: 'closed',
      totalInvocations: 1,
      totalAttempts: 0,
      failed: 1,
      lastFailureCode: 'disabled',
      secretExposed: false,
      credentialPayloadRecorded: false,
    });
  });

  it('opens a bounded circuit after transient failures without exposing endpoint credentials', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new Error('session-secret must stay hidden'));
    const client = createDevelopmentWebhookHttpClient({
      endpoint: 'http://127.0.0.1:3403/development/webhooks',
      secret: 'session-secret',
      source: { service: 'chat-gateway', instance: 'local-1' },
      env,
      fetchFn: fetchFn as typeof fetch,
      maxAttempts: 1,
      circuitFailureThreshold: 1,
    });
    const request = {
      correlationId: 'request-1',
      idempotencyKey: 'request-1',
      target: { service: 'admin', operation: 'team-settings.read' },
      payload: { teamId: 'team-a' },
    };

    await expect(client.invoke(request)).rejects.toMatchObject({ code: 'receiver-unavailable' });
    await expect(client.invoke({ ...request, idempotencyKey: 'request-2' })).rejects.toMatchObject({
      code: 'circuit-open',
    });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const diagnostics = client.diagnostics();
    expect(diagnostics).toMatchObject({
      endpoint: 'http://127.0.0.1:3403/development/webhooks',
      circuitState: 'open',
      totalInvocations: 2,
      totalAttempts: 1,
      failed: 2,
      unavailable: 1,
      lastFailureCode: 'circuit-open',
    });
    expect(JSON.stringify(diagnostics)).not.toContain('session-secret');
  });

  it('rejects loopback endpoint query credentials', () => {
    expect(() =>
      createDevelopmentWebhookHttpClient({
        endpoint: 'http://127.0.0.1:3403/development/webhooks?token=secret',
        secret: 'secret',
        source: { service: 'chat-gateway', instance: 'local-1' },
        env,
      }),
    ).toThrow(/uncredentialed/u);
  });
});
