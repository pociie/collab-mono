import { describe, expect, it, vi } from 'vitest';
import type { PreviewHostState } from '../../../domain/preview-host/index.js';
import {
  createPreviewExecutableComponentRecipeCandidateCanonicalKey,
  type PreviewComponentRecipeExecutionReceipt,
  type PreviewExecutableComponentRecipeCandidate,
  type PreviewExecutableComponentRecipeDescriptor,
} from '../../../domain/preview-recipe/index.js';
import type { PreviewMeasurementPort } from '../../ports/outbound/preview-measurement-port.js';
import type { PreviewOperationPort } from '../../ports/outbound/preview-operation-port.js';
import type { PreviewTargetRegistryPort } from '../../ports/outbound/preview-target-registry-port.js';
import {
  createComponentRecipeApplyRequest,
  createComponentRecipeResetRequest,
  createHandshakeRequest,
} from '../create-preview-request/create-preview-request.js';
import { handlePreviewRequest } from './handle-preview-request.js';

const RECIPE_HASH = `sha256:${'c'.repeat(64)}` as const;
const CANDIDATE_HASH = `sha256:${'d'.repeat(64)}` as const;
const CAPABILITY = 'component-recipe:runtime-static-correlation';

const descriptor: PreviewExecutableComponentRecipeDescriptor = {
  kind: 'component-recipe',
  recipeId: 'correlation.scatter',
  recipeRevision: 2,
  recipeHash: RECIPE_HASH,
  requiredCapability: CAPABILITY,
  allowedTargetKinds: ['component'],
  allowedModes: ['replace'],
  dataBindingRefs: ['runtime-correlation/v1'],
  proposalOnly: false,
  executionPolicy: 'state-driven-preview',
};

function candidate(): PreviewExecutableComponentRecipeCandidate {
  const material = {
    recipeId: descriptor.recipeId,
    recipeRevision: descriptor.recipeRevision,
    recipeHash: descriptor.recipeHash,
    props: { labels: true },
    dataBindingRef: descriptor.dataBindingRefs[0]!,
    requiredCapability: descriptor.requiredCapability,
  };
  return {
    kind: 'component-recipe',
    candidateId: 'candidate-executable-1',
    candidateHash: CANDIDATE_HASH,
    candidateCanonicalKey: createPreviewExecutableComponentRecipeCandidateCanonicalKey(material),
    ...material,
    executionPolicy: 'state-driven-preview',
    sourceApplyAllowed: false,
  };
}

const targetRegistry: PreviewTargetRegistryPort = {
  editableNodeIds: () => ['runtime-static-correlation'],
  resolveSelector: () => "[data-component='runtime-static-correlation']",
};

const measurement: PreviewMeasurementPort = {
  measureTarget: () => ({
    selector: "[data-component='runtime-static-correlation']",
    rect: null,
    matchCount: 1,
  }),
  documentSize: () => ({ width: 1280, height: 720 }),
};

function state(): PreviewHostState {
  return { interactionMode: 'select' };
}

describe('state-driven component recipe execution', () => {
  it('advertises, applies, and resets atomically without PreviewOperation calls', () => {
    let rendererRevision = 0;
    let activeReceipt: PreviewComponentRecipeExecutionReceipt | undefined;
    const operation: PreviewOperationPort = {
      apply: vi.fn(() => ({ matchCount: 0 })),
      reset: vi.fn(() => ({ resetCount: 0 })),
    };
    const renderer = {
      listComponentRecipes: () => [descriptor],
      verifyCandidateHash: vi.fn(() => true),
      reportPlacement: vi.fn(() => ({
        compatible: false as const,
        disposition: 'blocked' as const,
        candidateId: 'unused',
        mutationApplied: false as const,
        sourceApplyAllowed: false as const,
        reason: 'invalid-props' as const,
      })),
      rendererStateRevision: () => rendererRevision,
      applyPlacement: vi.fn(input => {
        rendererRevision += 1;
        activeReceipt = {
          operationId: input.operationId,
          candidateId: input.candidate.candidateId,
          candidateHash: input.candidate.candidateHash,
          recipeId: input.candidate.recipeId,
          recipeRevision: input.candidate.recipeRevision,
          recipeHash: input.candidate.recipeHash,
          dataBindingRef: input.candidate.dataBindingRef,
          requiredCapability: input.candidate.requiredCapability,
          zoneId: input.target.zoneId,
          mode: input.target.mode,
          layoutContextRevision: input.placementIntent.layoutContextRevision,
          rendererStateRevision: rendererRevision,
          atomic: true,
          rollbackSupported: true,
          domMutationApplied: false,
          sourceApplyAllowed: false,
        };
        return {
          applied: true as const,
          disposition: 'state-driven-preview' as const,
          receipt: activeReceipt,
          atomic: true as const,
          domMutationApplied: false as const,
          sourceApplyAllowed: false as const,
        };
      }),
      resetPlacement: vi.fn(input => {
        expect(input.receipt).toEqual(activeReceipt);
        activeReceipt = undefined;
        rendererRevision += 1;
        return {
          reset: true as const,
          operationId: input.receipt.operationId,
          rendererStateRevision: rendererRevision,
          atomic: true as const,
          domMutationApplied: false as const,
          sourceApplyAllowed: false as const,
        };
      }),
    };
    const ports = {
      targetRegistry,
      measurement,
      operation,
      hitTest: {
        dropZones: () => [
          {
            id: 'runtime-static-correlation:component',
            selector: "[data-component='runtime-static-correlation']",
            targetKind: 'component' as const,
            accepts: [CAPABILITY],
            modes: ['replace' as const],
          },
        ],
        layoutContextRevision: () => 7,
        hitTest: vi.fn(),
      },
      variantRenderer: renderer,
    };
    const options = {
      appId: 'observer',
      state: state(),
      supportedKinds: [
        'handshake',
        'report-component-recipe',
        'apply-component-recipe',
        'reset-component-recipe',
      ] as const,
    };
    const handshake = handlePreviewRequest(createHandshakeRequest('observer'), ports, {
      ...options,
      supportedKinds: [...options.supportedKinds],
    });
    const apply = handlePreviewRequest(
      createComponentRecipeApplyRequest({
        operationId: 'recipe-operation-1',
        candidate: candidate(),
        zoneId: 'runtime-static-correlation:component',
        mode: 'replace',
        placementIntent: {
          mode: 'replace',
          containerTargetId: 'runtime-static-correlation:component',
          normalizedPoint: { x: 0.5, y: 0.5 },
          requiredCapability: CAPABILITY,
          layoutContextRevision: 7,
        },
        expectedRendererStateRevision: 0,
      }),
      ports,
      { ...options, supportedKinds: [...options.supportedKinds] },
    );
    const receipt = apply.payload?.componentRecipeApplyResult?.applied
      ? apply.payload.componentRecipeApplyResult.receipt
      : undefined;
    expect(receipt).toBeDefined();
    const reset = handlePreviewRequest(
      createComponentRecipeResetRequest({
        receipt: receipt!,
        expectedRendererStateRevision: 1,
      }),
      ports,
      { ...options, supportedKinds: [...options.supportedKinds] },
    );

    expect(handshake.payload?.supportedKinds).toEqual(
      expect.arrayContaining(['apply-component-recipe', 'reset-component-recipe']),
    );
    expect(handshake.payload?.rendererStateRevision).toBe(0);
    expect(apply.payload?.componentRecipeApplyResult).toMatchObject({
      applied: true,
      atomic: true,
      domMutationApplied: false,
      sourceApplyAllowed: false,
    });
    expect(reset.payload?.componentRecipeResetResult).toMatchObject({
      reset: true,
      atomic: true,
      domMutationApplied: false,
      sourceApplyAllowed: false,
    });
    expect(operation.apply).not.toHaveBeenCalled();
    expect(operation.reset).not.toHaveBeenCalled();
    expect(rendererRevision).toBe(2);
    expect(activeReceipt).toBeUndefined();
  });

  it('does not advertise execution for a report-only renderer', () => {
    const response = handlePreviewRequest(
      createHandshakeRequest('observer'),
      {
        targetRegistry,
        measurement,
        operation: {
          apply: vi.fn(() => ({ matchCount: 0 })),
          reset: vi.fn(() => ({ resetCount: 0 })),
        },
        variantRenderer: {
          listComponentRecipes: () => [],
          verifyCandidateHash: () => false,
          reportPlacement: () => ({
            compatible: false,
            disposition: 'blocked',
            candidateId: 'unused',
            mutationApplied: false,
            sourceApplyAllowed: false,
            reason: 'recipe-not-registered',
          }),
        },
      },
      {
        appId: 'observer',
        state: state(),
        supportedKinds: [
          'report-component-recipe',
          'apply-component-recipe',
          'reset-component-recipe',
        ],
      },
    );

    expect(response.payload?.supportedKinds).toEqual(['report-component-recipe']);
    expect(response.payload?.rendererStateRevision).toBeUndefined();
  });
});
