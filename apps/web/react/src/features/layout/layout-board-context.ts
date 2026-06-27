import { createContext, useContext } from 'react';

export type DragState = { draggingId: string | null; overId: string | null };

export type BoardSignal = DragState & {
  getPanelsForSection: (sectionId: string) => string[];
};

export const LayoutBoardSignalContext = createContext<BoardSignal>({
  draggingId: null,
  overId: null,
  getPanelsForSection: () => [],
});

/** 현재 drag 상태 읽기 */
export function useBoardDrag(): DragState {
  const { draggingId, overId } = useContext(LayoutBoardSignalContext);
  return { draggingId, overId };
}

/** 특정 섹션의 현재 패널 목록 읽기 */
export function useBoardSection(sectionId: string): string[] {
  return useContext(LayoutBoardSignalContext).getPanelsForSection(sectionId);
}
