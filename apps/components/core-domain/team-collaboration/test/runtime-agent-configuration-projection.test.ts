import { afterEach, describe, expect, it } from 'vitest';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { AgentRuntimeConfigurationProjectionAdapter } from '../adapters/outbound/agent-runtime/agent-runtime-configuration-projection.adapter.js';

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map(root => rm(root, { recursive: true, force: true })),
  );
});

describe('runtime agent configuration projection', () => {
  it('writes mutable personal selection under runtime memory without generating agent capability files', async () => {
    const root = await mkdtemp(join(tmpdir(), 'collab-agent-configuration-'));
    temporaryRoots.push(root);
    const adapter = new AgentRuntimeConfigurationProjectionAdapter({ collabRoot: root });

    await adapter.writeUserProfile({
      userId: 'user/one',
      activeTeamId: 'team-1',
      activeProjectId: 'project-1',
      assignedWorkAreaIds: ['front'],
      workflowOverrides: [
        {
          agentRole: 'front',
          preferredModel: 'model-narrower',
          additionalInstructions: 'Use the accepted component contract.',
        },
      ],
      modelAuth: [],
    });

    const profilePath = join(
      root,
      '.collab',
      'memory',
      'configuration',
      'agents',
      'users',
      'user%2Fone',
      'profile.json',
    );
    const profile = JSON.parse(await readFile(profilePath, 'utf-8')) as Record<string, unknown>;
    expect(profile).toMatchObject({ userId: 'user/one', assignedWorkAreaIds: ['front'] });
    await expect(access(join(root, '.collab.artifact', 'agents', 'personal'))).rejects.toThrow();
  });

  it('writes team-defined capability requests only as a mutable runtime projection', async () => {
    const root = await mkdtemp(join(tmpdir(), 'collab-agent-configuration-'));
    temporaryRoots.push(root);
    const adapter = new AgentRuntimeConfigurationProjectionAdapter({ collabRoot: root });

    await adapter.writeTeamProfile({
      teamId: 'team-1',
      defaultModel: 'model-1',
      modelProviders: [],
      declarations: [],
      entries: [
        {
          agent: {
            id: 'reviewer',
            name: 'Reviewer',
            tier: 'team',
            scope: ['review'],
            skills: ['code-review-and-quality'],
            mcps: ['readonly-review-tools'],
          },
          policy: {
            allowModelOverride: false,
            allowInstructionAppend: false,
            requiresApproval: true,
            preferredModel: 'model-1',
          },
        },
      ],
    });

    const teamRoot = join(root, '.collab', 'memory', 'configuration', 'agents', 'team');
    const manifest = JSON.parse(await readFile(join(teamRoot, 'manifest.json'), 'utf-8')) as {
      agents: Array<{ id: string }>;
    };
    const mcpManifest = JSON.parse(
      await readFile(join(teamRoot, 'reviewer', 'mcps', 'manifest.json'), 'utf-8'),
    ) as { mcps: Array<Record<string, unknown>> };
    expect(manifest.agents).toEqual([expect.objectContaining({ id: 'reviewer' })]);
    expect(mcpManifest.mcps).toEqual([expect.objectContaining({ name: 'readonly-review-tools' })]);
    expect(JSON.stringify(mcpManifest)).not.toContain('command');
  });
});
