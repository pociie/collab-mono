import type { Slots } from '@/features/layout';
import { SlotBoundary } from '@/lib/rsc/SlotBoundary';
import { OrchestratorChat } from '@/pages/workspace/components/chat/OrchestratorChat.client';
import { WorkflowAgentPanel } from '@/pages/workspace/components/workflow/WorkflowAgentPanel';
import { ActiveAgentPanel } from '@/pages/workspace/components/agents/ActiveAgentPanel';
import { useWorkspaceSessionStore } from '@/pages/workspace/workspace-session';
import styles from '@/pages/workspace/workspace.module.css';

type SideView = 'workflow-agent' | 'active-agents';

const SIDE_TABS: { id: SideView; label: string; icon: string }[] = [
  { id: 'workflow-agent', label: 'Flow',   icon: '⎇' },
  { id: 'active-agents', label: 'Agents', icon: '👥' },
];

// 우측 패널: 상단 탭 바 + 패널 콘텐츠
function SidePanelWithTabs() {
  const sideView   = useWorkspaceSessionStore(s => s.sideView);
  const setSideView = useWorkspaceSessionStore(s => s.setSideView);

  return (
    <div className={styles.sidePanelWrap}>
      <div className={styles.sidePanelTabBar}>
        {SIDE_TABS.map(tab => (
          <button
            key={tab.id}
            type="button"
            className={`${styles.sidePanelTab} ${sideView === tab.id ? styles.sidePanelTabActive : ''}`}
            onClick={() => setSideView(tab.id)}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
      <div className={styles.sidePanelContent}>
        {sideView === 'active-agents' ? <ActiveAgentPanel /> : <WorkflowAgentPanel />}
      </div>
    </div>
  );
}

export function buildWorkspaceSlots(): Slots {
  return {
    'orchestrator-chat': (
      <SlotBoundary
        slotId="orchestrator-chat"
        loadingLabel="대화를 불러오는 중입니다"
        errorTitle="대화를 불러오지 못했습니다"
        errorDetail="다른 패널은 계속 사용할 수 있습니다."
      >
        <OrchestratorChat />
      </SlotBoundary>
    ),
    'workflow-agent': (
      <SlotBoundary
        slotId="workflow-agent"
        loadingLabel="Workflow 정보를 불러오는 중입니다"
        errorTitle="Workflow 정보를 불러오지 못했습니다"
        errorDetail="다른 패널은 계속 사용할 수 있습니다."
      >
        <SidePanelWithTabs />
      </SlotBoundary>
    ),
    'active-agents': (
      <SlotBoundary
        slotId="active-agents"
        loadingLabel="에이전트 정보를 불러오는 중입니다"
        errorTitle="에이전트 정보를 불러오지 못했습니다"
        errorDetail="다른 패널은 계속 사용할 수 있습니다."
      >
        <ActiveAgentPanel />
      </SlotBoundary>
    ),
  };
}
