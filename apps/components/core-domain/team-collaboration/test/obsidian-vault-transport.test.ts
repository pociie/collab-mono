import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { parse, stringify } from 'yaml';
import { describe, expect, it } from 'vitest';
import { ObsidianApiClient } from '../adapters/outbound/obsidian/obsidian-api-client.js';
import {
  ObsidianVaultTransport,
  ObsidianVaultTransportError,
  SUPPORTED_MARKDOWN_PATCH_VERSION,
  SUPPORTED_OBSIDIAN_PLUGIN_VERSION,
} from '../adapters/outbound/obsidian/obsidian-vault-transport.js';
import type {
  CollabAgentsFile,
  CollabMembershipsFile,
  CollabPersonalSettingsFile,
  CollabProjectsFile,
  CollabTeamsFile,
  CollabUsersFile,
  CollabWorkAreasFile,
} from '../adapters/outbound/storage/team-contracts.js';

const API_KEY = 'fake-loopback-api-key';

const canonicalEnvelopeCases = [
  {
    kind: 'collab-users',
    fileName: 'users.collab.yaml',
    envelope: {
      kind: 'collab-users',
      version: 1,
      users: [{ userId: 'user-1', displayName: 'Example User' }],
    } satisfies CollabUsersFile,
  },
  {
    kind: 'collab-teams',
    fileName: 'teams.collab.yaml',
    envelope: {
      kind: 'collab-teams',
      version: 1,
      teams: [
        {
          teamId: 'team-1',
          name: 'Example Team',
          short: 'EXT',
          accent: '#4f46e5',
          language: 'English',
          status: 'active',
        },
      ],
    } satisfies CollabTeamsFile,
  },
  {
    kind: 'collab-memberships',
    fileName: 'memberships.collab.yaml',
    envelope: {
      kind: 'collab-memberships',
      version: 1,
      memberships: [{ teamId: 'team-1', userId: 'user-1', role: 'owner' }],
    } satisfies CollabMembershipsFile,
  },
  {
    kind: 'collab-projects',
    fileName: 'projects.collab.yaml',
    envelope: {
      kind: 'collab-projects',
      version: 1,
      projects: [
        {
          projectId: 'project-1',
          teamId: 'team-1',
          name: 'Example Project',
          description: 'Bounded transport fixture',
          color: '#0ea5e9',
          status: 'active',
          activeWorkAreaIds: ['review'],
        },
      ],
    } satisfies CollabProjectsFile,
  },
  {
    kind: 'collab-personal-settings',
    fileName: 'personal-settings.collab.yaml',
    envelope: {
      kind: 'collab-personal-settings',
      version: 1,
      settings: [
        {
          userId: 'user-1',
          activeTeamId: 'team-1',
          activeProjectId: 'project-1',
          assignedWorkAreaIds: ['review'],
          role: 'member',
          slotPluginMap: { review: ['typescript-review'] },
          workflowOverrides: [
            {
              agentRole: 'review',
              preferredModel: 'o4-mini',
              preferredProvider: 'codex',
              additionalInstructions: 'Review the bounded change',
            },
          ],
          modelAuth: [
            {
              providerId: 'codex',
              selectedModel: 'o4-mini',
              reasoningEffort: 'medium',
              connectionMethod: 'cli',
              authenticated: true,
            },
          ],
        },
      ],
    } satisfies CollabPersonalSettingsFile,
  },
  {
    kind: 'collab-work-areas',
    fileName: 'work-areas.collab.yaml',
    envelope: {
      kind: 'collab-work-areas',
      version: 1,
      workAreas: [
        {
          workAreaId: 'review',
          label: 'Review',
          description: 'Review bounded changes',
          color: '#f59e0b',
          order: 1,
        },
      ],
    } satisfies CollabWorkAreasFile,
  },
  {
    kind: 'collab-agents',
    fileName: 'agents.collab.yaml',
    envelope: {
      kind: 'collab-agents',
      version: 1,
      defaultModel: 'o4-mini',
      modelProviders: [{ id: 'codex', kind: 'openai', models: ['o4-mini'] }],
      agents: [
        {
          agent: {
            id: 'reviewer',
            name: 'Reviewer',
            tier: 'team',
            scope: ['review'],
            instructions: 'Review bounded changes',
            skills: ['typescript-review'],
          },
          policy: {
            allowModelOverride: false,
            allowInstructionAppend: true,
            requiresApproval: false,
            preferredModel: 'o4-mini',
            preferredProvider: 'codex',
          },
        },
      ],
      workflows: [
        {
          id: 'review-flow',
          fromAgentId: 'implementer',
          toAgentId: 'reviewer',
          spec: {
            trigger: 'implementation_complete',
            context: 'changed_files',
            autoRoute: true,
          },
          policy: { maxSessionWait: '5m', maxCoordination: 2 },
          confidencePolicy: {
            threshold: 0.8,
            spawnBudgetHint: 1,
            lowConfidenceAction: 'request_context',
          },
        },
      ],
      contextEvidence: {
        reviewer: [
          {
            kind: 'workspace_file',
            label: 'Team contract',
            path: 'collab/settings/agents.collab.yaml',
            confidence: 1,
            policyStatus: 'allowed',
          },
        ],
      },
    } satisfies CollabAgentsFile,
  },
] as const;

describe('ObsidianVaultTransport', () => {
  it('negotiates only the characterized plugin 5.0.2 and markdown-patch 2', async () => {
    await withLoopbackServer(
      (_request, response) => {
        sendJson(response, 200, {
          authenticated: true,
          versions: { self: '5.0.2' },
        });
      },
      async baseUrl => {
        const capabilities = await createTransport(baseUrl).negotiate();

        expect(capabilities).toEqual({
          pluginVersion: SUPPORTED_OBSIDIAN_PLUGIN_VERSION,
          markdownPatchVersion: SUPPORTED_MARKDOWN_PATCH_VERSION,
        });
      },
    );
  });

  it.each([
    ['missing', { authenticated: true }],
    ['unsupported', { authenticated: true, versions: { self: '5.0.3' } }],
  ])('fails closed for %s plugin version information', async (_label, payload) => {
    await withLoopbackServer(
      (_request, response) => sendJson(response, 200, payload),
      async baseUrl => {
        await expectTransportError(createTransport(baseUrl).negotiate(), 'unsupported_version');
      },
    );
  });

  it('reads the document-map revision before fetching content', async () => {
    const requestOrder: string[] = [];
    await withLoopbackServer(
      (request, response) => {
        if (request.url === '/') {
          requestOrder.push('negotiate');
          return sendVersion(response);
        }
        if (request.headers.accept === 'application/vnd.olrapi.document-map+json') {
          requestOrder.push('document-map');
          expect(request.headers['markdown-patch-version']).toBe('2');
          return sendJson(response, 200, { version: 'content-hash-1' });
        }
        requestOrder.push('content');
        return sendText(response, 200, 'kind: collab-teams\nversion: 1\nteams: []\n');
      },
      async baseUrl => {
        await expect(
          createTransport(baseUrl).readDocument('collab/settings/teams.collab.yaml'),
        ).resolves.toEqual({
          revision: 'content-hash-1',
          content: 'kind: collab-teams\nversion: 1\nteams: []\n',
        });
      },
    );

    expect(requestOrder).toEqual(['negotiate', 'document-map', 'content']);
  });

  it.each(canonicalEnvelopeCases)(
    'conditionally root-patches $kind with YAML parse-semantic equivalence',
    async ({ fileName, kind, envelope }) => {
      const requests: CapturedRequest[] = [];
      const replacement = stringify(envelope);
      const expectedRevision = `content-hash-${kind}`;
      let storedContent = '';

      await withLoopbackServer(
        async (request, response) => {
          const captured = await captureRequest(request);
          requests.push(captured);
          if (captured.url === '/') return sendVersion(response);
          if (captured.method === 'PATCH') {
            storedContent = stringify(parse(captured.body));
            return sendText(response, 200, storedContent);
          }
          return sendText(response, 404, '');
        },
        async baseUrl => {
          await createTransport(baseUrl).replaceDocumentRoot(
            `collab/settings/${fileName}`,
            replacement,
            expectedRevision,
          );
        },
      );

      const patch = requests.find(request => request.method === 'PATCH');
      expect(patch).toMatchObject({
        method: 'PATCH',
        url: `/vault/collab/settings/${fileName}`,
        body: replacement,
      });
      expect(patch?.headers).toMatchObject({
        'markdown-patch-version': '2',
        'target-type': 'heading',
        target: 'null',
        operation: 'replace',
        'if-match': expectedRevision,
        'content-type': 'text/markdown',
      });
      expect(requests.some(request => request.method === 'PUT')).toBe(false);
      expect(parse(storedContent)).toEqual(parse(replacement));
    },
  );

  it('maps 412 to conflict without a blind retry', async () => {
    let patchAttempts = 0;
    const storedContent = 'original';
    await withLoopbackServer(
      async (request, response) => {
        if (request.url === '/') return sendVersion(response);
        if (request.method === 'PATCH') {
          patchAttempts += 1;
          await readBody(request);
          return sendJson(response, 412, { message: 'precondition failed' });
        }
        return sendText(response, 200, storedContent);
      },
      async baseUrl => {
        await expectTransportError(
          createTransport(baseUrl).replaceDocumentRoot(
            'collab/settings/teams.collab.yaml',
            'replacement',
            'stale-revision',
          ),
          'conflict',
        );
      },
    );

    expect(patchAttempts).toBe(1);
    expect(storedContent).toBe('original');
  });

  it('keeps safe error classifications distinct', async () => {
    await expectReadFailure(404, 'not_found');
    await expectNegotiationFailure(401, 'unauthorized');
    await expectPatchFailure(403, 'read_only');
    await expectNegotiationFailure(503, 'unavailable');

    await withLoopbackServer(
      (request, response) => {
        if (request.url === '/') return sendVersion(response);
        return sendJson(response, 200, { headings: [] });
      },
      async baseUrl => {
        await expectTransportError(
          createTransport(baseUrl).readDocument('collab/settings/teams.collab.yaml'),
          'invalid_response',
        );
      },
    );
  });

  it('classifies a loopback connection failure as unavailable', async () => {
    const unavailableUrl = await reserveThenCloseLoopbackAddress();
    await expectTransportError(createTransport(unavailableUrl).negotiate(), 'unavailable');
  });

  it('writes, reads, permanently deletes, verifies absence, and repeats sentinel cleanup', async () => {
    const files = new Map<string, string>();
    const requests: CapturedRequest[] = [];
    await withLoopbackServer(
      async (request, response) => {
        const captured = await captureRequest(request);
        requests.push(captured);
        if (captured.url === '/') return sendVersion(response);

        const url = new URL(captured.url, 'http://loopback');
        if (captured.method === 'PUT') {
          files.set(url.pathname, captured.body);
          return sendText(response, 204, '');
        }
        if (captured.method === 'DELETE') {
          expect(url.searchParams.get('permanent')).toBe('true');
          const existed = files.delete(url.pathname);
          return sendText(response, existed ? 204 : 404, '');
        }
        const content = files.get(url.pathname);
        return content === undefined
          ? sendText(response, 404, '')
          : sendText(response, 200, content);
      },
      async baseUrl => {
        const transport = createTransport(baseUrl);
        const outcome = await transport.verifySentinelWrite();

        expect(outcome.kind).toBe('verified');
        expect(outcome.sentinelPath).toMatch(/^collab\/\.transport-sentinels\/[0-9a-f-]{36}\.md$/);
        expect(files).toEqual(new Map());
        await expect(transport.cleanupSentinel(outcome.sentinelPath)).resolves.toBe(true);
      },
    );

    const sentinelPuts = requests.filter(request => request.method === 'PUT');
    const sentinelDeletes = requests.filter(request => request.method === 'DELETE');
    expect(sentinelPuts).toHaveLength(1);
    expect(sentinelPuts[0]?.body).toMatch(/^collab-transport-sentinel:[0-9a-f-]{36}$/);
    expect(sentinelPuts[0]?.body).not.toContain(API_KEY);
    expect(sentinelDeletes).toHaveLength(2);
  });

  it('rejects deletion outside its uniquely owned sentinel namespace', async () => {
    await withLoopbackServer(
      (_request, response) => sendVersion(response),
      async baseUrl => {
        await expectTransportError(
          createTransport(baseUrl).cleanupSentinel('collab/settings/teams.collab.yaml'),
          'invalid_response',
        );
      },
    );
  });

  it('returns cleanup_required when post-delete absence cannot be proven', async () => {
    let sentinelContent = '';
    await withLoopbackServer(
      async (request, response) => {
        if (request.url === '/') return sendVersion(response);
        if (request.method === 'PUT') {
          sentinelContent = await readBody(request);
          return sendText(response, 204, '');
        }
        if (request.method === 'DELETE') return sendText(response, 204, '');
        return sendText(response, 200, sentinelContent);
      },
      async baseUrl => {
        await expect(createTransport(baseUrl).verifySentinelWrite()).resolves.toMatchObject({
          kind: 'cleanup_required',
        });
      },
    );
  });

  it('cleans up in finally when exact sentinel readback fails', async () => {
    let deleteAttempts = 0;
    let deleted = false;
    await withLoopbackServer(
      async (request, response) => {
        if (request.url === '/') return sendVersion(response);
        if (request.method === 'PUT') {
          await readBody(request);
          return sendText(response, 204, '');
        }
        if (request.method === 'DELETE') {
          deleteAttempts += 1;
          deleted = true;
          return sendText(response, 204, '');
        }
        return deleted
          ? sendText(response, 404, '')
          : sendText(response, 200, 'not-the-sentinel-content');
      },
      async baseUrl => {
        await expectTransportError(
          createTransport(baseUrl).verifySentinelWrite(),
          'invalid_response',
        );
      },
    );

    expect(deleteAttempts).toBe(1);
  });

  it('redacts authorization and Vault content from diagnostics', async () => {
    const sensitiveKey = 'credential-material-must-not-leak';
    const sensitiveContent = 'vault-content-must-not-leak';
    await withLoopbackServer(
      async (request, response) => {
        if (request.url === '/') return sendVersion(response);
        await readBody(request);
        return sendJson(response, 400, {
          message: `${sensitiveKey}:${sensitiveContent}`,
        });
      },
      async baseUrl => {
        const transport = new ObsidianVaultTransport(new ObsidianApiClient(baseUrl, sensitiveKey));
        const error = await captureTransportError(
          transport.replaceDocumentRoot(
            'collab/settings/private.collab.yaml',
            sensitiveContent,
            'revision-1',
          ),
        );
        const diagnostics = `${String(error)} ${JSON.stringify(error)}`;

        expect(diagnostics).not.toContain(sensitiveKey);
        expect(diagnostics).not.toContain(sensitiveContent);
        expect(diagnostics).not.toContain('private.collab.yaml');
        expect(error.kind).toBe('invalid_response');
      },
    );
  });
});

type LoopbackHandler = (request: IncomingMessage, response: ServerResponse) => void | Promise<void>;

interface CapturedRequest {
  readonly method: string;
  readonly url: string;
  readonly headers: IncomingMessage['headers'];
  readonly body: string;
}

async function withLoopbackServer(
  handler: LoopbackHandler,
  run: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const server = createServer((request, response) => {
    Promise.resolve(handler(request, response)).catch(() => {
      if (!response.headersSent) sendJson(response, 500, { message: 'fake server failure' });
      else response.destroy();
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address() as AddressInfo;

  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close(error => (error ? reject(error) : resolve()));
    });
  }
}

async function reserveThenCloseLoopbackAddress(): Promise<string> {
  const server = createServer();
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address() as AddressInfo;
  await new Promise<void>((resolve, reject) => {
    server.close(error => (error ? reject(error) : resolve()));
  });
  return `http://127.0.0.1:${address.port}`;
}

function createTransport(baseUrl: string): ObsidianVaultTransport {
  return new ObsidianVaultTransport(new ObsidianApiClient(baseUrl, API_KEY));
}

function sendVersion(response: ServerResponse): void {
  sendJson(response, 200, {
    authenticated: true,
    versions: { self: SUPPORTED_OBSIDIAN_PLUGIN_VERSION },
  });
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
}

function sendText(response: ServerResponse, status: number, body: string): void {
  response.writeHead(status, { 'Content-Type': 'text/markdown' });
  response.end(body);
}

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function captureRequest(request: IncomingMessage): Promise<CapturedRequest> {
  return {
    method: request.method ?? '',
    url: request.url ?? '',
    headers: request.headers,
    body: await readBody(request),
  };
}

async function captureTransportError(
  promise: Promise<unknown>,
): Promise<ObsidianVaultTransportError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ObsidianVaultTransportError);
    return error as ObsidianVaultTransportError;
  }
  throw new Error('Expected ObsidianVaultTransportError');
}

async function expectTransportError(
  promise: Promise<unknown>,
  kind: ObsidianVaultTransportError['kind'],
): Promise<void> {
  const error = await captureTransportError(promise);
  expect(error.kind).toBe(kind);
}

async function expectReadFailure(
  status: number,
  kind: ObsidianVaultTransportError['kind'],
): Promise<void> {
  await withLoopbackServer(
    (request, response) => {
      if (request.url === '/') return sendVersion(response);
      return sendJson(response, status, { message: 'safe fake failure' });
    },
    async baseUrl => {
      await expectTransportError(
        createTransport(baseUrl).readDocument('collab/settings/teams.collab.yaml'),
        kind,
      );
    },
  );
}

async function expectNegotiationFailure(
  status: number,
  kind: ObsidianVaultTransportError['kind'],
): Promise<void> {
  await withLoopbackServer(
    (_request, response) => sendJson(response, status, { message: 'safe fake failure' }),
    async baseUrl => {
      await expectTransportError(createTransport(baseUrl).negotiate(), kind);
    },
  );
}

async function expectPatchFailure(
  status: number,
  kind: ObsidianVaultTransportError['kind'],
): Promise<void> {
  await withLoopbackServer(
    async (request, response) => {
      if (request.url === '/') return sendVersion(response);
      await readBody(request);
      return sendJson(response, status, { message: 'safe fake failure' });
    },
    async baseUrl => {
      await expectTransportError(
        createTransport(baseUrl).replaceDocumentRoot(
          'collab/settings/teams.collab.yaml',
          'replacement',
          'revision',
        ),
        kind,
      );
    },
  );
}
