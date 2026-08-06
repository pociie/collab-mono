import { describe, expect, it } from 'vitest';
import { DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION } from '@collab/app-tool-runtime';
import { createDesignEditorImageLaunchEnvironment } from './designEditorImageLaunchEnvironment';

const policy = {
  schemaVersion: DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
  expectedPolicyRevision: 'settings-7',
  generator: {
    connectionRef: 'connection:owner:openai:apiKey',
    providerId: 'openai' as const,
    modelId: 'image-model',
    quote: {
      currency: 'USD' as const,
      unit: 'generator-candidate' as const,
      unitCostMinor: 3,
      revision: 'operator-2026-08-05',
    },
    quotaUnits: 12,
  },
  critic: { enabled: false as const },
  maxCostMinor: 36,
  timeoutMs: 180_000,
  updatedAt: '2026-08-05T00:00:00.000Z',
};

describe('createDesignEditorImageLaunchEnvironment', () => {
  it('projects a validated policy and resolved secret only at the child boundary', () => {
    const result = createDesignEditorImageLaunchEnvironment({
      policy,
      credential: { providerId: 'openai', secret: 'sentinel-provider-secret' },
    });

    expect(result.environment).toMatchObject({
      COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER: 'openai',
      COLLAB_DESIGN_EDITOR_IMAGE_MODEL: 'image-model',
      COLLAB_DESIGN_EDITOR_IMAGE_COST_PER_CANDIDATE_MINOR: '3',
      COLLAB_DESIGN_EDITOR_IMAGE_MAX_COST_MINOR: '36',
      COLLAB_DESIGN_EDITOR_IMAGE_QUOTA: '12',
      COLLAB_DESIGN_EDITOR_IMAGE_TIMEOUT_MS: '180000',
      OPENAI_API_KEY: 'sentinel-provider-secret',
    });
    expect(JSON.stringify(result.diagnostics)).not.toContain('sentinel-provider-secret');
    expect(JSON.stringify(result.diagnostics)).not.toContain('connection:owner');
    expect(result.environment).not.toHaveProperty('COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_PROVIDER');
    expect(result.environment).not.toHaveProperty('COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_MODEL');
  });

  it('projects independently metered critic settings only when enabled', () => {
    const result = createDesignEditorImageLaunchEnvironment({
      policy: {
        ...policy,
        critic: {
          enabled: true,
          connectionRef: policy.generator.connectionRef,
          providerId: 'openai',
          modelId: 'vision-model',
          quote: {
            currency: 'USD',
            unit: 'vision-critic-evaluation',
            unitCostMinor: 2,
            revision: 'operator-critic-2026-08-05',
          },
          quotaUnits: 12,
        },
        maxCostMinor: 60,
      },
      credential: { providerId: 'openai', secret: 'sentinel-provider-secret' },
    });

    expect(result.environment).toMatchObject({
      COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_PROVIDER: 'openai',
      COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_MODEL: 'vision-model',
      COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_COST_PER_EVALUATION_MINOR: '2',
      COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_QUOTA: '12',
    });
    expect(result.diagnostics.criticEnabled).toBe(true);
    expect(JSON.stringify(result.diagnostics)).not.toContain('sentinel-provider-secret');
  });

  it('fails closed when the resolved credential is empty', () => {
    expect(() =>
      createDesignEditorImageLaunchEnvironment({
        policy,
        credential: { providerId: 'openai', secret: '   ' },
      }),
    ).toThrow(/credential is empty/u);
  });
});
