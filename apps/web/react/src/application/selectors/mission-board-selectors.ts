/**
 * Mission board selectors — Phase 7 items 1-4 (SSD-14)
 *
 * Pure functions deriving the three-lane mission board projection from the
 * normalized entity state in useProjectWorkspaceStore.
 *
 * Lane classification is assignee-based (Phase 7 item 2), NOT status-based:
 *   pool   — active goals with no assignee (goal.assigneeId is undefined)
 *   mine   — active goals assigned to currentUserId
 *   others — active goals assigned to any other user
 *
 * Mission status is a separate optional filter dimension (Phase 7 item 3).
 * Goal-level filters applied in this order (Phase 7 item 4):
 *   1. Mission must belong to activeTeam + activeProject
 *   2. Mission must not be 'deployed' (completed)
 *   3. effectiveWorkAreaIds filter on mission.workAreaId (empty = all)
 *   4. selectedMissionWorkAreaIds tab filter (empty = all)
 *   5. selectedMissionSources filter on mission.source (empty = all)
 *   6. missionStatusFilter on goal.status (null = all active)
 *   7. Always exclude fulfilled and rejected goals
 *   8. missionSearch case-insensitive match on goal.title or mission.title
 * Then classify by assigneeId and sort within each lane.
 *
 * Document-Mission-source anchor relationship (Phase 7 item 1):
 *   WorkspaceMissionSnapshotDto.fromDocId → WorkspaceDocumentSnapshotDto.id
 *   The source anchor (specific block) is resolved in Phase 8 (extraction).
 *   For the board, only the document title is shown via fromDoc on GoalView.
 */

import { useMemo } from 'react';
import type {
  WorkspaceMissionSnapshotDto,
  WorkspaceGoalSnapshotDto,
  WorkspaceDocumentSnapshotDto,
} from '@collab/app-workspace-api';
import type { GoalStatusDto } from '@collab/app-workspace-api';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import {
  useWorkspaceMissionUiStore,
  type MissionSort,
} from '@/stores/workspace-mission-ui-store';

export type GoalStatus =
  | 'planned'
  | 'executing'
  | 'decision_pending'
  | 'fulfilled'
  | 'rejected';

export type GoalView = {
  id: string;
  missionId?: string;
  missionStatus?: string;
  title: string;
  category?: string;
  owner?: string;
  status: GoalStatus;
  progress: number;
  pendingAdjustmentCount: number;
  outputCount: number;
  source?: 'doc' | 'manual';
  fromDoc?: string;
  eta?: string;
  due?: string;
  suggestedAgentKinds?: string[];
  ownerInitials?: string;
  ownerColor?: string;
};

// ── Avatar helpers (shared with WorkloadPanel) ────────────────────────────────

const AVATAR_COLORS = [
  '#8E97E8', '#D070BC', '#5BA4FF', '#A78AF8', '#4DC8A0', '#F09060',
];

function hashColor(userId: string): string {
  let h = 0;
  for (let i = 0; i < userId.length; i++) {
    h = (h * 31 + userId.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[h % AVATAR_COLORS.length]!;
}

function nameInitials(displayName: string): string {
  return displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]!.toUpperCase())
    .join('');
}

// ── ETA parsing for sort ──────────────────────────────────────────────────────

function parseEtaDays(eta: string | undefined): number {
  if (!eta) return Infinity;
  const n = parseFloat(eta.replace(/d$/i, ''));
  return Number.isFinite(n) && n >= 0 ? n : Infinity;
}

// ── GoalView mapper ───────────────────────────────────────────────────────────

export function goalToView(
  goal: WorkspaceGoalSnapshotDto,
  mission: WorkspaceMissionSnapshotDto,
  usersById: Record<string, { displayName: string }>,
  documentsById: Record<string, Pick<WorkspaceDocumentSnapshotDto, 'title'>>,
): GoalView {
  const user = goal.assigneeId ? usersById[goal.assigneeId] : undefined;
  const doc = mission.fromDocId ? documentsById[mission.fromDocId] : undefined;
  return {
    id: goal.id,
    missionId: mission.id,
    missionStatus: mission.status,
    title: goal.title,
    category: goal.category,
    owner: user?.displayName,
    status: goal.status as GoalView['status'],
    progress: goal.progress,
    pendingAdjustmentCount: 0,
    outputCount: 0,
    source: goal.source,
    fromDoc: doc?.title,
    eta: goal.eta,
    due: goal.due,
    suggestedAgentKinds: goal.suggestedAgentKinds,
    ownerInitials: user ? nameInitials(user.displayName) : undefined,
    ownerColor: goal.assigneeId ? hashColor(goal.assigneeId) : undefined,
  };
}

// ── Sort helper ───────────────────────────────────────────────────────────────

const STATUS_ORDER: Record<GoalStatusDto, number> = {
  executing: 0,
  planned: 1,
  decision_pending: 2,
  fulfilled: 3,
  rejected: 4,
};

function sortGoals(goals: GoalView[], sort: MissionSort): GoalView[] {
  const out = [...goals];
  switch (sort) {
    case 'eta-asc':
      out.sort((a, b) => parseEtaDays(a.eta) - parseEtaDays(b.eta));
      break;
    case 'eta-desc':
      out.sort((a, b) => parseEtaDays(b.eta) - parseEtaDays(a.eta));
      break;
    case 'status': {
      const s = STATUS_ORDER;
      out.sort((a, b) =>
        (s[a.status as GoalStatusDto] ?? 99) - (s[b.status as GoalStatusDto] ?? 99),
      );
      break;
    }
  }
  return out;
}

// ── Pure projection ───────────────────────────────────────────────────────────

export interface MissionBoardInput {
  revision: string;
  activeTeamId: string;
  activeProjectId: string;
  currentUserId: string;
  missionIds: string[];
  missionsById: Record<string, WorkspaceMissionSnapshotDto>;
  usersById: Record<string, { displayName: string }>;
  documentsById: Record<string, Pick<WorkspaceDocumentSnapshotDto, 'title'>>;
  effectiveWorkAreaIds: string[];
  // UI filter state
  missionSearch: string;
  missionStatusFilter: GoalStatusDto[] | null;
  selectedMissionWorkAreaIds: string[];
  selectedMissionSources: ('doc' | 'manual')[];
  missionSort: MissionSort;
}

export interface MissionBoardProjection {
  /** Unassigned active goals */
  pool: GoalView[];
  /** Goals assigned to currentUserId */
  mine: GoalView[];
  /** Goals assigned to any other user */
  others: GoalView[];
}

export function computeMissionBoardProjection(
  input: MissionBoardInput,
): MissionBoardProjection {
  const {
    revision,
    activeTeamId,
    activeProjectId,
    currentUserId,
    missionIds,
    missionsById,
    usersById,
    documentsById,
    effectiveWorkAreaIds,
    missionSearch,
    missionStatusFilter,
    selectedMissionWorkAreaIds,
    selectedMissionSources,
    missionSort,
  } = input;

  const empty: MissionBoardProjection = { pool: [], mine: [], others: [] };
  if (revision === 'unloaded' || !activeTeamId || !activeProjectId) return empty;

  const searchLower = missionSearch.toLowerCase();

  const pool: GoalView[] = [];
  const mine: GoalView[] = [];
  const others: GoalView[] = [];

  for (const missionId of missionIds) {
    const mission = missionsById[missionId];
    if (!mission) continue;

    // 1. Scope filter
    if (mission.teamId !== activeTeamId || mission.projectId !== activeProjectId) continue;

    // 2. Deployed missions are archived
    if (mission.status === 'deployed') continue;

    // 3. effectiveWorkAreaIds (undefined workAreaId on mission = include in all areas)
    if (
      mission.workAreaId !== undefined &&
      effectiveWorkAreaIds.length > 0 &&
      !effectiveWorkAreaIds.includes(mission.workAreaId)
    ) continue;

    // 4. selectedMissionWorkAreaIds tab filter
    if (
      selectedMissionWorkAreaIds.length > 0 &&
      mission.workAreaId !== undefined &&
      !selectedMissionWorkAreaIds.includes(mission.workAreaId)
    ) continue;

    // 5. source filter
    if (
      selectedMissionSources.length > 0 &&
      !selectedMissionSources.includes(mission.source)
    ) continue;

    for (const goal of mission.goals) {
      // 7. Always exclude terminal statuses
      if (goal.status === 'fulfilled' || goal.status === 'rejected') continue;

      // 6. Status filter (applied after terminal exclusion)
      if (missionStatusFilter !== null && !missionStatusFilter.includes(goal.status)) continue;

      // 8. Text search on goal title or mission title
      if (
        searchLower &&
        !goal.title.toLowerCase().includes(searchLower) &&
        !mission.title.toLowerCase().includes(searchLower)
      ) continue;

      const view = goalToView(goal, mission, usersById, documentsById);

      // Lane classification by assignee (Phase 7 item 2)
      if (!goal.assigneeId) {
        // Pool: only pending (논의) missions extracted from documents
        if (mission.status === 'pending' && mission.source === 'doc') {
          pool.push(view);
        }
      } else if (goal.assigneeId === currentUserId) {
        mine.push(view);
      } else {
        others.push(view);
      }
    }
  }

  return {
    pool: sortGoals(pool, missionSort),
    mine: sortGoals(mine, missionSort),
    others: sortGoals(others, missionSort),
  };
}

// ── React hook ────────────────────────────────────────────────────────────────

export function useMissionBoardProjection(): MissionBoardProjection {
  const revision            = useProjectWorkspaceStore(s => s.revision);
  const activeTeamId        = useProjectWorkspaceStore(s => s.activeTeamId);
  const activeProjectId     = useProjectWorkspaceStore(s => s.activeProjectId);
  const currentUserId       = useProjectWorkspaceStore(s => s.currentUserId);
  const missionIds          = useProjectWorkspaceStore(s => s.missionIds);
  const missionsById        = useProjectWorkspaceStore(s => s.missionsById);
  const usersById           = useProjectWorkspaceStore(s => s.usersById);
  const documentsById       = useProjectWorkspaceStore(s => s.documentsById);
  const projectsById        = useProjectWorkspaceStore(s => s.projectsById);
  const assignedWorkAreaIds = useProjectWorkspaceStore(s => s.assignedWorkAreaIds);
  const missionSearch               = useWorkspaceMissionUiStore(s => s.missionSearch);
  const missionStatusFilter         = useWorkspaceMissionUiStore(s => s.missionStatusFilter);
  const selectedMissionWorkAreaIds  = useWorkspaceMissionUiStore(s => s.selectedMissionWorkAreaIds);
  const selectedMissionSources      = useWorkspaceMissionUiStore(s => s.selectedMissionSources);
  const missionSort                 = useWorkspaceMissionUiStore(s => s.missionSort);

  const effectiveWorkAreaIds = useMemo(() => {
    const project = projectsById[activeProjectId];
    const active = project?.activeWorkAreaIds ?? [];
    if (assignedWorkAreaIds.length === 0) return [];
    return active.filter(id => assignedWorkAreaIds.includes(id));
  }, [activeProjectId, assignedWorkAreaIds, projectsById]);

  return useMemo(
    () =>
      computeMissionBoardProjection({
        revision,
        activeTeamId,
        activeProjectId,
        currentUserId,
        missionIds,
        missionsById,
        usersById,
        documentsById,
        effectiveWorkAreaIds,
        missionSearch,
        missionStatusFilter,
        selectedMissionWorkAreaIds,
        selectedMissionSources,
        missionSort,
      }),
    [
      revision,
      activeTeamId,
      activeProjectId,
      currentUserId,
      missionIds,
      missionsById,
      usersById,
      documentsById,
      effectiveWorkAreaIds,
      missionSearch,
      missionStatusFilter,
      selectedMissionWorkAreaIds,
      selectedMissionSources,
      missionSort,
    ],
  );
}
