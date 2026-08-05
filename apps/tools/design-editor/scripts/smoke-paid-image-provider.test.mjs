import { describe, expect, it } from 'vitest';
import { evaluatePaidImageEvidence } from './smoke-paid-image-provider.mjs';

describe('paid image provider E2E evidence', () => {
  it('accepts a decoded provider asset with matching settlement evidence', () => {
    const result = evaluatePaidImageEvidence({
      operationArtifact: {
        sourceApplyAllowed: false,
        operations: [
          {
            state: 'completed',
            providerId: 'openai',
            modelId: 'gpt-image-2',
            sourceApplyAllowed: false,
            generationMetrics: { providerCandidateDispatchCount: 1 },
            providerAttempts: [{ outcome: 'succeeded' }],
            governance: {
              status: 'settled',
              unitCostMinor: 15,
              unitLimit: 12,
              consumedUnits: 1,
              authorizedMinorUnits: 180,
              settledMinorUnits: 15,
            },
          },
        ],
      },
      conceptSetArtifact: {
        sourceApplyAllowed: false,
        sets: [
          {
            imageConcepts: [
              {
                origin: { kind: 'provider', providerId: 'openai', modelId: 'gpt-image-2' },
                artifactRef: 'assets/generated.png',
                contentHash: `sha256:${'a'.repeat(64)}`,
                sourceApplyAllowed: false,
              },
            ],
          },
        ],
      },
      asset: {
        src: 'http://127.0.0.1:5280/api/design-assets?runId=run-a',
        srcPath: '/api/design-assets',
        complete: true,
        naturalWidth: 1536,
        naturalHeight: 1024,
      },
    });

    expect(result.status).toBe('pass');
    expect(Object.values(result.checks).every(Boolean)).toBe(true);
  });

  it('rejects a placeholder even when operation metadata claims completion', () => {
    const result = evaluatePaidImageEvidence({
      operationArtifact: {
        sourceApplyAllowed: false,
        operations: [
          {
            state: 'completed',
            providerId: 'openai',
            modelId: 'gpt-image-2',
            generationMetrics: { providerCandidateDispatchCount: 1 },
            providerAttempts: [{ outcome: 'succeeded' }],
            governance: {
              status: 'settled',
              unitCostMinor: 15,
              consumedUnits: 1,
              authorizedMinorUnits: 180,
              settledMinorUnits: 15,
            },
          },
        ],
      },
      conceptSetArtifact: { sourceApplyAllowed: false, sets: [{ imageConcepts: [] }] },
      asset: {
        src: 'data:image/svg+xml,placeholder',
        srcPath: '/preset',
        complete: true,
        naturalWidth: 1440,
        naturalHeight: 900,
      },
    });

    expect(result.status).toBe('fail');
    expect(result.checks.galleryAssetNonPlaceholder).toBe(false);
    expect(result.checks.providerConceptMaterialized).toBe(false);
  });

  it('rejects settlement that does not match observed candidate units', () => {
    const result = evaluatePaidImageEvidence({
      operationArtifact: {
        sourceApplyAllowed: false,
        operations: [
          {
            state: 'partial',
            providerId: 'openai',
            modelId: 'gpt-image-2',
            generationMetrics: { providerCandidateDispatchCount: 2 },
            providerAttempts: [{ outcome: 'succeeded' }],
            governance: {
              status: 'settled',
              unitCostMinor: 15,
              consumedUnits: 2,
              authorizedMinorUnits: 180,
              settledMinorUnits: 15,
            },
          },
        ],
      },
      conceptSetArtifact: { sourceApplyAllowed: false, sets: [{ imageConcepts: [] }] },
      asset: {},
    });

    expect(result.status).toBe('fail');
    expect(result.checks.settlementMatchesObservedUnits).toBe(false);
  });

  it('projects counts without copying raw provider or credential material', () => {
    const serialized = JSON.stringify(
      evaluatePaidImageEvidence({
        operationArtifact: {
          sourceApplyAllowed: false,
          operations: [
            {
              state: 'failed',
              providerId: 'openai',
              modelId: 'gpt-image-2',
              apiKey: 'sentinel-provider-secret',
              generationMetrics: { providerCandidateDispatchCount: 1 },
              providerAttempts: [
                {
                  outcome: 'failed',
                  providerRequestId: 'sentinel-provider-request-body',
                  rawError: 'sentinel-provider-raw-error',
                },
              ],
            },
          ],
        },
        conceptSetArtifact: { sets: [] },
        asset: {},
      }),
    );

    expect(serialized).not.toContain('sentinel-provider-secret');
    expect(serialized).not.toContain('sentinel-provider-request-body');
    expect(serialized).not.toContain('sentinel-provider-raw-error');
  });
});
