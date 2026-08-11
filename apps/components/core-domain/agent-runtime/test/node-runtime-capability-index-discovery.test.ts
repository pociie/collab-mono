import { afterEach, describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { createNodeRuntimeCapabilityIndexDiscovery } from '../adapters/outbound/context-discovery/node-runtime-capability-index-discovery.js';

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map(root => rm(root, { recursive: true, force: true })),
  );
});

async function temporaryRoot(prefix: string): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), prefix));
  temporaryRoots.push(root);
  return root;
}

async function source(root: string, path: string, body: string): Promise<void> {
  const target = join(root, path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, body, 'utf8');
}

describe('node runtime capability index discovery', () => {
  it('discovers sanitized agent, skill, MCP, and loop descriptors in stable order', async () => {
    const root = await temporaryRoot('runtime-capability-index-');
    await source(
      root,
      'artifacts/agents/agent-operation/agents/context-curator.yaml',
      [
        'role:',
        '  name: context-curator',
        "  purpose: 'Select context without token: should-not-leak'",
      ].join('\n'),
    );
    await source(
      root,
      'skills/repository-context/SKILL.md',
      [
        '---',
        'name: repository-context',
        'description: Use when repository evidence is needed.',
        '---',
        '# Repository Context',
      ].join('\n'),
    );
    await source(
      root,
      'artifacts/agent-loop/operation/context/loop.yaml',
      ['schema: harness-loop/v1', 'id: context-loop', 'status: report_only'].join('\n'),
    );
    await source(
      root,
      'apps/agent/example/mcp-config.json',
      JSON.stringify({
        'safe-server': {
          type: 'stdio',
          command: 'secret-command',
          args: ['--authorization', 'should-not-leak'],
          env: { API_KEY: 'should-not-leak' },
          description: 'Provides safe repository search.',
        },
      }),
    );

    const discovery = createNodeRuntimeCapabilityIndexDiscovery();
    const first = await discovery.discover({
      workspaceRoot: root,
      requestRefId: 'request-1',
      sourceRevision: 'revision-1',
    });
    const second = await discovery.discover({
      workspaceRoot: root,
      requestRefId: 'request-1',
      sourceRevision: 'revision-1',
    });

    expect(first).toEqual(second);
    expect(first.descriptors.map(descriptor => descriptor.kind)).toEqual([
      'agent',
      'loop',
      'mcp',
      'skill',
    ]);
    expect(first.descriptors.every(descriptor => descriptor.authorityEffect === 'none')).toBe(true);
    const serialized = JSON.stringify(first);
    expect(serialized).not.toContain('secret-command');
    expect(serialized).not.toContain('should-not-leak');
    expect(serialized).not.toContain('API_KEY');
    expect(serialized).toContain('[redacted]');

    const mcp = first.descriptors.find(descriptor => descriptor.kind === 'mcp');
    expect(mcp).toMatchObject({
      name: 'safe-server',
      summary: 'Provides safe repository search.',
      maxDisclosureLevel: 'descriptor',
      estimatedBodyTokens: 0,
    });
  });

  it('does not traverse symlinks outside the canonical workspace root', async () => {
    const root = await temporaryRoot('runtime-capability-root-');
    const outside = await temporaryRoot('runtime-capability-outside-');
    await source(
      outside,
      'external/SKILL.md',
      ['---', 'name: escaped-skill', 'description: must not be discovered', '---'].join('\n'),
    );
    await mkdir(join(root, 'skills'), { recursive: true });
    await symlink(join(outside, 'external'), join(root, 'skills', 'escaped'));

    const result = await createNodeRuntimeCapabilityIndexDiscovery().discover({
      workspaceRoot: root,
      requestRefId: 'request-1',
    });

    expect(result.descriptors).toEqual([]);
  });

  it('fails closed when traversal or total source budgets are exhausted', async () => {
    const root = await temporaryRoot('runtime-capability-limits-');
    await source(
      root,
      'skills/one/SKILL.md',
      ['---', 'name: one', 'description: first skill', '---'].join('\n'),
    );

    await expect(
      createNodeRuntimeCapabilityIndexDiscovery({ maxVisitedEntries: 1 }).discover({
        workspaceRoot: root,
        requestRefId: 'request-1',
      }),
    ).rejects.toMatchObject({
      reason: 'visited_entry_limit_exceeded',
    });

    await expect(
      createNodeRuntimeCapabilityIndexDiscovery({ maxTotalSourceBytes: 8 }).discover({
        workspaceRoot: root,
        requestRefId: 'request-1',
      }),
    ).rejects.toMatchObject({
      reason: 'source_byte_limit_exceeded',
    });
  });
});
