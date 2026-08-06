import { describe, expect, it } from 'vitest';
import type { AiDesignVariant, ComponentRecipeVariant } from '../mcp/toolTypes';
import type { DesignDirectionPlan, DesignImageConcept } from '../ideation/designIdeationModel';
import {
  buildDesignConceptGalleryView,
  designConceptGalleryColumnCount,
  nextGalleryRovingIndex,
  paginateDesignConceptGalleryItems,
} from './designConceptGalleryModel';

const executableVariant: AiDesignVariant = {
  id: 'variant-density',
  requestId: 'request-1',
  title: '더 빠른 스캔',
  summary: '행 밀도와 선택 상태 대비를 조정합니다.',
  targetNodeId: 'module-priority-table',
  targetSelector: "[data-component='module-priority-table']",
  operations: [{ kind: 'css-variable', name: '--module-table-cell-padding', value: '8px' }],
  status: 'generated',
  source: 'local-design-rules',
  sourceApplyAllowed: false,
  approvalRequired: true,
  preservesRuntimeData: true,
  createdAt: '2026-07-27T00:00:00.000Z',
};

const direction: DesignDirectionPlan = {
  id: 'direction-core',
  family: 'core',
  axes: ['information-hierarchy-density'],
  hypothesis: '밀도와 대비를 함께 조정하면 스캔 속도가 높아진다.',
  promptIntent: 'Improve hierarchy without changing data.',
  feasibility: 'executable',
};

const providerConcept: DesignImageConcept = {
  kind: 'image-concept',
  id: 'concept-provider',
  directionId: direction.id,
  title: '계층 중심 참고',
  rationale: '표의 리듬과 그룹 계층을 더 명확히 보여 줍니다.',
  altDescription: '명확한 그룹 헤더가 있는 데이터 표 참고 이미지',
  artifactRef: 'artifact://concept-provider',
  mimeType: 'image/png',
  width: 1280,
  height: 800,
  aspectRatio: '16:10',
  contentHash: 'provider-content-hash',
  origin: {
    kind: 'provider',
    providerId: 'provider',
    modelId: 'model',
    promptProfileVersion: 'design-editor/v1',
  },
  executable: false,
  sourceApplyAllowed: false,
};

const fixtureConcept: DesignImageConcept = {
  ...providerConcept,
  id: 'concept-fixture',
  title: '테스트 참고',
  artifactRef: 'fixture://concept-fixture',
  contentHash: 'fixture-content-hash',
  origin: { kind: 'test-fixture', fixtureId: 'gallery-fixture-1' },
};

const recipeVariant: ComponentRecipeVariant = {
  schemaVersion: 'design-editor/component-recipe-variant/v1',
  kind: 'component-recipe',
  id: 'recipe-bubble',
  requestId: 'request-1',
  directionId: direction.id,
  title: 'Bubble magnitude',
  summary: '동일한 데이터를 bubble 크기로 비교합니다.',
  targetNodeId: 'runtime-static-correlation',
  targetSelector: "[data-component='runtime-static-correlation']",
  recipeRef: {
    registryId: 'observer/runtime-correlation',
    registryVersion: '2',
    manifestHash: `sha256:${'a'.repeat(64)}`,
    recipeId: 'observer/bubble/v1',
    recipeRevision: 2,
    recipeHash: `sha256:${'b'.repeat(64)}`,
    rendererId: 'observer/correlation-renderer/v2',
    placementCapability: 'component-recipe:runtime-static-correlation',
    dataBinding: {
      id: 'observer/correlation-read-model/v1',
      schemaVersion: 'observer/correlation-read-model/v1',
      schemaHash: `sha256:${'c'.repeat(64)}`,
    },
    compiledProps: { magnitude: 'architectureDebtSignal' },
    executableLeafIds: ['approved-renderer'],
    proposalOnlyLeafIds: [],
  },
  previewDisposition: 'reversible-preview',
  status: 'generated',
  provenance: { kind: 'direct' },
  sourceApplyAllowed: false,
  approvalRequired: true,
  preservesRuntimeData: true,
  createdAt: '2026-07-27T00:00:00.000Z',
};

describe('design concept gallery model', () => {
  it('allows proposal-only recipes to enter placement without enabling live preview', () => {
    const view = buildDesignConceptGalleryView({
      executableVariants: [],
      recipeVariants: [
        {
          ...recipeVariant,
          id: 'recipe-structural-proposal',
          previewDisposition: 'proposal-only',
          recipeRef: {
            ...recipeVariant.recipeRef,
            executableLeafIds: [],
            proposalOnlyLeafIds: ['insert-legend'],
          },
        },
      ],
      imageConcepts: [],
      generationState: 'completed',
      filter: 'all',
    });

    expect(view.productionItems[0]?.actions).toMatchObject({
      canPreview: false,
      canPlace: true,
    });
  });

  it('paginates large result sets in bounded pages and clamps stale page indexes', () => {
    const items = Array.from({ length: 29 }, (_, index) => `item-${index}`);
    expect(paginateDesignConceptGalleryItems(items, 0, 12)).toMatchObject({
      pageIndex: 0,
      pageCount: 3,
      totalCount: 29,
      startIndex: 0,
      endIndex: 12,
      items: items.slice(0, 12),
    });
    expect(paginateDesignConceptGalleryItems(items, 99, 12)).toMatchObject({
      pageIndex: 2,
      pageCount: 3,
      startIndex: 24,
      endIndex: 29,
      items: items.slice(24),
    });
  });

  it('filters generated concepts by request-specific diversity axis', () => {
    const view = buildDesignConceptGalleryView({
      executableVariants: [executableVariant],
      imageConcepts: [providerConcept],
      directions: [
        {
          ...direction,
          axes: ['information-hierarchy-density', 'accessibility-legibility'],
        },
        {
          ...direction,
          id: providerConcept.directionId,
          axes: ['color-mood-material'],
        },
      ],
      generationState: 'completed',
      filter: 'axis:color-mood-material',
    });
    expect(view.productionItems.map(item => item.id)).toEqual([providerConcept.id]);
  });

  it('projects legacy executable and provider reference results with distinct actions', () => {
    const view = buildDesignConceptGalleryView({
      executableVariants: [executableVariant],
      imageConcepts: [providerConcept],
      fixtureConcepts: [],
      directions: [direction],
      generationState: 'completed',
      filter: 'all',
    });

    expect(view.productionResultCount).toBe(2);
    expect(view.productionItems).toEqual([
      expect.objectContaining({
        kind: 'executable',
        provenance: 'legacy-executable',
        actions: expect.objectContaining({
          canPreview: false,
          canSelectConcept: true,
          canSelectReference: false,
        }),
      }),
      expect.objectContaining({
        kind: 'reference',
        provenance: 'provider',
        directionFamily: 'core',
        actions: expect.objectContaining({
          canPreview: false,
          canSelectConcept: false,
          canSelectReference: true,
        }),
      }),
    ]);
  });

  it('keeps fixtures outside production counts and removes executable actions', () => {
    const view = buildDesignConceptGalleryView({
      executableVariants: [executableVariant],
      imageConcepts: [],
      fixtureConcepts: [fixtureConcept],
      directions: [direction],
      generationState: 'unavailable',
      filter: 'all',
    });

    expect(view.productionResultCount).toBe(1);
    expect(view.fixtureCount).toBe(1);
    expect(view.statusMessage).toContain('참고 이미지 생성 연결 없음');
    expect(view.fixtureItems[0]).toMatchObject({
      provenance: 'test-fixture',
      actions: {
        canPreview: false,
        canSelectConcept: false,
        canDiscard: false,
        canSelectReference: false,
        canShortlist: true,
        canInspect: true,
      },
    });
  });

  it('includes registry-backed component recipes in executable comparison counts', () => {
    const view = buildDesignConceptGalleryView({
      executableVariants: [executableVariant],
      recipeVariants: [recipeVariant],
      imageConcepts: [],
      directions: [direction],
      generationState: 'completed',
      filter: 'executable',
    });

    expect(view.executableCount).toBe(2);
    expect(view.recipeCount).toBe(1);
    expect(view.productionItems).toEqual([
      expect.objectContaining({ kind: 'executable' }),
      expect.objectContaining({
        kind: 'recipe',
        id: recipeVariant.id,
        changedProperties: ['magnitude'],
        actions: expect.objectContaining({ canPreview: true, canSelectConcept: true }),
      }),
    ]);
  });

  it('keeps unavailable, failed, and partial states visibly non-successful', () => {
    const makeView = (generationState: 'unavailable' | 'failed' | 'partial') =>
      buildDesignConceptGalleryView({
        executableVariants: [],
        imageConcepts: [],
        fixtureConcepts: [fixtureConcept],
        generationState,
        filter: 'all',
      });

    expect(makeView('unavailable')).toMatchObject({
      productionResultCount: 0,
      statusTone: 'warning',
    });
    expect(makeView('failed')).toMatchObject({
      productionResultCount: 0,
      statusTone: 'danger',
    });
    expect(makeView('partial').statusMessage).toContain('일부 결과');
  });

  it('reports image-provider unavailability separately from successful executable variants', () => {
    const view = buildDesignConceptGalleryView({
      executableVariants: [executableVariant],
      imageConcepts: [],
      directions: [direction],
      generationState: 'partial',
      generationChannels: {
        executable: { state: 'completed' },
        image: {
          state: 'unavailable',
          reason: 'image-generation-provider-not-configured',
        },
      },
      filter: 'all',
    });

    expect(view.executableCount).toBe(1);
    expect(view.referenceCount).toBe(0);
    expect(view.statusTone).toBe('warning');
    expect(view.statusMessage).toContain('실행 가능한 시안 1개');
    expect(view.statusMessage).toContain('참고 이미지 생성 provider는 연결되지 않았습니다');
  });

  it('keeps completed reference images visible when executable proposal generation fails', () => {
    const view = buildDesignConceptGalleryView({
      executableVariants: [],
      imageConcepts: [providerConcept],
      directions: [direction],
      generationState: 'partial',
      generationChannels: {
        executable: {
          state: 'failed',
          reason: 'Provider response did not match the exact versioned variant payload schema.',
        },
        image: { state: 'completed' },
      },
      filter: 'all',
    });

    expect(view.referenceCount).toBe(1);
    expect(view.statusTone).toBe('warning');
    expect(view.statusMessage).toContain('참고 이미지 1개가 준비되었습니다');
    expect(view.statusMessage).toContain('이미지 생성은 계속되었습니다');
  });

  it('filters by artifact kind, fixture provenance, and direction family', () => {
    const base = {
      executableVariants: [executableVariant],
      imageConcepts: [providerConcept],
      fixtureConcepts: [fixtureConcept],
      directions: [direction],
      generationState: 'completed' as const,
    };

    expect(buildDesignConceptGalleryView({ ...base, filter: 'executable' })).toMatchObject({
      productionItems: [expect.objectContaining({ kind: 'executable' })],
      fixtureItems: [],
    });
    expect(buildDesignConceptGalleryView({ ...base, filter: 'reference' })).toMatchObject({
      productionItems: [expect.objectContaining({ kind: 'reference' })],
      fixtureItems: [expect.objectContaining({ provenance: 'test-fixture' })],
    });
    expect(buildDesignConceptGalleryView({ ...base, filter: 'fixture' })).toMatchObject({
      productionItems: [],
      fixtureItems: [expect.objectContaining({ provenance: 'test-fixture' })],
    });
    expect(buildDesignConceptGalleryView({ ...base, filter: 'core' })).toMatchObject({
      productionItems: [expect.objectContaining({ directionFamily: 'core' })],
      fixtureItems: [],
    });
  });

  it('projects provider direction provenance onto executable family filters', () => {
    const directedProviderVariant: AiDesignVariant = {
      ...executableVariant,
      id: 'variant-provider-core',
      source: 'provider',
      directionId: direction.id,
      directionFamily: 'core',
      operations: [
        {
          kind: 'css-variable',
          name: '--module-table-cell-padding-x',
          value: '8px',
        },
      ],
      validation: {
        profileVersion: 'design-editor/provider-control-safety/v1',
        targetNodeId: 'module-priority-table',
        targetSelector: "[data-component='module-priority-table']",
        controlIds: ['module-table-cell-padding'],
      },
    };
    const view = buildDesignConceptGalleryView({
      executableVariants: [directedProviderVariant],
      imageConcepts: [],
      directions: [direction],
      generationState: 'completed',
      filter: 'core',
    });

    expect(view.productionItems).toEqual([
      expect.objectContaining({
        kind: 'executable',
        provenance: 'provider',
        directionId: direction.id,
        directionFamily: 'core',
        actions: expect.objectContaining({ canPreview: true }),
      }),
    ]);
  });

  it('calculates deterministic roving navigation for one to four columns', () => {
    expect(nextGalleryRovingIndex(0, 'ArrowRight', 5, 1)).toBe(1);
    expect(nextGalleryRovingIndex(0, 'ArrowDown', 5, 2)).toBe(2);
    expect(nextGalleryRovingIndex(1, 'ArrowDown', 5, 3)).toBe(4);
    expect(nextGalleryRovingIndex(0, 'ArrowDown', 5, 4)).toBe(4);
    expect(nextGalleryRovingIndex(4, 'ArrowRight', 5, 4)).toBe(0);
    expect(nextGalleryRovingIndex(0, 'ArrowLeft', 5, 4)).toBe(4);
    expect(nextGalleryRovingIndex(3, 'Home', 5, 2)).toBe(0);
    expect(nextGalleryRovingIndex(1, 'End', 5, 2)).toBe(4);
  });

  it('matches the responsive one-to-four column contract', () => {
    expect(designConceptGalleryColumnCount(767)).toBe(1);
    expect(designConceptGalleryColumnCount(768)).toBe(2);
    expect(designConceptGalleryColumnCount(960)).toBe(3);
    expect(designConceptGalleryColumnCount(1280)).toBe(4);
  });
});
