import { mkdir, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, rm } from 'node:fs/promises';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createCollabAgentMcpServerParams,
  isCollabAgentMcpServerBuildCurrent,
} from './spawnCollabAgentMcp';

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map(root => rm(root, { recursive: true, force: true })),
  );
});

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'design-editor-mcp-build-'));
  temporaryRoots.push(root);
  const packageRoot = join(root, 'apps/agent/collab-agent-mcp');
  const sourceRoot = join(packageRoot, 'src/design-editor');
  const distRoot = join(packageRoot, 'dist');
  await Promise.all([mkdir(sourceRoot, { recursive: true }), mkdir(distRoot, { recursive: true })]);
  await Promise.all([
    writeFile(join(sourceRoot, 'adapter.ts'), 'export const adapter = true;\n'),
    writeFile(join(packageRoot, 'package.json'), '{}\n'),
    writeFile(join(packageRoot, 'tsconfig.json'), '{}\n'),
    writeFile(join(distRoot, 'server.js'), 'console.log("server");\n'),
  ]);
  return {
    root,
    serverEntry: join(distRoot, 'server.js'),
    source: join(sourceRoot, 'adapter.ts'),
    packageJson: join(packageRoot, 'package.json'),
    tsconfig: join(packageRoot, 'tsconfig.json'),
  };
}

describe('isCollabAgentMcpServerBuildCurrent', () => {
  it('rejects a compiled MCP entry older than its TypeScript source', async () => {
    const { root, serverEntry, source } = await fixture();
    const now = Date.now() / 1_000;
    await utimes(serverEntry, now - 20, now - 20);
    await utimes(source, now, now);

    await expect(isCollabAgentMcpServerBuildCurrent(root, serverEntry)).resolves.toBe(false);
  });

  it('accepts a compiled MCP entry newer than all build inputs', async () => {
    const { root, serverEntry, source, packageJson, tsconfig } = await fixture();
    const now = Date.now() / 1_000;
    await utimes(source, now - 20, now - 20);
    await utimes(packageJson, now - 20, now - 20);
    await utimes(tsconfig, now - 20, now - 20);
    await utimes(serverEntry, now, now);

    await expect(isCollabAgentMcpServerBuildCurrent(root, serverEntry)).resolves.toBe(true);
  });
});

describe('createCollabAgentMcpServerParams', () => {
  it('projects only allowlisted runtime values into the MCP child', () => {
    const params = createCollabAgentMcpServerParams('/repo', {
      isolatedHome: '/tmp/design-editor-session-home',
      baseEnvironment: {
        PATH: '/usr/bin',
        COLLAB_USER_ID: 'user-1',
        COLLAB_TEAM_ID: 'team-1',
        COLLAB_PROJECT_ID: 'project-1',
        COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER: 'must-not-use-parent-image-settings',
        OPENAI_API_KEY: 'must-not-use-parent-key',
        SENTINEL_PARENT_SECRET: 'must-not-leak',
        CODEX_HOME: '/host/codex-home',
        NODE_OPTIONS: '--require dangerous-hook',
      },
      launchEnvironment: {
        COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER: 'openai',
        COLLAB_DESIGN_EDITOR_IMAGE_MODEL: 'image-model',
        OPENAI_API_KEY: 'provider-secret',
      },
    });

    expect(params.command).toBe(process.execPath);
    expect(params.env).toEqual(
      expect.objectContaining({
        HOME: '/tmp/design-editor-session-home',
        COLLAB_USER_ID: 'user-1',
        COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER: 'openai',
        OPENAI_API_KEY: 'provider-secret',
      }),
    );
    expect(params.env).not.toHaveProperty('SENTINEL_PARENT_SECRET');
    expect(params.env).not.toHaveProperty('CODEX_HOME');
    expect(params.env).not.toHaveProperty('NODE_OPTIONS');
  });

  it('does not treat project image environment values as an implicit launch', () => {
    const params = createCollabAgentMcpServerParams('/repo', {
      baseEnvironment: {
        COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER: 'openai',
        COLLAB_DESIGN_EDITOR_IMAGE_MODEL: 'parent-image-model',
        OPENAI_API_KEY: 'parent-secret',
      },
    });

    expect(params.env).not.toHaveProperty('COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER');
    expect(params.env).not.toHaveProperty('COLLAB_DESIGN_EDITOR_IMAGE_MODEL');
    expect(params.env).not.toHaveProperty('OPENAI_API_KEY');
  });

  it('pins the authenticated session identity over conflicting parent values', () => {
    const params = createCollabAgentMcpServerParams('/repo', {
      baseEnvironment: {
        COLLAB_USER_ID: 'parent-user',
        COLLAB_TEAM_ID: 'parent-team',
        COLLAB_PROJECT_ID: 'parent-project',
      },
      sessionIdentity: {
        userId: 'lease-user',
        teamId: 'lease-team',
        projectId: 'lease-project',
      },
    });

    expect(params.env).toEqual(
      expect.objectContaining({
        COLLAB_USER_ID: 'lease-user',
        COLLAB_TEAM_ID: 'lease-team',
        COLLAB_PROJECT_ID: 'lease-project',
      }),
    );
  });
});
