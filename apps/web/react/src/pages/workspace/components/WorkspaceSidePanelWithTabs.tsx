import { ActiveAgentPanel } from '@/pages/workspace/components/agents/ActiveAgentPanel';
import { MissionWorkflowNavigator } from '@/pages/workspace/components/workflow/MissionWorkflowNavigator';
import { useWorkspaceSessionStore } from '@/pages/workspace/workspace-session';
import styles from '@/pages/workspace/workspace.module.css';

type SideView = 'workflow-agent' | 'active-agents';

const SIDE_TABS: { id: SideView; label: string; icon: string }[] = [
  { id: 'workflow-agent', label: 'AI 미션 워크플로우', icon: '⎇' },
  { id: 'active-agents', label: 'Agents', icon: '👥' },
];

export function WorkspaceSidePanelWithTabs() {
  const sideView = useWorkspaceSessionStore(s => s.sideView);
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
        {sideView === 'active-agents' ? <ActiveAgentPanel /> : <MissionWorkflowNavigator />}
      </div>
    </div>
  );
}
