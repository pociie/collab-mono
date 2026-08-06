import { describe, expect, it } from 'vitest';
import type { AiDesignVariant } from '../mcp/toolTypes';
import { compileStylePlacementRetarget, createPlacementProvenance } from './placementProvenance';
import type {
  PlacementCandidate,
  PlacementDecision,
  PlacementDropTarget,
} from './variantPlacementModel';

describe('placement provenance', () => {
  it('pins an accepted registered style retarget and its operation evidence', async () => {
    const provenance = await createPlacementProvenance({
      sessionId: 'placement-1',
      inputMethod: 'pointer',
      candidate: candidate(),
      originalTargetSelector: "[data-component='runtime-static-correlation']",
      variantSet: {
        conceptSetId: 'set-1',
        artifactRevision: 9,
        planFingerprint: 'plan-1',
        requestId: 'request-1',
      },
      target: target("[data-component='correlation-chart-grid']"),
      decision: decision(),
      operationIds: ['variant-1-0'],
      now: '2026-08-05T00:00:00.000Z',
      hash: async () => 'sha256:placement',
    });

    expect(provenance).toMatchObject({
      schemaVersion: 'design-editor/placement-provenance/v1',
      previewSemantics: 'registered-style-retarget',
      disposition: 'reversible-preview',
      acceptedPreviewEvidence: {
        state: 'accepted',
        operationIds: ['variant-1-0'],
        atomic: true,
        rollbackSupported: true,
        writesSource: false,
      },
      integrityHash: 'sha256:placement',
    });
  });

  it('retargets only a locally revalidated registered style selector', () => {
    const retargeted = compileStylePlacementRetarget({
      variant: variant(),
      candidate: candidate(),
      target: target("[data-component='correlation-chart-grid']"),
      decision: decision(),
    });
    expect(retargeted.targetSelector).toBe("[data-component='correlation-chart-grid']");
    expect(retargeted.validation?.targetSelector).toBe("[data-component='correlation-chart-grid']");
    expect(retargeted.operations).not.toBe(variant().operations);

    expect(() =>
      compileStylePlacementRetarget({
        variant: variant(),
        candidate: candidate(),
        target: target("[data-component='unregistered']"),
        decision: decision(),
      }),
    ).toThrow('not allowed');
  });

  it('preserves proposal-only placement without claiming DOM operations', async () => {
    const proposalDecision: Extract<PlacementDecision, { accepted: true }> = {
      ...decision(),
      disposition: 'proposal-only',
      proposalReason: 'candidate-requires-structural-placement',
      intent: {
        ...decision().intent,
        requiredCapability: 'component-recipe:runtime-static-correlation',
      },
    };
    const proposalCandidate = candidate({
      kind: 'component-recipe',
      executionPolicy: 'proposal-only',
      requiredCapability: 'component-recipe:runtime-static-correlation',
    });
    const recipe = {
      ...recipeVariant(),
      id: proposalCandidate.id,
    };
    const provenance = await createPlacementProvenance({
      sessionId: 'proposal-1',
      inputMethod: 'keyboard',
      candidate: proposalCandidate,
      originalTargetSelector: recipe.targetSelector,
      variantSet: { artifactRevision: 3, requestId: recipe.requestId },
      target: target("[data-component='runtime-static-correlation']", {
        accepts: ['component-recipe:runtime-static-correlation'],
      }),
      decision: proposalDecision,
      recipe,
      hash: async () => 'sha256:proposal',
    });
    expect(provenance).toMatchObject({
      previewSemantics: 'proposal-only',
      acceptedPreviewEvidence: {
        state: 'not-applied-proposal',
        operationIds: [],
        atomic: false,
        rollbackSupported: false,
      },
    });
  });
});

function candidate(overrides: Partial<PlacementCandidate> = {}): PlacementCandidate {
  return {
    id: 'variant-1',
    kind: 'executable-style',
    originalTargetId: 'runtime-static-correlation',
    requiredCapability: 'style-variant:runtime-static-correlation',
    supportedModes: ['replace'],
    retargetPolicy: 'registered-compatible-target',
    executionPolicy: 'reversible-style-preview',
    ...overrides,
  };
}

function target(
  selector: string,
  overrides: Partial<PlacementDropTarget> = {},
): PlacementDropTarget {
  return {
    zoneId: 'runtime-static-correlation:component',
    targetId: 'runtime-static-correlation',
    selector,
    targetKind: 'component',
    accepts: ['style-variant:runtime-static-correlation'],
    modes: ['replace'],
    placementPolicy: 'reversible-preview',
    layoutContextRevision: 7,
    ...overrides,
  };
}

function decision(): Extract<PlacementDecision, { accepted: true }> {
  return {
    accepted: true,
    disposition: 'reversible-preview',
    intent: {
      mode: 'replace',
      containerTargetId: 'runtime-static-correlation',
      anchorTargetId: 'runtime-static-correlation',
      normalizedPoint: { x: 0.5, y: 0.5 },
      requiredCapability: 'style-variant:runtime-static-correlation',
      layoutContextRevision: 7,
    },
  };
}

function variant(): AiDesignVariant {
  return {
    id: 'variant-1',
    requestId: 'request-1',
    title: 'Grid focus',
    summary: 'Focus the registered chart grid.',
    targetNodeId: 'runtime-static-correlation',
    targetSelector: "[data-component='runtime-static-correlation']",
    operations: [{ kind: 'css-variable', name: '--correlation-chart-grid-opacity', value: '0.8' }],
    status: 'generated',
    source: 'provider',
    sourceApplyAllowed: false,
    approvalRequired: true,
    preservesRuntimeData: true,
    createdAt: '2026-08-05T00:00:00.000Z',
    validation: {
      profileVersion: 'design-editor/provider-control-safety/v1',
      targetNodeId: 'runtime-static-correlation',
      targetSelector: "[data-component='runtime-static-correlation']",
      controlIds: ['correlation-chart-grid-opacity'],
    },
  };
}

function recipeVariant(): any {
  return {
    id: 'variant-1',
    requestId: 'request-1',
    targetSelector: "[data-component='runtime-static-correlation']",
    recipeRef: {
      registryId: 'registry',
      registryVersion: '1',
      manifestHash: 'sha256:manifest',
      recipeId: 'heatmap',
      recipeRevision: 1,
      recipeHash: 'sha256:recipe',
      rendererId: 'renderer',
    },
  };
}
