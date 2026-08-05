import { describe, expect, it } from 'vitest';
import { evaluateDesignImageQualityObservation } from './design-image-quality-critic-port.js';

describe('design image quality policy', () => {
  it('accepts a strong observation and computes the deterministic weighted score', () => {
    const critique = evaluateDesignImageQualityObservation({
      observation: observation({
        requestFit: 84,
        visualDistinctiveness: 80,
        legibility: 76,
        accessibility: 72,
        dataFidelity: 90,
        implementationFeasibility: 70,
      }),
      evaluatedAt: '2026-07-27T00:00:00.000Z',
    });

    expect(critique).toMatchObject({
      disposition: 'accepted',
      overallScore: 80,
      rejectedCriteria: [],
      evaluatedAt: '2026-07-27T00:00:00.000Z',
    });
  });

  it('rejects a concept when a safety-critical dimension misses its threshold', () => {
    const critique = evaluateDesignImageQualityObservation({
      observation: observation({
        requestFit: 90,
        visualDistinctiveness: 90,
        legibility: 90,
        accessibility: 90,
        dataFidelity: 60,
        implementationFeasibility: 90,
      }),
    });

    expect(critique.disposition).toBe('regenerate');
    expect(critique.rejectedCriteria).toContain('dataFidelity');
  });

  it('rejects malformed scores and unbounded critic text', () => {
    expect(() =>
      evaluateDesignImageQualityObservation({
        observation: observation({
          requestFit: 101,
          visualDistinctiveness: 80,
          legibility: 80,
          accessibility: 80,
          dataFidelity: 80,
          implementationFeasibility: 80,
        }),
      }),
    ).toThrow('closed integer values');
    expect(() =>
      evaluateDesignImageQualityObservation({
        observation: {
          ...observation({
            requestFit: 80,
            visualDistinctiveness: 80,
            legibility: 80,
            accessibility: 80,
            dataFidelity: 80,
            implementationFeasibility: 80,
          }),
          regenerationGuidance: 'x'.repeat(601),
        },
      }),
    ).toThrow('1-600 characters');
    expect(() =>
      evaluateDesignImageQualityObservation({
        observation: {
          ...observation({
            requestFit: 80,
            visualDistinctiveness: 80,
            legibility: 80,
            accessibility: 80,
            dataFidelity: 80,
            implementationFeasibility: 80,
          }),
          findings: [],
        },
      }),
    ).toThrow('1-8 findings');
  });
});

function observation(scores: {
  requestFit: number;
  visualDistinctiveness: number;
  legibility: number;
  accessibility: number;
  dataFidelity: number;
  implementationFeasibility: number;
}) {
  return {
    providerId: 'critic-provider',
    modelId: 'critic-model',
    scores,
    findings: ['The comparison hierarchy is clear.'],
    regenerationGuidance: 'Preserve the hierarchy and improve weak dimensions.',
  };
}
