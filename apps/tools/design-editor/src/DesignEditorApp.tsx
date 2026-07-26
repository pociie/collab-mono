import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BatchPlannerPanel } from './panels/BatchPlannerPanel';
import { DesignControlsPanel } from './panels/DesignControlsPanel';
import { PreviewFrame } from './preview/PreviewFrame';
import type { EditOperationHistoryItem } from './preview/PreviewFrame';
import { PreviewReviewPanel } from './panels/PreviewReviewPanel';
import { RequestQueuePanel } from './panels/RequestQueuePanel';
import { SourcePlanPanel } from './panels/SourcePlanPanel';
import { SourceCandidatePanel } from './panels/SourceCandidatePanel';
import { ValidationPanel } from './panels/ValidationPanel';
import { publicComponentLabel } from './design-system/publicLabels';
import { DEFAULT_OBSERVER_PREVIEW_URL } from './preview/previewMessages';
import {
  acceptDesignVariant,
  createPreviewPatch,
  discardDesignVariant,
  discoverDesignEditorApps,
  enqueueAiDesignRequest,
  exportSourceCandidates,
  exportSourceCandidateMergeApplyReport,
  exportSourceCandidateMergeProposal,
  exportSourceCandidatePlan,
  exportSourceCandidateWorkPackets,
  generateDesignVariants,
  loadDesignEditorSnapshot,
  planDesignBatch,
  previewDesignVariant,
  reviewPreviewPatch,
} from './mcp/designEditorApi';
import type { AiDesignVariant, DesignEditorSnapshot, VisibleControlGroup } from './mcp/toolTypes';
import { firstControlPreviewPatch, previewTargetSelector } from './preview/previewControlPresets';
import {
  anatomyGraphForNode,
  targetAndGraphBySelector,
  targetById,
  targetBySelector,
} from './anatomy/modulePriorityAnatomy';
import { selectionNavigationForTarget } from './anatomy/selectionNavigationModel';
import type { EditableElementKind, EditableElementTarget } from './anatomy/anatomyTypes';
import type { SourcePatchCandidate } from './source/sourceCandidateModel';
import {
  CONTROL_PREVIEW_EVENT,
  type ControlPreviewRequest,
  type PreviewInteractionMode,
  type PreviewSelectionTarget,
} from './preview/previewMessages';
import type { DesignPropertyValues } from './settings-model/designPropertyTypes';
import {
  createDesignEditorSettingsSnapshot,
  installDesignEditorSettingsBridge,
  postDesignEditorSettingsChanged,
  readInitialToolSettingsFromUrl,
  type DesignEditorSettingsState,
} from './settings-sync/designEditorSettingsSync';

const DEFAULT_DESIGN_EDITOR_APP_ID = 'agent-runtime-observer';
const DESIGN_EDITOR_TOOL_ID = 'design-editor';

function initialParam(name: string, fallback = '') {
  if (typeof window === 'undefined') return fallback;
  return new URLSearchParams(window.location.search).get(name) ?? fallback;
}

export function DesignEditorApp() {
  const [initialSettings] = useState(() => readInitialToolSettingsFromUrl());
  const [appId, setAppId] = useState(
    () => initialSettings?.appId ?? initialParam('appId', DEFAULT_DESIGN_EDITOR_APP_ID),
  );
  const [surfaceId, setSurfaceId] = useState(
    () => initialSettings?.surfaceId ?? initialParam('previewAppId', appId),
  );
  const [runId, setRunId] = useState(() => initialSettings?.launch.runId ?? initialParam('runId'));
  const [workspaceRoot, setWorkspaceRoot] = useState(
    () => initialSettings?.launch.workspaceRoot ?? initialParam('workspaceRoot'),
  );
  const [previewUrl, setPreviewUrl] = useState(
    () =>
      initialSettings?.launch.previewUrl ??
      initialParam('previewUrl', DEFAULT_OBSERVER_PREVIEW_URL),
  );
  const [showDiagnostics, setShowDiagnostics] = useState(
    () => initialSettings?.launch.diagnostics ?? initialParam('diagnostics', '') === '1',
  );
  const [selectedNodeId, setSelectedNodeId] = useState(
    () => initialSettings?.designEditor?.selectedNodeId ?? '',
  );
  const [selectedElementTargetId, setSelectedElementTargetId] = useState<string | undefined>(
    () => initialSettings?.designEditor?.selectedTargetId ?? undefined,
  );
  const [selectedPreviewTarget, setSelectedPreviewTarget] = useState<PreviewSelectionTarget | null>(
    () =>
      initialSettings?.designEditor?.selectedSelector
        ? previewSelectionFromStoredSelector(
            initialSettings.designEditor.selectedSelector,
            initialSettings.designEditor.selectedNodeId ?? undefined,
          )
        : null,
  );
  const [previewViewportId, setPreviewViewportId] = useState(
    () => initialSettings?.designEditor?.viewportId ?? 'desktop',
  );
  const [previewInteractionMode, setPreviewInteractionMode] = useState<PreviewInteractionMode>(
    () => initialSettings?.designEditor?.interactionMode ?? 'select',
  );
  const [designValues, setDesignValues] = useState<DesignEditorSettingsState['designValues']>(() =>
    Object.fromEntries(
      Object.entries(initialSettings?.designValues ?? {}).map(([key, value]) => [
        key,
        {
          nodeId: value.nodeId,
          targetId: value.targetId ?? undefined,
          selector: value.selector ?? undefined,
          propertyValues: value.propertyValues as DesignPropertyValues,
        },
      ]),
    ),
  );
  const [snapshot, setSnapshot] = useState<DesignEditorSnapshot | null>(null);
  const [aiVariants, setAiVariants] = useState<AiDesignVariant[]>([]);
  const [variantBusy, setVariantBusy] = useState<string | undefined>();
  const [sourceCandidates, setSourceCandidates] = useState<SourcePatchCandidate[]>([]);
  const [editHistory, setEditHistory] = useState<EditOperationHistoryItem[]>([]);
  const editOperationRevertRef = useRef<(operationId: string) => void>(() => undefined);
  const [status, setStatus] = useState('디자인 편집 세션을 불러올 준비가 되었습니다.');
  const [loading, setLoading] = useState(false);
  const [exportingSourceCandidates, setExportingSourceCandidates] = useState(false);
  const [exportingSourceCandidatePlan, setExportingSourceCandidatePlan] = useState(false);
  const [exportingSourceCandidateWorkPackets, setExportingSourceCandidateWorkPackets] =
    useState(false);
  const [exportingSourceCandidateMergeProposal, setExportingSourceCandidateMergeProposal] =
    useState(false);
  const [exportingSourceCandidateMergeApplyReport, setExportingSourceCandidateMergeApplyReport] =
    useState(false);

  const anatomyGraph = useMemo(() => anatomyGraphForNode(selectedNodeId), [selectedNodeId]);
  const selectedGroup = useMemo<VisibleControlGroup | null>(() => {
    const snapshotGroup = snapshot?.model?.visibleControlGroups.find(
      group => group.nodeId === selectedNodeId,
    );
    if (snapshotGroup) return snapshotGroup;
    if (!anatomyGraph || !selectedNodeId) return null;
    const rootTarget = targetById(anatomyGraph, anatomyGraph.rootTargetId);
    return {
      nodeId: anatomyGraph.nodeId,
      label: rootTarget?.label ?? selectedNodeId,
      controlCount: 0,
      categories: [],
      controls: [],
    };
  }, [anatomyGraph, selectedNodeId, snapshot?.model?.visibleControlGroups]);
  const selectedElementTarget = useMemo(
    () =>
      targetById(anatomyGraph, selectedElementTargetId) ??
      targetById(anatomyGraph, anatomyGraph?.rootTargetId),
    [anatomyGraph, selectedElementTargetId],
  );
  const selectionNavigation = useMemo(
    () => selectionNavigationForTarget(anatomyGraph, selectedElementTarget),
    [anatomyGraph, selectedElementTarget],
  );
  const selectedSelector =
    selectedPreviewTarget?.instanceSelector ??
    selectedPreviewTarget?.selector ??
    selectedElementTarget?.selector;
  const selectedStableSelector = selectedPreviewTarget?.selector ?? selectedElementTarget?.selector;
  const selectedDesignValueKey = designValueKey({
    nodeId: selectedGroup?.nodeId ?? selectedNodeId,
    targetId: selectedElementTarget?.id ?? selectedElementTargetId,
    selector: selectedStableSelector,
  });
  const selectedPropertyValues = selectedDesignValueKey
    ? designValues[selectedDesignValueKey]?.propertyValues
    : undefined;
  const selectedDisplayLabel = useMemo(
    () =>
      selectedPreviewTarget?.label ??
      (selectedGroup ? publicComponentLabel(selectedGroup.nodeId, selectedGroup.label) : undefined),
    [selectedGroup, selectedPreviewTarget?.label],
  );
  const commonInput = useMemo(
    () => ({
      appId,
      runId,
      workspaceRoot,
    }),
    [appId, runId, workspaceRoot],
  );
  const updateEditOperationRevertHandler = useCallback(
    (handler: ((operationId: string) => void) | null) => {
      editOperationRevertRef.current = handler ?? (() => undefined);
    },
    [],
  );
  const revertEditOperation = useCallback((operationId: string) => {
    editOperationRevertRef.current(operationId);
  }, []);
  const settingsSnapshot = useMemo(
    () =>
      createDesignEditorSettingsSnapshot({
        toolId: DESIGN_EDITOR_TOOL_ID,
        surfaceId,
        appId,
        launch: {
          previewUrl,
          workspaceRoot,
          runId,
          diagnostics: showDiagnostics,
        },
        selectedNodeId,
        selectedTargetId: selectedElementTargetId,
        selectedSelector: selectedStableSelector,
        viewportId: previewViewportId,
        interactionMode: previewInteractionMode,
        designValues,
      }),
    [
      appId,
      designValues,
      previewInteractionMode,
      previewUrl,
      previewViewportId,
      runId,
      selectedElementTargetId,
      selectedNodeId,
      selectedStableSelector,
      showDiagnostics,
      surfaceId,
      workspaceRoot,
    ],
  );

  useEffect(() => {
    postDesignEditorSettingsChanged(settingsSnapshot);
  }, [settingsSnapshot]);

  useEffect(
    () =>
      installDesignEditorSettingsBridge({
        getSnapshot: () => settingsSnapshot,
        applySnapshot: snapshot => {
          if (snapshot.toolId !== DESIGN_EDITOR_TOOL_ID) return;
          if (snapshot.appId) setAppId(snapshot.appId);
          if (snapshot.surfaceId) setSurfaceId(snapshot.surfaceId);
          setRunId(snapshot.launch.runId ?? '');
          setWorkspaceRoot(snapshot.launch.workspaceRoot ?? '');
          setPreviewUrl(snapshot.launch.previewUrl ?? DEFAULT_OBSERVER_PREVIEW_URL);
          setShowDiagnostics(Boolean(snapshot.launch.diagnostics));
          setSelectedNodeId(snapshot.designEditor?.selectedNodeId ?? '');
          setSelectedElementTargetId(snapshot.designEditor?.selectedTargetId ?? undefined);
          setPreviewViewportId(snapshot.designEditor?.viewportId ?? 'desktop');
          setPreviewInteractionMode(snapshot.designEditor?.interactionMode ?? 'select');
          setSelectedPreviewTarget(
            snapshot.designEditor?.selectedSelector
              ? previewSelectionFromStoredSelector(
                  snapshot.designEditor.selectedSelector,
                  snapshot.designEditor.selectedNodeId ?? undefined,
                )
              : null,
          );
          setDesignValues(
            Object.fromEntries(
              Object.entries(snapshot.designValues ?? {}).map(([key, value]) => [
                key,
                {
                  nodeId: value.nodeId,
                  targetId: value.targetId ?? undefined,
                  selector: value.selector ?? undefined,
                  propertyValues: value.propertyValues as DesignPropertyValues,
                },
              ]),
            ),
          );
        },
      }),
    [settingsSnapshot],
  );

  const selectPreviewTarget = useCallback(
    (target: PreviewSelectionTarget) => {
      const groups = snapshot?.model?.visibleControlGroups ?? [];
      const matchingGroup = target.nodeId
        ? groups.find(group => group.nodeId === target.nodeId)
        : groups.find(group => target.selector.includes(group.nodeId));
      const nextNodeId = matchingGroup?.nodeId ?? selectedNodeId;
      const graph = anatomyGraphForNode(nextNodeId);
      const anatomyTarget = targetBySelector(graph, target.selector);
      const resolvedSelection =
        anatomyTarget && graph
          ? { graph, target: anatomyTarget }
          : targetAndGraphBySelector(target.selector, nextNodeId);
      const resolvedGroup =
        groups.find(group => group.nodeId === resolvedSelection?.graph.nodeId) ?? matchingGroup;
      if (!resolvedSelection) {
        if (!resolvedGroup) {
          setSelectedNodeId('');
          setSelectedElementTargetId(undefined);
          setSelectedPreviewTarget(target);
          setSourceCandidates([]);
          setAiVariants([]);
          setStatus(
            `${target.label} 선택됨: 이 미리보기 전용 요소에는 아직 디자인 컨트롤이 없습니다.`,
          );
          return;
        }
        setSelectedNodeId(resolvedGroup.nodeId);
        setSelectedElementTargetId(undefined);
        setSelectedPreviewTarget(target);
        setSourceCandidates([]);
        setAiVariants([]);
        setStatus(
          `${publicComponentLabel(resolvedGroup.nodeId, resolvedGroup.label)} 안에서 ${target.label} 선택됨.`,
        );
        return;
      }
      setSelectedNodeId(resolvedSelection.target.nodeId);
      setSelectedElementTargetId(resolvedSelection.target.id);
      setSelectedPreviewTarget(target);
      setSourceCandidates([]);
      setAiVariants([]);
      setStatus(
        `${publicComponentLabel(resolvedSelection.target.nodeId, resolvedGroup?.label)} 선택됨.`,
      );
    },
    [selectedNodeId, snapshot?.model?.visibleControlGroups],
  );

  const selectAnatomyTarget = useCallback(
    (targetId: string) => {
      const graph = anatomyGraphForNode(selectedNodeId);
      const target = targetById(graph, targetId);
      if (!graph || !target) return;
      const parent = target.parentId ? targetById(graph, target.parentId) : null;
      setSelectedElementTargetId(target.id);
      setSelectedPreviewTarget(previewSelectionFromAnatomyTarget(target, parent ?? undefined));
      setSourceCandidates([]);
      setAiVariants([]);
      setStatus(`${target.label} 선택됨.`);
    },
    [selectedNodeId],
  );

  const refresh = useCallback(async () => {
    if (!appId) {
      setSnapshot(null);
      setStatus('연결된 디자인 편집 애플리케이션이 없습니다.');
      return;
    }
    setLoading(true);
    setStatus('디자인 편집 세션을 불러오는 중입니다...');
    try {
      const nextSnapshot = await loadDesignEditorSnapshot(commonInput);
      setSnapshot(nextSnapshot);
      const firstNode = nextSnapshot.model?.visibleControlGroups[0]?.nodeId ?? '';
      setSelectedNodeId(current => current || firstNode);
      setStatus(
        `${appId}에서 편집 가능한 노드 ${nextSnapshot.model?.nodeCount ?? 0}개를 불러왔습니다.`,
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setLoading(false);
    }
  }, [appId, commonInput]);

  useEffect(() => {
    let cancelled = false;
    discoverDesignEditorApps(workspaceRoot)
      .then(nextApps => {
        if (cancelled) return;
        setAppId(current => current || (nextApps[0]?.appId ?? ''));
      })
      .catch(error => {
        if (!cancelled) setStatus(error instanceof Error ? error.message : String(error));
      });
    return () => {
      cancelled = true;
    };
  }, [workspaceRoot]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const enqueueSelectedRequest = useCallback(
    async (requestText: string, requestSourceNote?: string) => {
      if (!selectedGroup) return;
      setStatus(`${selectedGroup.label} 디자인 대안을 생성하는 중입니다...`);
      const notes = [
        requestSourceNote,
        'Queued from apps/tools/design-editor AI variant UI. Source apply remains approval-gated.',
      ]
        .filter(Boolean)
        .join(' ');
      const queued = await enqueueAiDesignRequest({
        ...commonInput,
        requestText,
        targetNodeIds: [selectedGroup.nodeId],
        targetPropertyIds: selectedGroup.controls.map(control => control.id),
        targetOverlaySelectors: selectedStableSelector ? [selectedStableSelector] : [],
        selectedTargetLabel: selectedDisplayLabel,
        notes,
      });
      const latestRequest = queued?.aiDesign.requests[queued.aiDesign.requests.length - 1]?.id;
      const generated = latestRequest
        ? await generateDesignVariants({
            ...commonInput,
            requestId: latestRequest,
            notes: 'Generated immediately from the selected design prompt.',
          })
        : null;
      const nextVariants = generated?.aiDesign.variants ?? queued?.aiDesign.variants ?? [];
      setAiVariants(nextVariants.filter(variant => variant.targetNodeId === selectedGroup.nodeId));
      await refresh();
      setStatus(
        nextVariants.length
          ? `${selectedGroup.label} 디자인 대안 ${nextVariants.length}개를 생성했습니다.`
          : `${selectedGroup.label} 요청을 대기열에 넣었습니다. 대안은 아직 생성 대기 중입니다.`,
      );
    },
    [commonInput, refresh, selectedDisplayLabel, selectedGroup, selectedStableSelector],
  );

  const applyVariantPreview = useCallback((variant: AiDesignVariant) => {
    const request: ControlPreviewRequest = {
      nodeId: variant.targetNodeId,
      controlId: variant.id,
      label: variant.title,
      operations: variant.operations.map((operation, index) => ({
        id: `${variant.id}-${index}`,
        kind: operation.kind === 'attribute' ? 'attribute-toggle' : operation.kind,
        nodeId: variant.targetNodeId,
        selector: variant.targetSelector,
        property: operation.name,
        value: operation.value,
      })),
    };
    window.dispatchEvent(new CustomEvent(CONTROL_PREVIEW_EVENT, { detail: request }));
  }, []);

  const previewVariant = useCallback(
    async (variant: AiDesignVariant) => {
      setVariantBusy(variant.id);
      setStatus(`${variant.title} 미리보기를 적용하는 중입니다...`);
      try {
        const result = await previewDesignVariant({
          ...commonInput,
          requestId: variant.requestId,
          variantId: variant.id,
          notes: 'Previewed from apps/tools/design-editor UI.',
        });
        applyVariantPreview(variant);
        setAiVariants(
          result?.aiDesign.variants.filter(
            candidate => candidate.targetNodeId === variant.targetNodeId,
          ) ?? aiVariants,
        );
        setStatus(`미리보기를 적용했습니다: ${variant.title}.`);
      } finally {
        setVariantBusy(undefined);
      }
    },
    [aiVariants, applyVariantPreview, commonInput],
  );

  const acceptVariant = useCallback(
    async (variant: AiDesignVariant) => {
      setVariantBusy(variant.id);
      setStatus(`${variant.title}을 소스 계획에 반영하는 중입니다...`);
      try {
        const result = await acceptDesignVariant({
          ...commonInput,
          requestId: variant.requestId,
          variantId: variant.id,
          notes: 'Accepted from apps/tools/design-editor UI. Source apply remains approval-gated.',
        });
        setAiVariants(
          result?.aiDesign.variants.filter(
            candidate => candidate.targetNodeId === variant.targetNodeId,
          ) ?? aiVariants,
        );
        setStatus(`${variant.title}을 승인했습니다. 소스 변경은 여전히 승인 절차가 필요합니다.`);
      } finally {
        setVariantBusy(undefined);
      }
    },
    [aiVariants, commonInput],
  );

  const discardVariant = useCallback(
    async (variant: AiDesignVariant) => {
      setVariantBusy(variant.id);
      setStatus(`${variant.title}을 폐기하는 중입니다...`);
      try {
        const result = await discardDesignVariant({
          ...commonInput,
          requestId: variant.requestId,
          variantId: variant.id,
          notes: 'Discarded from apps/tools/design-editor UI.',
        });
        setAiVariants(
          result?.aiDesign.variants.filter(
            candidate => candidate.targetNodeId === variant.targetNodeId,
          ) ?? aiVariants,
        );
        setStatus(`${variant.title}을 폐기했습니다.`);
      } finally {
        setVariantBusy(undefined);
      }
    },
    [aiVariants, commonInput],
  );

  const planCurrentBatch = useCallback(async () => {
    setStatus('MCP를 통해 대기열 배치를 계획하는 중입니다...');
    const batchPlan = await planDesignBatch(commonInput);
    await refresh();
    setStatus(
      batchPlan
        ? `작업 ${batchPlan.batchPlan.taskCount}개 계획됨 · 직렬 ${batchPlan.batchPlan.serialTaskCount}개 · 병렬 ${batchPlan.batchPlan.parallelTaskCount}개.`
        : '배치 계획 결과가 비어 있습니다.',
    );
  }, [commonInput, refresh]);

  const createPreviewForSelected = useCallback(async () => {
    if (!selectedGroup || !snapshot?.queue) return;
    const task =
      snapshot.queue.queue.tasks?.find(
        candidate => candidate.targetNodeId === selectedGroup.nodeId,
      ) ?? snapshot.queue.queue.tasks?.[0];
    const patch = firstControlPreviewPatch(selectedGroup);
    if (!task || !patch) {
      setStatus('미리보기 패치를 만들 대기열 작업이나 프리셋이 없습니다.');
      return;
    }
    setStatus(`${selectedGroup.label} 미리보기 패치를 만드는 중입니다...`);
    await createPreviewPatch({
      ...commonInput,
      taskId: task.id,
      targetSelector: previewTargetSelector(selectedGroup.nodeId),
      operations: patch.operations,
      notes: `Created from apps/tools/design-editor control preset: ${patch.controlId} / ${patch.label}.`,
    });
    await refresh();
    setStatus(`${selectedGroup.label} 미리보기 패치를 만들었습니다.`);
  }, [commonInput, refresh, selectedGroup, snapshot?.queue]);

  const reviewPatch = useCallback(
    async (previewPatchId: string, reviewStatus: 'accepted' | 'pending-review' | 'rejected') => {
      setStatus(
        `미리보기 리뷰 ${previewPatchId}를 ${reviewStatus} 상태로 업데이트하는 중입니다...`,
      );
      await reviewPreviewPatch({
        ...commonInput,
        previewPatchId,
        reviewStatus,
        notes: `Reviewed from apps/tools/design-editor UI as ${reviewStatus}. Source apply not triggered.`,
      });
      await refresh();
      setStatus(`미리보기 리뷰 ${previewPatchId}를 ${reviewStatus} 상태로 업데이트했습니다.`);
    },
    [commonInput, refresh],
  );

  const exportCurrentSourceCandidates = useCallback(async () => {
    if (sourceCandidates.length === 0) return;
    setExportingSourceCandidates(true);
    setStatus(`소스 후보 ${sourceCandidates.length}개를 내보내는 중입니다...`);
    try {
      const result = await exportSourceCandidates({
        ...commonInput,
        candidates: sourceCandidates,
        notes: 'Exported from apps/tools/design-editor diagnostics after live preview operations.',
      });
      setStatus(
        result
          ? `소스 후보 ${result.sourceCandidates.summary.total}개를 내보냈습니다 · 적용 가능: ${String(result.sourceCandidates.sourceApplyAllowed)}`
          : '소스 후보 내보내기 결과가 비어 있습니다.',
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setExportingSourceCandidates(false);
    }
  }, [commonInput, sourceCandidates]);

  const exportCurrentSourceCandidatePlan = useCallback(async () => {
    if (sourceCandidates.length === 0) return;
    setExportingSourceCandidatePlan(true);
    const acceptedPreviewPatchIds = snapshot?.preview?.preview.decisions
      .filter(decision => decision.reviewStatus === 'accepted')
      .map(decision => decision.previewPatchId);
    setStatus(`후보 ${sourceCandidates.length}개로 소스 계획 초안을 작성하는 중입니다...`);
    try {
      const result = await exportSourceCandidatePlan({
        ...commonInput,
        acceptedPreviewPatchIds,
        candidates: sourceCandidates,
        notes:
          'Drafted from apps/tools/design-editor diagnostics. Source apply remains approval-gated.',
      });
      await refresh();
      setStatus(
        result
          ? `소스 계획 초안을 내보냈습니다 · 작업 ${result.sourceCandidatePlan.summary.operationCount}개 · 승인 ${result.sourceCandidatePlan.summary.acceptedPreviewCount}개 · 적용 가능: ${String(result.sourceCandidatePlan.sourceApplyAllowed)}`
          : '소스 후보 계획 내보내기 결과가 비어 있습니다.',
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setExportingSourceCandidatePlan(false);
    }
  }, [commonInput, refresh, snapshot?.preview?.preview.decisions, sourceCandidates]);

  const exportCurrentSourceCandidateWorkPackets = useCallback(async () => {
    setExportingSourceCandidateWorkPackets(true);
    setStatus('소스 후보 작업 패킷 초안을 작성하는 중입니다...');
    try {
      const result = await exportSourceCandidateWorkPackets({
        ...commonInput,
        notes:
          'Promoted from apps/tools/design-editor source candidate plan draft. Source apply remains approval-gated.',
      });
      await refresh();
      setStatus(
        result
          ? `작업 패킷 초안을 내보냈습니다 · 패킷 ${result.sourceCandidateWorkPackets.summary.packetCount}개 · 차단된 매핑 ${result.sourceCandidateWorkPackets.summary.blockedSourceMapping}개 · 적용 가능: ${String(result.sourceCandidateWorkPackets.sourceApplyAllowed)}`
          : '소스 후보 작업 패킷 내보내기 결과가 비어 있습니다.',
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setExportingSourceCandidateWorkPackets(false);
    }
  }, [commonInput, refresh]);

  const exportCurrentSourceCandidateMergeProposal = useCallback(async () => {
    setExportingSourceCandidateMergeProposal(true);
    setStatus('소스 후보 병합 제안을 작성하는 중입니다...');
    try {
      const result = await exportSourceCandidateMergeProposal({
        ...commonInput,
        notes:
          'Prepared from apps/tools/design-editor candidate work packets. Source apply remains approval-gated.',
      });
      await refresh();
      setStatus(
        result
          ? `병합 제안을 내보냈습니다 · 준비 ${result.sourceCandidateMergeProposal.summary.readyPacketCount}개 · 제외 ${result.sourceCandidateMergeProposal.summary.excludedPacketCount}개 · 적용 가능: ${String(result.sourceCandidateMergeProposal.sourceApplyAllowed)}`
          : '소스 후보 병합 제안 내보내기 결과가 비어 있습니다.',
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setExportingSourceCandidateMergeProposal(false);
    }
  }, [commonInput, refresh]);

  const exportCurrentSourceCandidateMergeApplyReport = useCallback(async () => {
    setExportingSourceCandidateMergeApplyReport(true);
    setStatus('소스 후보 병합 dry-run 리포트를 작성하는 중입니다...');
    try {
      const result = await exportSourceCandidateMergeApplyReport({
        ...commonInput,
        notes:
          'Dry-run requested from apps/tools/design-editor. Source apply work packets and source files remain unchanged.',
      });
      await refresh();
      setStatus(
        result
          ? `병합 dry-run을 내보냈습니다 · 제안 ${result.sourceCandidateMergeApplyReport.mergePacketCount}개 · 작성됨: ${String(result.sourceCandidateMergeApplyReport.wroteSourceApplyWorkPackets)}`
          : '소스 후보 병합 적용 리포트 내보내기 결과가 비어 있습니다.',
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setExportingSourceCandidateMergeApplyReport(false);
    }
  }, [commonInput, refresh]);

  return (
    <main className="design-editor-app">
      <aside className="left-rail">
        <header className="brand-block">
          <span>Collab 도구</span>
          <h1>디자인 편집기</h1>
          <p>실제 애플리케이션 미리보기를 보며 디자인을 조정합니다.</p>
        </header>
        <RequestQueuePanel
          editHistory={editHistory}
          selectedGroup={selectedGroup}
          selectedTargetId={selectedElementTarget?.id}
          selectedTargetLabel={selectedDisplayLabel}
          selectedSelector={selectedStableSelector}
          onEnqueueRequest={enqueueSelectedRequest}
          variants={
            selectedGroup
              ? aiVariants.filter(variant => variant.targetNodeId === selectedGroup.nodeId)
              : []
          }
          variantBusy={variantBusy}
          onPreviewVariant={previewVariant}
          onAcceptVariant={acceptVariant}
          onDiscardVariant={discardVariant}
          onRevertEditOperation={revertEditOperation}
        />
      </aside>

      <section className="workbench">
        <div className="top-status">
          <div>
            <span>상태</span>
            <strong>{loading ? '불러오는 중' : '디자인 세션 연결됨'}</strong>
          </div>
          <p>{status}</p>
        </div>
        <PreviewFrame
          interactionMode={previewInteractionMode}
          layoutResizeEnabled={selectedElementTarget?.editableActions.includes('resize') ?? false}
          onEditHistoryChange={setEditHistory}
          onEditOperationRevertHandlerChange={updateEditOperationRevertHandler}
          onInteractionModeChange={setPreviewInteractionMode}
          onSourceCandidates={setSourceCandidates}
          onTargetSelected={selectPreviewTarget}
          onViewportChange={setPreviewViewportId}
          selectedNodeId={selectedNodeId}
          selectedTargetKind={selectedElementTarget?.kind}
          selectedSelector={selectedSelector}
          selectedTargetLabel={selectedDisplayLabel}
          url={previewUrl}
          viewportId={previewViewportId}
        />
      </section>

      <aside className="right-rail">
        <DesignControlsPanel
          group={selectedGroup}
          navigation={selectionNavigation}
          onNavigateTarget={selectAnatomyTarget}
          onPropertyValuesChange={nextValues => {
            if (!selectedDesignValueKey || !selectedGroup) return;
            setDesignValues(current => ({
              ...current,
              [selectedDesignValueKey]: {
                nodeId: selectedGroup.nodeId,
                targetId: selectedElementTarget?.id,
                selector: selectedStableSelector,
                propertyValues: nextValues,
              },
            }));
          }}
          propertyValues={selectedPropertyValues}
          selectedTarget={selectedElementTarget}
          selectedTargetLabel={selectedDisplayLabel}
        />
        {showDiagnostics ? (
          <details className="diagnostics-drawer">
            <summary>
              <span>진단</span>
              <strong>미리보기, 소스, 검증</strong>
            </summary>
            <div className="diagnostics-drawer-body">
              <BatchPlannerPanel queue={snapshot?.queue ?? null} onPlanBatch={planCurrentBatch} />
              <PreviewReviewPanel
                preview={snapshot?.preview ?? null}
                selectedGroup={selectedGroup}
                onCreatePreviewPatch={createPreviewForSelected}
                onReviewPreview={reviewPatch}
              />
              <SourcePlanPanel
                nextActions={snapshot?.nextActions ?? null}
                sourcePlan={snapshot?.sourcePlan ?? null}
              />
              <SourceCandidatePanel
                candidates={sourceCandidates}
                exportBusy={exportingSourceCandidates}
                exportPlanBusy={exportingSourceCandidatePlan}
                exportWorkBusy={exportingSourceCandidateWorkPackets}
                exportMergeBusy={exportingSourceCandidateMergeProposal}
                exportMergeApplyBusy={exportingSourceCandidateMergeApplyReport}
                onExportCandidates={exportCurrentSourceCandidates}
                onExportPlanDraft={exportCurrentSourceCandidatePlan}
                onExportWorkPackets={exportCurrentSourceCandidateWorkPackets}
                onExportMergeProposal={exportCurrentSourceCandidateMergeProposal}
                onExportMergeApplyReport={exportCurrentSourceCandidateMergeApplyReport}
              />
              <ValidationPanel validation={snapshot?.validation ?? null} />
            </div>
          </details>
        ) : null}
      </aside>
    </main>
  );
}

function previewSelectionFromAnatomyTarget(
  target: EditableElementTarget,
  parent?: EditableElementTarget,
): PreviewSelectionTarget {
  return {
    selector: target.selector,
    editable: target.status === 'editable' || target.status === 'candidate',
    label: displayTargetLabel(target.label),
    nodeId: target.nodeId,
    parentSelector: parent?.selector,
    source: previewSourceForSelector(target.selector),
    targetKind: previewTargetKindForEditableKind(target.kind),
  };
}

function previewSelectionFromStoredSelector(
  selector: string,
  nodeId?: string,
): PreviewSelectionTarget {
  return {
    selector,
    editable: true,
    label: displayTargetLabel(selector),
    nodeId,
    source: previewSourceForSelector(selector),
    targetKind: 'component',
  };
}

function designValueKey(input: { nodeId?: string; selector?: string; targetId?: string }) {
  if (!input.nodeId && !input.selector && !input.targetId) return '';
  return [input.nodeId ?? 'preview', input.targetId ?? input.selector ?? 'root'].join('::');
}

function previewSourceForSelector(selector: string): PreviewSelectionTarget['source'] {
  if (selector.includes('data-slot')) return 'data-slot';
  if (selector.includes('data-component')) return 'data-component';
  return 'semantic';
}

function previewTargetKindForEditableKind(
  kind: EditableElementKind,
): PreviewSelectionTarget['targetKind'] {
  if (kind === 'root') return 'component';
  if (kind === 'chart') return 'part';
  if (kind === 'action') return 'part';
  return kind;
}

function displayTargetLabel(label: string) {
  return label
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, letter => letter.toUpperCase());
}
