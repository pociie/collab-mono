import { createHash } from 'node:crypto';
import type {
  DesignDirectionPlan,
  DesignImageConcept,
} from './design-concept-contracts.js';
import {
  perceptualHashDistance,
  type PngPerceptualHash,
} from './adapters/outbound/image-generation/png-perceptual-hash.js';

export const DESIGN_IMAGE_CONCEPT_CRITIC_VERSION =
  'design-editor/image-concept-critic/v1' as const;
export const MAX_PERCEPTUAL_DUPLICATE_DISTANCE = 6;
const MIN_SEMANTIC_DIRECTION_SIMILARITY = 0.7;

export interface DesignImageConceptCritique {
  profileVersion: typeof DESIGN_IMAGE_CONCEPT_CRITIC_VERSION;
  semanticFingerprint: `sha256:${string}`;
  perceptualHash?: PngPerceptualHash;
}

export function critiqueDesignImageConcept(input: {
  concept: DesignImageConcept;
  direction?: DesignDirectionPlan;
}): DesignImageConceptCritique {
  return {
    profileVersion: DESIGN_IMAGE_CONCEPT_CRITIC_VERSION,
    semanticFingerprint: semanticFingerprint(
      [
        input.direction?.family,
        ...(input.direction?.axes ?? []),
        input.direction?.hypothesis,
        input.direction?.promptIntent,
        input.concept.title,
        input.concept.rationale,
        input.concept.altDescription,
      ]
        .filter(Boolean)
        .join('\n'),
    ),
    perceptualHash: input.concept.perceptualHash as PngPerceptualHash | undefined,
  };
}

export function duplicateDesignImageConceptReason(input: {
  candidate: DesignImageConcept;
  candidateDirection?: DesignDirectionPlan;
  accepted: readonly DesignImageConcept[];
  directions: ReadonlyMap<string, DesignDirectionPlan>;
}): string | undefined {
  for (const accepted of input.accepted) {
    if (accepted.contentHash === input.candidate.contentHash) {
      return `duplicate-image-content:${input.candidate.contentHash}`;
    }
    if (
      input.candidate.perceptualHash &&
      accepted.perceptualHash &&
      perceptualHashDistance(
        input.candidate.perceptualHash as PngPerceptualHash,
        accepted.perceptualHash as PngPerceptualHash,
      ) <= MAX_PERCEPTUAL_DUPLICATE_DISTANCE
    ) {
      return `duplicate-image-perceptual:${accepted.id}`;
    }
    const acceptedDirection = input.directions.get(accepted.directionId);
    if (
      input.candidateDirection &&
      acceptedDirection &&
      input.candidateDirection.id !== acceptedDirection.id &&
      semanticDirectionSimilarity(input.candidateDirection, acceptedDirection) >=
        MIN_SEMANTIC_DIRECTION_SIMILARITY &&
      input.candidate.perceptualHash &&
      accepted.perceptualHash
    ) {
      return `duplicate-image-semantic:${acceptedDirection.id}`;
    }
  }
  return undefined;
}

export function semanticDirectionSimilarity(
  left: DesignDirectionPlan,
  right: DesignDirectionPlan,
): number {
  const leftTokens = semanticTokens(directionText(left));
  const rightTokens = semanticTokens(directionText(right));
  if (!leftTokens.size || !rightTokens.size) return 0;
  let intersection = 0;
  for (const token of leftTokens) {
    if (rightTokens.has(token)) intersection += 1;
  }
  return intersection / (leftTokens.size + rightTokens.size - intersection);
}

function directionText(direction: DesignDirectionPlan): string {
  return [
    direction.family,
    ...direction.axes,
    direction.hypothesis,
    direction.promptIntent,
  ].join(' ');
}

function semanticFingerprint(value: string): `sha256:${string}` {
  return `sha256:${createHash('sha256')
    .update([...semanticTokens(value)].sort().join('\n'))
    .digest('hex')}`;
}

function semanticTokens(value: string): Set<string> {
  const normalized = value
    .normalize('NFKC')
    .toLocaleLowerCase('en-US')
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim();
  const words = normalized
    .split(/\s+/u)
    .filter(token => token.length > 1 && !/^\d+$/u.test(token));
  const tokens = new Set(words);
  const compact = normalized.replace(/\s+/gu, '');
  if (words.length < 3 && compact.length >= 4) {
    for (let index = 0; index < compact.length - 1; index += 1) {
      tokens.add(compact.slice(index, index + 2));
    }
  }
  return tokens;
}
