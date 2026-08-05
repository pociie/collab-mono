import { describe, expect, it } from 'vitest';
import {
  evaluatePaidImagePreflight,
  publicPreflightReport,
} from './preflight-paid-image-provider.mjs';

const policy = {
  modelId: 'gpt-image-2',
  generatorUnitCostMinor: 15,
  generatorQuota: 12,
  maxCostMinor: 180,
  timeoutMs: 180_000,
  criticEnabled: false,
  quoteRevision: 'operator-quote-v1',
};

describe('paid image provider preflight', () => {
  it('reports needs-configuration with provider-call-0 for a text-only CLI connection', () => {
    const result = evaluatePaidImagePreflight({
      connections: [
        {
          providerId: 'codex',
          connectionRef: 'model-connection:codex',
          credentialStatus: 'ready',
          capabilities: ['text.generate', 'code.generate'],
          selectedModel: 'gpt-5.6-sol',
          availableModels: ['gpt-5.6-sol'],
        },
      ],
      policy,
    });

    expect(result.status).toBe('needs-configuration');
    expect(result.providerCallCount).toBe(0);
    expect(result.checks).toMatchObject({
      openAiConnectionPresent: false,
      imageGenerateCapability: false,
      modelAccessConfirmed: false,
    });
  });

  it('accepts the generator-only first paid smoke contract after access is confirmed', () => {
    const result = evaluatePaidImagePreflight({
      connections: [
        {
          providerId: 'openai',
          connectionRef: 'model-connection:openai',
          credentialStatus: 'ready',
          capabilities: ['image.generate'],
          selectedModel: 'gpt-image-2',
          availableModels: ['gpt-image-2'],
        },
      ],
      policy,
    });

    expect(result.status).toBe('ready');
    expect(Object.values(result.checks).every(Boolean)).toBe(true);
    expect(result.providerCallCount).toBe(0);
  });

  it('rejects a ceiling below the full quota reservation', () => {
    const result = evaluatePaidImagePreflight({
      connections: [
        {
          providerId: 'openai',
          connectionRef: 'model-connection:openai',
          credentialStatus: 'ready',
          capabilities: ['image.generate'],
          availableModels: ['gpt-image-2'],
        },
      ],
      policy: { ...policy, maxCostMinor: 179 },
    });

    expect(result.status).toBe('needs-configuration');
    expect(result.checks.maxCostCoversReservation).toBe(false);
  });

  it('never copies a credential or opaque connection reference into the report', () => {
    const serialized = JSON.stringify(
      publicPreflightReport({
        adminOrigin: 'http://127.0.0.1:3103',
        userId: 'local.design',
        generatedAt: '2026-08-05T00:00:00.000Z',
        policy,
        connections: [
          {
            providerId: 'openai',
            connectionRef: 'sentinel-opaque-reference',
            credentialStatus: 'ready',
            capabilities: ['image.generate'],
            selectedModel: 'gpt-image-2',
            availableModels: ['gpt-image-2'],
            apiKey: 'sentinel-provider-secret',
          },
        ],
      }),
    );

    expect(serialized).not.toContain('sentinel-provider-secret');
    expect(serialized).not.toContain('sentinel-opaque-reference');
  });
});
