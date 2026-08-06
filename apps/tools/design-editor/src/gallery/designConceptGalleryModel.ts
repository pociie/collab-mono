import type {
  AiDesignVariant,
  ComponentRecipeVariant,
  DesignConceptGenerationChannelsTransport,
} from '../mcp/toolTypes';
import type {
  DesignConceptSet,
  DesignDiversityAxis,
  DesignDirectionPlan,
  DesignImageConcept,
} from '../ideation/designIdeationModel';
import { variantExecutionEligibility } from './variantExecutionEligibility';

export type DesignConceptGalleryFilter =
  | 'all'
  | 'executable'
  | 'reference'
  | 'fixture'
  | DesignDirectionPlan['family']
  | `axis:${DesignDiversityAxis}`;

export type DesignConceptGalleryGenerationState = DesignConceptSet['generationState'];

export interface DesignConceptGalleryActions {
  canPreview: boolean;
  canPlace: boolean;
  canSelectConcept: boolean;
  canDiscard: boolean;
  canSelectReference: boolean;
  canShortlist: boolean;
  canInspect: boolean;
}

interface DesignConceptGalleryItemBase {
  id: string;
  title: string;
  summary: string;
  directionId?: string;
  directionFamily?: DesignDirectionPlan['family'];
  directionAxes?: readonly DesignDiversityAxis[];
  provenance: 'legacy-executable' | 'provider' | 'test-fixture';
  actions: DesignConceptGalleryActions;
}

export interface DesignConceptGalleryExecutableItem extends DesignConceptGalleryItemBase {
  kind: 'executable';
  variant: AiDesignVariant;
  changedProperties: string[];
}

export interface DesignConceptGalleryReferenceItem extends DesignConceptGalleryItemBase {
  kind: 'reference';
  concept: DesignImageConcept;
}

export interface DesignConceptGalleryRecipeItem extends DesignConceptGalleryItemBase {
  kind: 'recipe';
  variant: ComponentRecipeVariant;
  changedProperties: string[];
}

export type DesignConceptGalleryItem =
  | DesignConceptGalleryExecutableItem
  | DesignConceptGalleryRecipeItem
  | DesignConceptGalleryReferenceItem;

export interface DesignConceptGalleryView {
  productionItems: DesignConceptGalleryItem[];
  fixtureItems: DesignConceptGalleryReferenceItem[];
  productionResultCount: number;
  executableCount: number;
  recipeCount: number;
  referenceCount: number;
  fixtureCount: number;
  statusMessage: string;
  statusTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
}

export interface DesignConceptGalleryPage<T> {
  items: T[];
  pageIndex: number;
  pageCount: number;
  pageSize: number;
  totalCount: number;
  startIndex: number;
  endIndex: number;
}

export interface BuildDesignConceptGalleryViewInput {
  executableVariants: readonly AiDesignVariant[];
  recipeVariants?: readonly ComponentRecipeVariant[];
  imageConcepts: readonly DesignImageConcept[];
  fixtureConcepts?: readonly DesignImageConcept[];
  directions?: readonly DesignDirectionPlan[];
  generationState: DesignConceptGalleryGenerationState;
  generationChannels?: DesignConceptGenerationChannelsTransport;
  filter: DesignConceptGalleryFilter;
}

export function buildDesignConceptGalleryView(
  input: BuildDesignConceptGalleryViewInput,
): DesignConceptGalleryView {
  const directionById = new Map(
    (input.directions ?? []).map(direction => [direction.id, direction] as const),
  );
  const executableItems = input.executableVariants.map(variant =>
    executableGalleryItem(
      variant,
      variant.directionId ? directionById.get(variant.directionId) : undefined,
    ),
  );
  const recipeItems = (input.recipeVariants ?? []).map(variant =>
    recipeGalleryItem(variant, directionById.get(variant.directionId)),
  );
  const allImageConcepts = [...input.imageConcepts, ...(input.fixtureConcepts ?? [])];
  const referenceItems = allImageConcepts.map(concept =>
    referenceGalleryItem(concept, directionById.get(concept.directionId)),
  );
  const productionReferences = referenceItems.filter(item => item.provenance !== 'test-fixture');
  const fixtures = referenceItems.filter(
    (item): item is DesignConceptGalleryReferenceItem => item.provenance === 'test-fixture',
  );
  const productionItems = filterGalleryItems(
    [...executableItems, ...recipeItems, ...productionReferences],
    input.filter,
  );
  const fixtureItems =
    input.filter === 'all' || input.filter === 'reference' || input.filter === 'fixture'
      ? fixtures
      : [];
  const status = generationStatus(
    input.generationState,
    executableItems.length + recipeItems.length,
    productionReferences.length,
    input.generationChannels,
  );

  return {
    productionItems,
    fixtureItems,
    productionResultCount:
      executableItems.length + recipeItems.length + productionReferences.length,
    executableCount: executableItems.length + recipeItems.length,
    recipeCount: recipeItems.length,
    referenceCount: productionReferences.length,
    fixtureCount: fixtures.length,
    statusMessage: status.message,
    statusTone: status.tone,
  };
}

export function filterGalleryItems(
  items: readonly DesignConceptGalleryItem[],
  filter: DesignConceptGalleryFilter,
): DesignConceptGalleryItem[] {
  if (filter === 'all') return [...items];
  if (filter === 'executable') return items.filter(item => item.kind !== 'reference');
  if (filter === 'reference') return items.filter(item => item.kind === 'reference');
  if (filter === 'fixture') {
    return items.filter(item => item.provenance === 'test-fixture');
  }
  if (filter.startsWith('axis:')) {
    const axis = filter.slice('axis:'.length) as DesignDiversityAxis;
    return items.filter(item => item.directionAxes?.includes(axis));
  }
  return items.filter(item => item.directionFamily === filter);
}

export function nextGalleryRovingIndex(
  currentIndex: number,
  key: string,
  itemCount: number,
  columnCount: number,
): number {
  if (itemCount <= 0) return -1;
  const current = Math.min(Math.max(currentIndex, 0), itemCount - 1);
  const columns = Math.max(1, columnCount);

  if (key === 'Home') return 0;
  if (key === 'End') return itemCount - 1;
  if (key === 'ArrowRight') return (current + 1) % itemCount;
  if (key === 'ArrowLeft') return (current - 1 + itemCount) % itemCount;
  if (key === 'ArrowDown') return Math.min(current + columns, itemCount - 1);
  if (key === 'ArrowUp') return Math.max(current - columns, 0);
  return current;
}

export function designConceptGalleryColumnCount(containerWidth: number): number {
  if (containerWidth < 768) return 1;
  if (containerWidth < 960) return 2;
  if (containerWidth < 1280) return 3;
  return 4;
}

export function paginateDesignConceptGalleryItems<T>(
  items: readonly T[],
  requestedPageIndex: number,
  pageSize = 12,
): DesignConceptGalleryPage<T> {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const pageCount = Math.max(1, Math.ceil(items.length / safePageSize));
  const pageIndex = Math.min(Math.max(0, Math.floor(requestedPageIndex)), pageCount - 1);
  const startIndex = pageIndex * safePageSize;
  const endIndex = Math.min(items.length, startIndex + safePageSize);
  return {
    items: items.slice(startIndex, endIndex),
    pageIndex,
    pageCount,
    pageSize: safePageSize,
    totalCount: items.length,
    startIndex,
    endIndex,
  };
}

function executableGalleryItem(
  variant: AiDesignVariant,
  direction?: DesignDirectionPlan,
): DesignConceptGalleryExecutableItem {
  const execution = variantExecutionEligibility(variant);
  return {
    kind: 'executable',
    id: variant.id,
    title: variant.title,
    summary: variant.summary,
    directionId: variant.directionId,
    directionFamily: variant.directionFamily ?? direction?.family,
    directionAxes: direction?.axes,
    provenance: variant.source === 'provider' ? 'provider' : 'legacy-executable',
    variant,
    changedProperties: [...new Set(variant.operations.map(operation => operation.name))],
    actions: {
      canPreview: execution.eligible,
      canPlace: execution.eligible,
      canSelectConcept: true,
      canDiscard: true,
      canSelectReference: false,
      canShortlist: true,
      canInspect: true,
    },
  };
}

function recipeGalleryItem(
  variant: ComponentRecipeVariant,
  direction?: DesignDirectionPlan,
): DesignConceptGalleryRecipeItem {
  const executable =
    variant.status !== 'discarded' &&
    variant.previewDisposition === 'reversible-preview' &&
    variant.recipeRef.proposalOnlyLeafIds.length === 0 &&
    variant.sourceApplyAllowed === false &&
    variant.preservesRuntimeData;
  return {
    kind: 'recipe',
    id: variant.id,
    title: variant.title,
    summary: variant.summary,
    directionId: variant.directionId,
    directionFamily: direction?.family,
    directionAxes: direction?.axes,
    provenance: 'provider',
    variant,
    changedProperties: Object.keys(variant.recipeRef.compiledProps),
    actions: {
      canPreview: executable,
      canPlace:
        executable ||
        (variant.status !== 'discarded' &&
          variant.previewDisposition === 'proposal-only' &&
          variant.sourceApplyAllowed === false),
      canSelectConcept: true,
      canDiscard: variant.status !== 'discarded',
      canSelectReference: false,
      canShortlist: true,
      canInspect: true,
    },
  };
}

function referenceGalleryItem(
  concept: DesignImageConcept,
  direction?: DesignDirectionPlan,
): DesignConceptGalleryReferenceItem {
  const fixture = concept.origin.kind === 'test-fixture';

  return {
    kind: 'reference',
    id: concept.id,
    title: concept.title,
    summary: concept.rationale,
    directionId: concept.directionId,
    directionFamily: direction?.family,
    directionAxes: direction?.axes,
    provenance: fixture ? 'test-fixture' : 'provider',
    concept,
    actions: {
      canPreview: false,
      canPlace: false,
      canSelectConcept: false,
      canDiscard: false,
      canSelectReference: !fixture,
      canShortlist: true,
      canInspect: true,
    },
  };
}

function generationStatus(
  state: DesignConceptGalleryGenerationState,
  executableCount: number,
  referenceCount: number,
  channels?: DesignConceptGenerationChannelsTransport,
): { message: string; tone: DesignConceptGalleryView['statusTone'] } {
  const total = executableCount + referenceCount;
  const imageState = channels?.image.state;
  const executableState = channels?.executable.state;

  if (
    imageState === 'completed' &&
    referenceCount > 0 &&
    (executableState === 'failed' ||
      executableState === 'unavailable' ||
      executableState === 'blocked')
  ) {
    return {
      message: `참고 이미지 ${referenceCount}개가 준비되었습니다. 실행 가능한 style 시안은 준비되지 않았지만 이미지 생성은 계속되었습니다.`,
      tone: 'warning',
    };
  }

  if (imageState === 'unavailable' && executableCount > 0) {
    return {
      message: `실행 가능한 시안 ${executableCount}개가 준비되었습니다. 참고 이미지 생성 provider는 연결되지 않았습니다.`,
      tone: 'warning',
    };
  }
  if (imageState === 'failed' && executableCount > 0) {
    return {
      message: `실행 가능한 시안 ${executableCount}개가 준비되었습니다. 참고 이미지 생성은 실패했습니다.`,
      tone: 'warning',
    };
  }
  if (imageState === 'cancelled' && executableCount > 0) {
    return {
      message: `실행 가능한 시안 ${executableCount}개가 준비되었습니다. 참고 이미지 생성은 취소되었습니다.`,
      tone: 'warning',
    };
  }

  if (state === 'legacy') {
    return {
      message: `기존 실행 가능한 시안 ${executableCount}개를 호환 모드로 표시합니다.`,
      tone: 'neutral',
    };
  }
  if (state === 'planned') {
    return { message: '시안 계획이 준비되었습니다.', tone: 'neutral' };
  }
  if (state === 'generating') {
    return {
      message: total
        ? `시안을 생성하는 중입니다. 현재 ${total}개를 비교할 수 있습니다.`
        : '시안을 생성하는 중입니다.',
      tone: 'info',
    };
  }
  if (state === 'partial') {
    return {
      message: `일부 결과 ${total}개가 준비되었습니다. 나머지 결과는 성공으로 표시하지 않습니다.`,
      tone: 'warning',
    };
  }
  if (state === 'completed') {
    return {
      message: `비교 가능한 시안 ${total}개가 준비되었습니다.`,
      tone: 'success',
    };
  }
  if (state === 'unavailable') {
    return {
      message: executableCount
        ? '참고 이미지 생성 연결 없음 · 실행 가능한 시안만 표시합니다.'
        : '참고 이미지 생성 연결을 사용할 수 없습니다.',
      tone: 'warning',
    };
  }
  if (state === 'blocked') {
    return {
      message: '안전 조건을 충족하지 못해 시안 생성을 차단했습니다.',
      tone: 'warning',
    };
  }
  if (state === 'failed') {
    return {
      message: '시안 생성에 실패했습니다. 실패 결과를 생성 성공으로 대체하지 않았습니다.',
      tone: 'danger',
    };
  }
  return {
    message: '시안 생성이 취소되었습니다.',
    tone: 'neutral',
  };
}
