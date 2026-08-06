import { describe, expect, it } from 'vitest';
import {
  createPreviewComponentRecipeCandidateCanonicalKey,
  createPreviewExecutableComponentRecipeCandidateCanonicalKey,
  isPreviewComponentRecipeDescriptor,
  isPreviewPlacementApplyResultForInput,
  isPreviewPlacementResetResultForInput,
  validatePreviewComponentRecipeCandidate,
  validatePreviewExecutableComponentRecipeCandidate,
  type PreviewComponentRecipeCandidate,
  type PreviewExecutableComponentRecipeCandidate,
  type PreviewExecutableVariantPlacement,
} from './preview-recipe.js';

const HASH_A = `sha256:${'a'.repeat(64)}` as const;
const HASH_B = `sha256:${'b'.repeat(64)}` as const;

function candidate(
  overrides: Partial<PreviewComponentRecipeCandidate> = {},
): PreviewComponentRecipeCandidate {
  const material = {
    recipeId: 'correlation.scatter',
    recipeRevision: 1,
    recipeHash: HASH_A,
    props: {
      labels: { visible: true, density: 3 },
      layers: ['points', 'annotations'],
    },
    dataBindingRef: 'runtime-correlation/v1',
    requiredCapability: 'component-recipe:runtime-static-correlation',
  };
  return {
    kind: 'component-recipe',
    candidateId: 'candidate-1',
    candidateHash: HASH_B,
    candidateCanonicalKey: createPreviewComponentRecipeCandidateCanonicalKey(material),
    ...material,
    executionPolicy: 'proposal-only',
    sourceApplyAllowed: false,
    ...overrides,
  };
}

describe('component recipe candidate contract', () => {
  it('creates a deterministic canonical key independent of object key order', () => {
    const first = candidate();
    const second = candidate({
      props: {
        layers: ['points', 'annotations'],
        labels: { density: 3, visible: true },
      },
    });

    expect(createPreviewComponentRecipeCandidateCanonicalKey(first)).toBe(
      createPreviewComponentRecipeCandidateCanonicalKey(second),
    );
    expect(validatePreviewComponentRecipeCandidate(first)).toEqual({
      valid: true,
      canonicalKey: first.candidateCanonicalKey,
    });
  });

  it('rejects changed hash material and non-JSON props', () => {
    expect(
      validatePreviewComponentRecipeCandidate(
        candidate({
          props: { labels: { visible: false } },
        }),
      ),
    ).toEqual({
      valid: false,
      reason: 'candidate-hash-mismatch',
    });

    expect(
      validatePreviewComponentRecipeCandidate({
        ...candidate(),
        props: { radius: Number.NaN },
      }),
    ).toEqual({
      valid: false,
      reason: 'invalid-props',
    });
  });

  it('requires target-specific capabilities and immutable recipe identity', () => {
    const descriptor = {
      kind: 'component-recipe',
      recipeId: 'correlation.scatter',
      recipeRevision: 1,
      recipeHash: HASH_A,
      requiredCapability: 'component-recipe:runtime-static-correlation',
      allowedTargetKinds: ['component'],
      allowedModes: ['replace'],
      dataBindingRefs: ['runtime-correlation/v1'],
      proposalOnly: true,
    };

    expect(isPreviewComponentRecipeDescriptor(descriptor)).toBe(true);
    expect(
      isPreviewComponentRecipeDescriptor({
        ...descriptor,
        requiredCapability: 'component-recipe',
      }),
    ).toBe(false);
    expect(
      isPreviewComponentRecipeDescriptor({
        ...descriptor,
        recipeHash: 'sha256:not-a-hash',
      }),
    ).toBe(false);
  });

  it('keeps executable candidates on a separate canonical schema', () => {
    const proposal = candidate();
    const executable: PreviewExecutableComponentRecipeCandidate = {
      ...proposal,
      executionPolicy: 'state-driven-preview',
      candidateCanonicalKey: createPreviewExecutableComponentRecipeCandidateCanonicalKey(proposal),
    };

    expect(executable.candidateCanonicalKey).not.toBe(proposal.candidateCanonicalKey);
    expect(validatePreviewExecutableComponentRecipeCandidate(executable)).toEqual({
      valid: true,
      canonicalKey: executable.candidateCanonicalKey,
    });
    expect(validatePreviewComponentRecipeCandidate(executable).valid).toBe(false);
  });

  it('binds atomic apply and reset results to exact revisions and receipt identity', () => {
    const proposal = candidate();
    const executable: PreviewExecutableComponentRecipeCandidate = {
      ...proposal,
      executionPolicy: 'state-driven-preview',
      candidateCanonicalKey: createPreviewExecutableComponentRecipeCandidateCanonicalKey(proposal),
    };
    const placement: PreviewExecutableVariantPlacement = {
      operationId: 'recipe-op-1',
      expectedRendererStateRevision: 4,
      candidate: executable,
      target: {
        zoneId: 'runtime-static-correlation:component',
        selector: "[data-component='runtime-static-correlation']",
        mode: 'replace',
        compatible: true,
      },
      placementIntent: {
        mode: 'replace',
        containerTargetId: 'runtime-static-correlation:component',
        normalizedPoint: { x: 0.5, y: 0.5 },
        requiredCapability: executable.requiredCapability,
        layoutContextRevision: 8,
      },
    };
    const receipt = {
      operationId: placement.operationId,
      candidateId: executable.candidateId,
      candidateHash: executable.candidateHash,
      recipeId: executable.recipeId,
      recipeRevision: executable.recipeRevision,
      recipeHash: executable.recipeHash,
      dataBindingRef: executable.dataBindingRef,
      requiredCapability: executable.requiredCapability,
      zoneId: placement.target.zoneId,
      mode: placement.target.mode,
      layoutContextRevision: placement.placementIntent.layoutContextRevision,
      rendererStateRevision: 5,
      atomic: true as const,
      rollbackSupported: true as const,
      domMutationApplied: false as const,
      sourceApplyAllowed: false as const,
    };

    expect(
      isPreviewPlacementApplyResultForInput(
        {
          applied: true,
          disposition: 'state-driven-preview',
          receipt,
          atomic: true,
          domMutationApplied: false,
          sourceApplyAllowed: false,
        },
        placement,
      ),
    ).toBe(true);
    expect(
      isPreviewPlacementApplyResultForInput(
        {
          applied: true,
          disposition: 'state-driven-preview',
          receipt: { ...receipt, rendererStateRevision: 6 },
          atomic: true,
          domMutationApplied: false,
          sourceApplyAllowed: false,
        },
        placement,
      ),
    ).toBe(false);
    expect(
      isPreviewPlacementApplyResultForInput(
        {
          applied: false,
          disposition: 'blocked',
          operationId: placement.operationId,
          reason: 'atomic-apply-failed',
          stateChanged: false,
          rollbackPerformed: true,
          atomic: true,
          domMutationApplied: false,
          sourceApplyAllowed: false,
        },
        placement,
      ),
    ).toBe(true);
    expect(
      isPreviewPlacementResetResultForInput(
        {
          reset: true,
          operationId: receipt.operationId,
          rendererStateRevision: 6,
          atomic: true,
          domMutationApplied: false,
          sourceApplyAllowed: false,
        },
        {
          receipt,
          expectedRendererStateRevision: 5,
        },
      ),
    ).toBe(true);
  });
});
