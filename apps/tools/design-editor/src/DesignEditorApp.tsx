import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BatchPlannerPanel } from './panels/BatchPlannerPanel';
import { DesignControlsPanel } from './panels/DesignControlsPanel';
import { PreviewFrame } from './preview/PreviewFrame';
import type {
  EditOperationHistoryItem,
  VariantPreviewSessionController,
} from './preview/PreviewFrame';
import { PreviewReviewPanel } from './panels/PreviewReviewPanel';
import { RequestQueuePanel } from './panels/RequestQueuePanel';
import { SourcePlanPanel } from './panels/SourcePlanPanel';
import { SourceCandidatePanel } from './panels/SourceCandidatePanel';
import { ValidationPanel } from './panels/ValidationPanel';
import { ImageProviderDiagnosticsPanel } from './panels/ImageProviderDiagnosticsPanel';
import { publicComponentLabel } from './design-system/publicLabels';
import { DEFAULT_OBSERVER_PREVIEW_URL } from './preview/previewMessages';
import {
  cancelDesignImageGeneration,
  createPreviewPatch,
  discardComponentRecipeVariant,
  discardDesignVariant,
  discoverDesignEditorApps,
  enqueueAiDesignRequest,
  exportSourceCandidates,
  exportSourceCandidateMergeApplyReport,
  exportSourceCandidateMergeProposal,
  exportSourceCandidatePlan,
  exportSourceCandidateWorkPackets,
  endDesignEditorToolSession,
  generateDesignVariants,
  generateComponentRecipeVariants,
  loadDesignEditorSnapshot,
  linkDesignConversationVariantSet,
  mapComponentRecipeSource,
  planDesignBatch,
  previewDesignVariant,
  publishComponentRecipeRegistryManifest,
  recoverDesignConversationTurn,
  requestStructuredDesignDirectionPlan,
  reviewPreviewPatch,
  selectComponentRecipeVariant,
  selectDesignDirectionReference,
} from './mcp/designEditorApi';
import type {
  AiDesignVariant,
  ComponentRecipeVariant,
  DesignConceptGenerationChannelsTransport,
  DesignEditorSnapshot,
  DesignImageCancellationEvidenceTransport,
  DesignImageGenerationMetricsTransport,
  VisibleControlGroup,
} from './mcp/toolTypes';
import { appendDesignEditorToolSessionBinding } from './mcp/toolSessionBinding';
import { firstControlPreviewPatch, previewTargetSelector } from './preview/previewControlPresets';
import {
  anatomyGraphForNode,
  targetAndGraphBySelector,
  targetById,
  targetBySelector,
} from './anatomy/modulePriorityAnatomy';
import { selectionNavigationForTarget } from './anatomy/selectionNavigationModel';
import type { EditableElementKind, EditableElementTarget } from './anatomy/anatomyTypes';
import {
  attachPlacementProvenance,
  sourcePatchCandidateFromComponentRecipe,
  sourcePatchCandidateFromPlacementProposal,
  type SourcePatchCandidate,
} from './source/sourceCandidateModel';
import {
  createComponentRecipeSourceCandidate,
  staleComponentRecipeSourceCandidate,
  type ComponentRecipeSourceCandidate,
} from './source/componentRecipeSourceCandidate';
import {
  type ControlPreviewRequest,
  type PreviewDropZone,
  type PreviewInteractionMode,
  type PreviewRuntimeBaselineReceipt,
  type PreviewSelectionTarget,
} from './preview/previewMessages';
import type { DesignPropertyValues } from './settings-model/designPropertyTypes';
import {
  DesignConversationPanel,
  type DesignConversationMessage,
} from './chat/DesignConversationPanel';
import type {
  DesignConversationGenerationState,
  DesignConversationHydrationState,
  DesignConversationTransportState,
} from './chat/designConversationViewModel';
import {
  designConversationPort,
  DesignConversationRevisionConflictTransportError,
  DesignConversationTransportError,
} from './chat/designConversationPort';
import {
  DesignConceptGalleryModal,
  type DesignConceptComparisonBaseline,
} from './gallery/DesignConceptGalleryModal';
import {
  DesignComparisonTray,
  type DesignComparisonTrayItem,
} from './gallery/DesignComparisonTray';
import {
  followUpContextForGallery,
  projectDesignConceptLineage,
} from './gallery/designConceptLineage';
import { DESIGN_CONCEPT_GALLERY_FIXTURES } from './gallery/__fixtures__/designConceptGalleryFixtures';
import { variantExecutionEligibility } from './gallery/variantExecutionEligibility';
import {
  planDesignConceptCount,
  type DesignRequestComplexity,
  type DesignExplorationBreadth,
} from './ideation/designConceptCountPolicy';
import { resolveStructuredDesignDirectionPlan } from './ideation/structuredDirectionPlanningPolicy';
import { loadVerifiedComponentRecipeRegistryManifest } from './ideation/componentRecipeRegistrySync';
import type {
  DesignConceptFollowUpContext,
  DesignConceptGenerationState,
  DesignDirectionPlan,
  DesignIdeationBrief,
  DesignImageConcept,
} from './ideation/designIdeationModel';
import { attemptOptionalVariantProposal } from './prompt-engineering/optionalVariantProposal';
import { createDesignImagePromptPlan } from './prompt-engineering/designImagePromptClient';
import {
  createDesignEditorSettingsSnapshot,
  installDesignEditorSettingsBridge,
  postDesignEditorSettingsChanged,
  readInitialToolSettingsFromUrl,
  type DesignEditorSettingsState,
} from './settings-sync/designEditorSettingsSync';
import { VariantPlacementDragLayer } from './placement/VariantPlacementDragLayer';
import {
  placementReasonMessage,
  type PlacementCandidate,
  type PlacementDropTarget,
  type PlacementIntent,
} from './placement/variantPlacementModel';
import {
  beginPlacementSession,
  cancelPlacementSession,
  commitPlacementSession,
  targetPlacementSession,
  type PlacementSession,
} from './placement/placementStateModel';
import {
  componentRecipePreviewCandidate,
  type ComponentRecipePreviewCandidateResult,
} from './placement/componentRecipePreviewCandidate';
import {
  compileStylePlacementRetarget,
  createPlacementProvenance,
  type PlacementProvenance,
  type PlacementVariantSetRef,
} from './placement/placementProvenance';
import {
  isInitiatingPlacementPointer,
  trackPendingPlacementPointer,
  type PendingPlacementPointerLifecycle,
  type PlacementPointerOrigin,
} from './placement/pointerPlacementLifecycle';

const DEFAULT_DESIGN_EDITOR_APP_ID = 'agent-runtime-observer';
const DESIGN_EDITOR_TOOL_ID = 'design-editor';
const DESIGN_PROMPT_PROFILE_VERSION = 'design-editor/ideation/v4';
const SUPPORTED_VARIANT_TARGETS = new Set(['module-priority-table', 'runtime-static-correlation']);

type ActiveVariantPlacement = {
  kind: 'style' | 'recipe';
  inputMethod: 'pointer' | 'keyboard';
  variant: AiDesignVariant | ComponentRecipeVariant;
  recipePreviewCandidate?: Extract<
    ComponentRecipePreviewCandidateResult,
    { executable: true }
  >['candidate'];
  candidate: PlacementCandidate;
  session: PlacementSession;
  pointer: { x: number; y: number };
  initiatingPointer?: PlacementPointerOrigin;
  feedback: string;
  compatible: boolean;
  target?: PlacementDropTarget;
  keyboardTargets: PlacementDropTarget[];
  keyboardTargetIndex?: number;
  indicatorRect?: { top: number; left: number; width: number; height: number };
};

type ActiveVariantPreviewHistory = {
  item: EditOperationHistoryItem;
  kind: 'control' | 'recipe';
  sourceCandidateIds: string[];
};

type ComparisonRuntimeBaselineSession = {
  receipt: PreviewRuntimeBaselineReceipt;
  activePreviewVariantId?: string;
  activeVariantPreviewHistory?: ActiveVariantPreviewHistory;
  sourceCandidates: SourcePatchCandidate[];
  recipeSourceCandidates: ComponentRecipeSourceCandidate[];
};

type InterruptedConversationTurn = {
  threadId: string;
  turnId: string;
  turnRevision: number;
  assistantMessageId: string;
  userMessageId: string;
  userMessageContent: string;
};

function variantPreviewHistoryId(variantId: string) {
  return `variant-preview:${variantId}`;
}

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
  const [sessionEnding, setSessionEnding] = useState(false);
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
  const [imageLaunchPolicy, setImageLaunchPolicy] = useState(
    () => initialSettings?.designEditorImage,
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
  const [componentRecipeVariants, setComponentRecipeVariants] = useState<ComponentRecipeVariant[]>(
    [],
  );
  const [variantBusy, setVariantBusy] = useState<string | undefined>();
  const [activePreviewVariantId, setActivePreviewVariantId] = useState<string>();
  const [comparisonRuntimeBaselineReceipt, setComparisonRuntimeBaselineReceipt] =
    useState<PreviewRuntimeBaselineReceipt>();
  const [activePlacement, setActivePlacement] = useState<ActiveVariantPlacement>();
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [liveComparison, setLiveComparison] = useState<DesignComparisonTrayItem>();
  const [galleryGenerationState, setGalleryGenerationState] =
    useState<DesignConceptGenerationState>('unavailable');
  const [galleryGenerationChannels, setGalleryGenerationChannels] =
    useState<DesignConceptGenerationChannelsTransport>();
  const [directionPlans, setDirectionPlans] = useState<DesignDirectionPlan[]>([]);
  const [imageConcepts, setImageConcepts] = useState<DesignImageConcept[]>([]);
  const [imageGenerationMetrics, setImageGenerationMetrics] =
    useState<DesignImageGenerationMetricsTransport>();
  const [imageCancellationEvidence, setImageCancellationEvidence] =
    useState<DesignImageCancellationEvidenceTransport>();
  const [activeImageOperationId, setActiveImageOperationId] = useState<string>();
  const activeImageOperationIdRef = useRef<string | undefined>(undefined);
  const generationActionPendingRef = useRef(false);
  const [imageCancellationPending, setImageCancellationPending] = useState(false);
  const [selectedDirectionReferenceId, setSelectedDirectionReferenceId] = useState<string>();
  const [conversationDraft, setConversationDraft] = useState(
    '현재 선택한 UI의 정보를 유지하면서 더 명확하고 사용하기 쉬운 디자인 방향을 제안해줘.',
  );
  const [conversationMessages, setConversationMessages] = useState<DesignConversationMessage[]>([]);
  const [conversationThreadId, setConversationThreadId] = useState<string>();
  const [conversationLatestTurnId, setConversationLatestTurnId] = useState<string>();
  const conversationRevisionRef = useRef(0);
  const [conversationHydrationState, setConversationHydrationState] =
    useState<DesignConversationHydrationState>('loading');
  const [conversationTransportState, setConversationTransportState] =
    useState<DesignConversationTransportState>('idle');
  const [conversationGenerationState, setConversationGenerationState] =
    useState<DesignConversationGenerationState>('idle');
  const [conversationStatus, setConversationStatus] = useState<string>();
  const [interruptedConversationTurn, setInterruptedConversationTurn] =
    useState<InterruptedConversationTurn>();
  const [conversationRecoveryPending, setConversationRecoveryPending] = useState(false);
  const [requestSourceNote, setRequestSourceNote] = useState<string>();
  const variantPreviewSessionRef = useRef<VariantPreviewSessionController | null>(null);
  const comparisonRuntimeBaselineRef = useRef<ComparisonRuntimeBaselineSession | undefined>(
    undefined,
  );
  const comparisonBaselineCapturePromiseRef = useRef<Promise<boolean> | null>(null);
  const activePlacementRef = useRef<ActiveVariantPlacement | undefined>(undefined);
  const pendingPlacementPointerRef = useRef<PendingPlacementPointerLifecycle | undefined>(
    undefined,
  );
  const placementHitSequenceRef = useRef(0);
  const placementResetPromiseRef = useRef<Promise<{ ok: boolean; error?: string }> | null>(null);
  const [sourceCandidates, setSourceCandidates] = useState<SourcePatchCandidate[]>([]);
  const [recipeSourceCandidates, setRecipeSourceCandidates] = useState<
    ComponentRecipeSourceCandidate[]
  >([]);
  const updatePreviewSourceCandidates = useCallback((next: SourcePatchCandidate[]) => {
    setSourceCandidates(current => [
      ...current.filter(
        candidate =>
          candidate.operationKind === 'component-recipe' ||
          candidate.operationKind === 'placement-proposal',
      ),
      ...next,
    ]);
  }, []);
  const [elementEditHistory, setElementEditHistory] = useState<EditOperationHistoryItem[]>([]);
  const [placementProposalHistory, setPlacementProposalHistory] = useState<
    EditOperationHistoryItem[]
  >([]);
  const [activeVariantPreviewHistory, setActiveVariantPreviewHistory] =
    useState<ActiveVariantPreviewHistory>();
  const editHistory = useMemo(
    () => [
      ...(activeVariantPreviewHistory ? [activeVariantPreviewHistory.item] : []),
      ...placementProposalHistory,
      ...elementEditHistory,
    ],
    [activeVariantPreviewHistory, elementEditHistory, placementProposalHistory],
  );
  const editOperationRevertRef = useRef<(operationId: string) => void>(() => undefined);
  const [status, setStatus] = useState('디자인 편집 세션을 불러올 준비가 되었습니다.');
  const statusRef = useRef<HTMLParagraphElement>(null);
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
  const selectedElementKind: EditableElementKind | undefined =
    selectedPreviewTarget?.targetKind === 'image' ? 'image' : selectedElementTarget?.kind;
  const selectedVariantCompatible = Boolean(
    selectedGroup && SUPPORTED_VARIANT_TARGETS.has(selectedGroup.nodeId),
  );
  const galleryComparisonBaseline = useMemo<DesignConceptComparisonBaseline>(
    () => ({
      targetId: selectedElementTarget?.id ?? selectedGroup?.nodeId,
      targetLabel: selectedDisplayLabel ?? selectedGroup?.label ?? '선택 대상 정보 없음',
      targetSelector: selectedStableSelector,
      targetKind: selectedElementKind,
      artifactRevision: snapshot?.conceptSets?.conceptSets.revision,
      runtimeStateHash: comparisonRuntimeBaselineReceipt?.stateHash,
      runtimeBaselineCapturedAt: comparisonRuntimeBaselineReceipt?.capturedAt,
      runtimeOperationCount: comparisonRuntimeBaselineReceipt?.operationCount,
      runtimeRendererStateRevision: comparisonRuntimeBaselineReceipt?.rendererStateRevision,
    }),
    [
      selectedDisplayLabel,
      selectedElementKind,
      selectedElementTarget?.id,
      selectedGroup?.label,
      selectedGroup?.nodeId,
      selectedStableSelector,
      snapshot?.conceptSets?.conceptSets.revision,
      comparisonRuntimeBaselineReceipt,
    ],
  );
  const galleryFixturesEnabled = import.meta.env.DEV && initialParam('galleryFixture') === '1';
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
  const captureComparisonRuntimeBaseline = useCallback(async () => {
    if (comparisonRuntimeBaselineRef.current) return true;
    if (comparisonBaselineCapturePromiseRef.current) {
      return comparisonBaselineCapturePromiseRef.current;
    }
    const controller = variantPreviewSessionRef.current;
    if (!controller) {
      setStatus('비교 기준선을 캡처할 preview session이 아직 준비되지 않았습니다.');
      return false;
    }
    const pending = controller
      .captureBaseline()
      .then(result => {
        if (!result.ok || !result.receipt) {
          setStatus(result.error ?? '실제 canvas 비교 기준선을 캡처하지 못했습니다.');
          return false;
        }
        comparisonRuntimeBaselineRef.current = {
          receipt: result.receipt,
          ...(activePreviewVariantId ? { activePreviewVariantId } : {}),
          ...(activeVariantPreviewHistory
            ? {
                activeVariantPreviewHistory: {
                  ...activeVariantPreviewHistory,
                  item: { ...activeVariantPreviewHistory.item },
                  sourceCandidateIds: [...activeVariantPreviewHistory.sourceCandidateIds],
                },
              }
            : {}),
          sourceCandidates: sourceCandidates.map(candidate => ({ ...candidate })),
          recipeSourceCandidates: recipeSourceCandidates.map(candidate => ({ ...candidate })),
        };
        setComparisonRuntimeBaselineReceipt(result.receipt);
        return true;
      })
      .catch(error => {
        setStatus(`실제 canvas 비교 기준선을 캡처하지 못했습니다. ${compactStatusError(error)}`);
        return false;
      })
      .finally(() => {
        comparisonBaselineCapturePromiseRef.current = null;
      });
    comparisonBaselineCapturePromiseRef.current = pending;
    return pending;
  }, [
    activePreviewVariantId,
    activeVariantPreviewHistory,
    recipeSourceCandidates,
    sourceCandidates,
  ]);

  const releaseComparisonRuntimeBaseline = useCallback(async () => {
    const session = comparisonRuntimeBaselineRef.current;
    if (!session) return true;
    const result = await variantPreviewSessionRef.current?.releaseBaseline(session.receipt);
    if (!result?.ok) {
      setStatus(result?.error ?? '비교 기준선 receipt를 해제하지 못했습니다.');
      return false;
    }
    comparisonRuntimeBaselineRef.current = undefined;
    setComparisonRuntimeBaselineReceipt(undefined);
    return true;
  }, []);

  useEffect(() => {
    if (!galleryOpen) return;
    void captureComparisonRuntimeBaseline();
  }, [captureComparisonRuntimeBaseline, galleryOpen]);

  useEffect(() => {
    if (galleryOpen) setLiveComparison(undefined);
  }, [galleryOpen]);

  useEffect(() => {
    if (activePreviewVariantId) return;
    setLiveComparison(current =>
      current?.state === 'preview' ? { ...current, state: 'baseline' } : current,
    );
  }, [activePreviewVariantId]);
  const clearVariantPreviewTracking = useCallback(
    (staleReason: 'preview-reset' | 'target-changed' | 'recipe-replaced') => {
      const active = activeVariantPreviewHistory;
      setActivePreviewVariantId(undefined);
      setActiveVariantPreviewHistory(undefined);
      if (!active) return;
      setSourceCandidates(current =>
        current
          .filter(candidate => !active.sourceCandidateIds.includes(candidate.id))
          .map(candidate =>
            active.kind === 'recipe' && candidate.operationKind === 'component-recipe'
              ? {
                  ...candidate,
                  status: 'blocked' as const,
                  reason:
                    'Recipe placement candidate is stale because its preview was reset. A new preview and approval are required.',
                }
              : candidate,
          ),
      );
      if (active.kind === 'recipe') {
        setRecipeSourceCandidates(current =>
          current.map(candidate =>
            candidate.status === 'approval-required'
              ? staleComponentRecipeSourceCandidate(candidate, staleReason)
              : candidate,
          ),
        );
      }
    },
    [activeVariantPreviewHistory],
  );
  const revertEditOperation = useCallback(
    (operationId: string) => {
      if (activeVariantPreviewHistory?.item.id !== operationId) {
        editOperationRevertRef.current(operationId);
        return;
      }
      void (async () => {
        const controller = variantPreviewSessionRef.current;
        if (!controller) {
          setStatus('시안 미리보기 세션이 준비되지 않아 되돌리지 못했습니다.');
          return;
        }
        const result = await controller.reset();
        if (!result.ok) {
          setStatus(result.error ?? '시안 미리보기를 되돌리지 못했습니다.');
          return;
        }
        clearVariantPreviewTracking('preview-reset');
        setStatus(`${activeVariantPreviewHistory.item.label}를 되돌렸습니다.`);
      })();
    },
    [activeVariantPreviewHistory, clearVariantPreviewTracking],
  );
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
        designEditorImage: imageLaunchPolicy,
        designValues,
      }),
    [
      appId,
      designValues,
      imageLaunchPolicy,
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
          setImageLaunchPolicy(snapshot.designEditorImage);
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
    async (target: PreviewSelectionTarget) => {
      const resetResult = await variantPreviewSessionRef.current?.reset();
      if (resetResult && !resetResult.ok) {
        setStatus(
          resetResult.error ?? '기존 시안 미리보기를 초기화하지 못해 대상 변경을 중단했습니다.',
        );
        return;
      }
      clearVariantPreviewTracking('target-changed');
      setRecipeSourceCandidates(current =>
        current.map(candidate => staleComponentRecipeSourceCandidate(candidate, 'target-changed')),
      );
      setSourceCandidates(current =>
        current.map(candidate =>
          candidate.operationKind === 'component-recipe'
            ? {
                ...candidate,
                status: 'blocked',
                reason:
                  'Recipe placement candidate is stale because the selected target changed. A new preview and approval are required.',
              }
            : candidate,
        ),
      );
      await releaseComparisonRuntimeBaseline();
      setGalleryOpen(false);
      setLiveComparison(undefined);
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
          setComponentRecipeVariants([]);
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
        setComponentRecipeVariants([]);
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
      setComponentRecipeVariants([]);
      setStatus(
        `${publicComponentLabel(resolvedSelection.target.nodeId, resolvedGroup?.label)} 선택됨.`,
      );
    },
    [
      clearVariantPreviewTracking,
      releaseComparisonRuntimeBaseline,
      selectedNodeId,
      snapshot?.model?.visibleControlGroups,
    ],
  );

  const selectAnatomyTarget = useCallback(
    async (targetId: string) => {
      const resetResult = await variantPreviewSessionRef.current?.reset();
      if (resetResult && !resetResult.ok) {
        setStatus(
          resetResult.error ?? '기존 시안 미리보기를 초기화하지 못해 대상 변경을 중단했습니다.',
        );
        return;
      }
      clearVariantPreviewTracking('target-changed');
      await releaseComparisonRuntimeBaseline();
      const graph = anatomyGraphForNode(selectedNodeId);
      const target = targetById(graph, targetId);
      if (!graph || !target) return;
      const parent = target.parentId ? targetById(graph, target.parentId) : null;
      setSelectedElementTargetId(target.id);
      setSelectedPreviewTarget(previewSelectionFromAnatomyTarget(target, parent ?? undefined));
      setSourceCandidates([]);
      setAiVariants([]);
      setComponentRecipeVariants([]);
      setGalleryOpen(false);
      setLiveComparison(undefined);
      setStatus(`${target.label} 선택됨.`);
    },
    [clearVariantPreviewTracking, releaseComparisonRuntimeBaseline, selectedNodeId],
  );

  const refresh = useCallback(async () => {
    if (!appId) {
      setSnapshot(null);
      setStatus('연결된 디자인 편집 애플리케이션이 없습니다.');
      return;
    }
    setLoading(true);
    setConversationHydrationState('loading');
    setStatus('디자인 편집 세션을 불러오는 중입니다...');
    try {
      const nextSnapshot = await loadDesignEditorSnapshot(commonInput);
      setSnapshot(nextSnapshot);
      const conversationSummary = nextSnapshot.conversations?.conversations;
      if (conversationSummary) {
        setConversationHydrationState('ready');
        if (conversationSummary.revision > conversationRevisionRef.current) {
          conversationRevisionRef.current = conversationSummary.revision;
        }
        const latestThread = [...conversationSummary.threads].sort((left, right) =>
          right.updatedAt.localeCompare(left.updatedAt),
        )[0];
        if (latestThread) {
          setConversationThreadId(latestThread.id);
          setConversationLatestTurnId(latestThread.turns[latestThread.turns.length - 1]?.id);
          setConversationMessages(
            latestThread.turns.flatMap(turn => [
              {
                id: turn.userMessage.id,
                role: 'user' as const,
                content: turn.userMessage.content,
                state: 'completed' as const,
                createdAt: Date.parse(turn.userMessage.createdAt),
              },
              {
                id: turn.assistantMessage.id,
                role: 'assistant' as const,
                content: turn.assistantMessage.content,
                state: turn.assistantState,
                createdAt: Date.parse(turn.assistantMessage.createdAt),
              },
            ]),
          );
          const interrupted = [...latestThread.turns]
            .reverse()
            .find(turn => turn.assistantState === 'queued');
          setInterruptedConversationTurn(
            interrupted
              ? {
                  threadId: latestThread.id,
                  turnId: interrupted.id,
                  turnRevision: interrupted.revision,
                  assistantMessageId: interrupted.assistantMessage.id,
                  userMessageId: interrupted.userMessage.id,
                  userMessageContent: interrupted.userMessage.content,
                }
              : undefined,
          );
          if (interrupted) {
            setConversationStatus(
              '이전 세션에서 중단된 대화가 있습니다. 다시 시도하면 기존 queued turn을 먼저 안전하게 종료합니다.',
            );
          }
        }
      } else {
        setConversationHydrationState('failed');
        const conversationFailure = nextSnapshot.loadFailures.find(
          failure => failure.capability === 'conversations',
        );
        setConversationStatus(
          conversationFailure?.message ??
            '저장된 대화 이력과 revision을 불러오지 못했습니다. 새로고침한 뒤 다시 시도하세요.',
        );
      }
      const latestConceptSet =
        nextSnapshot.conceptSets?.conceptSets.sets[
          nextSnapshot.conceptSets.conceptSets.sets.length - 1
        ];
      const conceptLineage =
        latestConceptSet && nextSnapshot.conceptSets
          ? projectDesignConceptLineage(
              nextSnapshot.conceptSets.conceptSets.sets,
              latestConceptSet.id,
            )
          : undefined;
      if (latestConceptSet) {
        setDirectionPlans(conceptLineage?.directions ?? latestConceptSet.directions);
        setImageConcepts(conceptLineage?.imageConcepts ?? latestConceptSet.imageConcepts);
        setGalleryGenerationState(latestConceptSet.generationState);
        setGalleryGenerationChannels(latestConceptSet.generationChannels);
        setImageGenerationMetrics(latestConceptSet.imageOperationRef?.generationMetrics);
        setImageCancellationEvidence(latestConceptSet.imageOperationRef?.cancellation);
      }
      if (nextSnapshot.conceptSets?.aiDesign?.variants) {
        const lineageVariantIds = new Set(conceptLineage?.executableVariantIds ?? []);
        setAiVariants(
          conceptLineage
            ? nextSnapshot.conceptSets.aiDesign.variants.filter(variant =>
                lineageVariantIds.has(variant.id),
              )
            : nextSnapshot.conceptSets.aiDesign.variants,
        );
      }
      const lineageRequestIds = new Set(conceptLineage?.requestIds ?? []);
      setComponentRecipeVariants(
        nextSnapshot.componentRecipes?.componentRecipes.variants.filter(
          variant =>
            variant.status !== 'discarded' &&
            (!selectedNodeId || variant.targetNodeId === selectedNodeId) &&
            (!conceptLineage || lineageRequestIds.has(variant.requestId)),
        ) ?? [],
      );
      const latestDirectionReference =
        nextSnapshot.directionReferences?.directionReferences.references[
          (nextSnapshot.directionReferences?.directionReferences.references.length ?? 1) - 1
        ];
      setSelectedDirectionReferenceId(latestDirectionReference?.imageConceptId);
      const firstNode = nextSnapshot.model?.visibleControlGroups[0]?.nodeId ?? '';
      setSelectedNodeId(current => current || firstNode);
      const optionalFailureCount = nextSnapshot.loadFailures.filter(
        failure => failure.capability !== 'conversations',
      ).length;
      setStatus(
        optionalFailureCount > 0
          ? `${appId}에서 편집 가능한 노드 ${nextSnapshot.model?.nodeCount ?? 0}개를 불러왔습니다. 부가 진단 ${optionalFailureCount}개는 사용할 수 없습니다.`
          : `${appId}에서 편집 가능한 노드 ${nextSnapshot.model?.nodeCount ?? 0}개를 불러왔습니다.`,
      );
    } catch (error) {
      setConversationHydrationState('failed');
      setStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setLoading(false);
    }
  }, [appId, commonInput, selectedNodeId]);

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
    async (requestText: string, sourceNote?: string, followUp?: DesignConceptFollowUpContext) => {
      if (!selectedGroup || !selectedVariantCompatible) {
        setConversationGenerationState('failed');
        setConversationStatus(
          selectedGroup
            ? '현재 대상은 안전한 시안 control registry에 아직 연결되지 않았습니다.'
            : '시안을 만들려면 먼저 캔버스에서 대상을 선택하세요.',
        );
        return;
      }
      if (generationActionPendingRef.current) {
        setStatus('이미 디자인 시안 생성 요청이 진행 중입니다.');
        return;
      }
      generationActionPendingRef.current = true;
      const generationActionId = createClientId('design-generation-action');
      setConversationGenerationState('planning');
      setStatus(`${selectedGroup.label} 디자인 대안을 생성하는 중입니다...`);
      const countPlan = planDesignConceptCount({
        requestedCount: requestedConceptCount(requestText),
        complexity: requestComplexity(requestText),
        explorationBreadth: requestBreadth(requestText),
      });
      const brief: DesignIdeationBrief = {
        schemaVersion: 'design-editor/ideation-brief/v1',
        request: requestText,
        targetSnapshot: {
          appId,
          nodeId: selectedGroup.nodeId,
          selector: selectedStableSelector ?? previewTargetSelector(selectedGroup.nodeId),
          targetId: selectedElementTarget?.id,
          targetKind: selectedElementKind,
          label: selectedDisplayLabel,
          propertyIds: selectedGroup.controls.map(control => control.id),
        },
        preserve:
          selectedGroup.nodeId === 'runtime-static-correlation'
            ? ['runtime data', 'labels', 'counts', 'chart points', 'user content']
            : ['runtime data', 'labels', 'counts', 'table rows', 'user content'],
        change: [requestText],
        avoid: ['source edits', 'invented runtime values', 'cosmetic duplicates'],
        usageContext: conversationMessages
          .slice(-6)
          .map(message => `${message.role}: ${message.content}`)
          .join('\n'),
        requestedCount: countPlan.targetCount,
        referenceArtifactIds: followUp?.selectedConcept?.imageReference
          ? [followUp.selectedConcept.imageReference.artifactRef]
          : undefined,
        followUp,
      };
      let structuredDirectionPlan:
        | Awaited<ReturnType<typeof requestStructuredDesignDirectionPlan>>
        | undefined;
      let structuredDirectionFailure: string | undefined;
      try {
        structuredDirectionPlan = await requestStructuredDesignDirectionPlan({
          ...commonInput,
          brief,
          targetCount: countPlan.targetCount,
        });
      } catch (error) {
        structuredDirectionFailure = error instanceof Error ? error.message : String(error);
      }
      const { directions, directionPlanning } = resolveStructuredDesignDirectionPlan({
        brief,
        targetCount: countPlan.targetCount,
        structuredPlan: structuredDirectionPlan,
        requestFailure: structuredDirectionFailure,
      });
      const generationPlan = {
        promptProfileVersion: DESIGN_PROMPT_PROFILE_VERSION,
        targetCount: countPlan.targetCount,
        batchSize: countPlan.batchSize,
        countReason: countPlan.reason,
        directionPlanning,
        directions,
        imageSpec: {
          purpose: 'work-reference' as const,
          aspectRatios: ['16:10', '4:3'],
          minLongEdge: 1280,
        },
        imagePromptPlan: await createDesignImagePromptPlan({
          requestId: generationActionId,
          brief,
          target: brief.targetSnapshot,
          directions,
          targetCount: countPlan.targetCount,
          aspectRatios: ['16:10', '4:3'],
        }),
        budget: {
          maxCandidates: countPlan.maximum,
          maxRegenerationRounds: 1 as const,
        },
      };
      setDirectionPlans(current =>
        followUp
          ? [
              ...new Map(
                [...current, ...directions].map(direction => [direction.id, direction] as const),
              ).values(),
            ]
          : directions,
      );
      setGalleryGenerationState('planned');
      setGalleryGenerationChannels(undefined);
      setConversationGenerationState('generating');
      const nextThreadId = conversationThreadId ?? createClientId('design-thread');
      const durableConversationRef =
        conversationThreadId && conversationLatestTurnId
          ? { threadId: conversationThreadId, turnId: conversationLatestTurnId }
          : {};
      setConversationThreadId(nextThreadId);
      const notes = [
        sourceNote ?? requestSourceNote,
        'Queued from apps/tools/design-editor AI variant UI. Source apply remains approval-gated.',
      ]
        .filter(Boolean)
        .join(' ');
      try {
        const queued = await enqueueAiDesignRequest({
          ...commonInput,
          requestText,
          targetNodeIds: [selectedGroup.nodeId],
          targetPropertyIds: selectedGroup.controls.map(control => control.id),
          targetOverlaySelectors: selectedStableSelector ? [selectedStableSelector] : [],
          selectedTargetLabel: selectedDisplayLabel,
          ...durableConversationRef,
          ideationBrief: brief,
          generationPlan,
          idempotencyKey: `enqueue:${generationActionId}`,
          notes,
        });
        const latestRequest = queued?.aiDesign.requests[queued.aiDesign.requests.length - 1]?.id;
        let generated = null;
        if (latestRequest) {
          const imageOperationId = createClientId('image-operation');
          activeImageOperationIdRef.current = imageOperationId;
          setActiveImageOperationId(imageOperationId);
          setGalleryGenerationState('generating');
          setImageCancellationEvidence(undefined);
          setGalleryGenerationChannels({
            executable: { state: 'generating' },
            image: { state: 'generating' },
          });
          setGalleryOpen(true);
          try {
            const proposalAttempt = await attemptOptionalVariantProposal({
              brief,
              target: {
                nodeId: selectedGroup.nodeId,
                label: selectedDisplayLabel ?? selectedGroup.label,
                targetKind: selectedElementKind,
              },
              requestedControlIds: selectedGroup.controls.map(control => control.id),
              directions,
              countPlan,
            });
            generated = await generateDesignVariants({
              ...commonInput,
              requestId: latestRequest,
              ...durableConversationRef,
              ideationBrief: brief,
              generationPlan,
              expectedRevision: followUp
                ? undefined
                : (snapshot?.conceptSets?.conceptSets.revision ?? 0),
              idempotencyKey: `generate:${generationActionId}`,
              imageOperationId,
              ...(proposalAttempt.status === 'available'
                ? { providerProposal: proposalAttempt.proposal }
                : {}),
              notes:
                proposalAttempt.status === 'available'
                  ? 'Generated from the frozen Design Editor ideation plan.'
                  : 'The local executable proposal was unavailable; image concept generation continues independently.',
            });
          } finally {
            if (activeImageOperationIdRef.current === imageOperationId) {
              activeImageOperationIdRef.current = undefined;
              setActiveImageOperationId(undefined);
              setImageCancellationPending(false);
            }
          }
        }
        const nextVariants = generated?.aiDesign.variants ?? queued?.aiDesign.variants ?? [];
        const latestConceptSet =
          generated?.conceptSets?.sets[(generated.conceptSets?.sets.length ?? 1) - 1];
        const conceptLineage =
          latestConceptSet && generated?.conceptSets
            ? projectDesignConceptLineage(generated.conceptSets.sets, latestConceptSet.id)
            : undefined;
        const lineageVariantIds = new Set(conceptLineage?.executableVariantIds ?? []);
        const currentVariants = conceptLineage
          ? nextVariants.filter(variant => lineageVariantIds.has(variant.id))
          : latestRequest
            ? nextVariants.filter(variant => variant.requestId === latestRequest)
            : [];
        if (
          conversationThreadId &&
          conversationLatestTurnId &&
          latestConceptSet &&
          generated?.commandResult
        ) {
          const linked = await linkDesignConversationVariantSet({
            ...commonInput,
            expectedRevision: conversationRevisionRef.current,
            idempotencyKey: `${conversationThreadId}:${conversationLatestTurnId}:${latestConceptSet.id}:link`,
            threadId: conversationThreadId,
            turnId: conversationLatestTurnId,
            conceptSetId: latestConceptSet.id,
            conceptSetArtifactRevision: generated.commandResult.revision,
            planFingerprint: latestConceptSet.planFingerprint,
            requestId: latestConceptSet.requestId,
            notes: 'Linked from the Design Editor concept generation result.',
          });
          if (linked?.commandResult) {
            conversationRevisionRef.current = linked.commandResult.revision;
          }
        }
        setAiVariants(currentVariants);
        setImageConcepts(conceptLineage?.imageConcepts ?? latestConceptSet?.imageConcepts ?? []);
        setDirectionPlans(conceptLineage?.directions ?? latestConceptSet?.directions ?? directions);
        const conceptState = latestConceptSet?.generationState ?? 'unavailable';
        setGalleryGenerationState(conceptState);
        setGalleryGenerationChannels(latestConceptSet?.generationChannels);
        setImageGenerationMetrics(latestConceptSet?.imageOperationRef?.generationMetrics);
        setImageCancellationEvidence(latestConceptSet?.imageOperationRef?.cancellation);
        setConversationGenerationState(conversationGenerationStateFromConcept(conceptState));
        let currentRecipeVariants: ComponentRecipeVariant[] = [];
        let recipeGenerationNote = '';
        if (latestRequest && selectedGroup.nodeId === 'runtime-static-correlation') {
          try {
            const previewSnapshot =
              await variantPreviewSessionRef.current?.refreshPlacementSnapshot();
            const executableCatalog =
              previewSnapshot?.componentRecipes.filter(
                recipe =>
                  recipe.proposalOnly === false &&
                  recipe.executionPolicy === 'state-driven-preview',
              ) ?? [];
            if (!previewSnapshot || executableCatalog.length === 0) {
              throw new Error('preview host가 실행 가능한 component recipe를 제공하지 않습니다.');
            }
            const manifest = await loadVerifiedComponentRecipeRegistryManifest({
              previewUrl,
              catalog: executableCatalog,
            });
            await publishComponentRecipeRegistryManifest({
              ...commonInput,
              manifest,
              idempotencyKey: `registry:${manifest.manifestHash}`,
              notes: 'Published from the live preview host registry projection.',
            });
            const recipeResult = await generateComponentRecipeVariants({
              ...commonInput,
              requestId: latestRequest,
              allowedRecipeIds: manifest.recipes
                .filter(recipe => recipe.targetNodeId === selectedGroup.nodeId)
                .map(recipe => recipe.recipeId),
              expectedRevision: snapshot?.componentRecipes?.componentRecipes.revision ?? 0,
              idempotencyKey: `component-recipes:${generationActionId}`,
              notes: 'Generated from the frozen direction plan and live registry pin.',
            });
            currentRecipeVariants =
              recipeResult?.componentRecipes.variants.filter(
                variant => variant.requestId === latestRequest && variant.status !== 'discarded',
              ) ?? [];
            recipeGenerationNote = ` · 구조 recipe ${currentRecipeVariants.length}개`;
          } catch (error) {
            recipeGenerationNote = ` · 구조 recipe 미생성 (${compactStatusError(error)})`;
          }
        }
        setComponentRecipeVariants(current =>
          followUp
            ? [
                ...new Map(
                  [...current, ...currentRecipeVariants].map(variant => [variant.id, variant]),
                ).values(),
              ]
            : currentRecipeVariants,
        );
        setGalleryOpen(true);
        await refresh();
        setStatus(
          currentVariants.length
            ? `${selectedGroup.label} 실행 가능한 style 시안 ${currentVariants.length}개${recipeGenerationNote}를 준비했습니다. 이미지 시안 연결 상태는 갤러리에서 확인하세요.`
            : `${selectedGroup.label} 시안 요청 결과를 갤러리에 표시했습니다: ${conceptState}.`,
        );
        setConversationStatus(
          currentVariants.length
            ? `실행 가능한 style ${currentVariants.length}개${recipeGenerationNote} · 참고 이미지 ${conceptLineage?.imageConcepts.length ?? latestConceptSet?.imageConcepts.length ?? 0}개`
            : generationStateKorean(conceptState),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        setConversationGenerationState('failed');
        setGalleryGenerationState('failed');
        setConversationStatus(message);
        setStatus(message);
        setGalleryOpen(true);
      } finally {
        generationActionPendingRef.current = false;
      }
    },
    [
      appId,
      commonInput,
      conversationMessages,
      conversationLatestTurnId,
      conversationThreadId,
      refresh,
      requestSourceNote,
      selectedDisplayLabel,
      selectedElementTarget?.id,
      selectedElementKind,
      selectedGroup,
      selectedStableSelector,
      selectedVariantCompatible,
      previewUrl,
      snapshot?.componentRecipes?.componentRecipes.revision,
      snapshot?.conceptSets?.conceptSets.revision,
    ],
  );

  const applyVariantPreview = useCallback(async (variant: AiDesignVariant) => {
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
    const controller = variantPreviewSessionRef.current;
    if (!controller) {
      return {
        ok: false,
        operationIds: [],
        error: '미리보기 세션이 아직 준비되지 않았습니다.',
      };
    }
    return controller.apply(request);
  }, []);

  const prepareVariantPreviewSwitch = useCallback(async () => {
    const controller = variantPreviewSessionRef.current;
    if (!controller) {
      return {
        ok: false as const,
        error: '미리보기 세션이 아직 준비되지 않았습니다.',
      };
    }
    if ((galleryOpen || liveComparison) && !(await captureComparisonRuntimeBaseline())) {
      return {
        ok: false as const,
        error: '실제 canvas 비교 기준선을 고정하지 못해 시안 전환을 중단했습니다.',
      };
    }
    const reset = await controller.reset();
    if (!reset.ok) {
      return {
        ok: false as const,
        error: reset.error ?? '기존 시안 미리보기를 초기화하지 못했습니다.',
      };
    }
    clearVariantPreviewTracking('recipe-replaced');
    return { ok: true as const, controller };
  }, [captureComparisonRuntimeBaseline, clearVariantPreviewTracking, galleryOpen, liveComparison]);

  const previewVariant = useCallback(
    async (variant: AiDesignVariant, placementProvenance?: PlacementProvenance) => {
      const eligibility = variantExecutionEligibility(variant);
      if (!eligibility.eligible) {
        setStatus(
          `이 시안은 현재 안전 검증을 통과하지 않아 미리보기를 실행할 수 없습니다 (${eligibility.reason}).`,
        );
        return false;
      }
      setVariantBusy(variant.id);
      setStatus(`${variant.title} 미리보기를 적용하는 중입니다...`);
      let hostPreviewApplied = false;
      try {
        const prepared = await prepareVariantPreviewSwitch();
        if (!prepared.ok) {
          setStatus(prepared.error);
          return false;
        }
        const previewResult = await applyVariantPreview(variant);
        if (!previewResult.ok) {
          setStatus(previewResult.error ?? `${variant.title} 미리보기를 적용하지 못했습니다.`);
          return false;
        }
        hostPreviewApplied = true;
        if (placementProvenance) {
          setSourceCandidates(current => attachPlacementProvenance(current, placementProvenance));
        }
        const result = await previewDesignVariant({
          ...commonInput,
          requestId: variant.requestId,
          variantId: variant.id,
          notes: 'Previewed from apps/tools/design-editor UI.',
        });
        setActivePreviewVariantId(variant.id);
        setActiveVariantPreviewHistory({
          item: {
            id: variantPreviewHistoryId(variant.id),
            label: `시안 미리보기 · ${variant.title}`,
            detail: `${variant.targetSelector} · operation ${variant.operations.length}개${
              placementProvenance
                ? ` · placement ${placementProvenance.integrityHash.slice(0, 19)}…`
                : ''
            }`,
            strategy: placementProvenance
              ? 'registered-style-retarget'
              : 'reversible-style-preview',
          },
          kind: 'control',
          sourceCandidateIds: variant.operations.map(
            (_, index) => `candidate-${variant.id}-${index}`,
          ),
        });
        setAiVariants(
          result?.aiDesign.variants.filter(
            candidate => candidate.targetNodeId === variant.targetNodeId,
          ) ?? aiVariants,
        );
        setStatus(`미리보기를 적용했습니다: ${variant.title}.`);
        return true;
      } catch (error) {
        const recordFailure = compactStatusError(error);
        if (hostPreviewApplied) {
          const rollback = await variantPreviewSessionRef.current?.reset();
          if (!rollback?.ok) {
            setActivePreviewVariantId(variant.id);
            setActiveVariantPreviewHistory({
              item: {
                id: variantPreviewHistoryId(variant.id),
                label: `기록 실패 시안 미리보기 · ${variant.title}`,
                detail: `${variant.targetSelector} · durable record 실패 · 수동 되돌리기 필요`,
                strategy: 'reversible-style-preview-dirty',
              },
              kind: 'control',
              sourceCandidateIds: variant.operations.map(
                (_, index) => `candidate-${variant.id}-${index}`,
              ),
            });
            setStatus(
              `${variant.title} 기록에 실패했고 미리보기 rollback도 실패했습니다. 편집 이력에서 다시 되돌리세요. ${recordFailure}`,
            );
            return false;
          }
        }
        setStatus(`${variant.title} 미리보기에 실패했습니다. ${recordFailure}`);
        return false;
      } finally {
        setVariantBusy(undefined);
      }
    },
    [aiVariants, applyVariantPreview, commonInput, prepareVariantPreviewSwitch],
  );

  const previewImageConcept = useCallback(
    async (concept: DesignImageConcept) => {
      if (selectedElementKind !== 'image' || !selectedGroup || !selectedSelector) {
        setStatus('생성 이미지를 교체 미리보기하려면 캔버스에서 실제 이미지 요소를 선택하세요.');
        return false;
      }
      const source = designImageSource(concept, runId);
      setVariantBusy(concept.id);
      setStatus(`${concept.title} 이미지를 현재 이미지 요소에 미리보기하는 중입니다...`);
      try {
        const prepared = await prepareVariantPreviewSwitch();
        if (!prepared.ok) {
          setStatus(prepared.error);
          return false;
        }
        const result = await prepared.controller.apply({
          nodeId: selectedGroup.nodeId,
          controlId: `image-concept-preview-${concept.id}`,
          label: concept.title,
          operations: [
            {
              id: `image-concept-replace-${concept.id}`,
              kind: 'attribute-toggle',
              nodeId: selectedGroup.nodeId,
              selector: selectedSelector,
              property: 'src',
              value: source,
              editMetadata: {
                strategy: 'asset-replace',
              },
            },
          ],
        });
        if (!result.ok) {
          setStatus(result.error ?? `${concept.title} 이미지 미리보기를 적용하지 못했습니다.`);
          return false;
        }
        setActivePreviewVariantId(concept.id);
        setActiveVariantPreviewHistory({
          item: {
            id: variantPreviewHistoryId(concept.id),
            label: `이미지 시안 미리보기 · ${concept.title}`,
            detail: selectedSelector,
            strategy: 'asset-replace',
          },
          kind: 'control',
          sourceCandidateIds: [`candidate-image-concept-replace-${concept.id}`],
        });
        setStatus(`${concept.title} 이미지를 미리보기했습니다. 원본과 소스는 변경되지 않았습니다.`);
        return true;
      } catch (error) {
        setStatus(`${concept.title} 이미지 미리보기에 실패했습니다. ${compactStatusError(error)}`);
        return false;
      } finally {
        setVariantBusy(undefined);
      }
    },
    [prepareVariantPreviewSwitch, runId, selectedElementKind, selectedGroup, selectedSelector],
  );

  const previewRecipeVariant = useCallback(
    async (
      variant: ComponentRecipeVariant,
      placement?: { zoneId: string; intent: PlacementIntent },
    ) => {
      setVariantBusy(variant.id);
      setStatus(`${variant.title} recipe 미리보기를 적용하는 중입니다...`);
      try {
        const compiled = await componentRecipePreviewCandidate(variant);
        if (!compiled.executable) {
          const error = `이 recipe는 실행할 수 없습니다: ${compiled.reason}.`;
          setStatus(error);
          return { ok: false as const, error };
        }
        const prepared = await prepareVariantPreviewSwitch();
        if (!prepared.ok) {
          setStatus(prepared.error);
          return { ok: false as const, error: prepared.error };
        }
        const controller = prepared.controller;
        const previewSnapshot =
          controller &&
          (placement
            ? controller.placementSnapshot()
            : await controller.refreshPlacementSnapshot());
        if (!controller || !previewSnapshot) {
          const error = '미리보기 호스트의 component recipe 기능을 확인할 수 없습니다.';
          setStatus(error);
          return { ok: false as const, error };
        }
        const descriptor = previewSnapshot.componentRecipes.find(
          recipe =>
            recipe.proposalOnly === false &&
            recipe.recipeId === compiled.candidate.recipeId &&
            recipe.recipeRevision === compiled.candidate.recipeRevision &&
            recipe.recipeHash === compiled.candidate.recipeHash &&
            recipe.requiredCapability === compiled.candidate.requiredCapability,
        );
        const zone = placement
          ? previewSnapshot.dropZones.find(candidate => candidate.id === placement.zoneId)
          : previewSnapshot.dropZones.find(
              candidate =>
                candidate.selector === variant.targetSelector &&
                candidate.accepts.includes(compiled.candidate.requiredCapability) &&
                candidate.modes.includes('replace'),
            );
        if (!descriptor || !zone) {
          const error = '현재 preview registry와 일치하는 recipe 배치 대상을 찾지 못했습니다.';
          setStatus(error);
          return { ok: false as const, error };
        }
        const intent: PlacementIntent = placement?.intent ?? {
          mode: 'replace',
          containerTargetId: zone.id,
          anchorTargetId: zone.id,
          normalizedPoint: { x: 0.5, y: 0.5 },
          requiredCapability: compiled.candidate.requiredCapability,
          layoutContextRevision: previewSnapshot.layoutContextRevision,
        };
        const result = await controller.applyComponentRecipe({
          candidate: compiled.candidate,
          zoneId: zone.id,
          mode: 'replace',
          placementIntent: intent,
        });
        if (!result.ok) {
          const error = result.error ?? `${variant.title} recipe 미리보기를 적용하지 못했습니다.`;
          setStatus(error);
          return { ok: false as const, error };
        }
        setActivePreviewVariantId(variant.id);
        setActiveVariantPreviewHistory({
          item: {
            id: variantPreviewHistoryId(variant.id),
            label: `Recipe 시안 미리보기 · ${variant.title}`,
            detail: `${zone.selector} · ${compiled.candidate.recipeId}`,
            strategy: 'component-recipe-replace',
          },
          kind: 'recipe',
          sourceCandidateIds: [],
        });
        setStatus(
          `${variant.title} recipe를 React 상태 기반 미리보기로 적용했습니다. DOM과 소스는 변경하지 않았습니다.`,
        );
        return {
          ok: true as const,
          receipt: result.receipt!,
          previewCandidate: compiled.candidate,
          zone,
          intent,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        setStatus(message);
        return { ok: false as const, error: message };
      } finally {
        setVariantBusy(undefined);
      }
    },
    [prepareVariantPreviewSwitch],
  );

  const updateActivePlacement = useCallback((next?: ActiveVariantPlacement) => {
    activePlacementRef.current = next;
    setActivePlacement(next);
  }, []);

  const placementVariantSetRef = useCallback(
    (variant: AiDesignVariant | ComponentRecipeVariant): PlacementVariantSetRef => {
      const summary = snapshot?.conceptSets?.conceptSets;
      const conceptSet = [...(summary?.sets ?? [])]
        .reverse()
        .find(
          candidate =>
            candidate.requestId === variant.requestId &&
            (candidate.executableVariantIds.includes(variant.id) ||
              ('kind' in variant && variant.kind === 'component-recipe')),
        );
      return {
        ...(conceptSet ? { conceptSetId: conceptSet.id } : {}),
        artifactRevision: summary?.revision ?? 0,
        ...(conceptSet?.planFingerprint ? { planFingerprint: conceptSet.planFingerprint } : {}),
        requestId: variant.requestId,
      };
    },
    [snapshot?.conceptSets?.conceptSets],
  );

  const preparePendingPlacementPointer = useCallback((origin: PlacementPointerOrigin) => {
    pendingPlacementPointerRef.current?.release();
    const pending = trackPendingPlacementPointer(origin);
    pendingPlacementPointerRef.current = pending;
    return pending;
  }, []);

  const releasePendingPlacementPointer = useCallback(
    (pending: PendingPlacementPointerLifecycle) => {
      pending.release();
      if (pendingPlacementPointerRef.current === pending) {
        pendingPlacementPointerRef.current = undefined;
      }
    },
    [],
  );

  const stopIfPointerEndedBeforePlacementLayer = useCallback(
    (pending?: PendingPlacementPointerLifecycle) => {
      const termination = pending?.termination();
      if (!termination) return false;
      setGalleryOpen(true);
      setStatus(
        termination.kind === 'pointer-cancel'
          ? '배치 준비 중 시작 포인터가 취소되어 시안을 적용하지 않았습니다.'
          : '배치 준비가 끝나기 전에 시작 포인터를 놓아 시안을 적용하지 않았습니다. 다시 드래그해 주세요.',
      );
      return true;
    },
    [],
  );

  useEffect(
    () => () => {
      pendingPlacementPointerRef.current?.release();
      pendingPlacementPointerRef.current = undefined;
    },
    [],
  );

  const selectKeyboardPlacementTarget = useCallback(
    (direction: 'previous' | 'next') => {
      const active = activePlacementRef.current;
      if (!active || active.inputMethod !== 'keyboard' || active.keyboardTargets.length === 0) {
        return;
      }
      const currentIndex = active.keyboardTargetIndex ?? 0;
      const delta = direction === 'previous' ? -1 : 1;
      const nextIndex =
        (currentIndex + delta + active.keyboardTargets.length) % active.keyboardTargets.length;
      updateActivePlacement(targetKeyboardPlacement(active, nextIndex));
    },
    [updateActivePlacement],
  );

  const hitTestPlacementAt = useCallback(
    async (point: { clientX: number; clientY: number }) => {
      const active = activePlacementRef.current;
      const controller = variantPreviewSessionRef.current;
      if (!active || !controller) return active;
      const sequence = ++placementHitSequenceRef.current;
      const hit = await controller.hitTestPlacement({
        ...point,
        candidate: {
          kind: active.kind === 'recipe' ? 'component-recipe' : 'executable-variant',
          requiredCapability: active.candidate.requiredCapability,
        },
        mode: 'replace',
        frozenLayoutContextRevision: active.session.frozenLayoutContextRevision,
      });
      if (
        sequence !== placementHitSequenceRef.current ||
        activePlacementRef.current?.session.id !== active.session.id
      ) {
        return activePlacementRef.current;
      }

      const base: ActiveVariantPlacement = {
        ...active,
        pointer: { x: point.clientX, y: point.clientY },
        compatible: false,
        target: undefined,
        indicatorRect: hit.indicatorRect,
      };
      if (!hit.target?.compatible) {
        const next = {
          ...base,
          feedback: placementHitReasonMessage(hit.reason),
        };
        updateActivePlacement(next);
        return next;
      }

      const snapshot = controller.placementSnapshot();
      const zone = snapshot?.dropZones.find(candidate => candidate.id === hit.target?.zoneId);
      if (!snapshot || !zone) {
        const next = { ...base, feedback: '등록된 배치 대상을 다시 확인해 주세요.' };
        updateActivePlacement(next);
        return next;
      }
      const target: PlacementDropTarget = {
        zoneId: zone.id,
        targetId: active.kind === 'recipe' ? zone.id : targetIdFromDropZone(zone.id),
        selector: zone.selector,
        targetKind: zone.targetKind,
        accepts: zone.accepts,
        modes: zone.modes,
        placementPolicy: 'reversible-preview',
        layoutContextRevision: hit.layoutContextRevision,
      };
      const targeted = targetPlacementSession({
        session: active.session,
        candidate: active.candidate,
        target,
        currentLayoutContextRevision: hit.layoutContextRevision,
        normalizedPoint: hit.normalizedPoint,
        requestedMode: 'replace',
      });
      if (!targeted.ok) {
        const next = {
          ...base,
          session: targeted.session,
          feedback:
            targeted.reason === 'candidate-session-mismatch' ||
            targeted.reason === 'session-not-dragging'
              ? '배치 세션이 더 이상 유효하지 않습니다.'
              : placementReasonMessage(targeted.reason),
        };
        updateActivePlacement(next);
        return next;
      }

      const next: ActiveVariantPlacement = {
        ...base,
        session: targeted.session,
        compatible: true,
        target,
        feedback:
          targeted.decision.disposition === 'reversible-preview'
            ? `${active.variant.title}을 이 위치에 미리볼 수 있습니다.`
            : '구조 변경이 필요한 배치이므로 제안으로만 보관됩니다.',
      };
      updateActivePlacement(next);
      return next;
    },
    [updateActivePlacement],
  );

  const beginVariantPlacement = useCallback(
    async (
      variant: AiDesignVariant,
      point: { clientX: number; clientY: number },
      inputMethod: 'pointer' | 'keyboard',
      initiatingPointer?: PlacementPointerOrigin,
    ) => {
      const pendingPointer =
        inputMethod === 'pointer' && initiatingPointer
          ? preparePendingPlacementPointer(initiatingPointer)
          : undefined;
      if (inputMethod === 'pointer' && !pendingPointer) {
        setStatus('시작 포인터 신원을 확인할 수 없어 시안 배치를 시작하지 않았습니다.');
        setGalleryOpen(true);
        return;
      }
      setGalleryOpen(false);
      let transferredToPlacementLayer = false;
      try {
        const eligibility = variantExecutionEligibility(variant);
        const controller = variantPreviewSessionRef.current;
        const requiredCapability = styleVariantPlacementCapability(variant.targetNodeId);
        if (!eligibility.eligible || !controller) {
          setStatus(
            !eligibility.eligible
              ? '안전 검증을 통과한 실행 가능한 시안만 캔버스에 배치할 수 있습니다.'
              : '미리보기 호스트가 호환 배치 기능을 제공하지 않습니다.',
          );
          setGalleryOpen(true);
          return;
        }
        const resetResult = await controller.reset();
        if (!resetResult.ok) {
          setStatus(
            resetResult.error ?? '기존 미리보기를 초기화하지 못해 배치를 시작하지 않았습니다.',
          );
          setGalleryOpen(true);
          return;
        }
        clearVariantPreviewTracking('recipe-replaced');
        if (stopIfPointerEndedBeforePlacementLayer(pendingPointer)) return;
        const snapshot = await controller.refreshPlacementSnapshot();
        if (stopIfPointerEndedBeforePlacementLayer(pendingPointer)) return;
        if (!snapshot) {
          setStatus('미리보기 호스트가 호환 배치 기능을 제공하지 않습니다.');
          setGalleryOpen(true);
          return;
        }
        if (!snapshot.dropZones.some(zone => zone.accepts.includes(requiredCapability))) {
          setStatus('이 시안을 받을 수 있도록 등록된 캔버스 위치가 없습니다.');
          setGalleryOpen(true);
          return;
        }

        const candidate: PlacementCandidate = {
          id: variant.id,
          kind: 'executable-style',
          originalTargetId: variant.targetNodeId,
          requiredCapability,
          supportedModes: ['replace'],
          preferredModes: ['replace'],
          retargetPolicy: 'registered-compatible-target',
          executionPolicy: 'reversible-style-preview',
        };
        const session = beginPlacementSession({
          id: createClientId('placement'),
          candidateId: candidate.id,
          layoutContextRevision: snapshot.layoutContextRevision,
        });
        const keyboardTargets =
          inputMethod === 'keyboard'
            ? registeredKeyboardTargets(
                snapshot.dropZones,
                'style',
                requiredCapability,
                snapshot.layoutContextRevision,
              )
            : [];
        if (inputMethod === 'keyboard' && keyboardTargets.length === 0) {
          setStatus(
            '이 시안의 검증된 selector와 일치하는 키보드 배치 위치가 없습니다. 캔버스를 새로고침한 뒤 다시 시도해 주세요.',
          );
          setGalleryOpen(true);
          return;
        }
        const initial: ActiveVariantPlacement = {
          kind: 'style',
          inputMethod,
          variant,
          candidate,
          session,
          pointer: { x: point.clientX, y: point.clientY },
          initiatingPointer,
          feedback:
            inputMethod === 'keyboard'
              ? '등록된 캔버스 위치를 키보드로 선택하세요.'
              : '캔버스의 호환 위치로 드래그하세요.',
          compatible: false,
          keyboardTargets,
        };
        const next = inputMethod === 'keyboard' ? targetKeyboardPlacement(initial, 0) : initial;
        updateActivePlacement(next);
        transferredToPlacementLayer = inputMethod === 'pointer';
        setGalleryOpen(false);
        setStatus(
          inputMethod === 'keyboard'
            ? `${variant.title}의 등록된 배치 위치를 키보드로 선택하는 중입니다.`
            : `${variant.title} 배치 위치를 찾는 중입니다.`,
        );
        placementResetPromiseRef.current = null;
        if (inputMethod === 'pointer') await hitTestPlacementAt(point);
      } finally {
        if (pendingPointer && !transferredToPlacementLayer) {
          releasePendingPlacementPointer(pendingPointer);
        }
      }
    },
    [
      clearVariantPreviewTracking,
      hitTestPlacementAt,
      preparePendingPlacementPointer,
      releasePendingPlacementPointer,
      stopIfPointerEndedBeforePlacementLayer,
      updateActivePlacement,
    ],
  );

  const beginRecipePlacement = useCallback(
    async (
      variant: ComponentRecipeVariant,
      point: { clientX: number; clientY: number },
      inputMethod: 'pointer' | 'keyboard',
      initiatingPointer?: PlacementPointerOrigin,
    ) => {
      const pendingPointer =
        inputMethod === 'pointer' && initiatingPointer
          ? preparePendingPlacementPointer(initiatingPointer)
          : undefined;
      if (inputMethod === 'pointer' && !pendingPointer) {
        setStatus('시작 포인터 신원을 확인할 수 없어 recipe 배치를 시작하지 않았습니다.');
        setGalleryOpen(true);
        return;
      }
      setGalleryOpen(false);
      let transferredToPlacementLayer = false;
      try {
        const controller = variantPreviewSessionRef.current;
        const compiled = await componentRecipePreviewCandidate(variant);
        const proposalOnly = variant.previewDisposition === 'proposal-only';
        if (stopIfPointerEndedBeforePlacementLayer(pendingPointer)) return;
        if ((!proposalOnly && !compiled.executable) || !controller) {
          setStatus(
            !controller
              ? '미리보기 호스트가 component recipe 배치 기능을 제공하지 않습니다.'
              : `이 recipe는 실행 가능한 배치로 검증되지 않았습니다: ${
                  compiled.executable ? 'proposal-only' : compiled.reason
                }.`,
          );
          setGalleryOpen(true);
          return;
        }
        if (!proposalOnly) {
          const resetResult = await controller.reset();
          if (!resetResult.ok) {
            setStatus(
              resetResult.error ?? '기존 미리보기를 초기화하지 못해 배치를 시작하지 않았습니다.',
            );
            setGalleryOpen(true);
            return;
          }
          clearVariantPreviewTracking('recipe-replaced');
        }
        if (stopIfPointerEndedBeforePlacementLayer(pendingPointer)) return;
        const snapshot = await controller.refreshPlacementSnapshot();
        if (stopIfPointerEndedBeforePlacementLayer(pendingPointer)) return;
        const requiredCapability = variant.recipeRef.placementCapability;
        const descriptor =
          compiled.executable &&
          snapshot?.componentRecipes.find(
            recipe =>
              recipe.proposalOnly === false &&
              recipe.recipeId === compiled.candidate.recipeId &&
              recipe.recipeRevision === compiled.candidate.recipeRevision &&
              recipe.recipeHash === compiled.candidate.recipeHash,
          );
        if (
          !snapshot ||
          (!proposalOnly && !descriptor) ||
          !snapshot.dropZones.some(zone => zone.accepts.includes(requiredCapability))
        ) {
          setStatus('현재 preview registry와 일치하는 recipe 배치 위치가 없습니다.');
          setGalleryOpen(true);
          return;
        }
        const candidate: PlacementCandidate = {
          id: variant.id,
          kind: 'component-recipe',
          originalTargetId: variant.targetNodeId,
          requiredCapability,
          supportedModes: ['replace'],
          preferredModes: ['replace'],
          retargetPolicy: 'registered-compatible-target',
          executionPolicy: proposalOnly ? 'proposal-only' : 'state-driven-recipe-preview',
        };
        const session = beginPlacementSession({
          id: createClientId('recipe-placement'),
          candidateId: candidate.id,
          layoutContextRevision: snapshot.layoutContextRevision,
        });
        const keyboardTargets =
          inputMethod === 'keyboard'
            ? registeredKeyboardTargets(
                snapshot.dropZones,
                'recipe',
                requiredCapability,
                snapshot.layoutContextRevision,
              )
            : [];
        if (inputMethod === 'keyboard' && keyboardTargets.length === 0) {
          setStatus(
            '이 recipe의 검증된 selector와 일치하는 키보드 배치 위치가 없습니다. 캔버스를 새로고침한 뒤 다시 시도해 주세요.',
          );
          setGalleryOpen(true);
          return;
        }
        const initial: ActiveVariantPlacement = {
          kind: 'recipe',
          inputMethod,
          variant,
          recipePreviewCandidate: compiled.executable ? compiled.candidate : undefined,
          candidate,
          session,
          pointer: { x: point.clientX, y: point.clientY },
          initiatingPointer,
          feedback:
            inputMethod === 'keyboard'
              ? proposalOnly
                ? '제안으로 보관할 등록 component 위치를 키보드로 선택하세요.'
                : '등록된 component 위치를 키보드로 선택하세요.'
              : proposalOnly
                ? '제안으로 보관할 호환 component 위치로 드래그하세요.'
                : '캔버스의 호환 component 위치로 드래그하세요.',
          compatible: false,
          keyboardTargets,
        };
        updateActivePlacement(
          inputMethod === 'keyboard' ? targetKeyboardPlacement(initial, 0) : initial,
        );
        transferredToPlacementLayer = inputMethod === 'pointer';
        setGalleryOpen(false);
        setStatus(
          inputMethod === 'keyboard'
            ? `${variant.title} recipe의 등록된 배치${proposalOnly ? ' 제안' : ''} 위치를 키보드로 선택하는 중입니다.`
            : `${variant.title} recipe 배치${proposalOnly ? ' 제안' : ''} 위치를 찾는 중입니다.`,
        );
        placementResetPromiseRef.current = null;
        if (inputMethod === 'pointer') await hitTestPlacementAt(point);
      } finally {
        if (pendingPointer && !transferredToPlacementLayer) {
          releasePendingPlacementPointer(pendingPointer);
        }
      }
    },
    [
      clearVariantPreviewTracking,
      hitTestPlacementAt,
      preparePendingPlacementPointer,
      releasePendingPlacementPointer,
      stopIfPointerEndedBeforePlacementLayer,
      updateActivePlacement,
    ],
  );

  const cancelVariantPlacement = useCallback(
    (reason: 'pointer-cancel' | 'escape') => {
      const active = activePlacementRef.current;
      if (!active) return;
      cancelPlacementSession(active.session, reason);
      updateActivePlacement(undefined);
      setGalleryOpen(true);
      setStatus('시안 배치를 취소했습니다. 소스나 미리보기는 변경되지 않았습니다.');
    },
    [updateActivePlacement],
  );

  const finishVariantPlacement = useCallback(
    async (point?: { clientX: number; clientY: number }) => {
      const latest = point ? await hitTestPlacementAt(point) : activePlacementRef.current;
      if (!latest) return;
      const resetResult = await placementResetPromiseRef.current;
      placementResetPromiseRef.current = null;
      if (resetResult && !resetResult.ok) {
        updateActivePlacement(undefined);
        setGalleryOpen(true);
        setStatus(resetResult.error ?? '기존 미리보기를 초기화하지 못해 배치를 중단했습니다.');
        return;
      }
      const controller = variantPreviewSessionRef.current;
      const finalSnapshot = await controller?.refreshPlacementSnapshot();
      const finalZone = finalSnapshot?.dropZones.find(zone => zone.id === latest.target?.zoneId);
      if (
        !finalSnapshot ||
        finalSnapshot.layoutContextRevision !== latest.session.frozenLayoutContextRevision ||
        !finalZone ||
        finalZone.selector !== latest.target?.selector ||
        !finalZone.accepts.includes(latest.candidate.requiredCapability) ||
        !finalZone.modes.includes('replace')
      ) {
        updateActivePlacement(undefined);
        setGalleryOpen(true);
        setStatus(
          '배치 중 캔버스 registry 또는 layout revision이 변경되어 시안을 적용하지 않았습니다.',
        );
        return;
      }
      const committed = commitPlacementSession(latest.session);
      if (!committed.ok || !latest.compatible || !latest.target) {
        updateActivePlacement(undefined);
        setGalleryOpen(true);
        setStatus('호환되는 배치 위치를 선택하지 않아 시안을 적용하지 않았습니다.');
        return;
      }
      const placementTarget = latest.target;

      updateActivePlacement(undefined);
      const variantSet = placementVariantSetRef(latest.variant);
      const originalTargetSelector = latest.variant.targetSelector;
      if (committed.decision.disposition === 'proposal-only') {
        const provenance = await createPlacementProvenance({
          sessionId: latest.session.id,
          inputMethod: latest.inputMethod,
          candidate: latest.candidate,
          originalTargetSelector,
          variantSet,
          target: placementTarget,
          decision: committed.decision,
          ...(latest.kind === 'recipe' ? { recipe: latest.variant as ComponentRecipeVariant } : {}),
        });
        const sourceCandidate = sourcePatchCandidateFromPlacementProposal(provenance);
        setSourceCandidates(current => [
          ...current.filter(candidate => candidate.id !== sourceCandidate.id),
          sourceCandidate,
        ]);
        setPlacementProposalHistory(current => [
          {
            id: variantPreviewHistoryId(latest.variant.id),
            label: `배치 제안 · ${latest.variant.title}`,
            detail: `${placementTarget.selector} · ${provenance.integrityHash.slice(0, 19)}…`,
            strategy: 'proposal-only-placement',
          },
          ...current.filter(item => item.id !== variantPreviewHistoryId(latest.variant.id)),
        ]);
        if (!(await releaseComparisonRuntimeBaseline())) {
          statusRef.current?.focus({ preventScroll: true });
          return;
        }
        setStatus(
          `${latest.variant.title}의 구조 배치 의도를 제안으로 보관했습니다. DOM 미리보기와 소스는 변경하지 않았습니다.`,
        );
        statusRef.current?.focus({ preventScroll: true });
        return;
      }

      if (latest.kind === 'recipe') {
        const previewResult = await previewRecipeVariant(latest.variant as ComponentRecipeVariant, {
          zoneId: placementTarget.zoneId,
          intent: committed.decision.intent,
        });
        if (!previewResult.ok) return;
        const placementProvenance = await createPlacementProvenance({
          sessionId: latest.session.id,
          inputMethod: latest.inputMethod,
          candidate: latest.candidate,
          originalTargetSelector,
          variantSet,
          target: placementTarget,
          decision: committed.decision,
          operationIds: [previewResult.receipt.candidateId],
          recipe: latest.variant as ComponentRecipeVariant,
        });
        const mapped = await mapComponentRecipeSource({
          ...commonInput,
          variantId: latest.variant.id,
        });
        if (!mapped) {
          setStatus(
            `${latest.variant.title} 미리보기는 유지했지만 app-owned source mapping을 만들지 못했습니다.`,
          );
          return;
        }
        const sourceCandidate = await createComponentRecipeSourceCandidate({
          variant: latest.variant as ComponentRecipeVariant,
          previewCandidate: previewResult.previewCandidate,
          previewReceipt: previewResult.receipt,
          placementIntent: committed.decision.intent,
          placementProvenance,
          dropTarget: placementTarget,
          sourceMapping: mapped.sourceMapping,
        });
        setActiveVariantPreviewHistory(current =>
          current?.item.id === variantPreviewHistoryId(latest.variant.id)
            ? { ...current, sourceCandidateIds: [sourceCandidate.id] }
            : current,
        );
        setRecipeSourceCandidates(current => [
          ...current.map(candidate =>
            candidate.status === 'approval-required'
              ? staleComponentRecipeSourceCandidate(candidate, 'recipe-replaced')
              : candidate,
          ),
          sourceCandidate,
        ]);
        setSourceCandidates(current => [
          ...current.filter(candidate => candidate.operationKind !== 'component-recipe'),
          sourcePatchCandidateFromComponentRecipe(sourceCandidate),
        ]);
      } else {
        const retargeted = compileStylePlacementRetarget({
          variant: latest.variant as AiDesignVariant,
          candidate: latest.candidate,
          target: placementTarget,
          decision: committed.decision,
        });
        const operationIds = retargeted.operations.map((_, index) => `${retargeted.id}-${index}`);
        const placementProvenance = await createPlacementProvenance({
          sessionId: latest.session.id,
          inputMethod: latest.inputMethod,
          candidate: latest.candidate,
          originalTargetSelector,
          variantSet,
          target: placementTarget,
          decision: committed.decision,
          operationIds,
        });
        if (!(await previewVariant(retargeted, placementProvenance))) return;
      }
      setStatus(
        `${latest.variant.title}을 등록된 위치에 되돌릴 수 있는 미리보기로 배치했습니다. 소스는 변경하지 않았습니다.`,
      );
      statusRef.current?.focus({ preventScroll: true });
    },
    [
      commonInput,
      hitTestPlacementAt,
      placementVariantSetRef,
      previewRecipeVariant,
      previewVariant,
      releaseComparisonRuntimeBaseline,
      updateActivePlacement,
    ],
  );

  const handlePlacementPointerLifecycleReady = useCallback(
    (origin: PlacementPointerOrigin) => {
      const pending = pendingPlacementPointerRef.current;
      if (!pending || !isInitiatingPlacementPointer(pending.origin, origin)) return;
      const termination = pending.termination();
      releasePendingPlacementPointer(pending);
      if (termination?.kind === 'pointer-cancel') {
        cancelVariantPlacement('pointer-cancel');
      } else if (termination?.kind === 'pointer-up') {
        void finishVariantPlacement(termination.point);
      }
    },
    [cancelVariantPlacement, finishVariantPlacement, releasePendingPlacementPointer],
  );

  const discardVariant = useCallback(
    async (variant: AiDesignVariant) => {
      setVariantBusy(variant.id);
      setStatus(`${variant.title}을 폐기하는 중입니다...`);
      try {
        if (activePreviewVariantId === variant.id) {
          const resetResult = await variantPreviewSessionRef.current?.reset();
          if (resetResult && !resetResult.ok) {
            setStatus(resetResult.error ?? '미리보기를 초기화하지 못해 폐기를 중단했습니다.');
            return;
          }
          clearVariantPreviewTracking('recipe-replaced');
        }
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
    [activePreviewVariantId, aiVariants, clearVariantPreviewTracking, commonInput],
  );

  const discardRecipeVariant = useCallback(
    async (variant: ComponentRecipeVariant) => {
      setVariantBusy(variant.id);
      setStatus(`${variant.title} recipe를 폐기하는 중입니다...`);
      try {
        if (activePreviewVariantId === variant.id) {
          const resetResult = await variantPreviewSessionRef.current?.resetComponentRecipe();
          if (resetResult && !resetResult.ok) {
            setStatus(resetResult.error ?? 'recipe 미리보기를 초기화하지 못했습니다.');
            return;
          }
          clearVariantPreviewTracking('recipe-replaced');
        }
        const result = await discardComponentRecipeVariant({
          ...commonInput,
          variantId: variant.id,
          expectedRevision: snapshot?.componentRecipes?.componentRecipes.revision ?? 0,
          idempotencyKey: `discard-recipe:${variant.id}:${snapshot?.componentRecipes?.componentRecipes.revision ?? 0}`,
          notes: 'Discarded from apps/tools/design-editor gallery.',
        });
        setComponentRecipeVariants(
          result?.componentRecipes.variants.filter(
            candidate =>
              candidate.targetNodeId === variant.targetNodeId && candidate.status !== 'discarded',
          ) ?? componentRecipeVariants,
        );
        if (result) {
          setSnapshot(current => (current ? { ...current, componentRecipes: result } : current));
        }
        setStatus(`${variant.title} recipe를 폐기했습니다.`);
      } finally {
        setVariantBusy(undefined);
      }
    },
    [
      activePreviewVariantId,
      clearVariantPreviewTracking,
      commonInput,
      componentRecipeVariants,
      snapshot?.componentRecipes?.componentRecipes.revision,
    ],
  );

  const selectRecipeVariant = useCallback(
    async (variant: ComponentRecipeVariant) => {
      const revision = snapshot?.componentRecipes?.componentRecipes.revision ?? 0;
      setVariantBusy(variant.id);
      setStatus(`${variant.title} recipe를 시안 방향으로 기록하는 중입니다...`);
      try {
        const result = await selectComponentRecipeVariant({
          ...commonInput,
          variantId: variant.id,
          expectedRevision: revision,
          idempotencyKey: `select-recipe:${variant.id}:${revision}`,
          notes:
            'Selected as a design direction from apps/tools/design-editor gallery; no source approval.',
        });
        if (result) {
          setSnapshot(current => (current ? { ...current, componentRecipes: result } : current));
          setComponentRecipeVariants(
            result.componentRecipes.variants.filter(
              candidate =>
                candidate.targetNodeId === variant.targetNodeId && candidate.status !== 'discarded',
            ),
          );
        }
        setStatus(
          `${variant.title} recipe를 시안 방향으로 선택했습니다. 소스 승인이나 적용은 수행되지 않았습니다.`,
        );
      } finally {
        setVariantBusy(undefined);
      }
    },
    [commonInput, snapshot?.componentRecipes?.componentRecipes.revision],
  );

  const selectDirectionReference = useCallback(
    async (concept: DesignImageConcept) => {
      const conceptSet = snapshot?.conceptSets?.conceptSets.sets.find(candidate =>
        candidate.imageConcepts.some(image => image.id === concept.id),
      );
      const conceptRevision = snapshot?.conceptSets?.conceptSets.revision;
      const referenceRevision = snapshot?.directionReferences?.directionReferences.revision ?? 0;
      if (!conceptSet || !conceptRevision || concept.origin.kind !== 'provider') {
        setStatus('검증된 provider image concept만 작업 참고 방향으로 기록할 수 있습니다.');
        return;
      }
      setVariantBusy(concept.id);
      setStatus(`${concept.title}을 작업 참고 방향으로 기록하는 중입니다...`);
      try {
        const result = await selectDesignDirectionReference({
          ...commonInput,
          conceptSetId: conceptSet.id,
          conceptSetArtifactRevision: conceptRevision,
          imageConceptId: concept.id,
          imageContentHash: concept.contentHash,
          expectedRevision: referenceRevision,
          idempotencyKey: `select-direction-reference:${concept.id}:${concept.contentHash}:${referenceRevision}`,
          notes:
            'Selected as a non-executable work reference from apps/tools/design-editor gallery.',
        });
        if (result) {
          setSnapshot(current => (current ? { ...current, directionReferences: result } : current));
          setSelectedDirectionReferenceId(concept.id);
        }
        setStatus(
          `${concept.title}을 작업 참고 방향으로 선택했습니다. 실행 작업이나 소스 변경은 만들지 않았습니다.`,
        );
      } finally {
        setVariantBusy(undefined);
      }
    },
    [
      commonInput,
      snapshot?.conceptSets?.conceptSets.revision,
      snapshot?.conceptSets?.conceptSets.sets,
      snapshot?.directionReferences?.directionReferences.revision,
    ],
  );

  const retryImageGeneration = useCallback(async () => {
    const conceptSummary = snapshot?.conceptSets?.conceptSets;
    const conceptSet = conceptSummary?.sets[conceptSummary.sets.length - 1];
    if (
      !conceptSummary ||
      !conceptSet?.imageOperationRef ||
      !conceptSet.brief ||
      !conceptSet.generationPlan
    ) {
      setStatus('재시도할 수 있는 영속 이미지 생성 작업을 찾지 못했습니다.');
      return;
    }
    if (
      !['partial', 'failed', 'cancelled', 'unavailable'].includes(
        conceptSet.imageOperationRef.state,
      )
    ) {
      setStatus(
        `현재 이미지 생성 상태에서는 재시도할 수 없습니다: ${conceptSet.imageOperationRef.state}`,
      );
      return;
    }
    setGalleryGenerationState('generating');
    setImageCancellationEvidence(undefined);
    setConversationGenerationState('generating');
    setConversationStatus('이미지 시안만 새 작업으로 재시도하고 있습니다.');
    const imageOperationId = createClientId('image-operation');
    activeImageOperationIdRef.current = imageOperationId;
    setActiveImageOperationId(imageOperationId);
    setGalleryOpen(true);
    try {
      const retryKey = `image-retry:${conceptSet.imageOperationRef.operationId}:${createClientId(
        'attempt',
      )}`;
      const generated = await generateDesignVariants({
        ...commonInput,
        requestId: conceptSet.requestId,
        threadId: conceptSet.conversationRef?.threadId,
        turnId: conceptSet.conversationRef?.turnId,
        ideationBrief: conceptSet.brief,
        generationPlan: conceptSet.generationPlan,
        expectedRevision: conceptSummary.revision,
        idempotencyKey: retryKey,
        imageOperationId,
        retryImageOperationId: conceptSet.imageOperationRef.operationId,
        notes: 'Retried only the failed/partial image operation from the concept gallery.',
      });
      const retried = generated?.conceptSets?.sets[(generated.conceptSets?.sets.length ?? 1) - 1];
      if (!retried) throw new Error('이미지 재시도 결과 concept set이 없습니다.');
      setImageConcepts(retried.imageConcepts);
      setDirectionPlans(retried.directions);
      setGalleryGenerationState(retried.generationState);
      setGalleryGenerationChannels(retried.generationChannels);
      setImageGenerationMetrics(retried.imageOperationRef?.generationMetrics);
      setImageCancellationEvidence(retried.imageOperationRef?.cancellation);
      setConversationGenerationState(
        conversationGenerationStateFromConcept(retried.generationState),
      );
      setConversationStatus(
        `이미지 재시도 결과 ${retried.imageConcepts.length}개 · ${generationStateKorean(
          retried.generationState,
        )}`,
      );
      await refresh();
    } catch (error) {
      const message = compactStatusError(error);
      setGalleryGenerationState('failed');
      setConversationGenerationState('failed');
      setConversationStatus(message);
      setStatus(message);
    } finally {
      if (activeImageOperationIdRef.current === imageOperationId) {
        activeImageOperationIdRef.current = undefined;
        setActiveImageOperationId(undefined);
        setImageCancellationPending(false);
      }
    }
  }, [commonInput, refresh, snapshot?.conceptSets?.conceptSets]);

  const cancelActiveImageGeneration = useCallback(async () => {
    const operationId = activeImageOperationIdRef.current;
    if (!operationId || imageCancellationPending) return;
    setImageCancellationPending(true);
    setConversationStatus('진행 중인 이미지 시안 생성의 취소를 요청하고 있습니다.');
    try {
      const cancellation = await cancelDesignImageGeneration({
        ...commonInput,
        operationId,
        reason: 'cancelled-by-design-editor-user',
      });
      setConversationStatus(
        cancellation?.status === 'already-terminal'
          ? `이미지 생성 작업이 이미 종료되었습니다: ${cancellation.state ?? 'unknown'}`
          : cancellation?.status === 'not-active'
            ? '이 런타임에서 활성 이미지 생성 작업을 찾지 못했습니다. 작업 상태를 새로고침하세요.'
            : '이미지 생성 취소가 접수되었습니다. 완료된 provider 응답의 상태를 정리하고 있습니다.',
      );
      if (cancellation?.status === 'not-active') setImageCancellationPending(false);
    } catch (error) {
      const message = compactStatusError(error);
      setConversationStatus(message);
      setStatus(message);
      setImageCancellationPending(false);
    }
  }, [commonInput, imageCancellationPending]);

  const sendConversationMessage = useCallback(
    async (content: string, options?: { excludeHistoryMessageId?: string }) => {
      if (conversationHydrationState !== 'ready') {
        setConversationStatus(
          '저장된 대화 이력과 revision을 동기화한 뒤 메시지를 보낼 수 있습니다.',
        );
        return;
      }
      const nextThreadId = conversationThreadId ?? createClientId('design-thread');
      const turnId = createClientId('design-turn');
      const userMessage: DesignConversationMessage = {
        id: createClientId('message-user'),
        role: 'user',
        content,
        state: 'completed',
        createdAt: Date.now(),
      };
      const assistantId = createClientId('message-assistant');
      const assistantMessage: DesignConversationMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        state: 'queued',
        createdAt: Date.now(),
      };
      const history = conversationMessages
        .filter(
          message =>
            message.id !== options?.excludeHistoryMessageId &&
            message.role !== 'system' &&
            message.state === 'completed',
        )
        .map(message => ({
          role: message.role as 'user' | 'assistant',
          content: message.content,
        }));
      setConversationMessages(current => [...current, userMessage, assistantMessage]);
      setConversationThreadId(nextThreadId);
      setConversationLatestTurnId(turnId);
      setConversationTransportState('connecting');
      setConversationStatus('디자인 파트너가 요청을 검토하고 있습니다.');
      try {
        const result = await designConversationPort.send({
          threadId: nextThreadId,
          turnId,
          appId: commonInput.appId,
          runId: commonInput.runId,
          workspaceRoot: commonInput.workspaceRoot,
          expectedRevision: conversationRevisionRef.current,
          userMessageId: userMessage.id,
          assistantMessageId: assistantId,
          targetSnapshot: selectedGroup
            ? {
                nodeId: selectedGroup.nodeId,
                selector: selectedStableSelector ?? previewTargetSelector(selectedGroup.nodeId),
                targetId: selectedElementTarget?.id,
                targetKind: selectedElementKind,
                label: selectedDisplayLabel,
                propertyIds: selectedGroup.controls.map(control => control.id),
              }
            : null,
          content,
          history,
          onEvent: event => {
            if (event.type !== 'delta') return;
            setConversationTransportState('ready');
            setConversationMessages(current =>
              updateConversationMessage(current, assistantId, message => ({
                ...message,
                content: `${message.content}${event.delta}`,
                state: 'streaming',
              })),
            );
          },
        });
        setConversationThreadId(result.threadId);
        if (result.conversationRevision !== undefined) {
          conversationRevisionRef.current = result.conversationRevision;
        }
        setConversationTransportState('ready');
        setConversationMessages(current =>
          updateConversationMessage(current, assistantId, message => ({
            ...message,
            content: result.content || message.content,
            state: 'completed',
          })),
        );
        setConversationStatus('대화가 준비되었습니다. 현재 선택으로 시안을 만들 수 있습니다.');
      } catch (error) {
        if (error instanceof DesignConversationRevisionConflictTransportError) {
          setConversationMessages(current =>
            current.filter(message => message.id !== userMessage.id && message.id !== assistantId),
          );
          setConversationHydrationState('loading');
          setConversationTransportState('idle');
          await refresh();
          setConversationStatus(
            `다른 대화가 먼저 저장되어 revision ${error.currentRevision}의 최신 이력을 불러왔습니다. 입력 내용은 유지되어 있으니 다시 보내주세요.`,
          );
          return;
        }
        const transportError = error instanceof DesignConversationTransportError ? error : null;
        const state =
          error instanceof DOMException && error.name === 'AbortError'
            ? 'cancelled'
            : transportError?.state === 'unavailable'
              ? 'unavailable'
              : 'failed';
        const message = error instanceof Error ? error.message : String(error);
        setConversationTransportState(state === 'unavailable' ? 'unavailable' : 'failed');
        setConversationMessages(current =>
          updateConversationMessage(current, assistantId, item => ({
            ...item,
            content: message,
            state,
          })),
        );
        setConversationStatus('응답을 완료하지 못했습니다. 대화의 오류 내용을 확인해 주세요.');
      }
    },
    [
      commonInput,
      conversationMessages,
      conversationHydrationState,
      conversationThreadId,
      refresh,
      selectedDisplayLabel,
      selectedElementTarget?.id,
      selectedElementKind,
      selectedGroup,
      selectedStableSelector,
    ],
  );

  const retryConversation = useCallback(async () => {
    const latestUserMessage = [...conversationMessages]
      .reverse()
      .find(message => message.role === 'user');
    if (latestUserMessage) {
      await sendConversationMessage(latestUserMessage.content);
    }
  }, [conversationMessages, sendConversationMessage]);

  const recoverInterruptedConversation = useCallback(async () => {
    const interrupted = interruptedConversationTurn;
    if (!interrupted || conversationRecoveryPending) return;
    setConversationRecoveryPending(true);
    setConversationStatus('중단된 queued turn을 종료하고 새 turn을 준비하고 있습니다.');
    try {
      const recoveredAt = new Date().toISOString();
      const recovered = await recoverDesignConversationTurn({
        ...commonInput,
        expectedRevision: conversationRevisionRef.current,
        expectedTurnRevision: interrupted.turnRevision,
        idempotencyKey: `${interrupted.threadId}:${interrupted.turnId}:recover-retry`,
        threadId: interrupted.threadId,
        turnId: interrupted.turnId,
        recovery: 'retry',
        recoveredAt,
        notes: 'User requested interrupted conversation recovery from Design Editor.',
      });
      if (!recovered?.commandResult) {
        throw new Error('중단된 대화 복구 결과를 확인할 수 없습니다.');
      }
      conversationRevisionRef.current = recovered.commandResult.revision;
      setConversationMessages(current =>
        updateConversationMessage(current, interrupted.assistantMessageId, message => ({
          ...message,
          content: recovered.commandResult?.turn.assistantMessage.content || message.content,
          state: 'cancelled',
        })),
      );
      setInterruptedConversationTurn(undefined);
      setConversationRecoveryPending(false);
      await sendConversationMessage(interrupted.userMessageContent, {
        excludeHistoryMessageId: interrupted.userMessageId,
      });
    } catch (error) {
      const message = compactStatusError(error);
      setConversationStatus(message);
      setStatus(message);
      setConversationRecoveryPending(false);
    }
  }, [
    commonInput,
    conversationRecoveryPending,
    interruptedConversationTurn,
    sendConversationMessage,
  ]);

  const restoreGalleryBaseline = useCallback(async () => {
    if (comparisonBaselineCapturePromiseRef.current) {
      await comparisonBaselineCapturePromiseRef.current;
    }
    const session = comparisonRuntimeBaselineRef.current;
    if (session) {
      const result = await variantPreviewSessionRef.current?.restoreBaseline(session.receipt);
      if (!result?.ok) {
        setStatus(
          result?.error ??
            'content-addressed runtime 기준선을 복원하지 못해 현재 비교 상태를 유지합니다.',
        );
        return false;
      }
      setActivePreviewVariantId(session.activePreviewVariantId);
      setActiveVariantPreviewHistory(session.activeVariantPreviewHistory);
      setSourceCandidates(session.sourceCandidates.map(candidate => ({ ...candidate })));
      setRecipeSourceCandidates(
        session.recipeSourceCandidates.map(candidate => ({ ...candidate })),
      );
      setStatus(
        `실제 runtime 비교 기준선을 복원했습니다 · ${session.receipt.stateHash.slice(0, 20)}…`,
      );
      return true;
    }

    const result = await variantPreviewSessionRef.current?.reset();
    if (result && !result.ok) {
      setStatus(result.error ?? '시안 미리보기를 초기화하지 못해 현재 비교 상태를 유지합니다.');
      return false;
    }
    clearVariantPreviewTracking('preview-reset');
    setStatus('시안 미리보기를 source 기준으로 초기화했습니다.');
    return true;
  }, [clearVariantPreviewTracking]);

  const closeGalleryAndReset = useCallback(async () => {
    const restored = await restoreGalleryBaseline();
    if (!restored) return;
    if (!(await releaseComparisonRuntimeBaseline())) return;
    setGalleryOpen(false);
    setStatus('시안 비교를 닫고 비교 전 미리보기 상태로 돌아왔습니다.');
  }, [releaseComparisonRuntimeBaseline, restoreGalleryBaseline]);

  const keepGalleryPreview = useCallback(async () => {
    if (!(await releaseComparisonRuntimeBaseline())) return;
    setGalleryOpen(false);
    setLiveComparison(undefined);
    setStatus('현재 미리보기를 유지했습니다. 소스 변경이나 승인은 수행되지 않았습니다.');
  }, [releaseComparisonRuntimeBaseline]);

  const inspectLiveGalleryPreview = useCallback(
    (item: Pick<DesignComparisonTrayItem, 'id' | 'title' | 'kind'>) => {
      setLiveComparison({
        ...item,
        state: 'preview',
        targetLabel: galleryComparisonBaseline.targetLabel,
      });
      setGalleryOpen(false);
      setStatus(
        `${item.title}을 실제 캔버스에서 비교하고 있습니다. 아직 시안 선택이나 소스 승인은 아닙니다.`,
      );
    },
    [galleryComparisonBaseline.targetLabel],
  );

  const restoreLiveComparisonBaseline = useCallback(async () => {
    const restored = await restoreGalleryBaseline();
    if (!restored) return false;
    setLiveComparison(current => (current ? { ...current, state: 'baseline' } : current));
    return true;
  }, [restoreGalleryBaseline]);

  const closeLiveComparison = useCallback(async () => {
    if (liveComparison?.state === 'preview') {
      const restored = await restoreGalleryBaseline();
      if (!restored) return;
    }
    if (!(await releaseComparisonRuntimeBaseline())) return;
    setLiveComparison(undefined);
    setStatus('캔버스 비교를 종료했습니다. 소스 변경이나 승인은 수행되지 않았습니다.');
  }, [liveComparison?.state, releaseComparisonRuntimeBaseline, restoreGalleryBaseline]);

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

  const endToolSession = useCallback(async () => {
    setSessionEnding(true);
    setStatus('Design Editor 실행 세션을 종료하는 중입니다...');
    try {
      await endDesignEditorToolSession();
      setStatus('Design Editor 실행 세션과 MCP child를 종료했습니다.');
      window.close();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
      setSessionEnding(false);
    }
  }, []);

  return (
    <main className="design-editor-app">
      <aside className="left-rail">
        <header className="brand-block">
          <span>Collab 도구</span>
          <h1>디자인 편집기</h1>
          <p>실제 애플리케이션 미리보기를 보며 디자인을 조정합니다.</p>
          <button
            type="button"
            className="brand-block__session-end"
            disabled={sessionEnding}
            onClick={() => void endToolSession()}
          >
            {sessionEnding ? '세션 종료 중…' : '도구 세션 종료'}
          </button>
        </header>
        <DesignConversationPanel
          messages={conversationMessages}
          draft={conversationDraft}
          target={
            selectedGroup
              ? {
                  id: selectedElementTarget?.id ?? selectedGroup.nodeId,
                  label: selectedDisplayLabel ?? selectedGroup.label,
                  kind: selectedElementKind,
                  compatible: selectedVariantCompatible,
                }
              : null
          }
          hydrationState={conversationHydrationState}
          transportState={conversationTransportState}
          generationState={conversationGenerationState}
          statusMessage={conversationStatus}
          onDraftChange={setConversationDraft}
          onSendMessage={sendConversationMessage}
          onGenerateConcepts={value => enqueueSelectedRequest(value, requestSourceNote)}
          onRetry={retryConversation}
          interruptedRecoveryAvailable={Boolean(interruptedConversationTurn)}
          recoveryPending={conversationRecoveryPending}
          onRecoverInterrupted={recoverInterruptedConversation}
        />
        <button
          type="button"
          className="design-conversation-gallery-open"
          disabled={
            !aiVariants.length &&
            !componentRecipeVariants.length &&
            !imageConcepts.length &&
            !galleryFixturesEnabled
          }
          onClick={() => setGalleryOpen(true)}
        >
          시안 갤러리 열기
          <span>
            실행 가능 {aiVariants.length + componentRecipeVariants.length} · 구조 recipe{' '}
            {componentRecipeVariants.length} · 참고 이미지 {imageConcepts.length}
          </span>
        </button>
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
          secondaryOnly
          onDraftSelected={(requestText, note) => {
            setConversationDraft(requestText);
            setRequestSourceNote(note);
          }}
          onPreviewVariant={async variant => {
            if (await previewVariant(variant)) {
              inspectLiveGalleryPreview({
                id: variant.id,
                title: variant.title,
                kind: 'style',
              });
            }
          }}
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
          <p ref={statusRef} role="status" aria-live="polite" aria-atomic="true" tabIndex={-1}>
            {status}
          </p>
        </div>
        <PreviewFrame
          interactionMode={previewInteractionMode}
          layoutResizeEnabled={selectedElementTarget?.editableActions.includes('resize') ?? false}
          onEditHistoryChange={setElementEditHistory}
          onEditOperationRevertHandlerChange={updateEditOperationRevertHandler}
          onInteractionModeChange={setPreviewInteractionMode}
          onVariantPreviewSessionControllerChange={controller => {
            variantPreviewSessionRef.current = controller;
          }}
          onSourceCandidates={updatePreviewSourceCandidates}
          onTargetSelected={selectPreviewTarget}
          onViewportChange={setPreviewViewportId}
          selectedNodeId={selectedNodeId}
          selectedTargetEditable={selectedPreviewTarget?.editable}
          selectedTargetKind={selectedElementKind}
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
              <ImageProviderDiagnosticsPanel
                diagnostics={snapshot?.conceptSets?.conceptSets.providerDiagnostics}
              />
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
                recipeCandidates={recipeSourceCandidates}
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
      <DesignConceptGalleryModal
        open={galleryOpen}
        executableVariants={
          selectedGroup
            ? aiVariants.filter(variant => variant.targetNodeId === selectedGroup.nodeId)
            : []
        }
        recipeVariants={
          selectedGroup
            ? componentRecipeVariants.filter(
                variant => variant.targetNodeId === selectedGroup.nodeId,
              )
            : []
        }
        imageConcepts={imageConcepts}
        fixtureConcepts={galleryFixturesEnabled ? DESIGN_CONCEPT_GALLERY_FIXTURES : []}
        directions={directionPlans}
        generationState={galleryGenerationState}
        generationChannels={galleryGenerationChannels}
        busyItemId={variantBusy}
        previewActive={Boolean(activePreviewVariantId)}
        activePreviewItemId={activePreviewVariantId}
        comparisonBaseline={galleryComparisonBaseline}
        retainComparisonSession={Boolean(liveComparison)}
        onClose={() => void closeGalleryAndReset()}
        onKeepPreview={() => void keepGalleryPreview()}
        onRestoreBaseline={() => void restoreGalleryBaseline()}
        onPreviewExecutable={async variant => {
          if (await previewVariant(variant)) {
            inspectLiveGalleryPreview({
              id: variant.id,
              title: variant.title,
              kind: 'style',
            });
          }
        }}
        onPreviewRecipe={async variant => {
          const result = await previewRecipeVariant(variant);
          if (result.ok) {
            inspectLiveGalleryPreview({
              id: variant.id,
              title: variant.title,
              kind: 'recipe',
            });
          }
        }}
        onStartPlacement={beginVariantPlacement}
        onStartRecipePlacement={beginRecipePlacement}
        onSelectExecutable={variant => {
          setStatus(
            `${variant.title}을 시안으로 선택했습니다. 소스 승인이나 적용은 수행되지 않았습니다.`,
          );
        }}
        onDiscardExecutable={discardVariant}
        onDiscardRecipe={discardRecipeVariant}
        onSelectRecipe={variant => void selectRecipeVariant(variant)}
        onSelectReference={concept => void selectDirectionReference(concept)}
        onPreviewReference={async concept => {
          if (await previewImageConcept(concept)) {
            inspectLiveGalleryPreview({
              id: concept.id,
              title: concept.title,
              kind: 'image',
            });
          }
        }}
        referencePreviewAvailable={selectedElementKind === 'image'}
        onShortlistChange={ids => {
          setConversationStatus(`Shortlist ${ids.length}개 · 시안 선택은 소스 승인이 아닙니다.`);
        }}
        onGenerateMoreFrom={item => {
          const conceptSummary = snapshot?.conceptSets?.conceptSets;
          const leaf = conceptSummary?.sets[conceptSummary.sets.length - 1];
          if (!conceptSummary || !leaf) {
            setStatus('후속 시안을 연결할 기존 concept set을 찾지 못했습니다.');
            return;
          }
          let followUp: DesignConceptFollowUpContext;
          try {
            followUp = followUpContextForGallery({
              mode: 'more-from-concept',
              sets: conceptSummary.sets,
              artifactRevision: conceptSummary.revision,
              leafConceptSetId: leaf.id,
              item,
            });
          } catch (error) {
            setStatus(`후속 시안 기준을 고정하지 못했습니다. ${compactStatusError(error)}`);
            return;
          }
          const prompt = [
            `“${item.title}” 방향을 유지하면서 구조, 정보 강조, 상호작용 표현이 서로 다른 후속 시안 4개를 생성해줘.`,
            `기준 방향: ${item.summary}`,
            '기존 시안을 단순 복제하지 말고 같은 목표를 해결하는 구분 가능한 변형으로 제안해줘.',
          ].join('\n');
          void enqueueSelectedRequest(
            prompt,
            `Bounded follow-up generation from gallery item ${item.id}.`,
            followUp,
          );
        }}
        onGenerateMoreDirections={() => {
          const conceptSummary = snapshot?.conceptSets?.conceptSets;
          const leaf = conceptSummary?.sets[conceptSummary.sets.length - 1];
          if (!conceptSummary || !leaf) {
            setStatus('다른 방향을 연결할 기존 concept set을 찾지 못했습니다.');
            return;
          }
          let followUp: DesignConceptFollowUpContext;
          try {
            followUp = followUpContextForGallery({
              mode: 'more-directions',
              sets: conceptSummary.sets,
              artifactRevision: conceptSummary.revision,
              leafConceptSetId: leaf.id,
            });
          } catch (error) {
            setStatus(`다른 방향의 기준 계보를 고정하지 못했습니다. ${compactStatusError(error)}`);
            return;
          }
          const prompt = [
            conversationDraft.trim() || '현재 선택된 UI의 디자인을 개선해줘.',
            '앞서 제안된 방향과 겹치지 않는 다른 관점의 시안을 6개 더 생성해줘.',
            '정보 구조, 시각 인코딩, 밀도, 비교 방식, 상호작용 affordance를 다각도로 탐색해줘.',
          ].join('\n');
          void enqueueSelectedRequest(
            prompt,
            'Bounded divergent follow-up generation from gallery.',
            followUp,
          );
        }}
        onRetryImageGeneration={retryImageGeneration}
        onCancelImageGeneration={activeImageOperationId ? cancelActiveImageGeneration : undefined}
        imageCancellationPending={imageCancellationPending}
        imageCancellationEvidence={imageCancellationEvidence}
        imageGenerationMetrics={imageGenerationMetrics}
        initialActiveItemId={selectedDirectionReferenceId}
        resolveImageSource={concept => designImageSource(concept, runId)}
      />
      {liveComparison ? (
        <DesignComparisonTray
          item={liveComparison}
          onReturnToGallery={() => setGalleryOpen(true)}
          onRestoreBaseline={restoreLiveComparisonBaseline}
          onKeepPreview={() => void keepGalleryPreview()}
          onClose={closeLiveComparison}
        />
      ) : null}
      {activePlacement ? (
        <VariantPlacementDragLayer
          title={activePlacement.variant.title}
          inputMethod={activePlacement.inputMethod}
          pointer={activePlacement.pointer}
          feedback={activePlacement.feedback}
          compatible={activePlacement.compatible}
          targetPosition={
            activePlacement.keyboardTargetIndex === undefined
              ? undefined
              : activePlacement.keyboardTargetIndex + 1
          }
          targetCount={activePlacement.keyboardTargets.length || undefined}
          indicatorRect={activePlacement.indicatorRect}
          initiatingPointer={activePlacement.initiatingPointer}
          onPointerMove={point => {
            void hitTestPlacementAt(point);
          }}
          onPointerUp={point => {
            void finishVariantPlacement(point);
          }}
          onPointerLifecycleReady={() => {
            if (activePlacement.initiatingPointer) {
              handlePlacementPointerLifecycleReady(activePlacement.initiatingPointer);
            }
          }}
          onSelectPreviousTarget={() => selectKeyboardPlacementTarget('previous')}
          onSelectNextTarget={() => selectKeyboardPlacementTarget('next')}
          onConfirm={() => {
            void finishVariantPlacement();
          }}
          onCancel={cancelVariantPlacement}
        />
      ) : null}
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

function requestedConceptCount(request: string) {
  const match =
    request.match(/(?:시안|대안|concept|variant)\s*(\d{1,2})\s*(?:개)?/iu) ??
    request.match(/(\d{1,2})\s*(?:개|가지)/u);
  return match ? Number(match[1]) : undefined;
}

function requestComplexity(request: string): DesignRequestComplexity {
  const normalized = request.toLowerCase();
  if (
    /구조|그래프|차트|데이터|상호작용|접근성|반응형|architecture|graph|chart|interaction|responsive/u.test(
      normalized,
    )
  ) {
    return 'high';
  }
  if (/간단|작게|조금|색상만|simple|small|minor|color only/u.test(normalized)) {
    return 'low';
  }
  return 'medium';
}

function requestBreadth(request: string): DesignExplorationBreadth {
  return /다양|다각|폭넓|여러 방향|유연|broad|diverse|multiple directions/iu.test(request)
    ? 'broad'
    : 'balanced';
}

function compactStatusError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/\s+/gu, ' ').trim().slice(0, 120);
}

function conversationGenerationStateFromConcept(
  state: DesignConceptGenerationState,
): DesignConversationGenerationState {
  if (state === 'planned') return 'planning';
  if (state === 'generating') return 'generating';
  if (state === 'completed' || state === 'partial') return 'completed';
  if (state === 'unavailable') return 'unavailable';
  if (state === 'cancelled') return 'cancelled';
  return 'failed';
}

function generationStateKorean(state: DesignConceptGenerationState) {
  if (state === 'unavailable') return '참고 이미지 provider를 사용할 수 없습니다.';
  if (state === 'blocked') return '안전 조건을 충족하지 못해 시안 생성을 차단했습니다.';
  if (state === 'failed') return '시안 생성에 실패했습니다.';
  if (state === 'cancelled') return '시안 생성이 취소되었습니다.';
  if (state === 'partial') return '일부 시안만 안전하게 준비되었습니다.';
  return '시안 결과가 준비되었습니다.';
}

function registeredKeyboardTargets(
  zones: readonly PreviewDropZone[],
  kind: ActiveVariantPlacement['kind'],
  requiredCapability: string,
  layoutContextRevision: number,
): PlacementDropTarget[] {
  return zones
    .filter(zone => zone.accepts.includes(requiredCapability) && zone.modes.includes('replace'))
    .map(zone => ({
      zoneId: zone.id,
      targetId: kind === 'recipe' ? zone.id : targetIdFromDropZone(zone.id),
      selector: zone.selector,
      targetKind: zone.targetKind,
      accepts: [...zone.accepts],
      modes: [...zone.modes],
      placementPolicy: 'reversible-preview' as const,
      layoutContextRevision,
    }));
}

function targetKeyboardPlacement(
  active: ActiveVariantPlacement,
  requestedIndex: number,
): ActiveVariantPlacement {
  if (active.keyboardTargets.length === 0) return active;
  const index = (requestedIndex + active.keyboardTargets.length) % active.keyboardTargets.length;
  const target = active.keyboardTargets[index]!;
  const targeted = targetPlacementSession({
    session: active.session,
    candidate: active.candidate,
    target,
    currentLayoutContextRevision: target.layoutContextRevision,
    normalizedPoint: { x: 0.5, y: 0.5 },
    requestedMode: 'replace',
  });
  if (!targeted.ok) {
    return {
      ...active,
      session: targeted.session,
      keyboardTargetIndex: index,
      compatible: false,
      target: undefined,
      feedback:
        targeted.reason === 'candidate-session-mismatch' ||
        targeted.reason === 'session-not-dragging'
          ? '배치 세션이 더 이상 유효하지 않습니다.'
          : placementReasonMessage(targeted.reason),
      indicatorRect: undefined,
    };
  }
  return {
    ...active,
    session: targeted.session,
    keyboardTargetIndex: index,
    compatible: true,
    target,
    feedback:
      targeted.decision.disposition === 'reversible-preview'
        ? `${active.variant.title}을 등록 위치 ${index + 1}에 미리볼 수 있습니다.`
        : '구조 변경이 필요한 배치이므로 제안으로만 보관됩니다.',
    indicatorRect: undefined,
  };
}

function styleVariantPlacementCapability(targetNodeId: string) {
  return `style-variant:${targetNodeId}`;
}

function targetIdFromDropZone(zoneId: string) {
  return zoneId.split(':', 1)[0] || zoneId;
}

function placementHitReasonMessage(reason?: string) {
  if (reason === 'layout-context-revision-mismatch') {
    return '드래그 중 캔버스 레이아웃이 변경되었습니다. 다시 시작해 주세요.';
  }
  if (reason === 'drop-zone-does-not-accept-capability') {
    return '이 위치는 선택한 시안 유형을 받을 수 없습니다.';
  }
  if (reason === 'drop-zone-does-not-support-mode') {
    return '이 위치는 현재 배치 방식을 지원하지 않습니다.';
  }
  if (reason === 'no-registered-drop-zone-at-point') {
    return '등록된 배치 영역 위로 시안을 이동하세요.';
  }
  if (reason === 'pointer-outside-preview') {
    return '실시간 미리보기 안의 등록된 위치로 이동하세요.';
  }
  return '호환되는 배치 위치를 찾는 중입니다.';
}

function updateConversationMessage(
  messages: DesignConversationMessage[],
  id: string,
  update: (message: DesignConversationMessage) => DesignConversationMessage,
) {
  return messages.map(message => (message.id === id ? update(message) : message));
}

function createClientId(prefix: string) {
  const suffix =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${suffix}`;
}

function designImageSource(concept: DesignImageConcept, activeRunId: string) {
  if (concept.origin.kind !== 'test-fixture') {
    const query = new URLSearchParams({
      runId: activeRunId,
      conceptId: concept.id,
      hash: concept.contentHash,
    });
    return appendDesignEditorToolSessionBinding(`/api/design-assets?${query.toString()}`);
  }
  const graphFixture = concept.id.includes('correlation');
  const body = graphFixture
    ? `
      <rect x="96" y="80" width="896" height="520" rx="28" fill="#f7f8fb" stroke="#c7cfda" stroke-width="4"/>
      <path d="M160 500 C290 420 350 470 470 330 S720 270 910 145" fill="none" stroke="#3559a8" stroke-width="10"/>
      <g fill="#d85862" opacity="0.88">
        <circle cx="210" cy="430" r="20"/><circle cx="330" cy="390" r="28"/>
        <circle cx="470" cy="350" r="18"/><circle cx="610" cy="285" r="34"/>
        <circle cx="760" cy="235" r="24"/><circle cx="890" cy="170" r="30"/>
      </g>
      <rect x="1040" y="100" width="300" height="120" rx="22" fill="#ffffff" stroke="#c7cfda"/>
      <rect x="1040" y="248" width="300" height="120" rx="22" fill="#ffffff" stroke="#c7cfda"/>
      <rect x="1040" y="396" width="300" height="120" rx="22" fill="#ffffff" stroke="#c7cfda"/>
    `
    : `
      <rect x="80" y="74" width="1280" height="752" rx="28" fill="#f7f8fb" stroke="#c7cfda" stroke-width="4"/>
      <rect x="120" y="118" width="1200" height="72" rx="16" fill="#26364f"/>
      <g fill="#ffffff" stroke="#c7cfda">
        <rect x="120" y="216" width="1200" height="92" rx="14"/>
        <rect x="120" y="330" width="1200" height="92" rx="14"/>
        <rect x="120" y="444" width="1200" height="92" rx="14"/>
        <rect x="120" y="558" width="1200" height="92" rx="14"/>
        <rect x="120" y="672" width="1200" height="92" rx="14"/>
      </g>
      <rect x="120" y="444" width="1200" height="92" rx="14" fill="#fce8ea" stroke="#d85862" stroke-width="4"/>
    `;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${concept.width}" height="${concept.height}" viewBox="0 0 1440 900"><rect width="1440" height="900" fill="#e9edf3"/>${body}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
