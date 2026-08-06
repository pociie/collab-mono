import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import type { Connect } from 'vite';
import { DesignEditorToolSessionRegistry } from './designEditorToolSessionRegistry';
import { createToolSessionLogoutMiddleware } from './toolSessionLogoutBridge';

const closeTasks: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(closeTasks.splice(0).map(close => close()));
});

describe('tool session logout bridge', () => {
  it('revokes the cookie-bound child and clears the HttpOnly cookie', async () => {
    const now = Date.now();
    const registry = new DesignEditorToolSessionRegistry('/repo');
    const session = registry.register({
      userId: 'user-1',
      origin: 'http://127.0.0.1:5173',
      toolId: 'design-editor',
      tenant: { teamId: 'team-a', projectId: 'project-a' },
      scope: { appId: 'agent-runtime-observer', runId: 'run-a' },
      settingsRevision: 'settings-1',
      expiresAt: new Date(now + 60_000).toISOString(),
      sessionExpiresAt: new Date(now + 60 * 60_000).toISOString(),
    });
    const middleware = createToolSessionLogoutMiddleware({
      registry,
      toolOrigin: 'http://127.0.0.1:5180',
    }) as Connect.NextHandleFunction;
    const server = createServer((req, res) => middleware(req, res, () => undefined));
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    closeTasks.push(async () => {
      await registry.dispose();
      await new Promise<void>((resolve, reject) => {
        server.close(error => (error ? reject(error) : resolve()));
      });
    });

    const address = server.address() as AddressInfo;
    const response = await fetch(`http://127.0.0.1:${address.port}/api/tool-session/logout`, {
      method: 'POST',
      headers: {
        Cookie: `collab_design_editor_session_${session.binding}=${session.sessionId}`,
        'x-collab-design-editor-session-binding': session.binding,
      },
    });
    expect(response.status).toBe(204);
    expect(response.headers.get('set-cookie')).toContain('Max-Age=0');
    expect(registry.diagnostics(session.sessionId)).toBeUndefined();
  });
});
