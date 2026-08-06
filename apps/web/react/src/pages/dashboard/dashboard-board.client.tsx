import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Slots } from '@/features/layout';
import { LayoutBoard, usePanelBoard } from '@/features/layout';
import { BottomGrid, MissionBoard, TopGrid } from '@/pages/dashboard/sections';
import { MissionDndSurface } from '@/pages/dashboard/components/workspace/mission-dnd-surface';
import { SECTION_DEFS } from '@/pages/dashboard/layout-config';
import styles from '@/pages/dashboard/dashboard.module.css';

export interface DashboardBoardProps {
  slots: Slots;
}

/**
 * Dashboard의 브라우저 경계.
 *
 * drag, resize, collapse, localStorage 상태만 소유하고 슬롯 콘텐츠는
 * Server Component 또는 SPA adapter에서 주입받는다.
 */
export function DashboardBoard({ slots }: DashboardBoardProps) {
  const board = usePanelBoard(SECTION_DEFS);

  return (
    <LayoutBoard
      sectionIds={board.sectionOrder}
      onSectionReorder={board.reorderSections}
      onPanelSwap={board.swapPanels}
      getPanelsForSection={board.getPanelsForSection}
    >
      <SortableContext items={board.sectionOrder} strategy={verticalListSortingStrategy}>
        <div className={styles.sectionList}>
          {board.sectionOrder.map(sectionId => (
            <div key={sectionId}>
              {sectionId === 'top' && <TopGrid slots={slots} />}
              {sectionId === 'missions' && (
                <MissionDndSurface>
                  <MissionBoard slots={slots} />
                </MissionDndSurface>
              )}
              {sectionId === 'bottom' && <BottomGrid slots={slots} />}
            </div>
          ))}
        </div>
      </SortableContext>
    </LayoutBoard>
  );
}
