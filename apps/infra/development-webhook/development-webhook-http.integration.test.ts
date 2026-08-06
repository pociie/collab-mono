import { randomUUID } from 'node:crypto';
import { createServer, type RequestListener, type Server } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createDevelopmentWebhookHttpClient,
  DEVELOPMENT_WEBHOOK_MAX_BODY_BYTES,
  DEVELOPMENT_WEBHOOK_SIGNATURE_HEADER,
  receiveDevelopmentWebhookHttpRequest,
} from './development-webhook-http.js';
import {
  createDevelopmentWebhookEnvelope,
  createDevelopmentWebhookReceiver,
} from './development-webhook.js';

const env = { NODE_ENV: 'development', COLLAB_DEV_SERVICE_WEBHOOKS: '1' };
const servers: Server[] = [];

afterEach(async () => {
  for (const server of servers.splice(0)) {
    server.closeAllConnections?.();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});

describe('development webhook HTTP TCP integration', () => {
  it('performs a real loopback request and captures safe latency diagnostics', async () => {
    const endpoint = await listen(async (request, response) => {
      const body = await readBody(request);
      const envelope = JSON.parse(body) as { eventId: string; payload: { teamId: string } };
      response.setHeader('content-type', 'application/json');
      response.end(
        JSON.stringify({
          ok: true,
          eventId: envelope.eventId,
          result: { teamId: envelope.payload.teamId, revision: 4 },
        }),
      );
    });
    const client = createClient(endpoint);

    await expect(invoke(client)).resolves.toEqual({ teamId: 'team-a', revision: 4 });
    expect(client.diagnostics()).toMatchObject({
      circuitState: 'closed',
      totalAttempts: 1,
      succeeded: 1,
      failed: 0,
      secretExposed: false,
    });
    expect(client.diagnostics().lastLatencyMs).toBeGreaterThanOrEqual(0);
  });

  it('fails closed for an oversized TCP response', async () => {
    const endpoint = await listen((_request, response) => {
      const body = JSON.stringify({
        ok: true,
        eventId: 'event-1',
        result: { content: 'x'.repeat(DEVELOPMENT_WEBHOOK_MAX_BODY_BYTES) },
      });
      response.setHeader('content-type', 'application/json');
      response.setHeader('content-length', String(Buffer.byteLength(body)));
      response.end(body);
    });
    const client = createClient(endpoint);

    await expect(invoke(client)).rejects.toMatchObject({ code: 'response-invalid' });
  });

  it('rejects an oversized signed request after it crosses the real TCP boundary', async () => {
    const receiver = createDevelopmentWebhookReceiver({
      secret: 'session-secret',
      env,
      acceptSource: source => source.service === 'chat-gateway',
      acceptTarget: candidate =>
        candidate.service === 'admin' && candidate.operation === 'team-settings.read',
      handle: async () => ({ revision: 4 }),
    });
    const endpoint = await listen(async (request, response) => {
      const body = JSON.parse(await readBody(request)) as unknown;
      const result = await receiveDevelopmentWebhookHttpRequest({
        body,
        signature: request.headers[DEVELOPMENT_WEBHOOK_SIGNATURE_HEADER] as string | undefined,
        receiver,
      });
      response.statusCode = result.statusCode;
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify(result.body));
    });
    const signed = createDevelopmentWebhookEnvelope(
      {
        correlationId: 'request-oversized',
        idempotencyKey: 'request-oversized',
        source: { service: 'chat-gateway', instance: 'tcp-integration' },
        target: { service: 'admin', operation: 'team-settings.read' },
        payload: { content: 'x'.repeat(DEVELOPMENT_WEBHOOK_MAX_BODY_BYTES) },
      },
      'session-secret',
    );

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        [DEVELOPMENT_WEBHOOK_SIGNATURE_HEADER]: signed.signature,
      },
      body: JSON.stringify(signed.envelope),
    });
    await expect(response.json()).resolves.toMatchObject({ code: 'request-too-large' });
    expect(response.status).toBe(413);
  });

  it('distinguishes timeout, process death, and unavailable receiver over TCP', async () => {
    const timeoutEndpoint = await listen((_request, response) => {
      setTimeout(() => response.end('{}'), 250).unref?.();
    });
    const timeoutClient = createClient(timeoutEndpoint, { timeoutMs: 100, maxAttempts: 1 });
    await expect(invoke(timeoutClient)).rejects.toMatchObject({ code: 'timeout' });
    expect(timeoutClient.diagnostics()).toMatchObject({ timedOut: 1, lastFailureCode: 'timeout' });

    const deathEndpoint = await listen(request => request.socket.destroy());
    const deathClient = createClient(deathEndpoint, { maxAttempts: 1 });
    await expect(invoke(deathClient)).rejects.toMatchObject({ code: 'receiver-unavailable' });

    const unavailableServer = createServer();
    const unavailableEndpoint = await start(unavailableServer);
    await close(unavailableServer);
    const unavailableClient = createClient(unavailableEndpoint, { maxAttempts: 1 });
    await expect(invoke(unavailableClient)).rejects.toMatchObject({
      code: 'receiver-unavailable',
    });
    expect(JSON.stringify(unavailableClient.diagnostics())).not.toContain('session-secret');
  });
});

function createClient(
  endpoint: string,
  options: { timeoutMs?: number; maxAttempts?: number } = {},
) {
  return createDevelopmentWebhookHttpClient({
    endpoint,
    secret: 'session-secret',
    source: { service: 'chat-gateway', instance: 'tcp-integration' },
    env,
    ...options,
  });
}

function invoke(client: ReturnType<typeof createDevelopmentWebhookHttpClient>) {
  return client.invoke({
    correlationId: 'request-1',
    idempotencyKey: `team-settings-${randomUUID()}`,
    target: { service: 'admin', operation: 'team-settings.read' },
    trace: { requestId: 'request-1', runId: 'run-1' },
    payload: { teamId: 'team-a', userId: 'user-a' },
  });
}

async function listen(handler: RequestListener): Promise<string> {
  return start(createServer(handler));
}

async function start(server: Server) {
  servers.push(server);
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve();
    });
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected TCP server address.');
  return `http://127.0.0.1:${address.port}/development/webhooks`;
}

async function close(server: Server) {
  const index = servers.indexOf(server);
  if (index >= 0) servers.splice(index, 1);
  server.closeAllConnections?.();
  await new Promise<void>(resolve => server.close(() => resolve()));
}

async function readBody(request: AsyncIterable<Uint8Array>) {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString('utf8');
}
