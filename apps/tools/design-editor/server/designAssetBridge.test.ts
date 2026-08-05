import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createDesignAssetBridgeMiddleware,
  MAX_DESIGN_IMAGE_ASSET_BYTES,
} from './designAssetBridge';
import { DesignEditorToolSessionRegistry } from './designEditorToolSessionRegistry';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('Design Editor image artifact resolver', () => {
  it('uses the same 25 MiB ceiling as provider materialization and vision evaluation', () => {
    expect(MAX_DESIGN_IMAGE_ASSET_BYTES).toBe(25 * 1024 * 1024);
  });

  it('serves only a hash-pinned image concept contained by its run artifact', async () => {
    const repoRoot = await temporaryRepo();
    const fixture = await writeImageFixture(repoRoot, 'run-a', 'agent-runtime-observer');
    const server = createServer((request, response) => {
      void createDesignAssetBridgeMiddleware({ repoRoot })(request, response, () => undefined);
    });
    await listen(server);
    const address = server.address() as AddressInfo;
    try {
      const response = await fetch(
        `http://127.0.0.1:${address.port}/?runId=run-a&conceptId=concept-a&hash=${fixture.contentHash}`,
      );
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toBe('image/png');
      expect(Buffer.from(await response.arrayBuffer())).toEqual(fixture.bytes);

      const rejected = await fetch(
        `http://127.0.0.1:${address.port}/?runId=run-a&conceptId=concept-a&hash=sha256:${'0'.repeat(64)}`,
      );
      expect(rejected.status).toBe(404);
    } finally {
      await close(server);
    }
  });

  it('serves only the app/run pinned to the authenticated launch session', async () => {
    const repoRoot = await temporaryRepo();
    const runA = await writeImageFixture(repoRoot, 'run-a', 'agent-runtime-observer');
    const runB = await writeImageFixture(repoRoot, 'run-b', 'agent-runtime-observer');
    const registry = new DesignEditorToolSessionRegistry(repoRoot);
    const now = Date.now();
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
    const middleware = createDesignAssetBridgeMiddleware({ repoRoot, sessionRegistry: registry });
    const server = createServer((request, response) => {
      void middleware(request, response, () => undefined);
    });
    await listen(server);
    const address = server.address() as AddressInfo;
    const headers = {
      Cookie: `collab_design_editor_session_${session.binding}=${session.sessionId}`,
    };
    try {
      const allowed = await fetch(
        assetUrl(address.port, session.binding, 'run-a', runA.contentHash),
        { headers },
      );
      expect(allowed.status).toBe(200);

      const crossRun = await fetch(
        assetUrl(address.port, session.binding, 'run-b', runB.contentHash),
        { headers },
      );
      expect(crossRun.status).toBe(403);
      expect(await crossRun.text()).toContain('run scope mismatch');
    } finally {
      await registry.dispose();
      await close(server);
    }
  });
});

async function temporaryRepo() {
  const repoRoot = await mkdtemp(join(tmpdir(), 'design-asset-bridge-'));
  roots.push(repoRoot);
  return repoRoot;
}

async function writeImageFixture(repoRoot: string, runId: string, appId: string) {
  const runRoot = join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
  const imageRoot = join(runRoot, 'image-concepts');
  await mkdir(imageRoot, { recursive: true });
  const bytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
  const contentHash = `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
  await writeFile(join(imageRoot, 'concept-a.png'), bytes);
  await writeFile(
    join(runRoot, 'design-concept-sets.json'),
    JSON.stringify({
      appId,
      runId,
      sets: [
        {
          imageConcepts: [
            {
              id: 'concept-a',
              artifactRef: 'image-concepts/concept-a.png',
              contentHash,
              mimeType: 'image/png',
            },
          ],
        },
      ],
    }),
  );
  return { bytes, contentHash };
}

function assetUrl(port: number, binding: string, runId: string, hash: string) {
  const query = new URLSearchParams({
    runId,
    conceptId: 'concept-a',
    hash,
    toolSessionBinding: binding,
  });
  return `http://127.0.0.1:${port}/?${query.toString()}`;
}

function listen(server: ReturnType<typeof createServer>) {
  return new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
}

function close(server: ReturnType<typeof createServer>) {
  return new Promise<void>((resolve, reject) => {
    server.close(error => (error ? reject(error) : resolve()));
  });
}
