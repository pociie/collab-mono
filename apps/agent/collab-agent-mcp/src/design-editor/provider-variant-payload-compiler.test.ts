import { describe, expect, it } from 'vitest';
import type { QueueRequest } from './app-adapter.js';
import { compileProviderVariantsFromJson } from './agent-runtime-observer-adapter.js';

const request = {
  id: 'request-graph',
  requestText: 'Explore distinct graph directions.',
  targetNodeIds: ['runtime-static-correlation'],
  targetPropertyIds: ['correlation-chart-grid-opacity'],
} as QueueRequest;

const directions = [
  { id: 'direction-core', family: 'core' as const },
  { id: 'direction-divergent', family: 'divergent' as const },
];

function payload(variants: unknown[], schemaVersion = 'design-editor/variant-control-proposal/v1') {
  return JSON.stringify({ schemaVersion, variants });
}

function candidate(directionId: string, value: number) {
  return {
    directionId,
    title: `${directionId} ${value}`,
    summary: `Uses grid opacity ${value}.`,
    controlProposals: [
      {
        controlId: 'correlation-chart-grid-opacity',
        value,
      },
    ],
  };
}

function compile(text: string) {
  return compileProviderVariantsFromJson({
    text,
    request,
    targetNodeId: 'runtime-static-correlation',
    targetSelector: "[data-component='runtime-static-correlation']",
    existingIds: new Set(),
    directions,
    targetCount: 4,
  });
}

describe('provider variant payload compiler', () => {
  it('preserves planned direction provenance and removes duplicate control combinations', () => {
    const result = compile(
      payload([
        candidate('direction-core', 0.55),
        candidate('direction-divergent', 0.75),
        candidate('direction-divergent', 0.55),
      ]),
    );

    expect(result.variants).toHaveLength(2);
    expect(result.variants.map(variant => variant.directionId)).toEqual([
      'direction-core',
      'direction-divergent',
    ]);
    expect(result.variants.map(variant => variant.directionFamily)).toEqual(['core', 'divergent']);
    expect(result.blockedReasons).toEqual([expect.stringContaining('duplicate-candidate')]);
  });

  it('rejects unplanned directions and extra executable-looking fields atomically', () => {
    const result = compile(
      payload([
        candidate('direction-external', 0.55),
        {
          ...candidate('direction-core', 0.75),
          targetSelector: '[data-component="attacker-selected"]',
        },
      ]),
    );

    expect(result.variants).toEqual([]);
    expect(result.blockedReasons).toEqual([
      expect.stringContaining('unknown-direction'),
      expect.stringContaining('malformed-candidate'),
    ]);
  });

  it('rejects schema drift and malformed metadata instead of manufacturing variants', () => {
    expect(
      compile(payload([candidate('direction-core', 0.55)], 'design-editor/unsafe-v0')),
    ).toMatchObject({
      variants: [],
      parseError: expect.stringContaining('exact versioned'),
    });
    expect(
      compile(
        payload([
          {
            directionId: 'direction-core',
            title: '',
            summary: 'Missing title.',
            controlProposals: [],
          },
        ]),
      ),
    ).toMatchObject({
      variants: [],
      blockedReasons: [expect.stringContaining('malformed-candidate')],
    });
  });
});
