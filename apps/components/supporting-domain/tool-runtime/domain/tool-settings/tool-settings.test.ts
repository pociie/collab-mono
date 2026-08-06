import { describe, expect, it } from 'vitest';
import {
  DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
  DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
  createToolSettingsSnapshot,
  decodeToolSettingsSnapshot,
  encodeToolSettingsSnapshot,
  normalizeDesignEditorImageLaunchPolicy,
  requiredDesignEditorImageCostMinor,
} from './tool-settings.js';

describe('Design Editor image launch policy', () => {
  it('round-trips only the non-secret launch policy', () => {
    const snapshot = createToolSettingsSnapshot({
      toolId: 'design-editor',
      designEditorImage: {
        schemaVersion: DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
        generator: {
          connectionRef: 'connection-openai-http',
          providerId: 'openai',
          modelId: 'image-model',
          quote: {
            currency: 'USD',
            unit: 'generator-candidate',
            unitCostMinor: 25,
            revision: 'quote-2026-08-05',
          },
          quotaUnits: 12,
        },
        critic: { enabled: false },
        maxCostMinor: 300,
        timeoutMs: 180_000,
        updatedAt: '2026-08-05T00:00:00.000Z',
      },
      now: new Date('2026-08-05T00:00:00.000Z'),
    });

    const encoded = encodeToolSettingsSnapshot(snapshot);
    const decoded = decodeToolSettingsSnapshot(encoded);

    expect(decoded?.designEditorImage).toEqual(snapshot.designEditorImage);
    expect(decodeURIComponent(encoded)).not.toMatch(/apiKey|accessToken|OPENAI_API_KEY/u);
  });

  it('rejects a cost ceiling below the bounded reservation', () => {
    expect(
      normalizeDesignEditorImageLaunchPolicy({
        schemaVersion: DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
        generator: {
          connectionRef: 'connection-openai-http',
          providerId: 'openai',
          modelId: 'image-model',
          quote: {
            currency: 'USD',
            unit: 'generator-candidate',
            unitCostMinor: 25,
            revision: 'quote-2026-08-05',
          },
          quotaUnits: 12,
        },
        critic: { enabled: false },
        maxCostMinor: 299,
        timeoutMs: 180_000,
        updatedAt: '2026-08-05T00:00:00.000Z',
      }),
    ).toBeUndefined();
  });

  it('refuses to serialize credentials added through an untyped caller', () => {
    const snapshot = createToolSettingsSnapshot({ toolId: 'design-editor' }) as unknown as {
      apiKey: string;
    };
    snapshot.apiKey = 'sentinel-secret';

    expect(() => encodeToolSettingsSnapshot(snapshot as never)).toThrow(/must not contain/u);
  });

  it('includes the independently metered critic in the required ceiling', () => {
    const policy = normalizeDesignEditorImageLaunchPolicy({
      schemaVersion: DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
      generator: {
        connectionRef: 'connection-openai-http',
        providerId: 'openai',
        modelId: 'image-model',
        quote: {
          currency: 'USD',
          unit: 'generator-candidate',
          unitCostMinor: 25,
          revision: 'quote-2026-08-05',
        },
        quotaUnits: 12,
      },
      critic: {
        enabled: true,
        connectionRef: 'connection-openai-http',
        providerId: 'openai',
        modelId: 'vision-model',
        quote: {
          currency: 'USD',
          unit: 'vision-critic-evaluation',
          unitCostMinor: 3,
          revision: 'quote-2026-08-05',
        },
        quotaUnits: 12,
      },
      maxCostMinor: 336,
      timeoutMs: 180_000,
      updatedAt: '2026-08-05T00:00:00.000Z',
    });

    expect(policy).toBeDefined();
    expect(requiredDesignEditorImageCostMinor(policy!)).toBe(336);
  });

  it('rejects unbounded quota and timeout values', () => {
    const unbounded = {
      schemaVersion: DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
      generator: {
        connectionRef: 'connection-openai-http',
        providerId: 'openai',
        modelId: 'image-model',
        quote: {
          currency: 'USD',
          unit: 'generator-candidate',
          unitCostMinor: 1,
          revision: 'quote-1',
        },
        quotaUnits: 13,
      },
      critic: { enabled: false },
      maxCostMinor: 13,
      timeoutMs: 600_001,
      updatedAt: '2026-08-05T00:00:00.000Z',
    };
    expect(normalizeDesignEditorImageLaunchPolicy(unbounded)).toBeUndefined();
  });

  it('rejects nested credentials before normalization can discard unknown fields', () => {
    expect(() =>
      createToolSettingsSnapshot({
        toolId: 'design-editor',
        designEditorImage: {
          schemaVersion: DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
          generator: {
            connectionRef: 'connection-openai-http',
            providerId: 'openai',
            modelId: 'image-model',
            quote: {
              currency: 'USD',
              unit: 'generator-candidate',
              unitCostMinor: 1,
              revision: 'quote-1',
            },
            quotaUnits: 12,
          },
          critic: { enabled: false, apiKey: 'sentinel-secret' },
          maxCostMinor: 12,
          timeoutMs: 180_000,
          updatedAt: '2026-08-05T00:00:00.000Z',
        } as never,
      }),
    ).toThrow(/must not contain/u);
  });

  it('fails the whole decode when a persisted image policy is invalid', () => {
    const encoded = encodeURIComponent(
      JSON.stringify({
        schemaVersion: 'collab-tool-settings/v1',
        toolId: 'design-editor',
        updatedAt: '2026-08-05T00:00:00.000Z',
        launch: {},
        designEditorImage: { schemaVersion: 'design-editor/image-launch-policy/v1' },
      }),
    );
    expect(decodeToolSettingsSnapshot(encoded)).toBeNull();
  });

  it('round-trips the authenticated non-secret text model selection', () => {
    const snapshot = createToolSettingsSnapshot({
      toolId: 'design-editor',
      designEditorText: {
        schemaVersion: DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
        expectedPolicyRevision: '2026-08-05T00:00:00.000Z',
        connectionRef: 'connection-codex-cli',
        providerId: 'codex',
        modelId: 'gpt-supported-by-account',
        modelCatalogRevision: 'catalog-revision-1',
        reasoningEffort: 'high',
        updatedAt: '2026-08-05T00:00:00.000Z',
      },
      now: new Date('2026-08-05T00:00:00.000Z'),
    });
    expect(
      decodeToolSettingsSnapshot(encodeToolSettingsSnapshot(snapshot))?.designEditorText,
    ).toEqual(snapshot.designEditorText);
  });
});
