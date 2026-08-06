import { describe, expect, it } from 'vitest';
import {
  createComponentRecipeApplyRequest,
  createComponentRecipeReportRequest,
  createComponentRecipeResetRequest,
} from '../../application/use-cases/create-preview-request/create-preview-request.js';
import {
  createPreviewComponentRecipeCandidateCanonicalKey,
  createPreviewExecutableComponentRecipeCandidateCanonicalKey,
  type PreviewComponentRecipeCandidate,
  type PreviewExecutableComponentRecipeCandidate,
} from '../preview-recipe/index.js';
import { isDesignPreviewRequest } from './preview-protocol.js';

const RECIPE_HASH = `sha256:${'a'.repeat(64)}` as const;
const CANDIDATE_HASH = `sha256:${'b'.repeat(64)}` as const;
const CAPABILITY = 'component-recipe:runtime-static-correlation';

function candidate(): PreviewComponentRecipeCandidate {
  const material = {
    recipeId: 'correlation.scatter',
    recipeRevision: 1,
    recipeHash: RECIPE_HASH,
    props: { labels: true },
    dataBindingRef: 'runtime-correlation/v1',
    requiredCapability: CAPABILITY,
  };
  return {
    kind: 'component-recipe',
    candidateId: 'candidate-1',
    candidateHash: CANDIDATE_HASH,
    candidateCanonicalKey: createPreviewComponentRecipeCandidateCanonicalKey(material),
    ...material,
    executionPolicy: 'proposal-only',
    sourceApplyAllowed: false,
  };
}

describe('component recipe report protocol', () => {
  it('creates and accepts a serializable report-only request', () => {
    const request = createComponentRecipeReportRequest({
      candidate: candidate(),
      zoneId: 'runtime-static-correlation:component',
      mode: 'replace',
      placementIntent: {
        mode: 'replace',
        containerTargetId: 'runtime-static-correlation:component',
        normalizedPoint: { x: 0.25, y: 0.75 },
        requiredCapability: CAPABILITY,
        layoutContextRevision: 4,
      },
    });

    expect(request.kind).toBe('report-component-recipe');
    expect(isDesignPreviewRequest(request)).toBe(true);
    expect(JSON.parse(JSON.stringify(request))).toEqual(request);
  });

  it('rejects changed canonical material and inconsistent placement identity', () => {
    const request = createComponentRecipeReportRequest({
      candidate: candidate(),
      zoneId: 'runtime-static-correlation:component',
      mode: 'replace',
      placementIntent: {
        mode: 'replace',
        containerTargetId: 'runtime-static-correlation:component',
        normalizedPoint: { x: 0.5, y: 0.5 },
        requiredCapability: CAPABILITY,
        layoutContextRevision: 4,
      },
    });
    const reportRequest = request as Extract<typeof request, { kind: 'report-component-recipe' }>;

    expect(
      isDesignPreviewRequest({
        ...reportRequest,
        candidate: {
          ...reportRequest.candidate,
          props: { labels: false },
        },
      }),
    ).toBe(false);
    expect(
      isDesignPreviewRequest({
        ...reportRequest,
        placementIntent: {
          ...reportRequest.placementIntent,
          containerTargetId: 'other-zone',
        },
      }),
    ).toBe(false);
  });

  it('accepts exact executable apply/reset receipts and rejects proposal candidates', () => {
    const proposal = candidate();
    const executable: PreviewExecutableComponentRecipeCandidate = {
      ...proposal,
      executionPolicy: 'state-driven-preview',
      candidateCanonicalKey: createPreviewExecutableComponentRecipeCandidateCanonicalKey(proposal),
    };
    const apply = createComponentRecipeApplyRequest({
      operationId: 'recipe-operation-1',
      candidate: executable,
      zoneId: 'runtime-static-correlation:component',
      mode: 'replace',
      placementIntent: {
        mode: 'replace',
        containerTargetId: 'runtime-static-correlation:component',
        normalizedPoint: { x: 0.5, y: 0.5 },
        requiredCapability: CAPABILITY,
        layoutContextRevision: 4,
      },
      expectedRendererStateRevision: 0,
    });
    const receipt = {
      operationId: 'recipe-operation-1',
      candidateId: executable.candidateId,
      candidateHash: executable.candidateHash,
      recipeId: executable.recipeId,
      recipeRevision: executable.recipeRevision,
      recipeHash: executable.recipeHash,
      dataBindingRef: executable.dataBindingRef,
      requiredCapability: executable.requiredCapability,
      zoneId: 'runtime-static-correlation:component',
      mode: 'replace' as const,
      layoutContextRevision: 4,
      rendererStateRevision: 1,
      atomic: true as const,
      rollbackSupported: true as const,
      domMutationApplied: false as const,
      sourceApplyAllowed: false as const,
    };
    const reset = createComponentRecipeResetRequest({
      receipt,
      expectedRendererStateRevision: 1,
    });

    expect(isDesignPreviewRequest(apply)).toBe(true);
    expect(isDesignPreviewRequest(reset)).toBe(true);
    expect(
      isDesignPreviewRequest({
        ...apply,
        candidate: proposal,
      }),
    ).toBe(false);
    expect(
      isDesignPreviewRequest({
        ...reset,
        expectedRendererStateRevision: 2,
      }),
    ).toBe(false);
  });
});
