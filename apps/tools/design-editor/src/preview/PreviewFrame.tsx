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
  type PreviewDocumentSize,
  type PreviewInteractionMode,
  type PreviewMeasurement,
  type PreviewOperation,
  type PreviewSelectionTarget,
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
  createHandshakeRequest,
  createInteractionModeRequest,
  createMeasureRequest,
  createPreviewUrl,
  createResetRequest,
  sendPreviewRequest,
} from './previewRuntimeClient';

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

export function PreviewFrame({
  interactionMode: controlledInteractionMode,
  layoutResizeEnabled = false,
  onEditHistoryChange,
  onEditOperationRevertHandlerChange,
  onSourceCandidates,
  onInteractionModeChange,
  onTargetSelected,
  onViewportChange,
  selectedNodeId,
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
  onSourceCandidates?(candidates: SourcePatchCandidate[]): void;
  onTargetSelected?(target: PreviewSelectionTarget): void;
  onViewportChange?(viewportId: string): void;
  selectedTargetKind?: EditableElementKind;
  selectedNodeId: string;
  selectedSelector?: string;
  selectedTargetLabel?: string;
  url: string;
  viewportId?: string;
}) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const activeControlOperationIdsRef = useRef<string[]>([]);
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

  const requestHandshake = useCallback(async () => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    setBridgeStatus('미리보기 호스트에 연결하는 중입니다...');
    try {
      const response = await sendPreviewRequest(iframe, createHandshakeRequest());
      const editableCount = response.payload?.editableNodeIds?.length ?? 0;
      setDocumentSize(response.payload?.documentSize ?? null);
      setBridgeStatus(
        response.ok
          ? `미리보기 호스트 연결됨 · 편집 가능 노드 ${editableCount}개`
          : (response.error ?? '미리보기 호스트가 연결 요청을 거부했습니다.'),
      );
    } catch (error) {
      setBridgeStatus(error instanceof Error ? error.message : String(error));
    }
  }, []);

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

  const applyControlPreview = useCallback(
    async (request: ControlPreviewRequest) => {
      const iframe = iframeRef.current;
      if (!iframe || request.operations.length === 0) return;
      try {
        if (activeControlOperationIdsRef.current.length > 0) {
          await sendPreviewRequest(
            iframe,
            createResetRequest(activeControlOperationIdsRef.current),
          );
        }
        const responses = await applyPreviewOperations(iframe, request.operations);
        activeControlOperationIdsRef.current = request.operations.map(operation => operation.id);
        onSourceCandidates?.(sourceCandidatesFromPreviewRequest(request));
        const failed = responses.find(response => !response.ok);
        const measurementResponse = [...responses]
          .reverse()
          .find(response => response.payload?.measurement);
        setMeasurement(measurementResponse?.payload?.measurement ?? measurement);
        setBridgeStatus(
          failed
            ? (failed.error ?? '컨트롤 미리보기에 실패했습니다.')
            : `컨트롤 미리보기 적용됨 · ${request.label}`,
        );
      } catch (error) {
        setBridgeStatus(error instanceof Error ? error.message : String(error));
      }
    },
    [measurement],
  );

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
                className={`preview-selection-overlay${selectedNodeId ? '' : ' preview-selection-overlay-preview-only'}`}
                style={{
                  top: measurement.rect.top,
                  left: measurement.rect.left,
                  width: dragOverlayWidth ?? measurement.rect.width,
                  height: measurement.rect.height,
                }}
              >
                <span>
                  {selectedNodeId
                    ? (selectedTargetLabel ?? selectedNodeId)
                    : `미리보기 전용 · ${selectedTargetLabel ?? '선택 대상'}`}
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
  const imageEnabled = kind === 'root' || kind === 'container' || kind === 'slot';

  return {
    image: {
      enabled: imageEnabled,
      reason: imageEnabled
        ? undefined
        : '이미지 대체는 컨테이너 또는 슬롯 후보에서 제안할 수 있습니다.',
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
