import { useEffect, useRef } from 'react';
import type { GoalSummaryItem, WorkflowPlan } from '@collab/feature-agent-runtime/read-model';
import type { WorkspaceGoalSnapshotDto } from '@collab/app-board';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { useWorkflowStore } from '@/stores/useWorkflowStore';
import {
  useTeamAgentSettings,
  usePersonalAgentSettings,
} from '@/application/queries/use-agent-settings';
import { mergeWorkflow } from './merge-workflow';
import { validateWorkflowPlan } from './workflow-validator';
import { missionWorkflowRegistry } from './mission-workflow-registry';
import { requestMissionWorkflowPlan } from './mission-workflow-planning-client';
import { toWorkflowDefinition } from './to-workflow-definition';

export function useWorkflowContext() {
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);
  const missionsById = useProjectWorkspaceStore(s => s.missionsById);
  const workspaceRevision = useProjectWorkspaceStore(s => s.revision);
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);
  const selectedMission = selectedMissionId ? missionsById[selectedMissionId] : undefined;
  const workflowTeamId = selectedMission?.teamId || activeTeamId || undefined;

  const {
    data: teamAgentSettings,
    error: teamAgentSettingsError,
    isError: isTeamAgentSettingsError,
  } = useTeamAgentSettings(workflowTeamId);
  const {
    data: personalAgentSettings,
    error: personalAgentSettingsError,
    isError: isPersonalAgentSettingsError,
  } = usePersonalAgentSettings(currentUserId || undefined);

  const {
    generationStatus,
    workflowPlan,
    workflowSteps,
    reset,
    setRetryAttempt,
    setGenerationError,
    setWorkflowPlan,
    setGenerationStatus,
  } = useWorkflowStore();
  const activeRequestRef = useRef<
    | {
        readonly missionId: string;
        readonly requestId: string;
        readonly abortController: AbortController;
      }
    | undefined
  >(undefined);
  const previousMissionIdRef = useRef(selectedMissionId);

  // Keep request cancellation separate from the generation effect. The old
  // effect returned an abort cleanup and therefore cancelled its own request
  // as soon as it changed idle -> generating.
  useEffect(() => {
    const previousMissionId = previousMissionIdRef.current;
    previousMissionIdRef.current = selectedMissionId;
    if (previousMissionId === selectedMissionId) return;
    activeRequestRef.current?.abortController.abort();
    activeRequestRef.current = undefined;
    reset();
  }, [selectedMissionId, reset]);

  // A ready plan belongs to one mission. Selecting another mission invalidates
  // that projection and lets the generation effect bind the new goal set.
  useEffect(() => {
    if (!selectedMissionId || !workflowPlan || workflowPlan.missionId === selectedMissionId) return;
    reset();
  }, [selectedMissionId, workflowPlan, reset]);

  // ── Workflow generation — triggers when generationStatus resets to 'idle' ──
  useEffect(() => {
    if (!selectedMissionId) return;
    if (generationStatus !== 'idle') return;

    if (!selectedMission) {
      if (workspaceRevision !== 'unloaded') {
        setGenerationError('선택한 미션을 현재 워크스페이스에서 찾을 수 없습니다.');
      }
      return;
    }
    if (!workflowTeamId || !currentUserId) {
      if (workspaceRevision !== 'unloaded') {
        setGenerationError('미션 워크플로우에 필요한 팀 또는 사용자 컨텍스트가 없습니다.');
      }
      return;
    }
    if (isTeamAgentSettingsError || isPersonalAgentSettingsError) {
      const settingsError = teamAgentSettingsError ?? personalAgentSettingsError;
      setGenerationError(
        settingsError instanceof Error
          ? `에이전트 설정을 불러오지 못했습니다: ${settingsError.message}`
          : '에이전트 설정을 불러오지 못했습니다.',
      );
      return;
    }
    if (!teamAgentSettings || !personalAgentSettings) return;

    // React StrictMode can replay this effect before the generating state is
    // observed by a new render. Reuse the in-flight request for this mission.
    if (activeRequestRef.current?.missionId === selectedMissionId) return;
    activeRequestRef.current?.abortController.abort();
    activeRequestRef.current = undefined;

    setGenerationStatus('generating');

    const goals = buildGoalSummaries(selectedMission.goals);

    const settlePlan = (plan: WorkflowPlan) => {
      const goalDtos = goals.map(g => ({ id: g.goalId, title: g.title }));
      const steps = mergeWorkflow(plan, goalDtos, teamAgentSettings, personalAgentSettings);
      const validation = validateWorkflowPlan(plan, steps, teamAgentSettings);

      const definition = toWorkflowDefinition(selectedMissionId, selectedMission.title, steps);
      missionWorkflowRegistry.register(definition);

      setWorkflowPlan(plan, steps, validation);
    };

    const hasRuntimeConnection = personalAgentSettings.modelAuth.some(
      auth =>
        auth.authenticated ||
        auth.credentialStatus === 'ready' ||
        Boolean(auth.apiKey) ||
        (auth.connectionMethod === 'localHttp' && Boolean(auth.baseUrl)),
    );
    if (!hasRuntimeConnection) {
      setGenerationError('Preset에서 실행할 AI 모델을 인증해 주세요.');
      return;
    }

    const abortController = new AbortController();
    const requestId = `mission-workflow:${selectedMissionId}:${crypto.randomUUID()}`;
    activeRequestRef.current = { missionId: selectedMissionId, requestId, abortController };
    setRetryAttempt(1);
    void requestMissionWorkflowPlan(
      {
        requestId,
        teamId: workflowTeamId,
        missionId: selectedMissionId,
        mission: {
          title: selectedMission.title,
          purpose: selectedMission.detail?.purpose,
          deliverable: selectedMission.detail?.deliverable,
          dependencies: selectedMission.detail?.dependencies,
          completionCriteria: selectedMission.detail?.completionCriteria,
          validation: selectedMission.detail?.validation,
          stopConditions: selectedMission.detail?.stopConditions,
        },
        goals,
      },
      '/chat',
      abortController.signal,
    )
      .then(result => {
        if (activeRequestRef.current?.requestId !== requestId) return;
        if (useWorkspaceMissionUiStore.getState().selectedMissionId !== selectedMissionId) {
          activeRequestRef.current = undefined;
          return;
        }
        if (result.requestId !== requestId || result.missionId !== selectedMissionId) {
          activeRequestRef.current = undefined;
          setGenerationError(
            'AI 미션 워크플로우 응답의 요청 또는 미션 상관관계가 일치하지 않습니다.',
          );
          return;
        }
        if (result.status === 'qualified') {
          settlePlan(result.plan);
          activeRequestRef.current = undefined;
          return;
        }
        const details = [
          ...result.qualification.findings,
          ...result.qualification.missingEvidence.map(evidence => `missing:${evidence}`),
        ];
        activeRequestRef.current = undefined;
        setGenerationError(
          `서버 AI 워크플로 후보가 Loop Architecture 검증을 통과하지 못했습니다: ${details.join(', ')}`,
        );
      })
      .catch(error => {
        if (activeRequestRef.current?.requestId !== requestId) return;
        activeRequestRef.current = undefined;
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setGenerationError(
          error instanceof Error ? error.message : '서버 AI 워크플로 생성에 실패했습니다.',
        );
      });
  }, [
    currentUserId,
    generationStatus,
    isPersonalAgentSettingsError,
    isTeamAgentSettingsError,
    personalAgentSettings,
    personalAgentSettingsError,
    selectedMission,
    selectedMissionId,
    setGenerationError,
    setGenerationStatus,
    setRetryAttempt,
    setWorkflowPlan,
    teamAgentSettings,
    teamAgentSettingsError,
    workflowTeamId,
    workspaceRevision,
  ]);

  // ── Re-register workflow definition when steps change after adjustment ────
  useEffect(() => {
    if (!selectedMissionId || workflowSteps.length === 0) return;
    const mission = missionsById[selectedMissionId];
    if (!mission) return;

    const definition = toWorkflowDefinition(selectedMissionId, mission.title, workflowSteps);
    missionWorkflowRegistry.register(definition);
  }, [workflowSteps, selectedMissionId, missionsById]);

  return useWorkflowStore();
}

// ── Builders ──────────────────────────────────────────────────────────────────

function buildGoalSummaries(goals: WorkspaceGoalSnapshotDto[]): GoalSummaryItem[] {
  return [...goals]
    .sort((a, b) => a.order - b.order)
    .map(g => ({
      goalId: g.id,
      title: g.title,
      category: g.category ?? '기타',
      suggestedAgentKinds: g.suggestedAgentKinds,
      purpose: g.detail?.purpose,
      deliverable: g.detail?.deliverable,
      dependencies: g.detail?.dependencies,
      completionCriteria: g.detail?.completionCriteria,
      validation: g.detail?.validation,
      stopConditions: g.detail?.stopConditions,
      effectClaims: [{ resource: `mission-goal:${g.id}`, mode: 'write' as const }],
    }));
}
