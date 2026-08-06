import { withPanelLayout, withSortableSection } from '@/features/layout';
import type { Slots } from '@/features/layout';
import { TOP_GRID_DEF, MISSION_BOARD_DEF, BOTTOM_GRID_DEF } from '@/pages/dashboard/layout-config';

// Base components — Slots 인터페이스 문서화 역할.
// withPanelLayout이 렌더링을 PanelLayout으로 대체하므로 실제로 호출되지 않습니다.
function TopGridBase(_: { slots: Slots }) {
  return null;
}
function MissionBoardBase(_: { slots: Slots }) {
  return null;
}
function BottomGridBase(_: { slots: Slots }) {
  return null;
}

export const TopGrid = withSortableSection('top', { height: 500 })(
  withPanelLayout('top', TOP_GRID_DEF, { storageKey: 'dashboard:top' })(TopGridBase),
);

export const MissionBoard = withSortableSection('missions', { height: 260 })(
  withPanelLayout('missions', MISSION_BOARD_DEF, { storageKey: 'dashboard:missions' })(
    MissionBoardBase,
  ),
);

export const BottomGrid = withSortableSection('bottom', { height: 210 })(
  withPanelLayout('bottom', BOTTOM_GRID_DEF, { storageKey: 'dashboard:bottom' })(BottomGridBase),
);
