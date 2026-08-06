import { createServer, request, type IncomingHttpHeaders } from 'node:http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Connect } from 'vite';
import { DesignEditorToolSessionRegistry } from './designEditorToolSessionRegistry';
import { createToolSessionProvisionMiddleware } from './toolSessionProvisionBridge';
import { signToolSessionRedemption } from './toolSessionBrokerAuth';

const closeTasks: Array<() => Promise<void>> = [];

afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all(closeTasks.splice(0).map(close => close()));
});

describe('tool session provision bridge', () => {
  it('redeems once server-side and sets an HttpOnly token-free session cookie', async () => {
    const now = Date.now();
    const registry = new DesignEditorToolSessionRegistry('/repo');
    const redeem = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            userId: 'user-1',
            origin: 'http://127.0.0.1:5173',
            toolId: 'design-editor',
            tenant: { teamId: 'team-a', projectId: 'project-a' },
            scope: { appId: 'agent-runtime-observer', runId: 'run-a' },
            settingsRevision: 'settings-1',
            expiresAt: new Date(now + 60_000).toISOString(),
            sessionExpiresAt: new Date(now + 60 * 60_000).toISOString(),
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
    );
    vi.stubGlobal('fetch', redeem);
    const middleware = createToolSessionProvisionMiddleware({
      teamApi: 'http://127.0.0.1:3003',
      toolOrigin: 'http://127.0.0.1:5180',
      allowedWebOrigins: ['http://127.0.0.1:5173'],
      registry,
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

    const response = await postJson(address.port, '/api/tool-session/provision', {
      origin: 'http://127.0.0.1:5173',
      body: { provisioningToken: 'sentinel-provisioning-token' },
    });

    expect(response.status).toBe(200);
    expect(response.headers['set-cookie']?.[0]).toContain('HttpOnly');
    expect(response.headers['set-cookie']?.[0]).toContain('SameSite=Strict');
    const payload = JSON.parse(response.body) as { session?: { binding?: string } };
    expect(payload.session?.binding).toMatch(/^[A-Za-z0-9_-]{20,64}$/u);
    expect(response.headers['set-cookie']?.[0]).toContain(
      `collab_design_editor_session_${payload.session?.binding}=`,
    );
    expect(response.body).not.toContain('sentinel-provisioning-token');
    expect(response.body).not.toContain('collab_design_editor_session');
    expect(redeem).toHaveBeenCalledWith(
      'http://127.0.0.1:3003/team/tool-launch-sessions/redeem',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('rejects an untrusted browser origin before redemption', async () => {
    const registry = new DesignEditorToolSessionRegistry('/repo');
    const redeem = vi.fn();
    vi.stubGlobal('fetch', redeem);
    const middleware = createToolSessionProvisionMiddleware({
      teamApi: 'http://127.0.0.1:3003',
      toolOrigin: 'http://127.0.0.1:5180',
      allowedWebOrigins: ['http://127.0.0.1:5173'],
      registry,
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

    const response = await postJson(address.port, '/api/tool-session/provision', {
      origin: 'https://attacker.example',
      body: { provisioningToken: 'token' },
    });
    expect(response.status).toBe(403);
    expect(redeem).not.toHaveBeenCalled();
  });

  it('rejects a redeemed lease issued for a different allowed browser origin', async () => {
    const now = Date.now();
    const registry = new DesignEditorToolSessionRegistry('/repo');
    const redeem = vi.fn<typeof fetch>(async () =>
      Response.json({
        userId: 'user-1',
        origin: 'http://localhost:5173',
        toolId: 'design-editor',
        tenant: { teamId: 'team-a', projectId: 'project-a' },
        scope: { appId: 'agent-runtime-observer' },
        settingsRevision: 'settings-1',
        expiresAt: new Date(now + 60_000).toISOString(),
        sessionExpiresAt: new Date(now + 60 * 60_000).toISOString(),
      }),
    );
    vi.stubGlobal('fetch', redeem);
    const middleware = createToolSessionProvisionMiddleware({
      teamApi: 'http://127.0.0.1:3003',
      toolOrigin: 'http://127.0.0.1:5180',
      allowedWebOrigins: ['http://127.0.0.1:5173', 'http://localhost:5173'],
      registry,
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

    const response = await postJson(address.port, '/api/tool-session/provision', {
      origin: 'http://127.0.0.1:5173',
      body: { provisioningToken: 'origin-bound-token' },
    });

    expect(response.status).toBe(401);
    expect(response.body).toContain('browser origin');
  });

  it('signs production redemption headers over the exact token and tool origin', async () => {
    const now = Date.now();
    const registry = new DesignEditorToolSessionRegistry('/repo');
    const secret = 'production-redemption-secret-at-least-32-bytes';
    const redeem = vi.fn<typeof fetch>(async () =>
      Response.json({
        userId: 'user-1',
        origin: 'http://127.0.0.1:5173',
        toolId: 'design-editor',
        tenant: {},
        scope: { appId: 'agent-runtime-observer' },
        settingsRevision: 'settings-1',
        expiresAt: new Date(now + 60_000).toISOString(),
        sessionExpiresAt: new Date(now + 60 * 60_000).toISOString(),
      }),
    );
    vi.stubGlobal('fetch', redeem);
    const middleware = createToolSessionProvisionMiddleware({
      teamApi: 'https://team.example.test',
      toolOrigin: 'https://design.example.test',
      allowedWebOrigins: ['http://127.0.0.1:5173'],
      registry,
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

    const provisioningToken = 'signed-one-time-token';
    const response = await postJson(address.port, '/api/tool-session/provision', {
      origin: 'http://127.0.0.1:5173',
      body: { provisioningToken },
    });

    expect(response.status).toBe(200);
    const fetchOptions = redeem.mock.calls[0]?.[1];
    const headers = fetchOptions?.headers as Record<string, string>;
    const timestamp = headers['x-collab-tool-redemption-timestamp'];
    expect(headers['x-collab-tool-redemption-signature']).toBe(
      signToolSessionRedemption({
        timestamp,
        toolOrigin: 'https://design.example.test',
        provisioningToken,
        secret,
      }),
    );
    expect(JSON.stringify(headers)).not.toContain(secret);
  });
});

function postJson(port: number, path: string, input: { origin: string; body: unknown }) {
  return new Promise<{ status: number; headers: IncomingHttpHeaders; body: string }>(
    (resolve, reject) => {
      const payload = JSON.stringify(input.body);
      const req = request(
        {
          hostname: '127.0.0.1',
          port,
          path,
          method: 'POST',
          headers: {
            Origin: input.origin,
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload),
          },
        },
        response => {
          const chunks: Buffer[] = [];
          response.on('data', chunk => chunks.push(Buffer.from(chunk)));
          response.on('end', () =>
            resolve({
              status: response.statusCode ?? 0,
              headers: response.headers,
              body: Buffer.concat(chunks).toString('utf8'),
            }),
          );
        },
      );
      req.on('error', reject);
      req.end(payload);
    },
  );
}
