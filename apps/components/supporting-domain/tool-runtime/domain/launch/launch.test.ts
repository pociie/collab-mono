import { describe, expect, it } from 'vitest';
import { DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION } from '../tool-settings/index.js';
import { resolveDesignEditorImageLaunchReadiness } from './launch.js';

const policy = {
  schemaVersion: DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
  generator: {
    connectionRef: 'connection:openai',
    providerId: 'openai' as const,
    modelId: 'image-model',
    quote: {
      currency: 'USD' as const,
      unit: 'generator-candidate' as const,
      unitCostMinor: 2,
      revision: 'operator-2026-08-05',
    },
    quotaUnits: 12,
  },
  critic: { enabled: false as const },
  maxCostMinor: 24,
  timeoutMs: 180_000,
  updatedAt: '2026-08-05T00:00:00.000Z',
};

describe('resolveDesignEditorImageLaunchReadiness', () => {
  it('accepts only a ready capability-matched HTTP connection', () => {
    expect(
      resolveDesignEditorImageLaunchReadiness({
        policy,
        connections: [
          {
            connectionRef: 'connection:openai',
            providerId: 'openai',
            credentialStatus: 'ready',
            capabilities: ['image.generate'],
            availableModels: ['image-model'],
          },
        ],
      }).reason,
    ).toBe('ready');
  });

  it('does not reinterpret authenticated CLI text access as image access', () => {
    expect(
      resolveDesignEditorImageLaunchReadiness({
        policy,
        connections: [
          {
            connectionRef: 'connection:openai',
            providerId: 'openai',
            credentialStatus: 'ready',
            capabilities: ['text.generate'],
            availableModels: ['image-model'],
          },
        ],
      }),
    ).toMatchObject({ status: 'needs-configuration', reason: 'capability-missing' });
  });

  it('rejects a model outside the connection catalog before provider dispatch', () => {
    expect(
      resolveDesignEditorImageLaunchReadiness({
        policy,
        connections: [
          {
            connectionRef: 'connection:openai',
            providerId: 'openai',
            credentialStatus: 'ready',
            capabilities: ['image.generate'],
            availableModels: ['another-image-model'],
          },
        ],
      }),
    ).toMatchObject({ status: 'needs-configuration', reason: 'model-not-supported' });
  });

  it('identifies critic readiness failures separately from generator failures', () => {
    expect(
      resolveDesignEditorImageLaunchReadiness({
        policy: {
          ...policy,
          critic: {
            enabled: true,
            connectionRef: 'connection:openai',
            providerId: 'openai',
            modelId: 'vision-model',
            quote: {
              currency: 'USD',
              unit: 'vision-critic-evaluation',
              unitCostMinor: 1,
              revision: 'operator-2026-08-05',
            },
            quotaUnits: 12,
          },
          maxCostMinor: 36,
        },
        connections: [
          {
            connectionRef: 'connection:openai',
            providerId: 'openai',
            credentialStatus: 'ready',
            capabilities: ['image.generate'],
            availableModels: ['image-model', 'vision-model'],
          },
        ],
      }),
    ).toMatchObject({
      status: 'needs-configuration',
      reason: 'capability-missing',
      subject: 'critic',
    });
  });
});
