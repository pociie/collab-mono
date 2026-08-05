import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getBrowserDisplayRuntime,
  startDisplayFrameHostBridge,
} from '@collab/app-display-system/composition';
import {
  CONTROL_PREVIEW_EVENT,
  isDesignPreviewDocumentSizeEvent,
  isDesignPreviewHoverEvent,
  isDesignPreviewSelectionEvent,
  type ControlPreviewRequest,
  type PlacementIntent,
  type PreviewComponentRecipeCatalogEntry,
  type PreviewComponentRecipeExecutionReceipt,
  type PreviewDocumentSize,
  type PreviewDropMode,
  type PreviewDropTarget,
  type PreviewDropZone,
  type PreviewExecutableComponentRecipeCandidate,
  type PreviewHitTestCandidate,
  type PreviewInteractionMode,
  type PreviewMeasurement,
  type PreviewOperation,
  type PreviewSelectionTarget,
  type PreviewRuntimeBaselineReceipt,
} from './previewMessages';
import type { SourcePatchCandidate } from '../source/sourceCandidateModel';
import type { EditableElementKind } from '../anatomy/anatomyTypes';
import { sourceCandidatesFromPreviewRequest } from '../source/sourceCandidateModel';
import { EditOverlayLayer } from './EditOverlayLayer';
import {
  buildElementHideOperation,
  buildElementDeleteProposalOperation,
  buildElementImageReplaceOperation,
  buildElementMoveOperation,
  buildElementResizeOperations,
  type EditElementMove,
  type EditElementOperationTarget,
  type EditElementReplacement,
  type EditElementSize,
} from './editElementOperations';
import {
  createApplyRequest,
  createComponentRecipeApplyRequest,
  createComponentRecipeResetRequest,
  createHandshakeRequest,
  createHitTestRequest,
  createInteractionModeRequest,
  createMeasureRequest,
  createPreviewUrl,
  createResetRequest,
  createRuntimeBaselineCaptureRequest,
  createRuntimeBaselineReleaseRequest,
  createRuntimeBaselineRestoreRequest,
  sendPreviewRequest,
} from './previewRuntimeClient';
import { applyAtomicPreviewGroup, type VariantPreviewSessionResult } from './variantPreviewSession';
import { normalizeParentPointToPreviewViewport } from '../placement/previewCoordinateModel';
import {
  readStablePlacementSnapshot,
  waitForBrowserLayout,
} from '../placement/placementSnapshotStability';

type PreviewViewportPreset = {
  id: string;
  label: string;
  width: number;
  height: number;
};

const PREVIEW_VIEWPORT_PRESETS: PreviewViewportPreset[] = [
  { id: 'desktop', label: '데스크톱', width: 1440, height: 1024 },
  { id: 'laptop', label: '랩톱', width: 1280, height: 900 },
  { id: 'tablet', label: '태블릿', width: 900, height: 1024 },
  { id: 'mobile', label: '모바일', width: 390, height: 844 },
];

const PREVIEW_ZOOM_OPTIONS = [
  { label: '맞춤', value: 'fit' },
  { label: '100%', value: '1' },
  { label: '75%', value: '0.75' },
  { label: '50%', value: '0.5' },
] as const;

type PreviewZoomValue = (typeof PREVIEW_ZOOM_OPTIONS)[number]['value'];

export type EditOperationHistoryItem = {
  id: string;
  label: string;
  detail: string;
  strategy?: string;
};

export interface VariantPreviewSessionController {
  apply(request: ControlPreviewRequest): Promise<VariantPreviewSessionResult>;
  reset(): Promise<VariantPreviewSessionResult>;
  applyComponentRecipe(input: {
    candidate: PreviewExecutableComponentRecipeCandidate;
    zoneId: string;
    mode: PreviewDropMode;
    placementIntent: PlacementIntent;
  }): Promise<ComponentRecipePreviewSessionResult>;
  resetComponentRecipe(): Promise<ComponentRecipePreviewSessionResult>;
  captureBaseline(): Promise<RuntimeBaselineSessionResult>;
  restoreBaseline(receipt: PreviewRuntimeBaselineReceipt): Promise<RuntimeBaselineSessionResult>;
  releaseBaseline(receipt: PreviewRuntimeBaselineReceipt): Promise<RuntimeBaselineSessionResult>;
  placementSnapshot(): VariantPlacementSnapshot | null;
  refreshPlacementSnapshot(): Promise<VariantPlacementSnapshot | null>;
  hitTestPlacement(input: {
    clientX: number;
    clientY: number;
    candidate: PreviewHitTestCandidate;
    mode: PreviewDropMode;
    frozenLayoutContextRevision: number;
  }): Promise<VariantPlacementHitTest>;
}

export interface RuntimeBaselineSessionResult {
  ok: boolean;
  receipt?: PreviewRuntimeBaselineReceipt;
  error?: string;
}

export interface VariantPlacementSnapshot {
  dropZones: PreviewDropZone[];
  layoutContextRevision: number;
  componentRecipes: PreviewComponentRecipeCatalogEntry[];
  rendererStateRevision?: number;
  supportedKinds: string[];
}

export interface ComponentRecipePreviewSessionResult {
  ok: boolean;
  receipt?: PreviewComponentRecipeExecutionReceipt;
  error?: string;
}

export interface VariantPlacementHitTest {
  insidePreview: boolean;
  layoutContextRevision: number;
  normalizedPoint: { x: number; y: number };
  target?: PreviewDropTarget;
  indicatorRect?: { top: number; left: number; width: number; height: number };
  reason?: string;
}

export function PreviewFrame({
  interactionMode: controlledInteractionMode,
  layoutResizeEnabled = false,
  onEditHistoryChange,
  onEditOperationRevertHandlerChange,
  onSourceCandidates,
  onInteractionModeChange,
  onVariantPreviewSessionControllerChange,
  onTargetSelected,
  onViewportChange,
  selectedNodeId,
  selectedTargetEditable,
  selectedTargetKind,
  selectedSelector,
  selectedTargetLabel,
  url,
  viewportId: controlledViewportId,
}: {
  interactionMode?: PreviewInteractionMode;
  layoutResizeEnabled?: boolean;
  onEditHistoryChange?(history: EditOperationHistoryItem[]): void;
  onEditOperationRevertHandlerChange?(handler: ((operationId: string) => void) | null): void;
  onInteractionModeChange?(mode: PreviewInteractionMode): void;
  onVariantPreviewSessionControllerChange?(
    controller: VariantPreviewSessionController | null,
  ): void;
  onSourceCandidates?(candidates: SourcePatchCandidate[]): void;
  onTargetSelected?(target: PreviewSelectionTarget): void;
  onViewportChange?(viewportId: string): void;
  selectedTargetKind?: EditableElementKind;
  selectedNodeId: string;
  selectedTargetEditable?: boolean;
  selectedSelector?: string;
  selectedTargetLabel?: string;
  url: string;
  viewportId?: string;
}) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const activeControlOperationIdsRef = useRef<string[]>([]);
  const activeRecipeReceiptRef = useRef<PreviewComponentRecipeExecutionReceipt | null>(null);
  const rendererStateRevisionRef = useRef<number | undefined>(undefined);
  const placementSnapshotRef = useRef<VariantPlacementSnapshot | null>(null);
  const activeLayoutOperationIdRef = useRef<string | null>(null);
  const activeEditOperationIdsRef = useRef<string[]>([]);
  const activeEditOperationsRef = useRef<Map<string, PreviewOperation>>(new Map());
  const activeEditMoveRef = useRef<EditElementMove>({ x: 0, y: 0 });
  const dragStateRef = useRef<{ startX: number; startWidth: number; width: number } | null>(null);
  const [bridgeStatus, setBridgeStatus] = useState('미리보기 호스트가 연결되지 않았습니다.');
  const [measurement, setMeasurement] = useState<PreviewMeasurement | null>(null);
  const [hoverTarget, setHoverTarget] = useState<PreviewSelectionTarget | null>(null);
  const [hoverMeasurement, setHoverMeasurement] = useState<PreviewMeasurement | null>(null);
  const [interactionModeState, setInteractionModeState] = useState<PreviewInteractionMode>(
    controlledInteractionMode ?? 'select',
  );
  const [dragOverlayWidth, setDragOverlayWidth] = useState<number | null>(null);
  const [viewportIdState, setViewportIdState] = useState(
    controlledViewportId ?? PREVIEW_VIEWPORT_PRESETS[0].id,
  );
  const [zoomValue, setZoomValue] = useState<PreviewZoomValue>('fit');
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [documentSize, setDocumentSize] = useState<PreviewDocumentSize | null>(null);
  const previewUrl = createPreviewUrl(url);
  const previewOrigin = new URL(previewUrl).origin;
  const interactionMode = controlledInteractionMode ?? interactionModeState;
  const viewportId = controlledViewportId ?? viewportIdState;
  const selectedViewport =
    PREVIEW_VIEWPORT_PRESETS.find(preset => preset.id === viewportId) ??
    PREVIEW_VIEWPORT_PRESETS[0];
  const effectiveViewportWidth =
    interactionMode !== 'use-product' && documentSize?.width
      ? Math.max(selectedViewport.width, documentSize.width)
      : selectedViewport.width;
  const effectiveViewportHeight =
    interactionMode !== 'use-product' && documentSize?.height
      ? Math.max(selectedViewport.height, documentSize.height)
      : selectedViewport.height;
  const fitScale =
    stageSize.width > 0 ? Math.min(1, (stageSize.width - 24) / effectiveViewportWidth) : 1;
  const previewScale = clamp(zoomValue === 'fit' ? fitScale : Number(zoomValue), 0.25, 1);
  const scaledViewportWidth = Math.round(effectiveViewportWidth * previewScale);
  const scaledViewportHeight = Math.round(effectiveViewportHeight * previewScale);
  const selectedCanMeasure = Boolean(selectedNodeId || selectedSelector);
  const replacementAvailability = editReplacementAvailability({ kind: selectedTargetKind });

  const publishEditHistory = useCallback(
    (operations: PreviewOperation[]) => {
      onEditHistoryChange?.(editHistoryFromOperations(operations));
    },
    [onEditHistoryChange],
  );

  useEffect(() => {
    const runtime = getBrowserDisplayRuntime();
    return startDisplayFrameHostBridge({
      id: `preview-frame:${previewOrigin}`,
      frame: iframeRef.current,
      origin: previewOrigin,
      runtime,
    });
  }, [previewOrigin, previewUrl]);

  const requestHandshake = useCallback(async (): Promise<VariantPlacementSnapshot | null> => {
    const iframe = iframeRef.current;
    if (!iframe) return null;
    placementSnapshotRef.current = null;
    setBridgeStatus('미리보기 호스트에 연결하는 중입니다...');
    try {
      const response = await sendPreviewRequest(iframe, createHandshakeRequest());
      const editableCount = response.payload?.editableNodeIds?.length ?? 0;
      setDocumentSize(response.payload?.documentSize ?? null);
      const nextPlacementSnapshot =
        response.ok &&
        response.payload?.supportedKinds?.includes('hit-test') &&
        response.payload.dropZones?.length &&
        response.payload.layoutContextRevision !== undefined
          ? {
              dropZones: response.payload.dropZones.map(zone => ({
                ...zone,
                accepts: [...zone.accepts],
                modes: [...zone.modes],
              })),
              layoutContextRevision: response.payload.layoutContextRevision,
              componentRecipes: [...(response.payload.componentRecipes ?? [])],
              rendererStateRevision: response.payload.rendererStateRevision,
              supportedKinds: [...(response.payload.supportedKinds ?? [])],
            }
          : null;
      rendererStateRevisionRef.current = response.payload?.rendererStateRevision;
      placementSnapshotRef.current = nextPlacementSnapshot;
      setBridgeStatus(
        response.ok
          ? `미리보기 호스트 연결됨 · 편집 가능 노드 ${editableCount}개`
          : (response.error ?? '미리보기 호스트가 연결 요청을 거부했습니다.'),
      );
      return nextPlacementSnapshot;
    } catch (error) {
      setBridgeStatus(error instanceof Error ? error.message : String(error));
      return null;
    }
  }, []);

  const requestStablePlacementSnapshot = useCallback(
    () =>
      readStablePlacementSnapshot({
        read: requestHandshake,
        waitForLayout: waitForBrowserLayout,
      }),
    [requestHandshake],
  );

  const syncInteractionMode = useCallback(
    async (nextMode: PreviewInteractionMode, announce = true) => {
      const iframe = iframeRef.current;
      if (!iframe) return;
      try {
        const hostMode = nextMode === 'edit-elements' ? 'select' : nextMode;
        const response = await sendPreviewRequest(iframe, createInteractionModeRequest(hostMode));
        if (!announce) return;
        setBridgeStatus(
          response.ok
            ? interactionModeStatus(nextMode)
            : (response.error ?? '미리보기 호스트가 상호작용 모드를 거부했습니다.'),
        );
      } catch (error) {
        if (announce) setBridgeStatus(error instanceof Error ? error.message : String(error));
      }
    },
    [],
  );

  const changeInteractionMode = useCallback(
    async (nextMode: PreviewInteractionMode) => {
      setInteractionModeState(nextMode);
      onInteractionModeChange?.(nextMode);
      if (nextMode !== 'select') {
        setHoverTarget(null);
        setHoverMeasurement(null);
      }
      await syncInteractionMode(nextMode);
    },
    [onInteractionModeChange, syncInteractionMode],
  );

  useEffect(() => {
    if (!controlledInteractionMode) return;
    if (controlledInteractionMode !== 'select') {
      setHoverTarget(null);
      setHoverMeasurement(null);
    }
    void syncInteractionMode(controlledInteractionMode, false);
  }, [controlledInteractionMode, syncInteractionMode]);

  const measureSelectedNode = useCallback(async () => {
    const iframe = iframeRef.current;
    if (!iframe || (!selectedNodeId && !selectedSelector)) return;
    setBridgeStatus(`${selectedTargetLabel ?? '선택 대상'}을 측정하는 중입니다...`);
    try {
      const response = await sendPreviewRequest(
        iframe,
        createMeasureRequest(selectedNodeId || undefined, selectedSelector),
      );
      setMeasurement(response.payload?.measurement ?? null);
      setBridgeStatus(
        response.ok
          ? `${selectedTargetLabel ?? '선택 대상'} 측정 완료`
          : (response.error ?? '미리보기 호스트 측정에 실패했습니다.'),
      );
    } catch (error) {
      setBridgeStatus(error instanceof Error ? error.message : String(error));
    }
  }, [selectedNodeId, selectedSelector, selectedTargetLabel]);

  const resetActiveRecipePreview =
    useCallback(async (): Promise<ComponentRecipePreviewSessionResult> => {
      const iframe = iframeRef.current;
      const receipt = activeRecipeReceiptRef.current;
      const expectedRendererStateRevision = rendererStateRevisionRef.current;
      if (!iframe || !receipt) return { ok: true };
      if (expectedRendererStateRevision === undefined) {
        return { ok: false, receipt, error: 'recipe renderer revision을 확인할 수 없습니다.' };
      }
      try {
        const response = await sendPreviewRequest(
          iframe,
          createComponentRecipeResetRequest({
            receipt,
            expectedRendererStateRevision,
          }),
        );
        const result = response.payload?.componentRecipeResetResult;
        if (!response.ok || !result?.reset) {
          return {
            ok: false,
            receipt,
            error:
              response.error ??
              (result && !result.reset
                ? `recipe 미리보기 초기화 차단: ${result.reason}`
                : 'recipe 미리보기를 초기화하지 못했습니다.'),
          };
        }
        activeRecipeReceiptRef.current = null;
        rendererStateRevisionRef.current = result.rendererStateRevision;
        setBridgeStatus('component recipe 미리보기를 초기화했습니다.');
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          receipt,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    }, []);

  const applyControlPreview = useCallback(
    async (request: ControlPreviewRequest): Promise<VariantPreviewSessionResult> => {
      const iframe = iframeRef.current;
      if (!iframe) {
        return {
          ok: false,
          operationIds: [],
          error: '미리보기 iframe이 준비되지 않았습니다.',
        };
      }
      try {
        const recipeReset = await resetActiveRecipePreview();
        if (!recipeReset.ok) {
          return {
            ok: false,
            operationIds: [],
            error: recipeReset.error ?? '기존 recipe 미리보기를 초기화하지 못했습니다.',
          };
        }
        if (activeControlOperationIdsRef.current.length > 0) {
          const reset = await sendPreviewRequest(
            iframe,
            createResetRequest(activeControlOperationIdsRef.current),
          );
          if (!reset.ok) {
            return {
              ok: false,
              operationIds: [],
              error: reset.error ?? '이전 컨트롤 미리보기를 초기화하지 못했습니다.',
            };
          }
          activeControlOperationIdsRef.current = [];
        }
        const result = await applyAtomicPreviewGroup({
          operations: request.operations,
          apply: operation => sendPreviewRequest(iframe, createApplyRequest(operation)),
          reset: operationIds => sendPreviewRequest(iframe, createResetRequest(operationIds)),
        });
        if (!result.ok) {
          setBridgeStatus(result.error ?? '컨트롤 미리보기에 실패했습니다.');
          return result;
        }
        activeControlOperationIdsRef.current = result.operationIds;
        onSourceCandidates?.(sourceCandidatesFromPreviewRequest(request));
        setBridgeStatus(`컨트롤 미리보기 적용됨 · ${request.label}`);
        return result;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        setBridgeStatus(message);
        return { ok: false, operationIds: [], error: message };
      }
    },
    [onSourceCandidates, resetActiveRecipePreview],
  );

  const resetControlPreview = useCallback(async (): Promise<VariantPreviewSessionResult> => {
    const iframe = iframeRef.current;
    const operationIds = activeControlOperationIdsRef.current;
    if (!iframe || operationIds.length === 0) {
      return { ok: true, operationIds: [] };
    }
    try {
      const response = await sendPreviewRequest(iframe, createResetRequest(operationIds));
      if (!response.ok) {
        return {
          ok: false,
          operationIds,
          error: response.error ?? '컨트롤 미리보기를 초기화하지 못했습니다.',
        };
      }
      activeControlOperationIdsRef.current = [];
      onSourceCandidates?.([]);
      setBridgeStatus('컨트롤 미리보기를 초기화했습니다.');
      return { ok: true, operationIds: [] };
    } catch (error) {
      return {
        ok: false,
        operationIds,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }, [onSourceCandidates]);

  const applyComponentRecipePreview = useCallback(
    async (input: {
      candidate: PreviewExecutableComponentRecipeCandidate;
      zoneId: string;
      mode: PreviewDropMode;
      placementIntent: PlacementIntent;
    }): Promise<ComponentRecipePreviewSessionResult> => {
      const iframe = iframeRef.current;
      if (!iframe) return { ok: false, error: '미리보기 iframe이 준비되지 않았습니다.' };

      const styleReset = await resetControlPreview();
      if (!styleReset.ok) {
        return {
          ok: false,
          error: styleReset.error ?? '기존 style 미리보기를 초기화하지 못했습니다.',
        };
      }
      const recipeReset = await resetActiveRecipePreview();
      if (!recipeReset.ok) return recipeReset;

      const expectedRendererStateRevision = rendererStateRevisionRef.current;
      if (expectedRendererStateRevision === undefined) {
        return { ok: false, error: 'recipe renderer가 실행 가능한 상태를 광고하지 않았습니다.' };
      }
      try {
        const response = await sendPreviewRequest(
          iframe,
          createComponentRecipeApplyRequest({
            operationId: `recipe-preview-${input.candidate.candidateId}-${Date.now().toString(36)}`,
            ...input,
            expectedRendererStateRevision,
          }),
        );
        const result = response.payload?.componentRecipeApplyResult;
        if (!response.ok || !result?.applied) {
          return {
            ok: false,
            error:
              response.error ??
              (result && !result.applied
                ? `recipe 미리보기 적용 차단: ${result.reason}`
                : 'recipe 미리보기를 적용하지 못했습니다.'),
          };
        }
        activeRecipeReceiptRef.current = result.receipt;
        rendererStateRevisionRef.current = result.receipt.rendererStateRevision;
        setBridgeStatus(`component recipe 미리보기 적용됨 · ${input.candidate.recipeId}`);
        return { ok: true, receipt: result.receipt };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) };
      }
    },
    [resetActiveRecipePreview, resetControlPreview],
  );

  const resetVariantPreview = useCallback(async (): Promise<VariantPreviewSessionResult> => {
    const styleResult = await resetControlPreview();
    if (!styleResult.ok) return styleResult;
    const recipeResult = await resetActiveRecipePreview();
    return recipeResult.ok
      ? { ok: true, operationIds: [] }
      : {
          ok: false,
          operationIds: [],
          error: recipeResult.error ?? 'recipe 미리보기를 초기화하지 못했습니다.',
        };
  }, [resetActiveRecipePreview, resetControlPreview]);

  const captureRuntimeBaseline = useCallback(async (): Promise<RuntimeBaselineSessionResult> => {
    const iframe = iframeRef.current;
    if (!iframe) return { ok: false, error: '미리보기 iframe이 준비되지 않았습니다.' };
    try {
      const response = await sendPreviewRequest(iframe, createRuntimeBaselineCaptureRequest());
      const receipt = response.payload?.runtimeBaselineReceipt;
      if (!response.ok || !receipt) {
        return {
          ok: false,
          error: response.error ?? '미리보기 runtime 기준선을 캡처하지 못했습니다.',
        };
      }
      setBridgeStatus(`runtime 기준선 캡처됨 · ${receipt.stateHash.slice(0, 20)}…`);
      return { ok: true, receipt };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  }, []);

  const restoreRuntimeBaseline = useCallback(
    async (receipt: PreviewRuntimeBaselineReceipt): Promise<RuntimeBaselineSessionResult> => {
      const iframe = iframeRef.current;
      if (!iframe) return { ok: false, receipt, error: '미리보기 iframe이 준비되지 않았습니다.' };
      try {
        const response = await sendPreviewRequest(
          iframe,
          createRuntimeBaselineRestoreRequest(receipt),
        );
        const result = response.payload?.runtimeBaselineRestoreResult;
        if (!response.ok || !result?.restored) {
          return {
            ok: false,
            receipt,
            error:
              response.error ??
              (result && !result.restored
                ? `runtime 기준선 복원 차단: ${result.reason}`
                : '미리보기 runtime 기준선을 복원하지 못했습니다.'),
          };
        }
        activeControlOperationIdsRef.current = [...result.operationIds];
        activeRecipeReceiptRef.current = result.activeRecipeReceipt ?? null;
        rendererStateRevisionRef.current = result.rendererStateRevision;
        setBridgeStatus(`runtime 기준선 복원됨 · ${receipt.stateHash.slice(0, 20)}…`);
        return { ok: true, receipt };
      } catch (error) {
        return {
          ok: false,
          receipt,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    },
    [],
  );

  const releaseRuntimeBaseline = useCallback(
    async (receipt: PreviewRuntimeBaselineReceipt): Promise<RuntimeBaselineSessionResult> => {
      const iframe = iframeRef.current;
      if (!iframe) return { ok: false, receipt, error: '미리보기 iframe이 준비되지 않았습니다.' };
      try {
        const response = await sendPreviewRequest(
          iframe,
          createRuntimeBaselineReleaseRequest(receipt),
        );
        if (!response.ok || response.payload?.runtimeBaselineReleased !== true) {
          return {
            ok: false,
            receipt,
            error: response.error ?? '미리보기 runtime 기준선 receipt를 해제하지 못했습니다.',
          };
        }
        return { ok: true, receipt };
      } catch (error) {
        return {
          ok: false,
          receipt,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    },
    [],
  );

  const placementSnapshot = useCallback((): VariantPlacementSnapshot | null => {
    const snapshot = placementSnapshotRef.current;
    if (!snapshot) return null;
    return {
      layoutContextRevision: snapshot.layoutContextRevision,
      dropZones: snapshot.dropZones.map(zone => ({
        ...zone,
        accepts: [...zone.accepts],
        modes: [...zone.modes],
      })),
      componentRecipes: snapshot.componentRecipes.map(recipe => ({
        ...recipe,
        allowedTargetKinds: [...recipe.allowedTargetKinds],
        allowedModes: [...recipe.allowedModes],
        dataBindingRefs: [...recipe.dataBindingRefs],
      })),
      rendererStateRevision: snapshot.rendererStateRevision,
      supportedKinds: [...snapshot.supportedKinds],
    };
  }, []);

  const hitTestPlacement = useCallback(
    async (input: {
      clientX: number;
      clientY: number;
      candidate: PreviewHitTestCandidate;
      mode: PreviewDropMode;
      frozenLayoutContextRevision: number;
    }): Promise<VariantPlacementHitTest> => {
      const iframe = iframeRef.current;
      const snapshot = placementSnapshotRef.current;
      if (!iframe || !snapshot) {
        return {
          insidePreview: false,
          layoutContextRevision: input.frozenLayoutContextRevision,
          normalizedPoint: { x: 0, y: 0 },
          reason: 'placement-hit-test-unavailable',
        };
      }

      const frameRect = iframe.getBoundingClientRect();
      const coordinate = normalizeParentPointToPreviewViewport(
        { clientX: input.clientX, clientY: input.clientY },
        {
          frameLeft: frameRect.left,
          frameTop: frameRect.top,
          frameWidth: frameRect.width,
          frameHeight: frameRect.height,
          viewportWidth: effectiveViewportWidth,
          viewportHeight: effectiveViewportHeight,
          scrollX: 0,
          scrollY: 0,
          layoutContextRevision: snapshot.layoutContextRevision,
        },
      );
      if (!coordinate.ok || !coordinate.coordinate.insideViewport) {
        return {
          insidePreview: false,
          layoutContextRevision: snapshot.layoutContextRevision,
          normalizedPoint: coordinate.ok ? coordinate.coordinate.normalizedPoint : { x: 0, y: 0 },
          reason: coordinate.ok ? 'pointer-outside-preview' : coordinate.reason,
        };
      }

      const response = await sendPreviewRequest(
        iframe,
        createHitTestRequest({
          point: {
            ...coordinate.coordinate.viewportPoint,
            coordinateSpace: 'preview-viewport',
          },
          candidate: input.candidate,
          mode: input.mode,
          layoutContextRevision: input.frozenLayoutContextRevision,
        }),
      );
      const currentRevision =
        response.payload?.layoutContextRevision ??
        response.payload?.hitTest?.layoutContextRevision ??
        snapshot.layoutContextRevision;
      placementSnapshotRef.current = {
        ...snapshot,
        layoutContextRevision: currentRevision,
      };
      if (!response.ok || !response.payload?.hitTest) {
        return {
          insidePreview: true,
          layoutContextRevision: currentRevision,
          normalizedPoint: coordinate.coordinate.normalizedPoint,
          reason: response.error ?? 'placement-hit-test-failed',
        };
      }

      const target = response.payload.hitTest.target;
      let indicatorRect: VariantPlacementHitTest['indicatorRect'];
      if (target?.compatible) {
        const measurementResponse = await sendPreviewRequest(
          iframe,
          createMeasureRequest(undefined, target.selector),
        );
        const rect = measurementResponse.payload?.measurement?.rect;
        if (measurementResponse.ok && rect) {
          const scaleX = frameRect.width / effectiveViewportWidth;
          const scaleY = frameRect.height / effectiveViewportHeight;
          indicatorRect = {
            top: frameRect.top + rect.top * scaleY,
            left: frameRect.left + rect.left * scaleX,
            width: rect.width * scaleX,
            height: rect.height * scaleY,
          };
        }
      }

      return {
        insidePreview: true,
        layoutContextRevision: currentRevision,
        normalizedPoint: coordinate.coordinate.normalizedPoint,
        target,
        indicatorRect,
        reason: response.payload.hitTest.reason,
      };
    },
    [effectiveViewportHeight, effectiveViewportWidth],
  );

  useEffect(() => {
    onVariantPreviewSessionControllerChange?.({
      apply: applyControlPreview,
      reset: resetVariantPreview,
      applyComponentRecipe: applyComponentRecipePreview,
      resetComponentRecipe: resetActiveRecipePreview,
      captureBaseline: captureRuntimeBaseline,
      restoreBaseline: restoreRuntimeBaseline,
      releaseBaseline: releaseRuntimeBaseline,
      placementSnapshot,
      refreshPlacementSnapshot: requestStablePlacementSnapshot,
      hitTestPlacement,
    });
    return () => {
      onVariantPreviewSessionControllerChange?.(null);
    };
  }, [
    applyComponentRecipePreview,
    applyControlPreview,
    captureRuntimeBaseline,
    hitTestPlacement,
    onVariantPreviewSessionControllerChange,
    placementSnapshot,
    requestHandshake,
    requestStablePlacementSnapshot,
    resetActiveRecipePreview,
    releaseRuntimeBaseline,
    restoreRuntimeBaseline,
    resetVariantPreview,
  ]);

  const applyLayoutResizePreview = useCallback(
    async (width: number) => {
      const iframe = iframeRef.current;
      if (!iframe || !selectedNodeId || !selectedSelector) return;
      const operationId = `layout-drag-resize-${safeOperationSuffix(selectedTargetLabel ?? selectedNodeId)}`;
      try {
        if (activeLayoutOperationIdRef.current) {
          await sendPreviewRequest(
            iframe,
            createResetRequest([activeLayoutOperationIdRef.current]),
          );
        }
        const response = await sendPreviewRequest(
          iframe,
          createApplyRequest({
            id: operationId,
            kind: 'inline-style',
            nodeId: selectedNodeId,
            selector: selectedSelector,
            property: 'width',
            value: `${Math.round(width)}px`,
          }),
        );
        onSourceCandidates?.(
          sourceCandidatesFromPreviewRequest({
            nodeId: selectedNodeId,
            controlId: `layout-drag-resize-${selectedNodeId}`,
            label: `${selectedTargetLabel ?? selectedNodeId} drag resize`,
            operations: [
              {
                id: operationId,
                kind: 'inline-style',
                nodeId: selectedNodeId,
                selector: selectedSelector,
                property: 'width',
                value: `${Math.round(width)}px`,
              },
            ],
          }),
        );
        activeLayoutOperationIdRef.current = operationId;
        setMeasurement(response.payload?.measurement ?? measurement);
        setBridgeStatus(
          response.ok
            ? `레이아웃 크기 미리보기 적용됨 · ${Math.round(width)}px`
            : (response.error ?? '레이아웃 크기 미리보기에 실패했습니다.'),
        );
      } catch (error) {
        setBridgeStatus(error instanceof Error ? error.message : String(error));
      }
    },
    [measurement, onSourceCandidates, selectedNodeId, selectedSelector, selectedTargetLabel],
  );

  const activeEditTarget = useCallback((): EditElementOperationTarget | null => {
    const selector = selectedSelector ?? measurement?.selector;
    const nodeId = selectedNodeId || measurement?.nodeId || selector;
    if (!nodeId || !selector) return null;
    return {
      nodeId,
      selector,
      label: selectedTargetLabel ?? nodeId,
      layoutContext: measurement?.layoutContext,
    };
  }, [
    measurement?.layoutContext,
    measurement?.nodeId,
    measurement?.selector,
    selectedNodeId,
    selectedSelector,
    selectedTargetLabel,
  ]);

  const applyEditPreview = useCallback(
    async (request: ControlPreviewRequest) => {
      const iframe = iframeRef.current;
      if (!iframe || request.operations.length === 0) return;
      try {
        const responses = await applyPreviewOperations(iframe, request.operations);
        activeEditOperationIdsRef.current = uniqueOperationIds([
          ...activeEditOperationIdsRef.current,
          ...request.operations.map(operation => operation.id),
        ]);
        for (const operation of request.operations) {
          activeEditOperationsRef.current.set(operation.id, operation);
        }
        publishEditHistory(Array.from(activeEditOperationsRef.current.values()));
        onSourceCandidates?.(
          sourceCandidatesFromPreviewRequest({
            ...request,
            operations: Array.from(activeEditOperationsRef.current.values()),
          }),
        );
        const failed = responses.find(response => !response.ok);
        const measurementResponse = [...responses]
          .reverse()
          .find(response => response.payload?.measurement);
        setMeasurement(measurementResponse?.payload?.measurement ?? measurement);
        setBridgeStatus(
          failed
            ? (failed.error ?? '요소 편집 미리보기에 실패했습니다.')
            : `요소 편집 미리보기 적용됨 · ${request.label}`,
        );
      } catch (error) {
        setBridgeStatus(error instanceof Error ? error.message : String(error));
      }
    },
    [measurement, onSourceCandidates, publishEditHistory],
  );

  const applyElementMovePreview = useCallback(
    (move: EditElementMove) => {
      const target = activeEditTarget();
      if (!target) return;
      const nextMove = {
        x: activeEditMoveRef.current.x + move.x,
        y: activeEditMoveRef.current.y + move.y,
      };
      activeEditMoveRef.current = nextMove;
      const operation = buildElementMoveOperation(target, nextMove);
      void applyEditPreview({
        nodeId: target.nodeId,
        controlId: `edit-move-${target.nodeId}`,
        label: `${target.label} 위치 이동`,
        operations: [operation],
      });
    },
    [activeEditTarget, applyEditPreview],
  );

  const applyElementResizePreview = useCallback(
    (size: Required<EditElementSize>) => {
      const target = activeEditTarget();
      if (!target) return;
      const operations = buildElementResizeOperations(target, size);
      void applyEditPreview({
        nodeId: target.nodeId,
        controlId: `edit-resize-${target.nodeId}`,
        label: `${target.label} 크기 조절`,
        operations,
      });
    },
    [activeEditTarget, applyEditPreview],
  );

  const applyElementHidePreview = useCallback(() => {
    const target = activeEditTarget();
    if (!target) return;
    const operation = buildElementHideOperation(target);
    void applyEditPreview({
      nodeId: target.nodeId,
      controlId: `edit-hide-${target.nodeId}`,
      label: `${target.label} 숨김`,
      operations: [operation],
    });
  }, [activeEditTarget, applyEditPreview]);

  const applyElementDeleteProposal = useCallback(() => {
    const target = activeEditTarget();
    if (!target) return;
    const operation = buildElementDeleteProposalOperation(target);
    void applyEditPreview({
      nodeId: target.nodeId,
      controlId: `edit-delete-proposal-${target.nodeId}`,
      label: `${target.label} 삭제 제안`,
      operations: [operation],
    });
  }, [activeEditTarget, applyEditPreview]);

  const applyElementImageReplacePreview = useCallback(
    (replacement: EditElementReplacement) => {
      const target = activeEditTarget();
      if (!target) return;
      const operation = buildElementImageReplaceOperation(target, replacement);
      void applyEditPreview({
        nodeId: target.nodeId,
        controlId: `edit-image-replace-${target.nodeId}`,
        label: `${target.label} 이미지 대체`,
        operations: [operation],
      });
    },
    [activeEditTarget, applyEditPreview],
  );

  const resetSingleElementEditPreview = useCallback(
    async (operationId: string) => {
      const iframe = iframeRef.current;
      if (!iframe || !activeEditOperationsRef.current.has(operationId)) return;

      try {
        await sendPreviewRequest(iframe, createResetRequest([operationId]));
        activeEditOperationsRef.current.delete(operationId);
        activeEditOperationIdsRef.current = activeEditOperationIdsRef.current.filter(
          id => id !== operationId,
        );
        if (operationId.startsWith('edit-move-')) {
          activeEditMoveRef.current = { x: 0, y: 0 };
        }

        const remainingOperations = Array.from(activeEditOperationsRef.current.values());
        publishEditHistory(remainingOperations);
        onSourceCandidates?.(
          remainingOperations.length > 0
            ? sourceCandidatesFromPreviewRequest({
                nodeId:
                  selectedNodeId || measurement?.nodeId || selectedSelector || 'selected-target',
                controlId: 'edit-history',
                label: '요소 편집 이력',
                operations: remainingOperations,
              })
            : [],
        );
        await measureSelectedNode();
        setBridgeStatus('선택한 요소 편집 미리보기를 되돌렸습니다.');
      } catch (error) {
        setBridgeStatus(error instanceof Error ? error.message : String(error));
      }
    },
    [
      measureSelectedNode,
      measurement?.nodeId,
      onSourceCandidates,
      publishEditHistory,
      selectedNodeId,
      selectedSelector,
    ],
  );

  const resetElementEditPreview = useCallback(async () => {
    const iframe = iframeRef.current;
    if (!iframe || activeEditOperationIdsRef.current.length === 0) {
      activeEditMoveRef.current = { x: 0, y: 0 };
      publishEditHistory([]);
      setBridgeStatus('초기화할 요소 편집 미리보기가 없습니다.');
      return;
    }

    try {
      const operationIds = uniqueOperationIds([
        ...activeEditOperationIdsRef.current,
        ...Array.from(activeEditOperationsRef.current.keys()),
      ]);
      await sendPreviewRequest(iframe, createResetRequest(operationIds));
      activeEditOperationIdsRef.current = [];
      activeEditOperationsRef.current.clear();
      activeEditMoveRef.current = { x: 0, y: 0 };
      publishEditHistory([]);
      onSourceCandidates?.([]);
      await measureSelectedNode();
      setBridgeStatus('요소 편집 미리보기를 초기화했습니다.');
    } catch (error) {
      setBridgeStatus(error instanceof Error ? error.message : String(error));
    }
  }, [measureSelectedNode, onSourceCandidates, publishEditHistory]);

  useEffect(() => {
    onEditOperationRevertHandlerChange?.((operationId: string) => {
      void resetSingleElementEditPreview(operationId);
    });
    return () => {
      onEditOperationRevertHandlerChange?.(null);
    };
  }, [onEditOperationRevertHandlerChange, resetSingleElementEditPreview]);

  const startResizeDrag = useCallback(
    (clientX: number) => {
      if (!layoutResizeEnabled || !measurement?.rect) return;
      dragStateRef.current = {
        startX: clientX,
        startWidth: measurement.rect.width,
        width: measurement.rect.width,
      };
      setDragOverlayWidth(measurement.rect.width);
      setBridgeStatus(`크기 조절 핸들 드래그 중 · ${selectedTargetLabel ?? selectedNodeId}`);
    },
    [layoutResizeEnabled, measurement?.rect, selectedNodeId, selectedTargetLabel],
  );

  const moveResizeDrag = useCallback((clientX: number) => {
    const dragState = dragStateRef.current;
    if (!dragState) return;
    const width = clamp(dragState.startWidth + clientX - dragState.startX, 160, 1400);
    dragState.width = width;
    setDragOverlayWidth(width);
  }, []);

  const finishResizeDrag = useCallback(() => {
    const dragState = dragStateRef.current;
    if (!dragState) return;
    dragStateRef.current = null;
    void applyLayoutResizePreview(dragState.width);
  }, [applyLayoutResizePreview]);

  const startOverlayResize = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      startResizeDrag(event.clientX);
      const onMouseMove = (moveEvent: MouseEvent) => {
        moveResizeDrag(moveEvent.clientX);
      };
      const onMouseUp = () => {
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        finishResizeDrag();
      };
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    },
    [finishResizeDrag, moveResizeDrag, startResizeDrag],
  );

  useEffect(() => {
    setMeasurement(null);
    setDragOverlayWidth(null);
    void measureSelectedNode();
  }, [measureSelectedNode]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const updateStageSize = () => {
      const rect = stage.getBoundingClientRect();
      setStageSize({ width: rect.width, height: rect.height });
    };
    updateStageSize();
    const resizeObserver = new ResizeObserver(updateStageSize);
    resizeObserver.observe(stage);
    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    const onControlPreview = (event: Event) => {
      const request = (event as CustomEvent<ControlPreviewRequest>).detail;
      if (!request || request.nodeId !== selectedNodeId) return;
      void applyControlPreview(request);
    };

    window.addEventListener(CONTROL_PREVIEW_EVENT, onControlPreview);
    return () => {
      window.removeEventListener(CONTROL_PREVIEW_EVENT, onControlPreview);
    };
  }, [applyControlPreview, selectedNodeId]);

  useEffect(() => {
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== previewOrigin) return;
      if (isDesignPreviewHoverEvent(event.data)) {
        if (interactionMode !== 'select') return;
        setHoverTarget(event.data.target);
        setHoverMeasurement(event.data.measurement ?? null);
        return;
      }
      if (isDesignPreviewDocumentSizeEvent(event.data)) {
        setDocumentSize(event.data.documentSize);
        return;
      }
      if (isDesignPreviewSelectionEvent(event.data)) {
        setHoverTarget(null);
        setHoverMeasurement(null);
        onTargetSelected?.(event.data.target);
      }
    };

    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
    };
  }, [interactionMode, onTargetSelected, previewOrigin]);

  return (
    <section className="preview-frame-shell" aria-label="실시간 애플리케이션 미리보기">
      <header>
        <div>
          <span>실시간 미리보기</span>
          <strong>{selectedTargetLabel ?? '컴포넌트 선택'}</strong>
        </div>
        <div className="preview-frame-actions">
          <div
            className="preview-mode-toggle"
            role="radiogroup"
            aria-label="미리보기 상호작용 모드"
          >
            <button
              type="button"
              aria-pressed={interactionMode === 'select'}
              onClick={() => void changeInteractionMode('select')}
            >
              요소 선택
            </button>
            <button
              type="button"
              aria-pressed={interactionMode === 'use-product'}
              onClick={() => void changeInteractionMode('use-product')}
            >
              제품 사용
            </button>
            <button
              type="button"
              aria-pressed={interactionMode === 'edit-elements'}
              onClick={() => void changeInteractionMode('edit-elements')}
            >
              요소 편집
            </button>
          </div>
          <select
            className="preview-frame-control"
            aria-label="미리보기 뷰포트"
            value={viewportId}
            onChange={event => {
              setViewportIdState(event.target.value);
              onViewportChange?.(event.target.value);
            }}
          >
            {PREVIEW_VIEWPORT_PRESETS.map(preset => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
          <select
            className="preview-frame-control"
            aria-label="미리보기 확대율"
            value={zoomValue}
            onChange={event => setZoomValue(event.target.value as PreviewZoomValue)}
          >
            {PREVIEW_ZOOM_OPTIONS.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </header>
      <div className="preview-frame-status" aria-live="polite">
        <strong>{bridgeStatus}</strong>
        <span>
          {measurement?.rect
            ? `일치 ${measurement.matchCount}개 · ${Math.round(measurement.rect.width)}x${Math.round(measurement.rect.height)}`
            : interactionMode === 'select'
              ? selectedCanMeasure
                ? `선택됨 ${selectedTargetLabel ?? selectedNodeId}`
                : '미리보기 요소를 클릭해 선택하세요.'
              : interactionMode === 'edit-elements'
                ? selectedCanMeasure
                  ? '선택한 요소를 드래그하거나 핸들로 조절하세요.'
                  : '먼저 요소를 선택한 뒤 편집하세요.'
                : '제품 상호작용이 켜져 있습니다.'}
          {` · ${effectiveViewportWidth}x${effectiveViewportHeight} · ${Math.round(previewScale * 100)}%`}
        </span>
      </div>
      <div className="preview-frame-stage" ref={stageRef}>
        <div
          className="preview-canvas"
          style={{ width: scaledViewportWidth, height: scaledViewportHeight }}
        >
          <div
            className="preview-viewport"
            style={{
              width: effectiveViewportWidth,
              height: effectiveViewportHeight,
              transform: `scale(${previewScale})`,
            }}
          >
            <iframe
              ref={iframeRef}
              title="Agent Runtime Observer 미리보기"
              src={previewUrl}
              onLoad={() => {
                void requestHandshake().then(() => {
                  void syncInteractionMode(interactionMode, false).then(() => {
                    void measureSelectedNode();
                  });
                });
              }}
            />
            {interactionMode === 'select' && hoverTarget && hoverMeasurement?.rect ? (
              <div
                className={`preview-hover-overlay${hoverTarget.editable === false ? ' preview-hover-overlay-preview-only' : ''}`}
                style={{
                  top: hoverMeasurement.rect.top,
                  left: hoverMeasurement.rect.left,
                  width: hoverMeasurement.rect.width,
                  height: hoverMeasurement.rect.height,
                }}
              >
                <span>
                  {hoverTarget.editable === false
                    ? `미리보기 전용 · ${hoverTarget.label}`
                    : hoverTarget.label}
                </span>
              </div>
            ) : null}
            {interactionMode !== 'edit-elements' && measurement?.rect ? (
              <div
                className={`preview-selection-overlay${selectedTargetEditable === false ? ' preview-selection-overlay-preview-only' : ''}`}
                style={{
                  top: measurement.rect.top,
                  left: measurement.rect.left,
                  width: dragOverlayWidth ?? measurement.rect.width,
                  height: measurement.rect.height,
                }}
              >
                <span>
                  {selectedTargetEditable === false
                    ? `미리보기 전용 · ${selectedTargetLabel ?? '선택 대상'}`
                    : (selectedTargetLabel ?? selectedNodeId)}
                </span>
                {layoutResizeEnabled ? (
                  <button
                    type="button"
                    aria-label={`${selectedTargetLabel ?? selectedNodeId} 크기 조절`}
                    onMouseDown={startOverlayResize}
                  />
                ) : null}
              </div>
            ) : null}
            {interactionMode === 'edit-elements' ? (
              <div className="preview-edit-event-shield" aria-hidden="true" />
            ) : null}
            {interactionMode === 'edit-elements' && measurement?.rect ? (
              <EditOverlayLayer
                label={selectedTargetLabel ?? selectedNodeId ?? '선택 대상'}
                rect={measurement.rect}
                replacementAvailability={replacementAvailability}
                scale={previewScale}
                onDeleteProposal={applyElementDeleteProposal}
                onDeletePreview={applyElementHidePreview}
                onImageReplacePreview={applyElementImageReplacePreview}
                onMoveCommit={applyElementMovePreview}
                onResetPreview={resetElementEditPreview}
                onResizeCommit={applyElementResizePreview}
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

async function applyPreviewOperations(
  iframe: HTMLIFrameElement,
  operations: ControlPreviewRequest['operations'],
) {
  const responses = [];
  for (const operation of operations) {
    responses.push(await sendPreviewRequest(iframe, createApplyRequest(operation)));
  }
  return responses;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function safeOperationSuffix(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'target'
  );
}

function editHistoryFromOperations(operations: PreviewOperation[]): EditOperationHistoryItem[] {
  return operations.map(operation => ({
    id: operation.id,
    label: editOperationLabel(operation),
    detail: editOperationDetail(operation),
    strategy: operation.editMetadata?.strategy,
  }));
}

function editOperationLabel(operation: PreviewOperation) {
  if (operation.id.startsWith('edit-move-')) return '위치 이동';
  if (operation.id.startsWith('edit-resize-')) return '크기 조절';
  if (operation.id.startsWith('edit-hide-')) return '숨김';
  if (operation.id.startsWith('edit-delete-proposal-')) return '삭제 제안';
  if (operation.id.startsWith('edit-text-replace-')) return '문구 대체';
  if (operation.id.startsWith('edit-image-replace-')) return '이미지 대체';
  if (operation.id.startsWith('edit-icon-replace-')) return '아이콘 대체';
  if (operation.id.startsWith('edit-component-replace-')) return '컴포넌트 대체';
  return '편집 작업';
}

function editOperationDetail(operation: PreviewOperation) {
  if (operation.property && operation.value !== undefined)
    return `${operation.property}: ${operation.value}`;
  if (operation.property) return operation.property;
  return operation.kind;
}

function editReplacementAvailability({ kind }: { kind?: EditableElementKind }) {
  const imageEnabled = kind === 'image';

  return {
    image: {
      enabled: imageEnabled,
      reason: imageEnabled ? undefined : '이미지 대체는 실제 이미지 요소에서만 미리볼 수 있습니다.',
    },
  };
}

function interactionModeStatus(mode: PreviewInteractionMode) {
  if (mode === 'select') return '요소 선택 모드가 켜졌습니다.';
  if (mode === 'edit-elements') return '요소 편집 모드가 켜졌습니다.';
  return '제품 사용 모드가 켜졌습니다.';
}

function uniqueOperationIds(operationIds: string[]) {
  return Array.from(new Set(operationIds));
}
