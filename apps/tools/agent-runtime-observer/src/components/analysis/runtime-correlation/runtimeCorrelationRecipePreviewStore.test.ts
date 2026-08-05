import { describe, expect, it, vi } from 'vitest';
import { RUNTIME_CORRELATION_RECIPE_IDS } from './runtimeCorrelationRecipeRegistry';
import { createRuntimeCorrelationRecipePreviewStore } from './runtimeCorrelationRecipePreviewStore';

describe('runtime correlation recipe preview store', () => {
  it('starts at the original scatter and previews approved recipes through React state only', () => {
    const store = createRuntimeCorrelationRecipePreviewStore();
    const listener = vi.fn();
    store.subscribe(listener);

    expect(store.getSnapshot()).toMatchObject({
      revision: 0,
      recipeId: RUNTIME_CORRELATION_RECIPE_IDS.scatter,
      props: { annotationMode: 'selected' },
      sourceApplyAllowed: false,
      mutationMode: 'react-state-only',
    });
    const result = store.preview({
      recipeId: RUNTIME_CORRELATION_RECIPE_IDS.heatmap,
      props: { binCount: 5, cellSummary: 'max-risk' },
    });
    expect(result.status).toBe('previewed');
    expect(store.getSnapshot()).toMatchObject({
      revision: 1,
      recipeId: RUNTIME_CORRELATION_RECIPE_IDS.heatmap,
      props: { binCount: 5, cellSummary: 'max-risk' },
      sourceApplyAllowed: false,
      mutationMode: 'react-state-only',
    });
    expect(store.getSnapshot().operationId).toMatch(
      /^runtime-correlation-recipe-preview:sha256:[0-9a-f]{64}$/,
    );
    expect(listener).toHaveBeenCalledOnce();
  });

  it('is idempotent and resets only the active operation to deterministic scatter', () => {
    const store = createRuntimeCorrelationRecipePreviewStore();
    const first = store.preview({
      recipeId: RUNTIME_CORRELATION_RECIPE_IDS.bubble,
      props: { magnitude: 'hotspot' },
    });
    const second = store.preview({
      recipeId: RUNTIME_CORRELATION_RECIPE_IDS.bubble,
      props: { magnitude: 'hotspot' },
    });
    expect(first).toEqual(second);
    if (first.status !== 'previewed') return;
    expect(store.reset('stale-operation')).toBe(false);
    expect(store.getSnapshot().recipeId).toBe(RUNTIME_CORRELATION_RECIPE_IDS.bubble);
    expect(store.reset(first.operationId)).toBe(true);
    expect(store.getSnapshot()).toMatchObject({
      revision: 2,
      recipeId: RUNTIME_CORRELATION_RECIPE_IDS.scatter,
      props: { annotationMode: 'selected' },
    });
    expect(store.getSnapshot().operationId).toBeUndefined();
    expect(store.reset()).toBe(false);
  });

  it('rejects unknown recipes and open props without changing state', () => {
    const store = createRuntimeCorrelationRecipePreviewStore();
    const baseline = store.getSnapshot();
    expect(store.preview({ recipeId: 'unregistered' })).toEqual({
      status: 'blocked',
      reason: 'unregistered-recipe-id:unregistered',
    });
    expect(
      store.preview({
        recipeId: RUNTIME_CORRELATION_RECIPE_IDS.scatter,
        props: { html: '<script>' },
      }),
    ).toEqual({
      status: 'blocked',
      reason: 'unknown-recipe-prop:html',
    });
    expect(store.getSnapshot()).toBe(baseline);
  });

  it('applies an external operation atomically against an exact renderer revision', () => {
    const store = createRuntimeCorrelationRecipePreviewStore();
    expect(
      store.apply({
        operationId: 'placement-operation-1',
        expectedRevision: 1,
        recipeId: RUNTIME_CORRELATION_RECIPE_IDS.tableHybrid,
      }),
    ).toEqual({ status: 'blocked', reason: 'renderer-state-conflict' });

    const applied = store.apply({
      operationId: 'placement-operation-1',
      expectedRevision: 0,
      recipeId: RUNTIME_CORRELATION_RECIPE_IDS.tableHybrid,
      props: { emphasis: 'priority' },
    });
    expect(applied).toMatchObject({
      status: 'applied',
      operationId: 'placement-operation-1',
      snapshot: {
        revision: 1,
        recipeId: RUNTIME_CORRELATION_RECIPE_IDS.tableHybrid,
        operationId: 'placement-operation-1',
      },
    });
    expect(
      store.apply({
        operationId: 'placement-operation-2',
        expectedRevision: 1,
        recipeId: RUNTIME_CORRELATION_RECIPE_IDS.heatmap,
      }),
    ).toEqual({ status: 'blocked', reason: 'operation-conflict' });
  });
});
