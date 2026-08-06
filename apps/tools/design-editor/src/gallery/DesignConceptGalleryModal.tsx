import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import type {
  AiDesignVariant,
  ComponentRecipeVariant,
  DesignConceptGenerationChannelsTransport,
  DesignImageCancellationEvidenceTransport,
  DesignImageGenerationMetricsTransport,
} from '../mcp/toolTypes';
import type {
  DesignDirectionPlan,
  DesignDiversityAxis,
  DesignImageConcept,
} from '../ideation/designIdeationModel';
import {
  placementPointerOriginFromEvent,
  type PlacementPointerOrigin,
} from '../placement/pointerPlacementLifecycle';
import {
  buildDesignConceptGalleryView,
  designConceptGalleryColumnCount,
  nextGalleryRovingIndex,
  paginateDesignConceptGalleryItems,
  type DesignConceptGalleryFilter,
  type DesignConceptGalleryGenerationState,
  type DesignConceptGalleryItem,
  type DesignConceptGalleryExecutableItem,
  type DesignConceptGalleryRecipeItem,
} from './designConceptGalleryModel';

export interface DesignConceptGalleryModalProps {
  open: boolean;
  executableVariants: readonly AiDesignVariant[];
  recipeVariants?: readonly ComponentRecipeVariant[];
  imageConcepts: readonly DesignImageConcept[];
  fixtureConcepts?: readonly DesignImageConcept[];
  directions?: readonly DesignDirectionPlan[];
  generationState: DesignConceptGalleryGenerationState;
  generationChannels?: DesignConceptGenerationChannelsTransport;
  initialActiveItemId?: string;
  busyItemId?: string;
  previewActive?: boolean;
  activePreviewItemId?: string;
  comparisonBaseline?: DesignConceptComparisonBaseline;
  retainComparisonSession?: boolean;
  onClose(): void;
  onKeepPreview?(): void;
  onRestoreBaseline?(): void | Promise<void>;
  onPreviewExecutable?(variant: AiDesignVariant): void | Promise<void>;
  onPreviewRecipe?(variant: ComponentRecipeVariant): void | Promise<void>;
  onStartPlacement?(
    variant: AiDesignVariant,
    point: { clientX: number; clientY: number },
    inputMethod: 'pointer' | 'keyboard',
    initiatingPointer?: PlacementPointerOrigin,
  ): void | Promise<void>;
  onStartRecipePlacement?(
    variant: ComponentRecipeVariant,
    point: { clientX: number; clientY: number },
    inputMethod: 'pointer' | 'keyboard',
    initiatingPointer?: PlacementPointerOrigin,
  ): void | Promise<void>;
  onSelectExecutable?(variant: AiDesignVariant): void | Promise<void>;
  onSelectRecipe?(variant: ComponentRecipeVariant): void | Promise<void>;
  onDiscardExecutable?(variant: AiDesignVariant): void | Promise<void>;
  onDiscardRecipe?(variant: ComponentRecipeVariant): void | Promise<void>;
  onSelectReference?(concept: DesignImageConcept): void | Promise<void>;
  onPreviewReference?(concept: DesignImageConcept): void | Promise<void>;
  referencePreviewAvailable?: boolean;
  onShortlistChange?(ids: readonly string[]): void;
  onGenerateMoreFrom?(item: DesignConceptGalleryItem): void | Promise<void>;
  onGenerateMoreDirections?(): void | Promise<void>;
  onRetryImageGeneration?(): void | Promise<void>;
  onCancelImageGeneration?(): void | Promise<void>;
  imageCancellationPending?: boolean;
  imageCancellationEvidence?: DesignImageCancellationEvidenceTransport;
  imageGenerationMetrics?: DesignImageGenerationMetricsTransport;
  resolveImageSource?(concept: DesignImageConcept): string | undefined;
}

export type DesignConceptComparisonBaseline = {
  targetId?: string;
  targetLabel: string;
  targetSelector?: string;
  targetKind?: string;
  artifactRevision?: number;
  runtimeStateHash?: string;
  runtimeBaselineCapturedAt?: string;
  runtimeOperationCount?: number;
  runtimeRendererStateRevision?: number;
};

type FrozenDesignConceptComparisonBaseline = DesignConceptComparisonBaseline & {
  capturedAt: string;
};

type FrozenDesignConceptSet = {
  executableVariants: readonly AiDesignVariant[];
  recipeVariants: readonly ComponentRecipeVariant[];
  imageConcepts: readonly DesignImageConcept[];
  fixtureConcepts: readonly DesignImageConcept[];
  directions: readonly DesignDirectionPlan[];
  capturedAt: string;
};

const FILTERS: ReadonlyArray<{ id: DesignConceptGalleryFilter; label: string }> = [
  { id: 'all', label: '전체' },
  { id: 'executable', label: '실행 가능' },
  { id: 'reference', label: '참고 이미지' },
  { id: 'conservative', label: '보수적' },
  { id: 'core', label: '핵심' },
  { id: 'divergent', label: '발산' },
  { id: 'experimental', label: '실험적' },
  { id: 'fixture', label: 'UI 검증' },
];

const AXIS_LABELS: Record<DesignDiversityAxis, string> = {
  'visual-metaphor-chart-grammar': '시각 문법',
  'information-hierarchy-density': '정보 밀도',
  'layout-composition': '레이아웃',
  'color-mood-material': '색상·무드',
  'interaction-motion': '상호작용',
  'accessibility-legibility': '접근성',
  'target-data-compatibility': '데이터 호환',
  'implementation-feasibility': '구현 가능성',
};

export function DesignConceptGalleryModal({
  open,
  executableVariants,
  recipeVariants = [],
  imageConcepts,
  fixtureConcepts = [],
  directions = [],
  generationState,
  generationChannels,
  initialActiveItemId,
  busyItemId,
  previewActive = false,
  activePreviewItemId,
  comparisonBaseline,
  retainComparisonSession = false,
  onClose,
  onKeepPreview,
  onRestoreBaseline,
  onPreviewExecutable,
  onPreviewRecipe,
  onStartPlacement,
  onStartRecipePlacement,
  onSelectExecutable,
  onSelectRecipe,
  onDiscardExecutable,
  onDiscardRecipe,
  onSelectReference,
  onPreviewReference,
  referencePreviewAvailable = false,
  onShortlistChange,
  onGenerateMoreFrom,
  onGenerateMoreDirections,
  onRetryImageGeneration,
  onCancelImageGeneration,
  imageCancellationPending = false,
  imageCancellationEvidence,
  imageGenerationMetrics,
  resolveImageSource,
}: DesignConceptGalleryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef(new Map<string, HTMLDivElement>());
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const comparisonWasOpenRef = useRef(false);
  const titleId = useId();
  const descriptionId = useId();
  const [filter, setFilter] = useState<DesignConceptGalleryFilter>('all');
  const [activeItemId, setActiveItemId] = useState(initialActiveItemId);
  const [selectedItemId, setSelectedItemId] = useState<string>();
  const [shortlistedIds, setShortlistedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [failedImageSources, setFailedImageSources] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [columnCount, setColumnCount] = useState(1);
  const [productionPageIndex, setProductionPageIndex] = useState(0);
  const [frozenBaseline, setFrozenBaseline] = useState<FrozenDesignConceptComparisonBaseline>();
  const [frozenConceptSet, setFrozenConceptSet] = useState<FrozenDesignConceptSet>();
  const collectingConceptSet = generationState === 'planned' || generationState === 'generating';

  useEffect(() => {
    const opening = open && !comparisonWasOpenRef.current;
    if (opening) {
      setFrozenBaseline(
        current =>
          current ?? {
            ...(comparisonBaseline ?? { targetLabel: '선택 대상 정보 없음' }),
            capturedAt: new Date().toISOString(),
          },
      );
      setSelectedItemId(undefined);
      setShortlistedIds(new Set());
    } else if (open && comparisonBaseline?.runtimeStateHash) {
      setFrozenBaseline(current =>
        current && !current.runtimeStateHash && sameComparisonTarget(current, comparisonBaseline)
          ? {
              ...current,
              runtimeStateHash: comparisonBaseline.runtimeStateHash,
              runtimeBaselineCapturedAt: comparisonBaseline.runtimeBaselineCapturedAt,
              runtimeOperationCount: comparisonBaseline.runtimeOperationCount,
              runtimeRendererStateRevision: comparisonBaseline.runtimeRendererStateRevision,
            }
          : current,
      );
    }
    if (!open && !retainComparisonSession) {
      setFrozenBaseline(undefined);
      setFrozenConceptSet(undefined);
    }
    comparisonWasOpenRef.current = open;
  }, [comparisonBaseline, open, retainComparisonSession]);

  useEffect(() => {
    if (!open) return;
    if (collectingConceptSet) {
      setFrozenConceptSet(undefined);
      return;
    }
    setFrozenConceptSet(
      current =>
        current ?? {
          executableVariants: [...executableVariants],
          recipeVariants: [...recipeVariants],
          imageConcepts: [...imageConcepts],
          fixtureConcepts: [...fixtureConcepts],
          directions: [...directions],
          capturedAt: new Date().toISOString(),
        },
    );
  }, [
    collectingConceptSet,
    directions,
    executableVariants,
    fixtureConcepts,
    imageConcepts,
    open,
    recipeVariants,
  ]);

  const comparedExecutableVariants = frozenConceptSet?.executableVariants ?? executableVariants;
  const comparedRecipeVariants = frozenConceptSet?.recipeVariants ?? recipeVariants;
  const comparedImageConcepts = frozenConceptSet?.imageConcepts ?? imageConcepts;
  const comparedFixtureConcepts = frozenConceptSet?.fixtureConcepts ?? fixtureConcepts;
  const comparedDirections = frozenConceptSet?.directions ?? directions;
  const axisFilters = useMemo(
    () =>
      [...new Set(comparedDirections.flatMap(direction => direction.axes))].map(axis => ({
        id: `axis:${axis}` as const,
        label: AXIS_LABELS[axis],
      })),
    [comparedDirections],
  );
  const view = useMemo(
    () =>
      buildDesignConceptGalleryView({
        executableVariants: comparedExecutableVariants,
        recipeVariants: comparedRecipeVariants,
        imageConcepts: comparedImageConcepts,
        fixtureConcepts: comparedFixtureConcepts,
        directions: comparedDirections,
        generationState,
        generationChannels,
        filter,
      }),
    [
      comparedDirections,
      comparedExecutableVariants,
      comparedFixtureConcepts,
      comparedImageConcepts,
      comparedRecipeVariants,
      filter,
      generationChannels,
      generationState,
    ],
  );
  const productionPage = useMemo(
    () => paginateDesignConceptGalleryItems(view.productionItems, productionPageIndex, 12),
    [productionPageIndex, view.productionItems],
  );
  const allItems = useMemo(
    () => [...productionPage.items, ...view.fixtureItems],
    [productionPage.items, view.fixtureItems],
  );
  const activeItem = allItems.find(item => item.id === activeItemId) ?? allItems[0];
  const activePreviewItem = [...view.productionItems, ...view.fixtureItems].find(
    item => item.id === activePreviewItemId,
  );
  const comparisonItemCount = view.productionItems.length + view.fixtureItems.length;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      returnFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (!dialog.open) dialog.showModal();
      const frame = window.requestAnimationFrame(() => titleRef.current?.focus());
      return () => window.cancelAnimationFrame(frame);
    }

    if (dialog.open) dialog.close();
    returnFocusRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!allItems.length) {
      setActiveItemId(undefined);
      return;
    }
    if (!allItems.some(item => item.id === activeItemId)) {
      setActiveItemId(allItems[0].id);
    }
  }, [activeItemId, allItems]);

  useEffect(() => {
    setProductionPageIndex(current => Math.min(current, Math.max(0, productionPage.pageCount - 1)));
  }, [productionPage.pageCount]);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const updateColumns = () => {
      const width = grid.getBoundingClientRect().width || window.innerWidth;
      setColumnCount(designConceptGalleryColumnCount(width));
    };
    updateColumns();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateColumns);
      return () => window.removeEventListener('resize', updateColumns);
    }

    const observer = new ResizeObserver(updateColumns);
    observer.observe(grid);
    return () => observer.disconnect();
  }, [open]);

  useEffect(
    () => () => {
      const dialog = dialogRef.current;
      if (dialog?.open) dialog.close();
    },
    [],
  );

  if (typeof document === 'undefined') return null;

  const closeFromBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) onClose();
  };

  const focusItem = (items: readonly DesignConceptGalleryItem[], index: number) => {
    const item = items[index];
    if (!item) return;
    setActiveItemId(item.id);
    optionRefs.current.get(item.id)?.focus();
  };

  const handleOptionKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    item: DesignConceptGalleryItem,
    index: number,
    items: readonly DesignConceptGalleryItem[],
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setActiveItemId(item.id);
      return;
    }
    const nextIndex = nextGalleryRovingIndex(index, event.key, items.length, columnCount);
    if (nextIndex === index) return;
    event.preventDefault();
    focusItem(items, nextIndex);
  };

  const toggleShortlist = (itemId: string) => {
    const next = new Set(shortlistedIds);
    if (next.has(itemId)) next.delete(itemId);
    else next.add(itemId);
    setShortlistedIds(next);
    onShortlistChange?.([...next]);
  };

  const selectItem = (item: DesignConceptGalleryItem) => {
    if (item.kind === 'executable') {
      setSelectedItemId(item.id);
      void onSelectExecutable?.(item.variant);
      return;
    }
    if (item.kind === 'recipe') {
      setSelectedItemId(item.id);
      void onSelectRecipe?.(item.variant);
      return;
    }
    if (item.actions.canSelectReference) {
      setSelectedItemId(item.id);
      void onSelectReference?.(item.concept);
    }
  };

  const setImageSourceFailed = (source: string, failed: boolean) => {
    setFailedImageSources(current => {
      const next = new Set(current);
      if (failed) next.add(source);
      else next.delete(source);
      return next;
    });
  };

  return createPortal(
    <dialog
      className="design-concept-dialog"
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      onClick={closeFromBackdrop}
      onKeyDownCapture={event => {
        if (event.key === 'Escape') event.stopPropagation();
        if (event.key === 'Tab') trapDialogFocus(event, dialogRef.current);
      }}
    >
      <div className="design-concept-dialog__surface">
        <header className="design-concept-dialog__header">
          <div>
            <span>Concept gallery</span>
            <h2 id={titleId} ref={titleRef} tabIndex={-1}>
              디자인 시안 비교
            </h2>
            <p id={descriptionId}>
              실행 가능한 시안과 참고 이미지는 서로 다른 결과입니다. 선택해도 소스는 변경되지
              않습니다.
            </p>
          </div>
          <button
            type="button"
            className="design-concept-dialog__close"
            aria-label="디자인 시안 비교 닫기"
            onClick={onClose}
          >
            닫기
          </button>
        </header>

        <div className="design-concept-dialog__toolbar" aria-label="시안 필터">
          {FILTERS.map(item => (
            <button
              type="button"
              key={item.id}
              aria-pressed={filter === item.id}
              onClick={() => {
                setFilter(item.id);
                setProductionPageIndex(0);
              }}
            >
              {item.label}
            </button>
          ))}
          {axisFilters.map(item => (
            <button
              type="button"
              key={item.id}
              aria-pressed={filter === item.id}
              onClick={() => {
                setFilter(item.id);
                setProductionPageIndex(0);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          className="design-concept-dialog__status"
          data-tone={view.statusTone}
          role="status"
          aria-live="polite"
        >
          <strong>{view.statusMessage}</strong>
          <span>
            실행 가능 {view.executableCount} · 참고 이미지 {view.referenceCount}
            {view.recipeCount ? ` · 구조 recipe ${view.recipeCount}` : ''}
            {view.fixtureCount ? ` · UI 검증 ${view.fixtureCount}` : ''}
            {imageGenerationMetrics?.regeneratedCandidateCount
              ? ` · 누락 시안 ${imageGenerationMetrics.regeneratedCandidateCount}개를 ${imageGenerationMetrics.regenerationRounds}회 제한 재생성`
              : ''}
            {imageGenerationMetrics?.qualityEvaluatedCandidateCount
              ? ` · 이미지 품질 평가 ${imageGenerationMetrics.qualityEvaluatedCandidateCount}개`
              : ''}
            {imageGenerationMetrics?.qualityRejectedCandidateCount
              ? ` · 저품질 시안 ${imageGenerationMetrics.qualityRejectedCandidateCount}개 제외`
              : ''}
            {imageGenerationMetrics?.qualityCritiqueFailureCount
              ? ` · 품질 평가 실패 ${imageGenerationMetrics.qualityCritiqueFailureCount}개`
              : ''}
            {imageGenerationMetrics?.qualityCriticProviderStartCount
              ? ` · critic 정산 단위 ${imageGenerationMetrics.qualityCriticProviderStartCount}개`
              : ''}
          </span>
          {imageCancellationEvidence ? (
            <span data-image-cancellation-evidence="true">
              취소 기록 · {imageCancellationOriginLabel(imageCancellationEvidence.origin)} ·
              provider {imageProviderCompletionLabel(imageCancellationEvidence.providerCompletion)}
              {' · '}
              {imageCancellationSettlementLabel(imageCancellationEvidence.settlement)}
            </span>
          ) : null}
        </div>

        <section className="design-concept-comparison" aria-label="고정된 디자인 비교 기준">
          <article data-comparison-state="baseline">
            <span>Frozen baseline</span>
            <strong>비교 시작 상태</strong>
            <p>
              {frozenBaseline?.targetLabel ??
                comparisonBaseline?.targetLabel ??
                '선택 대상 정보 없음'}
            </p>
            {(frozenBaseline?.targetSelector ?? comparisonBaseline?.targetSelector) ? (
              <code>{frozenBaseline?.targetSelector ?? comparisonBaseline?.targetSelector}</code>
            ) : null}
            <small>
              {(frozenBaseline?.targetKind ?? comparisonBaseline?.targetKind) || '대상 종류 미확인'}
              {(frozenBaseline?.artifactRevision ?? comparisonBaseline?.artifactRevision) !==
              undefined
                ? ` · artifact revision ${frozenBaseline?.artifactRevision ?? comparisonBaseline?.artifactRevision}`
                : ''}
            </small>
            {(frozenBaseline?.runtimeStateHash ?? comparisonBaseline?.runtimeStateHash) ? (
              <code data-runtime-baseline-receipt="content-addressed">
                {(frozenBaseline?.runtimeStateHash ?? comparisonBaseline?.runtimeStateHash)?.slice(
                  0,
                  24,
                )}
                …
              </code>
            ) : (
              <small>runtime 기준선 캡처 중</small>
            )}
          </article>
          <span className="design-concept-comparison__arrow" aria-hidden="true">
            →
          </span>
          <article data-comparison-state={previewActive ? 'preview' : 'baseline'}>
            <span>{collectingConceptSet ? 'Collecting set' : 'Immutable set'}</span>
            <strong>
              {previewActive ? (activePreviewItem?.title ?? '활성 미리보기') : '기준선 유지 중'}
            </strong>
            <p>
              {collectingConceptSet
                ? '생성 결과를 수집하고 있습니다. 완료되면 이 비교 집합을 고정합니다.'
                : `고정된 비교 결과 ${comparisonItemCount}개`}
            </p>
            <small>
              {previewActive
                ? '캔버스의 reversible preview · 소스 변경 없음'
                : '아직 캔버스에 적용된 시안 없음'}
            </small>
          </article>
          <button
            type="button"
            disabled={!previewActive || !onRestoreBaseline}
            onClick={() => void onRestoreBaseline?.()}
          >
            비교 기준선 복원
          </button>
        </section>

        <div className="design-concept-dialog__body" aria-busy={generationState === 'generating'}>
          {view.productionItems.length ? (
            <section aria-labelledby={`${titleId}-production`}>
              <header className="design-concept-dialog__section-header">
                <h3 id={`${titleId}-production`}>비교 결과</h3>
                <span>생성 결과 {view.productionResultCount}개</span>
              </header>
              <div
                className="design-concept-grid"
                ref={gridRef}
                role="listbox"
                aria-label="디자인 시안"
              >
                {productionPage.items.map((item, index) =>
                  renderGalleryCard({
                    item,
                    index,
                    activeItemId: productionPage.items.some(
                      candidate => candidate.id === activeItem?.id,
                    )
                      ? activeItem?.id
                      : productionPage.items[0]?.id,
                    selectedItemId,
                    shortlisted: shortlistedIds.has(item.id),
                    busy: busyItemId === item.id,
                    optionRefs: optionRefs.current,
                    onActivate: setActiveItemId,
                    onKeyDown: (event, candidate, candidateIndex) =>
                      handleOptionKeyDown(event, candidate, candidateIndex, productionPage.items),
                    onPreview: executable => {
                      if (executable.kind === 'recipe') {
                        void onPreviewRecipe?.(executable.variant);
                      } else {
                        void onPreviewExecutable?.(executable.variant);
                      }
                    },
                    onStartPlacement: (executable, point, inputMethod, initiatingPointer) => {
                      if (executable.kind === 'recipe') {
                        if (initiatingPointer) {
                          void onStartRecipePlacement?.(
                            executable.variant,
                            point,
                            inputMethod,
                            initiatingPointer,
                          );
                        } else {
                          void onStartRecipePlacement?.(executable.variant, point, inputMethod);
                        }
                      } else {
                        if (initiatingPointer) {
                          void onStartPlacement?.(
                            executable.variant,
                            point,
                            inputMethod,
                            initiatingPointer,
                          );
                        } else {
                          void onStartPlacement?.(executable.variant, point, inputMethod);
                        }
                      }
                    },
                    onSelect: selectItem,
                    onDiscard: executable => {
                      if (executable.kind === 'recipe') {
                        void onDiscardRecipe?.(executable.variant);
                      } else {
                        void onDiscardExecutable?.(executable.variant);
                      }
                    },
                    onToggleShortlist: toggleShortlist,
                    resolveImageSource,
                    failedImageSources,
                    onImageSourceStateChange: setImageSourceFailed,
                    onPreviewReference,
                    referencePreviewAvailable,
                  }),
                )}
              </div>
              {productionPage.pageCount > 1 ? (
                <nav className="design-concept-pagination" aria-label="디자인 시안 페이지">
                  <button
                    type="button"
                    disabled={productionPage.pageIndex === 0}
                    onClick={() => setProductionPageIndex(index => Math.max(0, index - 1))}
                  >
                    이전
                  </button>
                  <span aria-live="polite">
                    {productionPage.pageIndex + 1}/{productionPage.pageCount} 페이지 ·{' '}
                    {productionPage.startIndex + 1}–{productionPage.endIndex}/
                    {productionPage.totalCount}
                  </span>
                  <button
                    type="button"
                    disabled={productionPage.pageIndex >= productionPage.pageCount - 1}
                    onClick={() =>
                      setProductionPageIndex(index =>
                        Math.min(productionPage.pageCount - 1, index + 1),
                      )
                    }
                  >
                    다음
                  </button>
                </nav>
              ) : null}
            </section>
          ) : null}

          {view.fixtureItems.length ? (
            <section
              className="design-concept-dialog__fixtures"
              aria-labelledby={`${titleId}-fixtures`}
            >
              <header className="design-concept-dialog__section-header">
                <div>
                  <h3 id={`${titleId}-fixtures`}>UI 검증용 참고 이미지</h3>
                  <p>테스트 픽스처이며 실제 생성 결과, 미리보기, 소스 후보가 아닙니다.</p>
                </div>
                <span>생성 결과에 포함되지 않음</span>
              </header>
              <div
                className="design-concept-grid"
                ref={view.productionItems.length ? undefined : gridRef}
                role="listbox"
                aria-label="UI 검증 시안"
              >
                {view.fixtureItems.map((item, fixtureIndex) =>
                  renderGalleryCard({
                    item,
                    index: fixtureIndex,
                    activeItemId: view.fixtureItems.some(
                      candidate => candidate.id === activeItem?.id,
                    )
                      ? activeItem?.id
                      : view.fixtureItems[0]?.id,
                    selectedItemId,
                    shortlisted: shortlistedIds.has(item.id),
                    busy: false,
                    optionRefs: optionRefs.current,
                    onActivate: setActiveItemId,
                    onKeyDown: (event, candidate, candidateIndex) =>
                      handleOptionKeyDown(event, candidate, candidateIndex, view.fixtureItems),
                    onPreview: () => undefined,
                    onStartPlacement: () => undefined,
                    onSelect: selectItem,
                    onDiscard: () => undefined,
                    onToggleShortlist: toggleShortlist,
                    resolveImageSource,
                    failedImageSources,
                    onImageSourceStateChange: setImageSourceFailed,
                    onPreviewReference,
                    referencePreviewAvailable,
                  }),
                )}
              </div>
            </section>
          ) : null}

          {!view.productionItems.length && !view.fixtureItems.length ? (
            <div className="design-concept-dialog__empty">
              <strong>이 필터에 표시할 시안이 없습니다</strong>
              <span>다른 필터를 선택하거나 새 시안 요청을 준비하세요.</span>
            </div>
          ) : null}

          {activeItem ? (
            <DesignConceptDetail
              item={activeItem}
              direction={comparedDirections.find(
                direction => direction.id === activeItem.directionId,
              )}
              resolveImageSource={resolveImageSource}
              failedImageSources={failedImageSources}
              onImageSourceStateChange={setImageSourceFailed}
            />
          ) : null}
        </div>

        <footer className="design-concept-dialog__footer">
          <span>시안 선택은 소스 승인이 아닙니다.</span>
          <div>
            {onCancelImageGeneration &&
            (generationChannels?.image.state ?? generationState) === 'generating' ? (
              <button
                type="button"
                disabled={imageCancellationPending}
                onClick={() => void onCancelImageGeneration()}
              >
                {imageCancellationPending ? '취소 요청 중…' : '이미지 생성 취소'}
              </button>
            ) : null}
            {onRetryImageGeneration &&
            ['partial', 'failed', 'cancelled', 'unavailable'].includes(
              generationChannels?.image.state ?? generationState,
            ) ? (
              <button
                type="button"
                disabled={generationState === 'generating'}
                onClick={() => void onRetryImageGeneration()}
              >
                이미지 생성 재시도
              </button>
            ) : null}
            {activeItem && activeItem.provenance !== 'test-fixture' && onGenerateMoreFrom ? (
              <button
                type="button"
                disabled={generationState === 'generating'}
                onClick={() => void onGenerateMoreFrom(activeItem)}
              >
                이 방향으로 더 생성
              </button>
            ) : null}
            {onGenerateMoreDirections ? (
              <button
                type="button"
                disabled={generationState === 'generating'}
                onClick={() => void onGenerateMoreDirections()}
              >
                다른 방향 더 보기
              </button>
            ) : null}
            {previewActive ? (
              <button type="button" onClick={onKeepPreview}>
                이 미리보기 유지
              </button>
            ) : null}
            <button type="button" onClick={onClose}>
              비교 닫기
            </button>
          </div>
        </footer>
      </div>
    </dialog>,
    document.body,
  );
}

function trapDialogFocus(
  event: KeyboardEvent<HTMLDialogElement>,
  dialog: HTMLDialogElement | null,
) {
  if (!dialog) return;
  const focusable = [
    ...dialog.querySelectorAll<HTMLElement>(
      'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
    ),
  ].filter(
    element =>
      element.getClientRects().length > 0 && element.getAttribute('aria-hidden') !== 'true',
  );
  if (focusable.length === 0) {
    event.preventDefault();
    return;
  }
  const currentIndex = focusable.indexOf(document.activeElement as HTMLElement);
  if (event.shiftKey && currentIndex <= 0) {
    event.preventDefault();
    focusable[focusable.length - 1]?.focus();
    return;
  }
  if (!event.shiftKey && (currentIndex < 0 || currentIndex === focusable.length - 1)) {
    event.preventDefault();
    focusable[0]?.focus();
  }
}

function sameComparisonTarget(
  frozen: DesignConceptComparisonBaseline,
  incoming: DesignConceptComparisonBaseline,
): boolean {
  if (frozen.targetId && incoming.targetId) return frozen.targetId === incoming.targetId;
  if (frozen.targetSelector && incoming.targetSelector) {
    return frozen.targetSelector === incoming.targetSelector;
  }
  return frozen.targetLabel === incoming.targetLabel;
}

interface RenderGalleryCardInput {
  item: DesignConceptGalleryItem;
  index: number;
  activeItemId?: string;
  selectedItemId?: string;
  shortlisted: boolean;
  busy: boolean;
  optionRefs: Map<string, HTMLDivElement>;
  onActivate(itemId: string): void;
  onKeyDown(
    event: KeyboardEvent<HTMLDivElement>,
    item: DesignConceptGalleryItem,
    index: number,
  ): void;
  onPreview(item: DesignConceptGalleryExecutableItem | DesignConceptGalleryRecipeItem): void;
  onStartPlacement(
    item: DesignConceptGalleryExecutableItem | DesignConceptGalleryRecipeItem,
    point: { clientX: number; clientY: number },
    inputMethod: 'pointer' | 'keyboard',
    initiatingPointer?: PlacementPointerOrigin,
  ): void;
  onSelect(item: DesignConceptGalleryItem): void;
  onDiscard(item: DesignConceptGalleryExecutableItem | DesignConceptGalleryRecipeItem): void;
  onToggleShortlist(itemId: string): void;
  resolveImageSource?: (concept: DesignImageConcept) => string | undefined;
  failedImageSources: ReadonlySet<string>;
  onImageSourceStateChange(source: string, failed: boolean): void;
  onPreviewReference?: (concept: DesignImageConcept) => void | Promise<void>;
  referencePreviewAvailable: boolean;
}

function renderGalleryCard({
  item,
  index,
  activeItemId,
  selectedItemId,
  shortlisted,
  busy,
  optionRefs,
  onActivate,
  onKeyDown,
  onPreview,
  onStartPlacement,
  onSelect,
  onDiscard,
  onToggleShortlist,
  resolveImageSource,
  failedImageSources,
  onImageSourceStateChange,
  onPreviewReference,
  referencePreviewAvailable,
}: RenderGalleryCardInput) {
  const active = activeItemId === item.id;
  const selected = selectedItemId === item.id;
  const imageSource = item.kind === 'reference' ? resolveImageSource?.(item.concept) : undefined;
  const imageFailed = Boolean(imageSource && failedImageSources.has(imageSource));

  return (
    <article
      className="design-concept-card"
      data-kind={item.kind}
      data-provenance={item.provenance}
      data-selected={selected}
      data-shortlisted={shortlisted}
      key={item.id}
      role="presentation"
    >
      <div
        className="design-concept-card__option"
        role="option"
        aria-selected={active}
        tabIndex={active ? 0 : -1}
        ref={node => {
          if (node) optionRefs.set(item.id, node);
          else optionRefs.delete(item.id);
        }}
        onClick={() => onActivate(item.id)}
        onFocus={() => onActivate(item.id)}
        onKeyDown={event => onKeyDown(event, item, index)}
      >
        <header>
          <span>{provenanceLabel(item)}</span>
          {selected ? <strong>선택됨</strong> : shortlisted ? <strong>Shortlist</strong> : null}
        </header>
        <div className="design-concept-card__preview" aria-hidden="true">
          {imageSource && item.kind === 'reference' && !imageFailed ? (
            <img
              src={imageSource}
              alt=""
              loading="lazy"
              decoding="async"
              onLoad={() => onImageSourceStateChange(imageSource, false)}
              onError={() => onImageSourceStateChange(imageSource, true)}
            />
          ) : null}
          <span className="design-concept-card__type-badge">
            {item.kind === 'executable'
              ? 'LIVE STYLE'
              : item.kind === 'recipe'
                ? 'LIVE RECIPE'
                : imageFailed
                  ? 'IMAGE ERROR'
                  : imageSource
                    ? 'IMAGE CONCEPT'
                    : 'REFERENCE'}
          </span>
        </div>
        {imageFailed ? (
          <span className="design-concept-card__asset-error" role="status">
            이미지 자산을 불러오지 못했습니다. 다시 생성하거나 다시 시도하세요.
          </span>
        ) : null}
        <h4>{item.title}</h4>
        <p>{item.summary}</p>
        <div className="design-concept-card__metadata">
          {item.directionFamily ? <span>{familyLabel(item.directionFamily)}</span> : null}
          {item.kind !== 'reference' ? (
            <span>
              {item.kind === 'recipe' ? 'recipe 속성' : '스타일 변경'}{' '}
              {item.changedProperties.length}개
            </span>
          ) : (
            <span>
              {item.concept.width}×{item.concept.height} · {item.concept.aspectRatio}
            </span>
          )}
        </div>
      </div>

      <footer className="design-concept-card__actions">
        <button type="button" aria-pressed={shortlisted} onClick={() => onToggleShortlist(item.id)}>
          {shortlisted ? 'Shortlist 해제' : 'Shortlist'}
        </button>
        {item.kind !== 'reference' ? (
          <>
            <button
              type="button"
              disabled={busy || !item.actions.canPreview}
              onClick={() => onPreview(item)}
            >
              {busy
                ? '미리보기 중…'
                : item.actions.canPreview
                  ? '현재 선택에 미리보기'
                  : '검증 후 미리보기 가능'}
            </button>
            <button
              type="button"
              disabled={busy || !item.actions.canPlace}
              onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
                if (event.button !== 0) return;
                const initiatingPointer = placementPointerOriginFromEvent(event);
                if (!initiatingPointer) return;
                event.preventDefault();
                onStartPlacement(
                  item,
                  {
                    clientX: event.clientX,
                    clientY: event.clientY,
                  },
                  'pointer',
                  initiatingPointer,
                );
              }}
              onClick={event => {
                if (event.detail !== 0) return;
                const rect = event.currentTarget.getBoundingClientRect();
                onStartPlacement(
                  item,
                  {
                    clientX: rect.left + rect.width / 2,
                    clientY: rect.top + rect.height / 2,
                  },
                  'keyboard',
                );
              }}
            >
              {item.kind === 'recipe' && item.variant.previewDisposition === 'proposal-only'
                ? '배치 제안 남기기'
                : '드래그해 배치'}
            </button>
            <button type="button" disabled={busy} onClick={() => onSelect(item)}>
              시안 선택
            </button>
            <button type="button" disabled={busy} onClick={() => onDiscard(item)}>
              폐기
            </button>
          </>
        ) : item.actions.canSelectReference ? (
          <>
            {imageFailed && imageSource ? (
              <button type="button" onClick={() => onImageSourceStateChange(imageSource, false)}>
                이미지 다시 불러오기
              </button>
            ) : null}
            <button
              type="button"
              disabled={!referencePreviewAvailable || busy || imageFailed}
              onClick={() => {
                if (item.kind === 'reference') void onPreviewReference?.(item.concept);
              }}
            >
              {referencePreviewAvailable ? '현재 이미지에 미리보기' : '이미지 대상 선택 필요'}
            </button>
            <button type="button" disabled={imageFailed} onClick={() => onSelect(item)}>
              작업 참고로 선택
            </button>
          </>
        ) : (
          <span className="design-concept-card__fixture-label">테스트 픽스처 · 생성 결과 아님</span>
        )}
      </footer>
    </article>
  );
}

function DesignConceptDetail({
  item,
  direction,
  resolveImageSource,
  failedImageSources,
  onImageSourceStateChange,
}: {
  item: DesignConceptGalleryItem;
  direction?: DesignDirectionPlan;
  resolveImageSource?: (concept: DesignImageConcept) => string | undefined;
  failedImageSources: ReadonlySet<string>;
  onImageSourceStateChange(source: string, failed: boolean): void;
}) {
  const imageSource = item.kind === 'reference' ? resolveImageSource?.(item.concept) : undefined;
  const imageFailed = Boolean(imageSource && failedImageSources.has(imageSource));

  return (
    <section className="design-concept-detail" aria-label={`${item.title} 상세`}>
      <header>
        <div>
          <span>{provenanceLabel(item)}</span>
          <h3>{item.title}</h3>
        </div>
        <strong>{item.kind !== 'reference' ? '실행 가능' : '참고 전용'}</strong>
      </header>

      {direction ? (
        <div className="design-concept-detail__direction">
          <strong>이 방향을 제안한 이유</strong>
          <p>{direction.userGoalHypothesis ?? direction.hypothesis}</p>
          {direction.visualGrammarCandidates?.length ? (
            <div aria-label="검토할 시각 문법">
              {direction.visualGrammarCandidates.map(grammar => (
                <span key={grammar}>{grammar}</span>
              ))}
            </div>
          ) : null}
          {direction.whyThisDiffers ? <p>{direction.whyThisDiffers}</p> : null}
          {direction.candidateAllocation ? (
            <small>이 방향에 배정된 초기 시안 {direction.candidateAllocation}개</small>
          ) : null}
        </div>
      ) : null}

      {item.kind === 'reference' ? (
        <>
          <figure>
            {imageSource && !imageFailed ? (
              <img
                src={imageSource}
                alt={item.concept.altDescription}
                loading="lazy"
                decoding="async"
                onLoad={() => onImageSourceStateChange(imageSource, false)}
                onError={() => onImageSourceStateChange(imageSource, true)}
              />
            ) : (
              <div role="img" aria-label={item.concept.altDescription}>
                <span>
                  {imageFailed
                    ? '이미지 자산을 불러오지 못했습니다. 다시 생성하거나 다시 시도하세요.'
                    : '안전한 artifact resolver 연결 후 원본 이미지를 표시합니다.'}
                </span>
              </div>
            )}
            <figcaption>{item.concept.altDescription}</figcaption>
          </figure>
          {item.concept.critique?.quality ? (
            <div
              className="design-concept-detail__quality"
              aria-label={`이미지 품질 평가 ${item.concept.critique.quality.overallScore}점`}
            >
              <strong>이미지 품질 평가 {item.concept.critique.quality.overallScore}/100</strong>
              <span>
                요청 적합성 {item.concept.critique.quality.scores.requestFit} · 가독성{' '}
                {item.concept.critique.quality.scores.legibility} · 데이터 충실도{' '}
                {item.concept.critique.quality.scores.dataFidelity}
              </span>
              <ul>
                {item.concept.critique.quality.findings.map((finding, index) => (
                  <li key={`${index}-${finding}`}>{finding}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p>저장된 비전 품질 평가 증거가 없는 참고 이미지입니다.</p>
          )}
        </>
      ) : (
        <div className="design-concept-detail__operation-list">
          <strong>변경 속성</strong>
          {item.changedProperties.length ? (
            <ul>
              {item.changedProperties.map(property => (
                <li key={property}>
                  <code>{property}</code>
                </li>
              ))}
            </ul>
          ) : (
            <span>표시할 변경 속성이 없습니다.</span>
          )}
        </div>
      )}

      <p>{item.summary}</p>
    </section>
  );
}

function provenanceLabel(item: DesignConceptGalleryItem): string {
  if (item.provenance === 'test-fixture') return '테스트 픽스처 · 생성 결과 아님';
  if (item.kind === 'recipe') return '실행 가능한 component recipe';
  if (item.kind === 'executable') {
    return item.variant.source === 'provider'
      ? '실행 가능한 provider 시안'
      : '실행 가능한 legacy 시안';
  }
  return '참고 이미지 · 실행 불가';
}

function familyLabel(family: DesignDirectionPlan['family']): string {
  if (family === 'conservative') return '보수적';
  if (family === 'core') return '핵심';
  if (family === 'divergent') return '발산';
  return '실험적';
}

function imageCancellationOriginLabel(
  origin: DesignImageCancellationEvidenceTransport['origin'],
): string {
  if (origin === 'user') return '사용자 요청';
  if (origin === 'timeout') return '제한 시간 초과';
  if (origin === 'provider') return 'provider 종료';
  return '런타임 복구';
}

function imageProviderCompletionLabel(
  completion: DesignImageCancellationEvidenceTransport['providerCompletion'],
): string {
  if (completion === 'not-dispatched') return '호출 전 취소';
  if (completion === 'completed-before-cancel') return '취소 이벤트로 종료';
  if (completion === 'uncertain-after-abort') return '중단 후 완료 여부 불확실';
  return '런타임 유실 후 완료 여부 불확실';
}

function imageCancellationSettlementLabel(
  settlement: DesignImageCancellationEvidenceTransport['settlement'],
): string {
  if (settlement === 'not-authorized') return '비용 승인 없음';
  if (settlement === 'released') return '예약 비용 해제';
  return '관찰된 단위만 정산';
}
