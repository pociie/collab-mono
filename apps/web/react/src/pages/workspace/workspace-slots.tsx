import { useMemo } from 'react';
import type { Slots } from '@/features/layout';
import { SlotBoundary } from '@/lib/rsc/SlotBoundary';
import { OrchestratorChat } from '@/pages/workspace/components/chat/OrchestratorChat.client';
import { ActiveAgentPanel } from '@/pages/workspace/components/agents/ActiveAgentPanel';
import { WorkspaceSidePanelWithTabs } from '@/pages/workspace/components/WorkspaceSidePanelWithTabs';

export function useWorkspaceSlots(): Slots {
  return useMemo(
    () => ({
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
          <WorkspaceSidePanelWithTabs />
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
    }),
    [],
  );
}
