import { useEffect } from 'react';
import type {
  GoalSummaryItem,
  AgentEntryItem,
  PersonalOverrideItem,
  HarnessContextItem,
} from '@collab/feature-agent-runtime/read-model';
import type { WorkspaceGoalSnapshotDto } from '@collab/app-board';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { useWorkflowStore } from '@/stores/useWorkflowStore';
import {
  useTeamAgentSettings,
  usePersonalAgentSettings,
} from '@/application/queries/use-agent-settings';
import { createWorkflowAIClient } from '@/lib/ai/model-provider.config';
import { mergeWorkflow } from './merge-workflow';
import { validateWorkflowPlan } from './workflow-validator';
import { missionWorkflowRegistry } from './mission-workflow-registry';
import { toWorkflowDefinition } from './to-workflow-definition';
import { createWorkflowPlanGenerator } from '@/composition/workflow-generation';

export function useWorkflowContext() {
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);
  const missionsById = useProjectWorkspaceStore(s => s.missionsById);
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);

  const { data: teamAgentSettings } = useTeamAgentSettings(activeTeamId || undefined);
  const { data: personalAgentSettings } = usePersonalAgentSettings(currentUserId || undefined);

  const {
    generationStatus,
    workflowSteps,
    setRetryAttempt,
    setGenerationError,
    setWorkflowPlan,
    setGenerationStatus,
  } = useWorkflowStore();

  // ── Workflow generation — triggers when generationStatus resets to 'idle' ──
  useEffect(() => {
    if (!selectedMissionId || !teamAgentSettings || !personalAgentSettings) return;
    if (generationStatus !== 'idle') return;

    const mission = missionsById[selectedMissionId];
    if (!mission) return;

    setGenerationStatus('generating');

    const goals = buildGoalSummaries(mission.goals);
    const harnessContext = buildHarnessContext(teamAgentSettings);
    const personalOverrides: PersonalOverrideItem[] = personalAgentSettings.overrides.map(o => ({
      agentRole: o.agentRole,
      preferredModel: o.preferredModel,
    }));

    let aiClient;
    try {
      aiClient = createWorkflowAIClient(
        teamAgentSettings.modelProviders,
        personalAgentSettings.modelAuth,
        teamAgentSettings.modelProviders[0]?.id,
      );
    } catch (err) {
      setGenerationError(
        err instanceof Error ? err.message : '워크플로 AI 클라이언트를 초기화하지 못했습니다.',
      );
      return;
    }

    const teamEntries: AgentEntryItem[] = teamAgentSettings.entries.map(e => ({
      agent: {
        id: e.agent.id,
        scope: e.agent.scope,
        instructions: e.agent.instructions,
        skills: e.agent.skills,
      },
      policy: e.policy,
    }));

    const useCase = createWorkflowPlanGenerator(aiClient);

    useCase
      .execute(
        {
          missionId: selectedMissionId,
          goals,
          teamAgentEntries: teamEntries,
          harnessContext,
          personalOverrides,
          model: teamAgentSettings.defaultModel,
          provider: teamAgentSettings.modelProviders[0]?.id,
        },
        {
          onAttempt: (attempt, _max) => setRetryAttempt(attempt),
        },
      )
      .then(plan => {
        const goalDtos = goals.map(g => ({ id: g.goalId, title: g.title }));
        const steps = mergeWorkflow(plan, goalDtos, teamAgentSettings, personalAgentSettings);
        const validation = validateWorkflowPlan(plan, steps, teamAgentSettings);

        const definition = toWorkflowDefinition(selectedMissionId, mission.title, steps);
        missionWorkflowRegistry.register(definition);

        setWorkflowPlan(plan, steps, validation);
      })
      .catch((err: unknown) => {
        setGenerationError(err instanceof Error ? err.message : String(err));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMissionId, teamAgentSettings, personalAgentSettings, generationStatus]);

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
    }));
}

function buildHarnessContext(team: { declarations: unknown[] }): HarnessContextItem {
  return {
    harnessFlows: team.declarations.map((d: unknown) => {
      const decl = d as {
        id?: string;
        fromAgentId?: string;
        toAgentId?: string;
        spec?: { trigger?: string };
        policy?: { maxCoordination?: number };
      };
      return {
        id: decl.id ?? '',
        from: decl.fromAgentId ?? '',
        to: decl.toAgentId ?? '',
        trigger: decl.spec?.trigger ?? 'always',
        reviewGate: 'auto',
        limits: { maxCoordination: decl.policy?.maxCoordination ?? 3 },
      };
    }),
    harnessSettings: {},
  };
}
