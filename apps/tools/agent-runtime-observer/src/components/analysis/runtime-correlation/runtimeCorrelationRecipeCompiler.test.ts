import { describe, expect, it } from 'vitest';
import {
  buildObserverViewModel,
  emptyObserverData,
  type ModulePriorityView,
} from '../../../observerModel';
import { compileRuntimeCorrelationRecipeReport } from './runtimeCorrelationRecipeCompiler';
import {
  RUNTIME_CORRELATION_RECIPE_IDS,
  runtimeCorrelationRecipeById,
} from './runtimeCorrelationRecipeRegistry';
import { createRuntimeCorrelationReadModel } from './runtimeCorrelationReadModel';

describe('runtime correlation recipe report compiler', () => {
  it('compiles deterministic validation evidence pinned to runtime data and accessibility', () => {
    const readModel = fixtureReadModel();
    const proposal = {
      recipeId: RUNTIME_CORRELATION_RECIPE_IDS.bubble,
      props: { magnitude: 'hotspot' },
    };
    const first = compileRuntimeCorrelationRecipeReport({ proposal, readModel });
    const second = compileRuntimeCorrelationRecipeReport({ proposal, readModel });

    expect(first).toEqual(second);
    expect(first.status).toBe('compiled');
    if (first.status !== 'compiled') return;
    expect(first.report).toMatchObject({
      recipeId: RUNTIME_CORRELATION_RECIPE_IDS.bubble,
      targetNodeId: 'runtime-static-correlation',
      requiredCapability: 'component-recipe:runtime-static-correlation',
      dataBindingRef: 'agent-runtime-observer/runtime-correlation-read-model/v1',
      props: { magnitude: 'hotspot' },
      executionPolicy: 'state-driven-preview',
      evaluationMode: 'proposal-only-validation',
      sourceApplyAllowed: false,
      mutationPolicy: {
        render: false,
        store: false,
        dom: false,
        source: false,
      },
      runtimeDataEvidence: {
        contentHash: readModel.contentHash,
        accessibleLabelsHash: readModel.accessibleLabelsHash,
        filteredCount: readModel.filteredCount,
        visibleCount: readModel.visibleCount,
        visibleModuleIds: readModel.visibleModuleIds,
      },
    });
    expect(first.report.reportId).toBe(
      `runtime-correlation-recipe-report:${first.report.reportHash}`,
    );
    expect(first.report.reportHash).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(Object.isFrozen(first.report)).toBe(true);
    expect(Object.isFrozen(first.report.runtimeDataEvidence.visibleModuleIds)).toBe(true);
  });

  it('pins trusted revisions and hashes and rejects stale claims', () => {
    const definition = runtimeCorrelationRecipeById(RUNTIME_CORRELATION_RECIPE_IDS.scatter)!;
    const readModel = fixtureReadModel();
    expect(
      compileRuntimeCorrelationRecipeReport({
        proposal: {
          recipeId: definition.recipeId,
          recipeRevision: definition.recipeRevision,
          definitionHash: definition.definitionHash,
        },
        readModel,
      }).status,
    ).toBe('compiled');
    expect(
      compileRuntimeCorrelationRecipeReport({
        proposal: { recipeId: definition.recipeId, recipeRevision: 1 },
        readModel,
      }),
    ).toEqual({ status: 'blocked', reason: 'recipe-revision-mismatch' });
    expect(
      compileRuntimeCorrelationRecipeReport({
        proposal: { recipeId: definition.recipeId, definitionHash: 'stale' },
        readModel,
      }),
    ).toEqual({ status: 'blocked', reason: 'recipe-definition-hash-mismatch' });
  });

  it('rejects unregistered recipes, raw code fields, renderer keys, and selectors', () => {
    const readModel = fixtureReadModel();
    expect(
      compileRuntimeCorrelationRecipeReport({
        proposal: { recipeId: 'unknown/recipe' },
        readModel,
      }),
    ).toEqual({
      status: 'blocked',
      reason: 'unregistered-recipe-id:unknown/recipe',
    });
    for (const field of ['html', 'code', 'rendererKey', 'selector']) {
      expect(
        compileRuntimeCorrelationRecipeReport({
          proposal: {
            recipeId: RUNTIME_CORRELATION_RECIPE_IDS.scatter,
            [field]: 'unsafe',
          },
          readModel,
        }),
      ).toEqual({
        status: 'blocked',
        reason: `unknown-recipe-proposal-field:${field}`,
      });
    }
  });

  it('rejects mutated runtime data evidence', () => {
    const readModel = fixtureReadModel();
    readModel.points[0]!.ariaLabel = 'changed after snapshot';
    expect(
      compileRuntimeCorrelationRecipeReport({
        proposal: { recipeId: RUNTIME_CORRELATION_RECIPE_IDS.tableHybrid },
        readModel,
      }),
    ).toEqual({
      status: 'blocked',
      reason: 'runtime-correlation-read-model-integrity-failed',
    });
  });
});

function fixtureReadModel() {
  return createRuntimeCorrelationReadModel({
    modules: [createModule('module-a'), createModule('module-b')],
    viewModel: buildObserverViewModel(emptyObserverData()),
    sourceMode: 'static-report',
    sourceLabel: 'Fixture report',
    selectedModuleId: 'module-a',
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
    instability: 0.5,
    fanOut: 16,
    hotspot: 4,
    testRatio: 0.5,
  };
}
