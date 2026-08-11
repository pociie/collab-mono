import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createFileAgentRuntimeProfileReader } from './file-agent-runtime-profile-reader.js';

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map(root => rm(root, { recursive: true, force: true })),
  );
});

describe('file agent runtime profile reader', () => {
  it('reads only the exact user projection from runtime memory', async () => {
    const root = await mkdtemp(join(tmpdir(), 'collab-agent-profile-'));
    temporaryRoots.push(root);
    const profileRoot = join(
      root,
      '.collab',
      'memory',
      'configuration',
      'agents',
      'users',
      'user-1',
    );
    await mkdir(profileRoot, { recursive: true });
    await writeFile(
      join(profileRoot, 'profile.json'),
      JSON.stringify({
        kind: 'collab-agent-runtime-profile',
        version: 1,
        scope: 'personal',
        profileId: 'active',
        userId: 'user-1',
        generatedAt: '2026-08-11T00:00:00.000Z',
        activeTeamId: 'team-1',
        activeProjectId: 'project-1',
        assignedWorkAreaIds: ['front'],
        overrides: [],
        modelConnections: [],
      }),
    );
    const reader = createFileAgentRuntimeProfileReader({ collabRoot: root });

    await expect(reader.read('user-1')).resolves.toMatchObject({ userId: 'user-1' });
    await expect(reader.read('user-2')).resolves.toBeUndefined();
  });

  it('encodes user ids instead of allowing path traversal', async () => {
    const root = await mkdtemp(join(tmpdir(), 'collab-agent-profile-'));
    temporaryRoots.push(root);
    const reader = createFileAgentRuntimeProfileReader({ collabRoot: root });

    await expect(reader.read('../outside')).resolves.toBeUndefined();
  });
});
