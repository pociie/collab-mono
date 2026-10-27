import { useMemo } from 'react';
import {
  createMissionOrchestrationPlan,
  projectMissionOrchestrationRuntime,
} from '@/application/workflows/mission-orchestration-plan';
import { useChatRuntimeStore } from '@/lib/chat-client/chat-runtime-store';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkflowStore } from '@/stores/useWorkflowStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { MissionWorkflowGraph } from './MissionWorkflowGraph';
import styles from '@/pages/workspace/workspace.module.css';

export function MissionWorkflowNavigator() {
  const selectedMissionId = useWorkspaceMissionUiStore(state => state.selectedMissionId);
  const selectedMission = useProjectWorkspaceStore(state =>
    selectedMissionId ? state.missionsById[selectedMissionId] : undefined,
  );
  const workflowPlan = useWorkflowStore(state => state.workflowPlan);
  const workflowSteps = useWorkflowStore(state => state.workflowSteps);
  const pendingAdjustment = useWorkflowStore(state => state.pendingAdjustment);
  const generationStatus = useWorkflowStore(state => state.generationStatus);
  const generationError = useWorkflowStore(state => state.generationError);
  const orchestratorRuns = useChatRuntimeStore(state => state.orchestratorRuns);
  const subAgentRuns = useChatRuntimeStore(state => state.subAgentRuns);
  const projectedWorkflowSteps = pendingAdjustment?.previewSteps ?? workflowSteps;

  const plan = useMemo(
    () => createMissionOrchestrationPlan(selectedMission, projectedWorkflowSteps, workflowPlan),
    [selectedMission, projectedWorkflowSteps, workflowPlan],
  );
  const runtime = useMemo(
    () =>
      plan ? projectMissionOrchestrationRuntime(plan, orchestratorRuns, subAgentRuns) : undefined,
    [plan, orchestratorRuns, subAgentRuns],
  );

  if (!selectedMission) {
    return (
      <section className={`${styles.workflowStrip} ${styles.workflowVizPanel}`}>
        <div className={styles.workflowItems}>
          <div className={styles.workflowItem}>
            미션을 선택하면 AI 미션 워크플로우가 표시됩니다.
          </div>
        </div>
      </section>
    );
  }

  if (!plan || !runtime) {
    const projectionFailed = generationStatus === 'ready';
    return (
      <section className={`${styles.workflowStrip} ${styles.workflowVizPanel}`}>
        <div className={styles.workflowItems}>
          <div className={styles.workflowItem}>
            {generationStatus === 'error'
              ? `워크플로 분석 실패: ${generationError ?? '알 수 없는 오류'}`
              : projectionFailed
                ? '워크플로 렌더링 실패: AI 응답의 Architecture/Swarm 계약을 화면 그래프로 변환하지 못했습니다.'
                : '/chat AI 응답에서 Goal별 Agent, Architecture, Swarm 구성을 분석하고 있습니다.'}
          </div>
        </div>
      </section>
    );
  }

  const preparing =
    generationStatus === 'idle' ||
    generationStatus === 'generating' ||
    generationStatus === 'retrying';

  return (
    <div className={`${styles.workflowStrip} ${styles.missionWorkflowTab}`}>
      <MissionWorkflowGraph
        plan={plan}
        runtime={runtime}
        preparing={preparing}
        previewing={Boolean(pendingAdjustment)}
      />
    </div>
  );
}
