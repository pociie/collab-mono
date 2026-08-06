import { describe, expect, it } from 'vitest';
import type { PreviewComponentRecipeExecutionReceipt } from '@collab/app-design-preview';
import type { ComponentRecipeVariant } from '../mcp/toolTypes';
import {
  approvalPinForComponentRecipeCandidate,
  createComponentRecipeSourceCandidate,
  isComponentRecipeApprovalPinCurrent,
} from './componentRecipeSourceCandidate';
import { sourcePatchCandidateFromComponentRecipe } from './sourceCandidateModel';
import type { PlacementProvenance } from '../placement/placementProvenance';

const HASH_A = `sha256:${'a'.repeat(64)}` as const;
const HASH_B = `sha256:${'b'.repeat(64)}` as const;
const HASH_C = `sha256:${'c'.repeat(64)}` as const;
const HASH_D = `sha256:${'d'.repeat(64)}` as const;
const HASH_E = `sha256:${'e'.repeat(64)}` as const;

describe('component recipe source candidate', () => {
  it('pins placement, receipt, recipe, binding, mapping, and write scopes without source writes', async () => {
    const candidate = await build();
    expect(candidate).toMatchObject({
      schemaVersion: 'design-editor/component-recipe-source-candidate/v1',
      status: 'approval-required',
      writesSource: false,
      sourceApplyAllowed: false,
      approvalRequired: true,
      recipeIdentity: {
        manifestHash: HASH_A,
        recipeHash: HASH_B,
        dataBindingSchemaHash: HASH_C,
        candidateHash: HASH_D,
      },
    });
    expect(candidate.writeScopes).toEqual([
      'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts',
    ]);
  });

  it('invalidates approval when identity, recipe, mapping, or write scopes change', async () => {
    const candidate = await build();
    const pin = approvalPinForComponentRecipeCandidate(candidate);
    expect(isComponentRecipeApprovalPinCurrent(pin, candidate)).toBe(true);

    expect(
      isComponentRecipeApprovalPinCurrent(pin, {
        ...candidate,
        candidateIdentityHash: HASH_D,
      }),
    ).toBe(false);
    expect(
      isComponentRecipeApprovalPinCurrent(pin, {
        ...candidate,
        recipeIdentity: { ...candidate.recipeIdentity, recipeHash: HASH_C },
      }),
    ).toBe(false);
    expect(
      isComponentRecipeApprovalPinCurrent(pin, {
        ...candidate,
        sourceMappingRevision: 'mapping/v2',
      }),
    ).toBe(false);
    expect(
      isComponentRecipeApprovalPinCurrent(pin, {
        ...candidate,
        writeScopeHash: HASH_B,
      }),
    ).toBe(false);
    expect(
      isComponentRecipeApprovalPinCurrent(pin, {
        ...candidate,
        status: 'stale',
        staleReason: 'preview-reset',
      }),
    ).toBe(false);
  });

  it('rejects a receipt from a stale recipe or different drop zone', async () => {
    await expect(
      build({
        previewReceipt: {
          ...receipt(),
          recipeRevision: 99,
          zoneId: 'different-zone',
        },
      }),
    ).rejects.toThrow('preview receipt does not match');
  });

  it('rejects a source mapping whose operation hash is detached', async () => {
    const variant = recipeVariant();
    await expect(
      build({
        sourceMapping: {
          schemaVersion: 'design-editor/component-recipe-source-mapping/v1',
          mapperId: 'agent-runtime-observer/runtime-correlation-source-mapper',
          sourceMappingRevision: 'agent-runtime-observer/runtime-correlation-source-mapping/v1',
          variantId: variant.id,
          registryId: variant.recipeRef.registryId,
          registryVersion: variant.recipeRef.registryVersion,
          manifestHash: variant.recipeRef.manifestHash,
          recipeId: variant.recipeRef.recipeId,
          recipeRevision: variant.recipeRef.recipeRevision,
          recipeHash: variant.recipeRef.recipeHash,
          targetNodeId: variant.targetNodeId,
          targetSelector: variant.targetSelector,
          targetFile: 'runtimeCorrelationSourceDefault.ts',
          writeScopes: ['runtimeCorrelationSourceDefault.ts'],
          sourceAdapter: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
          operation: {
            kind: 'set-registered-component-recipe-default',
            adapterId: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
            targetFile: 'runtimeCorrelationSourceDefault.ts',
            recipeId: variant.recipeRef.recipeId,
            compiledProps: variant.recipeRef.compiledProps,
          },
          operationHash: HASH_D,
          writesSource: false,
          sourceApplyAllowed: false,
        },
      }),
    ).rejects.toThrow('operation hash is stale');
  });

  it('projects the exact approval pin into an approval-gated source export candidate', async () => {
    const candidate = await build();
    const projected = sourcePatchCandidateFromComponentRecipe(candidate);

    expect(projected).toMatchObject({
      id: candidate.id,
      operationKind: 'component-recipe',
      sourceAdapter: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
      status: 'approval-required',
      sourceApplyAllowed: false,
      componentRecipeApprovalPin: approvalPinForComponentRecipeCandidate(candidate),
    });
    expect(projected.guardrailChecks).toContain(
      `candidate identity pinned: ${candidate.candidateIdentityHash}`,
    );
    expect(projected.guardrailChecks).toContain('source-approval-required');
  });

  it('blocks the exported source candidate when its preview identity is stale', async () => {
    const candidate = await build();
    const projected = sourcePatchCandidateFromComponentRecipe({
      ...candidate,
      status: 'stale',
      staleReason: 'preview-reset',
    });

    expect(projected.status).toBe('blocked');
    expect(projected.reason).toContain('preview-reset');
    expect(projected.sourceApplyAllowed).toBe(false);
  });
});

async function build(overrides: Record<string, unknown> = {}) {
  const variant = recipeVariant();
  const previewCandidate = {
    kind: 'component-recipe' as const,
    candidateId: variant.id,
    candidateHash: HASH_D,
    candidateCanonicalKey: 'candidate-key',
    recipeId: variant.recipeRef.recipeId,
    recipeRevision: variant.recipeRef.recipeRevision,
    recipeHash: variant.recipeRef.recipeHash,
    props: variant.recipeRef.compiledProps,
    dataBindingRef: variant.recipeRef.dataBinding.id,
    requiredCapability: variant.recipeRef.placementCapability,
    executionPolicy: 'state-driven-preview' as const,
    sourceApplyAllowed: false as const,
  };
  return createComponentRecipeSourceCandidate({
    variant,
    previewCandidate,
    previewReceipt: receipt(),
    placementIntent: {
      mode: 'replace',
      containerTargetId: 'zone-a',
      anchorTargetId: 'zone-a',
      normalizedPoint: { x: 0.5, y: 0.5 },
      requiredCapability: variant.recipeRef.placementCapability,
      layoutContextRevision: 7,
    },
    placementProvenance: placementProvenance(variant),
    dropTarget: {
      targetId: 'runtime-static-correlation',
      zoneId: 'zone-a',
      selector: "[data-component='runtime-static-correlation']",
      targetKind: 'component',
      accepts: [variant.recipeRef.placementCapability],
      modes: ['replace'],
      placementPolicy: 'reversible-preview',
      layoutContextRevision: 7,
    },
    sourceMapping: {
      schemaVersion: 'design-editor/component-recipe-source-mapping/v1',
      mapperId: 'agent-runtime-observer/runtime-correlation-source-mapper',
      sourceMappingRevision: 'agent-runtime-observer/runtime-correlation-source-mapping/v1',
      variantId: variant.id,
      registryId: variant.recipeRef.registryId,
      registryVersion: variant.recipeRef.registryVersion,
      manifestHash: variant.recipeRef.manifestHash,
      recipeId: variant.recipeRef.recipeId,
      recipeRevision: variant.recipeRef.recipeRevision,
      recipeHash: variant.recipeRef.recipeHash,
      targetNodeId: variant.targetNodeId,
      targetSelector: variant.targetSelector,
      targetFile:
        'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts',
      writeScopes: [
        'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts',
      ],
      sourceAdapter: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
      operation: {
        kind: 'set-registered-component-recipe-default',
        adapterId: 'agent-runtime-observer/runtime-correlation-default-recipe/v1',
        targetFile:
          'apps/tools/agent-runtime-observer/src/components/analysis/runtime-correlation/runtimeCorrelationSourceDefault.ts',
        recipeId: variant.recipeRef.recipeId,
        compiledProps: variant.recipeRef.compiledProps,
      },
      operationHash: HASH_E,
      writesSource: false,
      sourceApplyAllowed: false,
    },
    now: '2026-07-27T00:00:00.000Z',
    hash: async value => (value.includes('writeScopeHash') ? HASH_A : HASH_E),
    ...overrides,
  });
}

function placementProvenance(variant: ComponentRecipeVariant): PlacementProvenance {
  return {
    schemaVersion: 'design-editor/placement-provenance/v1',
    sessionId: 'recipe-placement-1',
    inputMethod: 'pointer',
    candidate: {
      id: variant.id,
      kind: 'component-recipe',
      originalTargetId: variant.targetNodeId,
      originalTargetSelector: variant.targetSelector,
      requiredCapability: variant.recipeRef.placementCapability,
      executionPolicy: 'state-driven-recipe-preview',
    },
    variantSet: { artifactRevision: 3, requestId: variant.requestId },
    dropTarget: {
      zoneId: 'zone-a',
      targetId: 'runtime-static-correlation',
      selector: "[data-component='runtime-static-correlation']",
      targetKind: 'component',
      layoutContextRevision: 7,
    },
    placementIntent: {
      mode: 'replace',
      containerTargetId: 'zone-a',
      anchorTargetId: 'zone-a',
      normalizedPoint: { x: 0.5, y: 0.5 },
      requiredCapability: variant.recipeRef.placementCapability,
      layoutContextRevision: 7,
    },
    disposition: 'reversible-preview',
    previewSemantics: 'state-driven-recipe-preview',
    acceptedPreviewEvidence: {
      state: 'accepted',
      operationIds: [variant.id],
      atomic: true,
      rollbackSupported: true,
      writesSource: false,
    },
    recipeIdentity: {
      registryId: variant.recipeRef.registryId,
      registryVersion: variant.recipeRef.registryVersion,
      manifestHash: variant.recipeRef.manifestHash,
      recipeId: variant.recipeRef.recipeId,
      recipeRevision: variant.recipeRef.recipeRevision,
      recipeHash: variant.recipeRef.recipeHash,
      rendererId: variant.recipeRef.rendererId,
    },
    createdAt: '2026-07-27T00:00:00.000Z',
    integrityHash: HASH_E,
  };
}

function receipt(): PreviewComponentRecipeExecutionReceipt {
  return {
    operationId: 'operation-a',
    candidateId: 'recipe-variant-a',
    candidateHash: HASH_D,
    recipeId: 'correlation.bubble',
    recipeRevision: 2,
    recipeHash: HASH_B,
    dataBindingRef: 'runtime-correlation-read-model',
    requiredCapability: 'component-recipe:runtime-static-correlation',
    zoneId: 'zone-a',
    mode: 'replace',
    layoutContextRevision: 7,
    rendererStateRevision: 3,
    atomic: true,
    rollbackSupported: true,
    domMutationApplied: false,
    sourceApplyAllowed: false,
  };
}

function recipeVariant(): ComponentRecipeVariant {
  return {
    schemaVersion: 'design-editor/component-recipe-variant/v1',
    kind: 'component-recipe',
    id: 'recipe-variant-a',
    requestId: 'request-a',
    directionId: 'direction-a',
    title: 'Bubble',
    summary: 'Magnitude bubbles',
    targetNodeId: 'runtime-static-correlation',
    targetSelector: "[data-component='runtime-static-correlation']",
    recipeRef: {
      registryId: 'runtime-correlation',
      registryVersion: '2',
      manifestHash: HASH_A,
      recipeId: 'correlation.bubble',
      recipeRevision: 2,
      recipeHash: HASH_B,
      rendererId: 'runtime-correlation-renderer',
      placementCapability: 'component-recipe:runtime-static-correlation',
      dataBinding: {
        id: 'runtime-correlation-read-model',
        schemaVersion: 'runtime-correlation/v1',
        schemaHash: HASH_C,
      },
      compiledProps: { magnitude: 'hotspot' },
      executableLeafIds: ['bubble'],
      proposalOnlyLeafIds: [],
    },
    previewDisposition: 'reversible-preview',
    status: 'selected',
    provenance: { kind: 'direct' },
    sourceApplyAllowed: false,
    approvalRequired: true,
    preservesRuntimeData: true,
    createdAt: '2026-07-27T00:00:00.000Z',
  };
}
