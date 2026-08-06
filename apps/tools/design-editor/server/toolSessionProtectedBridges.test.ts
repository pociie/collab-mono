import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import type { Connect } from 'vite';
import { DesignEditorToolSessionRegistry } from './designEditorToolSessionRegistry';
import { createDesignConversationBridgeMiddleware } from './designConversationBridge';
import { createDesignPromptBridgeMiddleware } from './designPromptBridge';
import { createDesignImagePromptBridgeMiddleware } from './designImagePromptBridge';
import { createDesignAssetBridgeMiddleware } from './designAssetBridge';

const closeTasks: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(closeTasks.splice(0).map(close => close()));
});

describe('authenticated Design Editor bridge boundary', () => {
  it.each([
    [
      'conversation',
      '/api/design-conversation',
      'POST',
      (registry: DesignEditorToolSessionRegistry) =>
        createDesignConversationBridgeMiddleware({ repoRoot: '/repo', sessionRegistry: registry }),
    ],
    [
      'structured prompt',
      '/api/design-prompt',
      'POST',
      (registry: DesignEditorToolSessionRegistry) =>
        createDesignPromptBridgeMiddleware({ repoRoot: '/repo', sessionRegistry: registry }),
    ],
    [
      'image prompt plan',
      '/api/design-image-prompt',
      'POST',
      (registry: DesignEditorToolSessionRegistry) =>
        createDesignImagePromptBridgeMiddleware({ sessionRegistry: registry }),
    ],
    [
      'image asset',
      '/api/design-assets?runId=run-a&conceptId=concept-a&hash=sha256%3A' + '0'.repeat(64),
      'GET',
      (registry: DesignEditorToolSessionRegistry) =>
        createDesignAssetBridgeMiddleware({ repoRoot: '/repo', sessionRegistry: registry }),
    ],
  ])(
    'rejects the %s bridge before dispatch when the session cookie is absent',
    async (_label, path, method, createMiddleware) => {
      const registry = new DesignEditorToolSessionRegistry('/repo');
      const middleware = createMiddleware(registry) as Connect.NextHandleFunction;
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
      const response = await fetch(`http://127.0.0.1:${address.port}${path}`, {
        method,
        ...(method === 'POST'
          ? { headers: { 'Content-Type': 'application/json' }, body: '{}' }
          : {}),
      });
      expect(response.status).toBe(401);
      expect(await response.text()).toContain('session');
    },
  );
});
