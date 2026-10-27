import { useEffect } from 'react';
import { useWorkspaceSessionStore } from '@/pages/workspace/workspace-session';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { useWorkflowStore } from '@/stores/useWorkflowStore';
import { useWorkflowContext } from '@/application/workflows/use-workflow-context';
import { WorkspaceExecutionSection } from '@/pages/workspace/sections';
import { useWorkspaceSlots } from '@/pages/workspace/workspace-slots';
import { MissionStatusStrip } from '@/pages/workspace/components/status/MissionStatusStrip';
import { MissionDocumentDrawer } from '@/pages/workspace/components/document/MissionDocumentDrawer';
import { SubmitWorkspaceModal } from '@/pages/workspace/components/submission/SubmitWorkspaceModal';
import styles from '@/pages/workspace/workspace.module.css';

export function WorkspaceBoard() {
  // Own the mission → goal/agent workflow generation lifecycle at page scope.
  // MissionWorkflowNavigator reads the store; page scope starts and retains generation.
  useWorkflowContext();

  const docDrawerOpen = useWorkspaceSessionStore(s => s.docDrawerOpen);
  const submitModalOpen = useWorkspaceSessionStore(s => s.submitModalOpen);
  const openDocDrawer = useWorkspaceSessionStore(s => s.openDocDrawer);
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);
  const missionFromEditor = useWorkspaceMissionUiStore(s => s.missionFromEditor);
  const setMissionFromEditor = useWorkspaceMissionUiStore(s => s.setMissionFromEditor);
  const launchOrchestratorOnEnter = useWorkspaceMissionUiStore(s => s.launchOrchestratorOnEnter);
  const setLaunchOrchestratorOnEnter = useWorkspaceMissionUiStore(
    s => s.setLaunchOrchestratorOnEnter,
  );
  const resetWorkflow = useWorkflowStore(s => s.reset);
  const generationStatus = useWorkflowStore(s => s.generationStatus);
  const generationError = useWorkflowStore(s => s.generationError);
  const setWorkflowRunning = useWorkspaceSessionStore(s => s.setWorkflowRunning);
  const setWorkflowError = useWorkspaceSessionStore(s => s.setWorkflowError);

  // Auto-open the doc drawer when arriving from the mission editor
  useEffect(() => {
    if (missionFromEditor && selectedMissionId) {
      openDocDrawer();
      setMissionFromEditor(false);
    }
  }, [missionFromEditor, selectedMissionId, openDocDrawer, setMissionFromEditor]);

  // Sync workflow generation state → workspace session (isWorkflowRunning / workflowError)
  useEffect(() => {
    setWorkflowRunning(generationStatus === 'generating' || generationStatus === 'retrying');
    setWorkflowError(generationStatus === 'error' ? (generationError ?? undefined) : undefined);
  }, [generationStatus, generationError, setWorkflowRunning, setWorkflowError]);

  // Reset workflow to idle so useWorkflowContext triggers generation on entry
  useEffect(() => {
    if (launchOrchestratorOnEnter && selectedMissionId) {
      if (generationStatus !== 'idle') resetWorkflow();
      setLaunchOrchestratorOnEnter(false);
    }
  }, [
    generationStatus,
    launchOrchestratorOnEnter,
    selectedMissionId,
    resetWorkflow,
    setLaunchOrchestratorOnEnter,
  ]);

  const slots = useWorkspaceSlots();

  return (
    <div className={styles.page}>
      <MissionStatusStrip />
      <div className={styles.content}>
        <WorkspaceExecutionSection slots={slots} />
      </div>
      {docDrawerOpen && <MissionDocumentDrawer />}
      {submitModalOpen && <SubmitWorkspaceModal />}
    </div>
  );
}
