import { createServer, request } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { createHmac } from 'node:crypto';
import { createToolRevocationAuthPayload } from '@collab/app-tool-runtime';
import type { Connect } from 'vite';
import { DesignEditorToolSessionRegistry } from './designEditorToolSessionRegistry';
import { createToolSessionRevocationMiddleware } from './toolSessionRevocationBridge';

const closeTasks: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(closeTasks.splice(0).map(close => close()));
});

describe('tool session revocation bridge', () => {
  it('accepts only the loopback launch broker and forwards the credential revision', async () => {
    const registry = new DesignEditorToolSessionRegistry('/repo');
    const revoked: string[] = [];
    registry.revokeCredential = async revision => {
      revoked.push(revision);
      return 2;
    };
    const middleware = createToolSessionRevocationMiddleware({
      registry,
      toolOrigin: 'http://127.0.0.1:5180',
    });
    const handler = middleware as Connect.NextHandleFunction;
    const server = createServer((req, res) => handler(req, res, () => undefined));
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    closeTasks.push(async () => {
      await registry.dispose();
      await new Promise<void>(resolve => server.close(() => resolve()));
    });
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Test server did not bind.');

    const rejected = await postJson(address.port, {}, { credentialRevision: 'credential-1' });
    expect(rejected.status).toBe(403);
    expect(revoked).toEqual([]);

    const accepted = await postJson(
      address.port,
      {
        'x-collab-launch-broker': 'team-api-development',
      },
      { credentialRevision: 'credential-1' },
    );
    expect(accepted.status).toBe(200);
    expect(JSON.parse(accepted.body)).toEqual({ ok: true, revokedSessions: 2 });
    expect(revoked).toEqual(['credential-1']);
  });

  it('requires an exact HMAC request in the production profile', async () => {
    const registry = new DesignEditorToolSessionRegistry('/repo');
    const revoked: string[] = [];
    registry.revokeCredential = async revision => {
      revoked.push(revision);
      return 1;
    };
    const secret = 'production-redemption-secret-at-least-32-bytes';
    const toolOrigin = 'https://design.example.test';
    const middleware = createToolSessionRevocationMiddleware({
      registry,
      toolOrigin,
      brokerProfile: 'production',
      redemptionSecret: secret,
    });
    const handler = middleware as Connect.NextHandleFunction;
    const server = createServer((req, res) => handler(req, res, () => undefined));
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    closeTasks.push(async () => {
      await registry.dispose();
      await new Promise<void>(resolve => server.close(() => resolve()));
    });
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Test server did not bind.');
    const timestamp = String(Date.now());
    const credentialRevision = 'credential-production-1';
    const payload = createToolRevocationAuthPayload({
      timestamp,
      toolOrigin,
      credentialRevision,
    });
    const signature = `v1:${createHmac('sha256', secret).update(payload).digest('base64url')}`;

    const unsigned = await postJson(address.port, {}, { credentialRevision });
    expect(unsigned.status).toBe(403);
    expect(revoked).toEqual([]);

    const accepted = await postJson(
      address.port,
      {
        'x-collab-tool-revocation-timestamp': timestamp,
        'x-collab-tool-revocation-signature': signature,
      },
      { credentialRevision },
    );
    expect(accepted.status).toBe(200);
    expect(revoked).toEqual([credentialRevision]);
  });
});

function postJson(port: number, headers: Record<string, string>, body: unknown) {
  return new Promise<{ status: number; body: string }>((resolve, reject) => {
    const payload = JSON.stringify(body);
    const req = request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/tool-session/revoke-credential',
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
          'Content-Length': String(Buffer.byteLength(payload)),
        },
      },
      response => {
        const chunks: Buffer[] = [];
        response.on('data', chunk => chunks.push(Buffer.from(chunk)));
        response.on('end', () =>
          resolve({
            status: response.statusCode ?? 0,
            body: Buffer.concat(chunks).toString('utf8'),
          }),
        );
      },
    );
    req.on('error', reject);
    req.end(payload);
  });
}
