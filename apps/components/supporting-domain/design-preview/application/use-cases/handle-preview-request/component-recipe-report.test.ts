import { describe, expect, it, vi } from 'vitest';
import type { PreviewHostState } from '../../../domain/preview-host/index.js';
import {
  createPreviewComponentRecipeCandidateCanonicalKey,
  type PreviewComponentRecipeCandidate,
  type PreviewComponentRecipeDescriptor,
} from '../../../domain/preview-recipe/index.js';
import type { PreviewMeasurementPort } from '../../ports/outbound/preview-measurement-port.js';
import type { PreviewOperationPort } from '../../ports/outbound/preview-operation-port.js';
import type { PreviewTargetRegistryPort } from '../../ports/outbound/preview-target-registry-port.js';
import {
  createComponentRecipeReportRequest,
  createHandshakeRequest,
} from '../create-preview-request/create-preview-request.js';
import { handlePreviewRequest } from './handle-preview-request.js';

const RECIPE_HASH = `sha256:${'a'.repeat(64)}` as const;
const CANDIDATE_HASH = `sha256:${'b'.repeat(64)}` as const;
const CAPABILITY = 'component-recipe:runtime-static-correlation';

const descriptor: PreviewComponentRecipeDescriptor = {
  kind: 'component-recipe',
  recipeId: 'correlation.scatter',
  recipeRevision: 1,
  recipeHash: RECIPE_HASH,
  requiredCapability: CAPABILITY,
  allowedTargetKinds: ['component'],
  allowedModes: ['replace'],
  dataBindingRefs: ['runtime-correlation/v1'],
  proposalOnly: true,
};

function candidate(): PreviewComponentRecipeCandidate {
  const material = {
    recipeId: descriptor.recipeId,
    recipeRevision: descriptor.recipeRevision,
    recipeHash: descriptor.recipeHash,
    props: { labels: true },
    dataBindingRef: descriptor.dataBindingRefs[0]!,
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

describe('component recipe report request', () => {
  it('keeps the default handshake backward compatible', () => {
    const response = handlePreviewRequest(
      createHandshakeRequest('observer'),
      {
        targetRegistry,
        measurement,
        operation: {
          apply: vi.fn(() => ({ matchCount: 0 })),
          reset: vi.fn(() => ({ resetCount: 0 })),
        },
      },
      {
        appId: 'observer',
        state: state(),
        supportedKinds: ['handshake', 'report-component-recipe'],
      },
    );

    expect(response.payload?.supportedKinds).not.toContain('report-component-recipe');
    expect(response.payload?.componentRecipes).toBeUndefined();
  });

  it('reports through a host-owned zone without applying or resetting operations', () => {
    const apply = vi.fn(() => ({ matchCount: 0 }));
    const reset = vi.fn(() => ({ resetCount: 0 }));
    const verifyCandidateHash = vi.fn(() => true);
    const reportPlacement = vi.fn(input => ({
      compatible: true as const,
      disposition: 'proposal-only' as const,
      candidateId: input.candidate.candidateId,
      candidateHash: input.candidate.candidateHash,
      recipeId: input.candidate.recipeId,
      recipeRevision: input.candidate.recipeRevision,
      recipeHash: input.candidate.recipeHash,
      preservesRuntimeData: true as const,
      preservesAccessibility: true as const,
      mutationApplied: false as const,
      sourceApplyAllowed: false as const,
    }));
    const operation: PreviewOperationPort = { apply, reset };
    const renderer = {
      listComponentRecipes: () => [descriptor],
      verifyCandidateHash,
      reportPlacement,
    };
    const ports = {
      targetRegistry,
      measurement,
      operation,
      hitTest: {
        dropZones: () => [{
          id: 'runtime-static-correlation:component',
          selector: "[data-component='runtime-static-correlation']",
          targetKind: 'component' as const,
          accepts: [CAPABILITY],
          modes: ['replace' as const],
        }],
        layoutContextRevision: () => 4,
        hitTest: vi.fn(),
      },
      variantRenderer: renderer,
    };
    const handshake = handlePreviewRequest(
      createHandshakeRequest('observer'),
      ports,
      {
        appId: 'observer',
        state: state(),
        supportedKinds: ['handshake', 'report-component-recipe'],
      },
    );
    const request = {
      ...createComponentRecipeReportRequest({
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
      }),
      selector: '[data-component="untrusted"]',
    };
    const response = handlePreviewRequest(
      request,
      ports,
      {
        appId: 'observer',
        state: state(),
        supportedKinds: ['handshake', 'report-component-recipe'],
      },
    );

    expect(handshake.payload?.supportedKinds).toContain('report-component-recipe');
    expect(handshake.payload?.componentRecipes).toEqual([descriptor]);
    expect(response.payload?.componentRecipeReport).toMatchObject({
      compatible: true,
      disposition: 'proposal-only',
      mutationApplied: false,
      sourceApplyAllowed: false,
    });
    expect(reportPlacement.mock.calls[0]?.[0].target.selector)
      .toBe("[data-component='runtime-static-correlation']");
    expect(verifyCandidateHash).toHaveBeenCalledWith({
      candidateHash: CANDIDATE_HASH,
      canonicalKey: candidate().candidateCanonicalKey,
    });
    expect(apply).not.toHaveBeenCalled();
    expect(reset).not.toHaveBeenCalled();
  });

  it('blocks stale layout before invoking the renderer', () => {
    const reportPlacement = vi.fn();
    const request = createComponentRecipeReportRequest({
      candidate: candidate(),
      zoneId: 'runtime-static-correlation:component',
      mode: 'replace',
      placementIntent: {
        mode: 'replace',
        containerTargetId: 'runtime-static-correlation:component',
        normalizedPoint: { x: 0.5, y: 0.5 },
        requiredCapability: CAPABILITY,
        layoutContextRevision: 3,
      },
    });
    const response = handlePreviewRequest(
      request,
      {
        targetRegistry,
        measurement,
        operation: {
          apply: vi.fn(() => ({ matchCount: 0 })),
          reset: vi.fn(() => ({ resetCount: 0 })),
        },
        hitTest: {
          dropZones: () => [{
            id: 'runtime-static-correlation:component',
            selector: "[data-component='runtime-static-correlation']",
            targetKind: 'component',
            accepts: [CAPABILITY],
            modes: ['replace'],
          }],
          layoutContextRevision: () => 4,
          hitTest: vi.fn(),
        },
        variantRenderer: {
          listComponentRecipes: () => [descriptor],
          verifyCandidateHash: vi.fn(() => true),
          reportPlacement,
        },
      },
      {
        appId: 'observer',
        state: state(),
        supportedKinds: ['report-component-recipe'],
      },
    );

    expect(response.payload?.componentRecipeReport).toEqual({
      compatible: false,
      disposition: 'blocked',
      candidateId: 'candidate-1',
      mutationApplied: false,
      sourceApplyAllowed: false,
      reason: 'stale-layout-context',
    });
    expect(reportPlacement).not.toHaveBeenCalled();
  });
});
