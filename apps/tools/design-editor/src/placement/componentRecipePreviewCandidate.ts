import {
  createPreviewExecutableComponentRecipeCandidateCanonicalKey,
  type PreviewExecutableComponentRecipeCandidate,
} from '@collab/app-design-preview';
import type { ComponentRecipeVariant } from '../mcp/toolTypes';

export type ComponentRecipePreviewCandidateResult =
  | {
      executable: true;
      candidate: PreviewExecutableComponentRecipeCandidate;
    }
  | {
      executable: false;
      reason:
        | 'variant-discarded'
        | 'proposal-only-variant'
        | 'runtime-data-not-preserved'
        | 'source-apply-enabled';
    };

export async function componentRecipePreviewCandidate(
  variant: ComponentRecipeVariant,
  hashCanonicalKey: (canonicalKey: string) => Promise<`sha256:${string}`> = sha256CanonicalKey,
): Promise<ComponentRecipePreviewCandidateResult> {
  if (variant.status === 'discarded') {
    return { executable: false, reason: 'variant-discarded' };
  }
  if (
    variant.previewDisposition !== 'reversible-preview' ||
    variant.recipeRef.proposalOnlyLeafIds.length > 0
  ) {
    return { executable: false, reason: 'proposal-only-variant' };
  }
  if (!variant.preservesRuntimeData) {
    return { executable: false, reason: 'runtime-data-not-preserved' };
  }
  if (variant.sourceApplyAllowed !== false) {
    return { executable: false, reason: 'source-apply-enabled' };
  }

  const material = {
    recipeId: variant.recipeRef.recipeId,
    recipeRevision: variant.recipeRef.recipeRevision,
    recipeHash: variant.recipeRef.recipeHash,
    props: variant.recipeRef.compiledProps,
    dataBindingRef: variant.recipeRef.dataBinding.id,
    requiredCapability: variant.recipeRef.placementCapability,
  };
  const candidateCanonicalKey =
    createPreviewExecutableComponentRecipeCandidateCanonicalKey(material);
  return {
    executable: true,
    candidate: {
      kind: 'component-recipe',
      candidateId: variant.id,
      candidateHash: await hashCanonicalKey(candidateCanonicalKey),
      candidateCanonicalKey,
      ...material,
      executionPolicy: 'state-driven-preview',
      sourceApplyAllowed: false,
    },
  };
}

export async function sha256CanonicalKey(canonicalKey: string): Promise<`sha256:${string}`> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalKey));
  return `sha256:${Array.from(new Uint8Array(digest), byte =>
    byte.toString(16).padStart(2, '0'),
  ).join('')}`;
}
