import { describe, expect, it } from 'vitest';
import {
  createDesignEditorImageRuntimePolicy,
  requiredDesignEditorRuntimeCostMinor,
} from './designEditorImageRuntimeSettingsModel';

describe('Design Editor image runtime settings model', () => {
  it('includes independently metered critic quota in the session cost floor', () => {
    expect(
      requiredDesignEditorRuntimeCostMinor({
        generatorUnitCostMinor: 5,
        critic: {
          enabled: true,
          modelId: 'vision-model',
          unitCostMinor: 2,
          quoteRevision: 'critic-quote',
        },
      }),
    ).toBe(84);
  });

  it('pins generator and critic to the same credential with independent models and quotes', () => {
    const policy = createDesignEditorImageRuntimePolicy({
      connectionRef: 'connection-1',
      generatorModelId: 'image-model',
      generatorUnitCostMinor: 5,
      generatorQuoteRevision: 'generator-quote',
      critic: {
        enabled: true,
        modelId: 'vision-model',
        unitCostMinor: 2,
        quoteRevision: 'critic-quote',
      },
      maxCostMinor: 84,
      now: '2026-08-05T00:00:00.000Z',
    });

    expect(policy.expectedPolicyRevision).toBe(policy.updatedAt);
    expect(policy.critic).toMatchObject({
      enabled: true,
      connectionRef: 'connection-1',
      modelId: 'vision-model',
      quotaUnits: 12,
    });
  });
});
