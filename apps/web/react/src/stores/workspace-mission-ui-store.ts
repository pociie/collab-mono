import { create } from 'zustand';
import type { GoalStatusDto } from '@collab/workspace-contracts';

export type MissionViewMode = 'pool' | 'mine' | 'team';
export type MissionSort = 'eta-asc' | 'eta-desc' | 'status';
export type MissionSourceFilter = 'doc' | 'manual';

interface WorkspaceMissionUiStore {
  missionViewMode: MissionViewMode;
  missionSearch: string;
  /** null = show all active statuses (planned | executing | decision_pending) */
  missionStatusFilter: GoalStatusDto[] | null;
  selectedMissionWorkAreaIds: string[];
  selectedMissionSources: MissionSourceFilter[];
  missionSort: MissionSort;
  draggingMissionId?: string;
  dragOverLaneId?: string;
  selectedMissionId?: string;
  missionEditorOpen: boolean;
  /** True immediately after "내 작업으로 가져오기" — workspace reads this to auto-open the doc drawer. */
  missionFromEditor: boolean;
  /** True when navigating to workspace to start AI workflow execution. */
  launchOrchestratorOnEnter: boolean;

  setMissionViewMode(mode: MissionViewMode): void;
  setMissionSearch(q: string): void;
  setMissionStatusFilter(statuses: GoalStatusDto[] | null): void;
  setSelectedMissionWorkAreaIds(ids: string[]): void;
  setSelectedMissionSources(sources: MissionSourceFilter[]): void;
  setMissionSort(sort: MissionSort): void;
  setDraggingMission(id: string | undefined): void;
  setDragOverLane(id: string | undefined): void;
  selectMission(id: string | undefined): void;
  setMissionEditorOpen(open: boolean): void;
  setMissionFromEditor(v: boolean): void;
  setLaunchOrchestratorOnEnter(v: boolean): void;
  hydrateSelectedMission(id: string | undefined): void;
  resetMissionSelection(): void;
}

export const useWorkspaceMissionUiStore = create<WorkspaceMissionUiStore>((set, get) => ({
  missionViewMode: 'pool',
  missionSearch: '',
  missionStatusFilter: null,
  selectedMissionWorkAreaIds: [],
  selectedMissionSources: [],
  missionSort: 'eta-asc',
  draggingMissionId: undefined,
  dragOverLaneId: undefined,
  selectedMissionId: undefined,
  missionEditorOpen: false,
  missionFromEditor: false,
  launchOrchestratorOnEnter: false,

  setMissionViewMode: (mode) => set({ missionViewMode: mode }),
  setMissionSearch: (q) => set({ missionSearch: q }),
  setMissionStatusFilter: (statuses) => set({ missionStatusFilter: statuses }),
  setSelectedMissionWorkAreaIds: (ids) => set({ selectedMissionWorkAreaIds: ids }),
  setSelectedMissionSources: (sources) => set({ selectedMissionSources: sources }),
  setMissionSort: (sort) => set({ missionSort: sort }),
  setDraggingMission: (id) => set({ draggingMissionId: id }),
  setDragOverLane: (id) => set({ dragOverLaneId: id }),
  selectMission: (id) => set({ selectedMissionId: id }),
  setMissionEditorOpen: (open) => set({ missionEditorOpen: open }),
  setMissionFromEditor: (v) => set({ missionFromEditor: v }),
  setLaunchOrchestratorOnEnter: (v) => set({ launchOrchestratorOnEnter: v }),
  hydrateSelectedMission: (id) => set({
    selectedMissionId: id,
    missionEditorOpen: id ? get().missionEditorOpen : false,
  }),
  resetMissionSelection: () => set({
    selectedMissionId: undefined,
    missionEditorOpen: false,
  }),
}));
