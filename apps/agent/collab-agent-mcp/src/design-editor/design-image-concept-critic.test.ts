import { describe, expect, it } from 'vitest';
import {
  critiqueDesignImageConcept,
  duplicateDesignImageConceptReason,
  semanticDirectionSimilarity,
} from './design-image-concept-critic.js';
import type { DesignDirectionPlan, DesignImageConcept } from './design-concept-contracts.js';

describe('design image concept critic', () => {
  it('creates a stable semantic fingerprint without promoting executability', () => {
    const first = critiqueDesignImageConcept({
      concept: concept('a', 'direction-a', 'dhash64:0000000000000000'),
      direction: direction('direction-a', 'Scatter distribution'),
    });
    const second = critiqueDesignImageConcept({
      concept: concept('a', 'direction-a', 'dhash64:0000000000000000'),
      direction: direction('direction-a', 'Scatter distribution'),
    });
    expect(first).toEqual(second);
    expect(first.semanticFingerprint).toMatch(/^sha256:[a-f0-9]{64}$/u);
  });

  it('rejects perceptually similar output even when binary hashes differ', () => {
    const accepted = concept('accepted', 'direction-a', 'dhash64:0000000000000000');
    const candidate = {
      ...concept('candidate', 'direction-a', 'dhash64:0000000000000003'),
      contentHash: `sha256:${'b'.repeat(64)}`,
    };
    expect(
      duplicateDesignImageConceptReason({
        candidate,
        candidateDirection: direction('direction-a', 'Scatter distribution'),
        accepted: [accepted],
        directions: new Map([['direction-a', direction('direction-a', 'Scatter distribution')]]),
      }),
    ).toContain('duplicate-image-perceptual');
  });

  it('measures semantically duplicate direction plans independently of color wording', () => {
    const left = direction('left', 'Scatter distribution blue');
    const right = direction('right', 'Scatter distribution amber');
    expect(semanticDirectionSimilarity(left, right)).toBeGreaterThan(0.7);
    const heatmap: DesignDirectionPlan = {
      id: 'heatmap',
      family: 'divergent',
      axes: ['information-hierarchy-density'],
      hypothesis: 'Dense heatmap matrix',
      promptIntent: 'Reveal clustered correlation intensity in a compact matrix.',
      feasibility: 'reference-only',
    };
    expect(semanticDirectionSimilarity(left, heatmap)).toBeLessThan(0.5);
    expect(
      duplicateDesignImageConceptReason({
        candidate: {
          ...concept('right', 'right', 'dhash64:ffffffffffffffff'),
          contentHash: `sha256:${'b'.repeat(64)}`,
        },
        candidateDirection: right,
        accepted: [concept('left', 'left', 'dhash64:0000000000000000')],
        directions: new Map([
          ['left', left],
          ['right', right],
        ]),
      }),
    ).toContain('duplicate-image-semantic');
  });
});

function direction(id: string, hypothesis: string): DesignDirectionPlan {
  return {
    id,
    family: 'core',
    axes: ['visual-metaphor-chart-grammar'],
    hypothesis,
    promptIntent: 'Emphasize the distribution of observations with clear comparison.',
    feasibility: 'reference-only',
  };
}

function concept(
  id: string,
  directionId: string,
  perceptualHash: `dhash64:${string}`,
): DesignImageConcept {
  return {
    kind: 'image-concept',
    id,
    directionId,
    title: 'Distribution concept',
    rationale: 'Show observations clearly.',
    altDescription: 'A product UI distribution visualization.',
    artifactRef: `image-concepts/${id}.png`,
    mimeType: 'image/png',
    width: 1280,
    height: 800,
    aspectRatio: '16:10',
    contentHash: `sha256:${'a'.repeat(64)}`,
    perceptualHash,
    origin: {
      kind: 'provider',
      providerId: 'provider',
      modelId: 'model',
      promptProfileVersion: 'design-editor/image-concept-prompt/v1',
    },
    executable: false,
    sourceApplyAllowed: false,
  };
}
