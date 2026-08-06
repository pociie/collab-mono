import {
  createPreviewComponentRecipeCandidateCanonicalKey,
  createPreviewExecutableComponentRecipeCandidateCanonicalKey,
  type PreviewComponentRecipeCandidate,
  type PreviewExecutableComponentRecipeCandidate,
  type PreviewExecutableVariantPlacement,
  type PreviewVariantPlacement,
} from '@collab/app-design-preview';
import { describe, expect, it } from 'vitest';
import {
  buildObserverViewModel,
  emptyObserverData,
  type ModulePriorityView,
} from '../observerModel';
import { sha256Fingerprint } from '../components/analysis/runtime-correlation/canonicalFingerprint';
import {
  RUNTIME_CORRELATION_RECIPE_CAPABILITY,
  RUNTIME_CORRELATION_RECIPE_IDS,
  runtimeCorrelationRecipeById,
} from '../components/analysis/runtime-correlation/runtimeCorrelationRecipeRegistry';
import { createRuntimeCorrelationReadModel } from '../components/analysis/runtime-correlation/runtimeCorrelationReadModel';
import { createRuntimeCorrelationRecipePreviewStore } from '../components/analysis/runtime-correlation/runtimeCorrelationRecipePreviewStore';
import { createRuntimeCorrelationRecipeReportBinding } from './runtimeCorrelationRecipeReportBinding';

describe('runtime correlation public recipe report binding', () => {
  it('projects the five approved public descriptors without renderer or selector input', () => {
    const binding = createBinding();
    const descriptors = binding.listComponentRecipes();

    expect(descriptors).toHaveLength(5);
    expect(descriptors.map(descriptor => descriptor.recipeId)).toEqual(
      Object.values(RUNTIME_CORRELATION_RECIPE_IDS),
    );
    for (const descriptor of descriptors) {
      expect(descriptor).toMatchObject({
        kind: 'component-recipe',
        recipeRevision: 2,
        recipeHash: expect.stringMatching(/^sha256:[0-9a-f]{64}$/),
        requiredCapability: 'component-recipe:runtime-static-correlation',
        allowedTargetKinds: ['component'],
        allowedModes: ['replace'],
        dataBindingRefs: ['agent-runtime-observer/runtime-correlation-read-model/v1'],
        proposalOnly: false,
        executionPolicy: 'state-driven-preview',
      });
      expect(descriptor).not.toHaveProperty('rendererKey');
      expect(descriptor).not.toHaveProperty('selector');
    }
  });

  it('verifies candidateHash as SHA-256 of the exact canonicalKey string', () => {
    const binding = createBinding();
    const candidate = createCandidate();

    expect(
      binding.verifyCandidateHash({
        candidateHash: candidate.candidateHash,
        canonicalKey: candidate.candidateCanonicalKey,
      }),
    ).toBe(true);
    expect(
      binding.verifyCandidateHash({
        candidateHash: candidate.candidateHash,
        canonicalKey: `${candidate.candidateCanonicalKey} `,
      }),
    ).toBe(false);
  });

  it('returns a valid proposal-only report without mutating input, DOM, or source-facing state', () => {
    document.body.innerHTML = '<main data-fixture="unchanged"></main>';
    const beforeDom = document.body.innerHTML;
    const readModel = fixtureReadModel();
    const candidate = createCandidate();
    const placement = createPlacement(candidate);
    const beforeCandidate = structuredClone(candidate);
    const beforeReadModel = structuredClone(readModel);
    const sourceFacingState = { applyCount: 0 };
    const binding = createRuntimeCorrelationRecipeReportBinding(
      readModel,
      createRuntimeCorrelationRecipePreviewStore(),
    );

    expect(binding.reportPlacement(placement)).toEqual({
      compatible: true,
      disposition: 'proposal-only',
      candidateId: candidate.candidateId,
      candidateHash: candidate.candidateHash,
      recipeId: candidate.recipeId,
      recipeRevision: candidate.recipeRevision,
      recipeHash: candidate.recipeHash,
      preservesRuntimeData: true,
      preservesAccessibility: true,
      mutationApplied: false,
      sourceApplyAllowed: false,
    });
    expect(candidate).toEqual(beforeCandidate);
    expect(readModel).toEqual(beforeReadModel);
    expect(document.body.innerHTML).toBe(beforeDom);
    expect(sourceFacingState).toEqual({ applyCount: 0 });
    expect(binding).toHaveProperty('applyPlacement');
    expect(binding).toHaveProperty('resetPlacement');
  });

  it('blocks invalid props, incompatible targets, and changed runtime accessibility evidence', () => {
    const readModel = fixtureReadModel();
    const binding = createRuntimeCorrelationRecipeReportBinding(
      readModel,
      createRuntimeCorrelationRecipePreviewStore(),
    );
    const candidate = createCandidate();
    const invalidProps = createCandidate({ props: { annotationMode: '<script>' } });
    expect(binding.reportPlacement(createPlacement(invalidProps))).toMatchObject({
      compatible: false,
      reason: 'invalid-props',
      mutationApplied: false,
    });
    expect(
      binding.reportPlacement({
        ...createPlacement(candidate),
        target: {
          ...createPlacement(candidate).target,
          zoneId: 'module-priority-table:component',
        },
      }),
    ).toMatchObject({
      compatible: false,
      reason: 'drop-zone-not-compatible',
      mutationApplied: false,
    });

    readModel.points[0]!.ariaLabel = 'changed after binding';
    expect(binding.reportPlacement(createPlacement(candidate))).toMatchObject({
      compatible: false,
      reason: 'runtime-data-contract-not-preserved',
      mutationApplied: false,
    });
  });

  it('applies one executable recipe through React state and resets from its exact receipt', () => {
    document.body.innerHTML = '<main data-fixture="unchanged"></main>';
    const beforeDom = document.body.innerHTML;
    const store = createRuntimeCorrelationRecipePreviewStore();
    const binding = createRuntimeCorrelationRecipeReportBinding(fixtureReadModel(), store);
    const candidate = createExecutableCandidate(RUNTIME_CORRELATION_RECIPE_IDS.heatmap, {
      binCount: 5,
      cellSummary: 'max-risk',
    });
    const placement = createExecutablePlacement(candidate, 'placement-operation-1', 0);

    const applied = binding.applyPlacement(placement);
    expect(applied).toMatchObject({
      applied: true,
      disposition: 'state-driven-preview',
      receipt: {
        operationId: 'placement-operation-1',
        candidateId: candidate.candidateId,
        recipeId: RUNTIME_CORRELATION_RECIPE_IDS.heatmap,
        rendererStateRevision: 1,
        atomic: true,
        rollbackSupported: true,
        domMutationApplied: false,
        sourceApplyAllowed: false,
      },
    });
    expect(binding.rendererStateRevision()).toBe(1);
    expect(store.getSnapshot()).toMatchObject({
      revision: 1,
      recipeId: RUNTIME_CORRELATION_RECIPE_IDS.heatmap,
      props: { binCount: 5, cellSummary: 'max-risk' },
      operationId: 'placement-operation-1',
    });
    expect(document.body.innerHTML).toBe(beforeDom);
    if (!applied.applied) return;

    const tamperedReset = binding.resetPlacement({
      receipt: { ...applied.receipt, candidateId: 'tampered' },
      expectedRendererStateRevision: 1,
    });
    expect(tamperedReset).toMatchObject({
      reset: false,
      reason: 'receipt-mismatch',
      stateChanged: false,
    });
    expect(binding.rendererStateRevision()).toBe(1);

    expect(
      binding.resetPlacement({
        receipt: applied.receipt,
        expectedRendererStateRevision: 1,
      }),
    ).toEqual({
      reset: true,
      operationId: 'placement-operation-1',
      rendererStateRevision: 2,
      atomic: true,
      domMutationApplied: false,
      sourceApplyAllowed: false,
    });
    expect(store.getSnapshot()).toMatchObject({
      revision: 2,
      recipeId: RUNTIME_CORRELATION_RECIPE_IDS.scatter,
      props: { annotationMode: 'selected' },
    });
    expect(store.getSnapshot().operationId).toBeUndefined();
    expect(document.body.innerHTML).toBe(beforeDom);
  });

  it('captures and restores an exact content-addressed renderer baseline', () => {
    const store = createRuntimeCorrelationRecipePreviewStore();
    const binding = createRuntimeCorrelationRecipeReportBinding(fixtureReadModel(), store);
    const candidate = createExecutableCandidate(RUNTIME_CORRELATION_RECIPE_IDS.heatmap, {
      binCount: 5,
      cellSummary: 'max-risk',
    });
    const applied = binding.applyPlacement(
      createExecutablePlacement(candidate, 'baseline-operation', 0),
    );
    expect(applied.applied).toBe(true);
    const baseline = binding.captureBaseline();
    expect(baseline.stateHash).toMatch(/^sha256:[a-f0-9]{64}$/u);
    if (!applied.applied) return;

    expect(
      binding.resetPlacement({
        receipt: applied.receipt,
        expectedRendererStateRevision: 1,
      }),
    ).toMatchObject({ reset: true, rendererStateRevision: 2 });
    const restored = binding.restoreBaseline(baseline);

    expect(restored).toMatchObject({
      restored: true,
      rendererStateRevision: 3,
      activeRecipeReceipt: {
        operationId: 'baseline-operation',
        rendererStateRevision: 3,
      },
    });
    expect(store.getSnapshot()).toMatchObject({
      revision: 3,
      recipeId: RUNTIME_CORRELATION_RECIPE_IDS.heatmap,
      props: { binCount: 5, cellSummary: 'max-risk' },
      operationId: 'baseline-operation',
    });
    expect(
      binding.restoreBaseline({ ...baseline, stateHash: `sha256:${'0'.repeat(64)}` }),
    ).toMatchObject({ restored: false, rendererStateRevision: 3 });
  });

  it('blocks stale revisions and active-operation conflicts without partial state changes', () => {
    const store = createRuntimeCorrelationRecipePreviewStore();
    const binding = createRuntimeCorrelationRecipeReportBinding(fixtureReadModel(), store);
    const candidate = createExecutableCandidate(RUNTIME_CORRELATION_RECIPE_IDS.bubble, {
      magnitude: 'hotspot',
    });
    expect(
      binding.applyPlacement(createExecutablePlacement(candidate, 'stale-operation', 1)),
    ).toMatchObject({
      applied: false,
      reason: 'renderer-state-conflict',
      stateChanged: false,
    });
    expect(binding.rendererStateRevision()).toBe(0);

    expect(
      binding.applyPlacement(createExecutablePlacement(candidate, 'active-operation', 0)),
    ).toMatchObject({ applied: true });
    const activeSnapshot = store.getSnapshot();
    expect(
      binding.applyPlacement(createExecutablePlacement(candidate, 'conflicting-operation', 1)),
    ).toMatchObject({
      applied: false,
      reason: 'operation-conflict',
      stateChanged: false,
    });
    expect(store.getSnapshot()).toBe(activeSnapshot);
  });
});

function createCandidate(
  overrides: Partial<Pick<PreviewComponentRecipeCandidate, 'props'>> = {},
): PreviewComponentRecipeCandidate {
  const definition = runtimeCorrelationRecipeById(RUNTIME_CORRELATION_RECIPE_IDS.scatter)!;
  const material = {
    recipeId: definition.recipeId,
    recipeRevision: definition.recipeRevision,
    recipeHash: definition.definitionHash,
    props: overrides.props ?? { annotationMode: 'selected' },
    dataBindingRef: definition.dataBindingRef,
    requiredCapability: RUNTIME_CORRELATION_RECIPE_CAPABILITY,
  };
  const candidateCanonicalKey = createPreviewComponentRecipeCandidateCanonicalKey(material);
  return {
    kind: 'component-recipe',
    candidateId: 'candidate-scatter',
    candidateHash: sha256Fingerprint(candidateCanonicalKey),
    candidateCanonicalKey,
    ...material,
    executionPolicy: 'proposal-only',
    sourceApplyAllowed: false,
  };
}

function createPlacement(candidate: PreviewComponentRecipeCandidate): PreviewVariantPlacement {
  return {
    candidate,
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
      requiredCapability: RUNTIME_CORRELATION_RECIPE_CAPABILITY,
      layoutContextRevision: 1,
    },
  };
}

function createExecutableCandidate(
  recipeId: string,
  props: Record<string, string | number | boolean>,
): PreviewExecutableComponentRecipeCandidate {
  const definition = runtimeCorrelationRecipeById(recipeId)!;
  const material = {
    recipeId: definition.recipeId,
    recipeRevision: definition.recipeRevision,
    recipeHash: definition.definitionHash,
    props,
    dataBindingRef: definition.dataBindingRef,
    requiredCapability: RUNTIME_CORRELATION_RECIPE_CAPABILITY,
  };
  const candidateCanonicalKey =
    createPreviewExecutableComponentRecipeCandidateCanonicalKey(material);
  return {
    kind: 'component-recipe',
    candidateId: `candidate-${definition.recipeId}`,
    candidateHash: sha256Fingerprint(candidateCanonicalKey),
    candidateCanonicalKey,
    ...material,
    executionPolicy: 'state-driven-preview',
    sourceApplyAllowed: false,
  };
}

function createExecutablePlacement(
  candidate: PreviewExecutableComponentRecipeCandidate,
  operationId: string,
  expectedRendererStateRevision: number,
): PreviewExecutableVariantPlacement {
  return {
    ...createPlacement({
      ...candidate,
      executionPolicy: 'proposal-only',
    }),
    candidate,
    operationId,
    expectedRendererStateRevision,
  };
}

function createBinding() {
  return createRuntimeCorrelationRecipeReportBinding(
    fixtureReadModel(),
    createRuntimeCorrelationRecipePreviewStore(),
  );
}

function fixtureReadModel() {
  return createRuntimeCorrelationReadModel({
    modules: [createModule('module-a')],
    viewModel: buildObserverViewModel(emptyObserverData()),
    sourceMode: 'static-report',
    sourceLabel: 'Fixture report',
  });
}

function createModule(id: string): ModulePriorityView {
  return {
    id,
    name: id,
    priorityScore: 50,
    architectureDebtSignal: 20,
    recommendedAction: '관찰 유지',
    tone: 'warn',
  };
}
