import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildObserverViewModel,
  emptyObserverData,
  type ModulePriorityView,
} from '../../observerModel';
import { createRuntimeCorrelationReadModel } from './runtime-correlation/runtimeCorrelationReadModel';
import { RUNTIME_CORRELATION_RECIPE_IDS } from './runtime-correlation/runtimeCorrelationRecipeRegistry';
import { createRuntimeCorrelationRecipePreviewStore } from './runtime-correlation/runtimeCorrelationRecipePreviewStore';
import {
  RuntimeCorrelationRecipeRenderer,
  RuntimeStaticCorrelationScatter,
} from './RuntimeStaticCorrelation';

describe('runtime static correlation scatter renderer', () => {
  let root: ReturnType<typeof createRoot> | undefined;

  afterEach(() => {
    flushSync(() => root?.unmount());
    document.body.replaceChildren();
  });

  it('renders canonical point evidence and preserves click and keyboard selection', () => {
    const onSelectModule = vi.fn();
    const readModel = createRuntimeCorrelationReadModel({
      modules: [createModule('module-a'), createModule('module-b')],
      viewModel: buildObserverViewModel(emptyObserverData()),
      sourceMode: 'static-report',
      sourceLabel: 'Fixture report',
      selectedModuleId: 'module-a',
    });
    const container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    flushSync(() => {
      root?.render(
        <RuntimeStaticCorrelationScatter readModel={readModel} onSelectModule={onSelectModule} />,
      );
    });

    const points = container.querySelectorAll<SVGGElement>(
      "[data-component='correlation-chart-point']",
    );
    expect([...points].map(point => point.dataset.moduleId)).toEqual(['module-a', 'module-b']);
    expect(points[0]?.getAttribute('aria-label')).toBe(readModel.points[0]?.ariaLabel);
    points[1]?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    points[1]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    points[1]?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(onSelectModule).toHaveBeenNthCalledWith(1, 'module-b');
    expect(onSelectModule).toHaveBeenNthCalledWith(2, 'module-b');
    expect(onSelectModule).toHaveBeenNthCalledWith(3, 'module-b');
  });

  it('renders five distinct approved forms from one read model and resets to scatter', () => {
    const onSelectModule = vi.fn();
    const readModel = createRuntimeCorrelationReadModel({
      modules: [
        createModule('module-a'),
        {
          ...createModule('module-b'),
          tone: 'danger',
          hasCycle: true,
          testRatio: 0.2,
          hotspot: 8,
        },
        {
          ...createModule('module-c'),
          tone: 'good',
          testRatio: 0.9,
          architectureDebtSignal: 4,
        },
      ],
      viewModel: buildObserverViewModel(emptyObserverData()),
      sourceMode: 'static-report',
      sourceLabel: 'Fixture report',
      selectedModuleId: 'module-a',
    });
    const store = createRuntimeCorrelationRecipePreviewStore();
    const container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    flushSync(() => {
      root?.render(
        <RuntimeCorrelationRecipeRenderer
          readModel={readModel}
          recipePreviewStore={store}
          onSelectModule={onSelectModule}
        />,
      );
    });

    assertRecipe(container, readModel, RUNTIME_CORRELATION_RECIPE_IDS.scatter);

    const recipes = [
      {
        recipeId: RUNTIME_CORRELATION_RECIPE_IDS.bubble,
        props: { magnitude: 'hotspot' },
        selector: '.correlation-bubble',
      },
      {
        recipeId: RUNTIME_CORRELATION_RECIPE_IDS.heatmap,
        props: { binCount: 4, cellSummary: 'count' },
        selector: "[data-component='correlation-heatmap-cell']",
      },
      {
        recipeId: RUNTIME_CORRELATION_RECIPE_IDS.smallMultiples,
        props: { facet: 'tone' },
        selector: '.correlation-recipe-facet',
      },
      {
        recipeId: RUNTIME_CORRELATION_RECIPE_IDS.tableHybrid,
        props: { emphasis: 'correlation' },
        selector: '.correlation-recipe-table',
      },
    ] as const;

    let latestOperationId = '';
    for (const recipe of recipes) {
      flushSync(() => {
        const result = store.preview(recipe);
        if (result.status === 'previewed') latestOperationId = result.operationId;
      });
      assertRecipe(container, readModel, recipe.recipeId);
      expect(container.querySelector(recipe.selector)).not.toBeNull();
    }

    const tableModule = container.querySelector<HTMLButtonElement>(
      ".correlation-recipe-table [data-module-id='module-b']",
    );
    tableModule?.click();
    expect(onSelectModule).toHaveBeenCalledWith('module-b');

    flushSync(() => {
      store.reset(latestOperationId);
    });
    assertRecipe(container, readModel, RUNTIME_CORRELATION_RECIPE_IDS.scatter);
    expect(container.querySelector('.correlation-recipe-table')).toBeNull();
  });
});

function assertRecipe(
  container: HTMLElement,
  readModel: ReturnType<typeof createRuntimeCorrelationReadModel>,
  recipeId: string,
) {
  const visualization = container.querySelector<HTMLElement | SVGElement>(
    `[data-recipe-id='${recipeId}']`,
  );
  expect(visualization).not.toBeNull();
  const moduleTargets = [
    ...container.querySelectorAll<HTMLElement | SVGElement>('[data-module-id]'),
  ];
  expect(new Set(moduleTargets.map(target => target.dataset.moduleId))).toEqual(
    new Set(readModel.visibleModuleIds),
  );
  for (const point of readModel.points) {
    expect(
      moduleTargets.find(target => target.dataset.moduleId === point.id)?.getAttribute(
        'aria-label',
      ),
    ).toBe(point.ariaLabel);
  }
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
