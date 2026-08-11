import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createFileRuntimeArtifactReader } from './file-runtime-artifact-reader.js';

const temporaryRoots: string[] = [];

async function writeJson(path: string, value: unknown): Promise<void> {
  await mkdir(join(path, '..'), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, 'utf-8');
}

async function createRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'collab-source-agent-'));
  temporaryRoots.push(root);
  return root;
}

async function writeSourceAgent(root: string, id: string): Promise<void> {
  const runtimeRoot = join(root, 'artifacts', 'agents', 'work-area', 'runtime');
  const agentRoot = join(runtimeRoot, 'agents', id);
  await mkdir(join(agentRoot, 'scripts'), { recursive: true });
  await mkdir(join(agentRoot, 'skills'), { recursive: true });
  await mkdir(join(agentRoot, 'mcps'), { recursive: true });
  await writeFile(join(agentRoot, 'instructions.md'), `# ${id}\n`, 'utf-8');
  await writeFile(join(agentRoot, 'scripts', 'init.mjs'), `console.log('${id}');\n`, 'utf-8');
  await writeJson(join(agentRoot, 'skills', 'manifest.json'), {
    agentId: id,
    skills: [{ name: `${id}-skill`, source: 'local-artifact', path: `artifacts/${id}/SKILL.md` }],
  });
  await writeJson(join(agentRoot, 'mcps', 'manifest.json'), { agentId: id, mcps: [] });
  await writeJson(join(agentRoot, 'agent.json'), {
    kind: 'collab-agent-project',
    version: 1,
    id,
    name: id,
    tier: 'personal',
    scope: [id],
    instructionsPath: `agents/${id}/instructions.md`,
    initScriptPath: `agents/${id}/scripts/init.mjs`,
    skillManifestPath: `agents/${id}/skills/manifest.json`,
    mcpManifestPath: `agents/${id}/mcps/manifest.json`,
  });
}

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map(root => rm(root, { recursive: true, force: true })),
  );
});

describe('file runtime artifact reader', () => {
  it('loads source-managed work-area agents and narrows them with the exact user projection', async () => {
    const root = await createRoot();
    const runtimeRoot = join(root, 'artifacts', 'agents', 'work-area', 'runtime');
    await writeSourceAgent(root, 'front');
    await writeSourceAgent(root, 'back');
    await writeJson(join(runtimeRoot, 'manifest.json'), {
      kind: 'collab-agent-artifact-manifest',
      version: 1,
      sourceLayer: 'project_profile',
      scope: 'personal',
      agents: [
        {
          id: 'front',
          name: 'Front',
          tier: 'personal',
          scope: ['front'],
          projectPath: 'agents/front',
        },
        { id: 'back', name: 'Back', tier: 'personal', scope: ['back'], projectPath: 'agents/back' },
      ],
    });
    await writeJson(
      join(root, '.collab', 'memory', 'configuration', 'agents', 'users', 'user-1', 'profile.json'),
      {
        kind: 'collab-agent-runtime-profile',
        version: 1,
        scope: 'personal',
        profileId: 'active',
        userId: 'user-1',
        generatedAt: '2026-08-11T00:00:00.000Z',
        activeTeamId: 'team-1',
        activeProjectId: 'project-1',
        assignedWorkAreaIds: ['front'],
        overrides: [
          {
            agentRole: 'front',
            preferredModel: 'model-narrower',
            preferredProvider: 'provider-narrower',
            additionalInstructions: 'Use the accepted component contract.',
          },
        ],
        modelConnections: [],
      },
    );

    const bundle = await createFileRuntimeArtifactReader({ collabRoot: root }).read({
      userId: 'user-1',
      teamId: 'team-1',
      tierPreference: 'personal',
    });

    expect(bundle?.entries).toHaveLength(1);
    expect(bundle?.entries[0]?.agent).toMatchObject({
      id: 'front',
      skills: ['front-skill'],
    });
    expect(bundle?.entries[0]?.agent.instructions).toContain(
      'Use the accepted component contract.',
    );
    expect(bundle?.entries[0]?.policy).toMatchObject({
      preferredModel: 'model-narrower',
      preferredProvider: 'provider-narrower',
    });
  });

  it('does not apply a different user profile and falls back to the full source catalog', async () => {
    const root = await createRoot();
    const runtimeRoot = join(root, 'artifacts', 'agents', 'work-area', 'runtime');
    await writeSourceAgent(root, 'front');
    await writeJson(join(runtimeRoot, 'manifest.json'), {
      kind: 'collab-agent-artifact-manifest',
      version: 1,
      sourceLayer: 'project_profile',
      scope: 'personal',
      agents: [
        {
          id: 'front',
          name: 'Front',
          tier: 'personal',
          scope: ['front'],
          projectPath: 'agents/front',
        },
      ],
    });

    const bundle = await createFileRuntimeArtifactReader({ collabRoot: root }).read({
      userId: 'user-2',
      teamId: 'team-1',
    });

    expect(bundle?.entries.map(entry => entry.agent.id)).toEqual(['front']);
    expect(await readFile(join(runtimeRoot, 'manifest.json'), 'utf-8')).toContain(
      'project_profile',
    );
  });
});
