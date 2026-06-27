import { DashboardBoard } from '@/pages/dashboard/dashboard-board.client';
import { DashboardHeader } from '@/pages/dashboard/dashboard-slots';
import {
  MissionPoolBoard,
  ActiveMissionBoard,
  PendingMissionBoard,
} from '@/pages/dashboard/components/workspace/mission-board.client';
import { WorkloadPanel } from '@/pages/dashboard/components/team/workload-panel.client';
import { useState } from 'react';
import { MissionEditorModal } from '@/pages/dashboard/components/workspace/mission-editor-modal';
import { DocumentEditorModal } from '@/pages/dashboard/components/workspace/document-editor-modal';
import {
  DocumentBoardSlot,
  DocumentViewerSlot,
} from '@/pages/dashboard/components/workspace/document-panels.rsc';
import { DeadlineSlot } from '@/pages/dashboard/components/workspace/deadline-panel.rsc';
import { useTeamSelection } from '@/features/team/useTeamSelection';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceDocumentUiStore } from '@/stores/workspace-document-ui-store';
import type { Slots } from '@/features/layout';
import styles from '@/pages/dashboard/dashboard.module.css';

export default function DashboardPage() {
  const [documentEditorOpen, setDocumentEditorOpen] = useState(false);
  const { activeTeamId } = useTeamSelection();
  const currentUserId = useProjectWorkspaceStore(s => s.currentUserId);
  const activeDocId = useWorkspaceDocumentUiStore(s => s.activeDocumentId);

  const slots: Slots = {
    'docs-board': <DocumentBoardSlot teamId={activeTeamId} />,
    'doc-viewer': (
      <DocumentViewerSlot
        teamId={activeTeamId}
        userId={currentUserId}
        activeDocId={activeDocId}
      />
    ),
    pool:     <MissionPoolBoard />,
    mine:     <ActiveMissionBoard />,
    others:   <PendingMissionBoard />,
    workload: <WorkloadPanel />,
    deadline: <DeadlineSlot teamId={activeTeamId} />,
  };

  return (
    <div className={styles.page}>
      <DashboardHeader onOpenDocumentEditor={() => setDocumentEditorOpen(true)} />
      <DashboardBoard slots={slots} />
      <MissionEditorModal />
      <DocumentEditorModal
        open={documentEditorOpen}
        onClose={() => setDocumentEditorOpen(false)}
      />
    </div>
  );
}
