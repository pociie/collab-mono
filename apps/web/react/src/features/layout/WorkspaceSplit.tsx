/**
 * WorkspaceSplit — Workspace 페이지의 분할 레이아웃
 *
 * shared/layout/workspace-split.ts 의 variant 계약을 읽어
 * PanelLayout 에 전달합니다.
 * 페이지 컴포넌트는 각 slot id 에 콘텐츠만 넘기면 됩니다.
 *
 * 사용:
 *   <WorkspaceSplit variant="default">
 *     {{ primary: <OrchestratorChat />, secondary: <MissionPlan /> }}
 *   </WorkspaceSplit>
 */

import type { ReactNode } from 'react';
import { WORKSPACE_SPLIT_VARIANTS } from '@shared/workspace/split';
import type { WorkspaceVariantId } from '@shared/workspace/split';
import { PanelLayout } from '@/features/layout/PanelLayout';
import type { PanelContent } from '@/features/layout/PanelLayout';

type SlotMap = Partial<Record<string, ReactNode>>;

interface WorkspaceSplitProps {
  variant: WorkspaceVariantId;
  /** 슬롯 ID → 콘텐츠 맵. 예: { primary: <Chat />, secondary: <Plan /> } */
  children: SlotMap;
}

export const WorkspaceSplit = ({ variant, children }: WorkspaceSplitProps) => {
  const def = WORKSPACE_SPLIT_VARIANTS[variant];

  const panelContents: PanelContent[] = def.layout.panels.map(p => ({
    id: p.id,
    content: children[p.id] ?? <DefaultPanelContent slotId={p.id} />,
  }));

  return <PanelLayout layoutDef={def.layout} panels={panelContents} />;
};

const DefaultPanelContent = ({ slotId }: { slotId: string }) => (
  <div
    style={{
      flex: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'var(--fg-subtle)',
      fontSize: 12,
    }}
  >
    {slotId} 슬롯
  </div>
);
