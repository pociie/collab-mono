import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { imageProviderDiagnostics } from './agent-runtime-observer-adapter.js';

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('image provider diagnostics', () => {
  it('projects ready combined governance without exposing credential values or env objects', async () => {
    const workspaceRoot = await mkdtemp(join(tmpdir(), 'image-provider-diagnostics-'));
    roots.push(workspaceRoot);
    const secret = 'sk-phase25-sentinel-never-render';
    const diagnostics = await imageProviderDiagnostics(workspaceRoot, 'run-a', {
      OPENAI_API_KEY: secret,
      COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER: 'openai',
      COLLAB_DESIGN_EDITOR_IMAGE_MODEL: 'image-model',
      COLLAB_DESIGN_EDITOR_IMAGE_COST_PER_CANDIDATE_MINOR: '2',
      COLLAB_DESIGN_EDITOR_IMAGE_MAX_COST_MINOR: '100',
      COLLAB_DESIGN_EDITOR_IMAGE_QUOTA: '12',
      COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_PROVIDER: 'openai',
      COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_MODEL: 'critic-model',
      COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_COST_PER_EVALUATION_MINOR: '3',
      COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_QUOTA: '12',
    });
    const serialized = JSON.stringify(diagnostics);

    expect(diagnostics).toMatchObject({
      aggregateReadiness: 'ready',
      generator: {
        readiness: 'ready',
        credential: 'configured',
        unitCostMinor: 2,
      },
      critic: {
        readiness: 'ready',
        credential: 'configured',
        unitCostMinor: 3,
      },
      governance: {
        readiness: 'ready',
        maxCostMinor: 100,
        generatorQuotaUnits: 12,
        criticQuotaUnits: 12,
      },
      redaction: {
        credentialValuesExposed: false,
        environmentDumpExposed: false,
        authorizationHeadersExposed: false,
      },
    });
    expect(serialized).not.toContain(secret);
    expect(serialized).not.toContain('Bearer');
    expect(serialized).not.toContain('OPENAI_API_KEY');
  });

  it('distinguishes a disabled critic from an opted-in incomplete critic', async () => {
    const workspaceRoot = await mkdtemp(join(tmpdir(), 'image-provider-diagnostics-'));
    roots.push(workspaceRoot);
    const disabled = await imageProviderDiagnostics(workspaceRoot, 'run-disabled', {});
    const incomplete = await imageProviderDiagnostics(workspaceRoot, 'run-incomplete', {
      COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_PROVIDER: 'openai',
    });

    expect(disabled.critic).toMatchObject({
      readiness: 'disabled',
      code: 'provider-not-selected',
    });
    expect(incomplete.critic).toMatchObject({
      readiness: 'incomplete',
      code: 'credential-missing',
    });
  });
});
