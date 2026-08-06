import { createContext, useContext } from 'react';

export type MissionLaneId = 'pool' | 'mine' | 'others';

export interface MissionDndState {
  /** The active Team membership allows browser mutations. */
  canWrite: boolean;
  /** Goal ID currently being dragged, null if nothing is dragging */
  draggingGoalId: string | null;
  /** Lane the drag originated from */
  draggingFromLane: MissionLaneId | null;
  /** Lane currently hovered over, null if not over a valid drop target */
  overLaneId: MissionLaneId | null;
}

export const MissionDndContext = createContext<MissionDndState>({
  canWrite: false,
  draggingGoalId: null,
  draggingFromLane: null,
  overLaneId: null,
});

export function useMissionDndState(): MissionDndState {
  return useContext(MissionDndContext);
}
