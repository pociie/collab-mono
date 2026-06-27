/**
 * Workload projection — Phase 6 item 10 (SSD-14)
 *
 * Derives per-member workload rows from the normalized entity state in
 * useProjectWorkspaceStore. All computation is purely client-side — no
 * extra network request. The projection is gated on a loaded snapshot
 * (revision !== 'unloaded') and returns an empty array otherwise.
 *
 * Filtering rules (§10 of the plan):
 *   1. Missions with status 'deployed' are treated as completed and excluded.
 *   2. Missions must match the current team/project; workAreaId filter is
 *      applied locally from effectiveWorkAreaIds (handles optimistic updates).
 *   3. Goals with status 'fulfilled' or 'rejected' are excluded from ETA sums.
 *   4. ETA values are counted in days. When a goal has no ETA, it contributes
 *      the default 4h estimate (= 0.5d on an 8h workday).
 *   5. Team members with zero assigned goals still appear as 0-count rows.
 *   6. Goals without an assigneeId are excluded from per-member rows.
 */

import { useMemo } from 'react';
import type {
  WorkspaceMissionSnapshotDto,
  WorkspaceGoalSnapshotDto,
  UserSnapshotDto,
  MembershipSnapshotDto,
} from '@collab/workspace-contracts';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useBootstrapQuery } from '@/application/queries/use-bootstrap-query';

const HOURS_PER_WORKDAY = 8;
const DEFAULT_MISSION_HOURS = 4;
const DEFAULT_MISSION_DAYS = DEFAULT_MISSION_HOURS / HOURS_PER_WORKDAY;
const DEFAULT_WEEKLY_CAPACITY_DAYS = 5;

// ── Output types ──────────────────────────────────────────────────────────────

export interface WorkloadRowDto {
  userId: string;
  displayName: string;
  /** Team Membership role (e.g. "member", "admin"). */
  role: string;
  activeMissionCount: number;
  /** Sum of ETA values in days; missing ETA defaults to 4h = 0.5d. */
  estimatedDays: number;
  /** Number of active goals estimated with the default 4h fallback. */
  unestimatedMissionCount: number;
  /** From bootstrap DASHBOARD_WORKLOAD_CAPACITY_DAYS; defaults to 5d (40h). */
  capacityDays?: number;
  estimatedHours: number;
  capacityHours: number;
}

// ── ETA parsing ───────────────────────────────────────────────────────────────

function parseEtaDays(eta: string | undefined): number | null {
  if (!eta) return null;
  const n = parseFloat(eta.replace(/d$/i, ''));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

// ── Mission filter ────────────────────────────────────────────────────────────

function isMissionActive(mission: WorkspaceMissionSnapshotDto): boolean {
  return mission.status !== 'deployed';
}

function isGoalActive(goal: WorkspaceGoalSnapshotDto): boolean {
  return goal.status !== 'fulfilled' && goal.status !== 'rejected';
}

// ── Pure projection ───────────────────────────────────────────────────────────

export interface WorkloadProjectionInput {
  activeTeamId: string;
  activeProjectId: string;
  effectiveWorkAreaIds: string[];
  missionIds: string[];
  missionsById: Record<string, WorkspaceMissionSnapshotDto>;
  usersById: Record<string, UserSnapshotDto>;
  teamMembershipsByKey: Record<string, MembershipSnapshotDto>;
  revision: string;
  capacityDays?: number;
}

export function computeWorkloadRows(params: WorkloadProjectionInput): WorkloadRowDto[] {
  const {
    activeTeamId,
    activeProjectId,
    effectiveWorkAreaIds,
    missionIds,
    missionsById,
    usersById,
    teamMembershipsByKey,
    revision,
    capacityDays,
  } = params;

  if (revision === 'unloaded' || !activeTeamId || !activeProjectId) return [];

  // Accumulated per-user workload
  const byUser = new Map<
    string,
    { missionSet: Set<string>; estimatedDays: number; unestimatedCount: number }
  >();

  // Seed every team member as a 0-row so they always appear
  for (const [key, membership] of Object.entries(teamMembershipsByKey)) {
    const [memberTeamId] = key.split(':');
    if (memberTeamId !== activeTeamId) continue;
    if (!byUser.has(membership.userId)) {
      byUser.set(membership.userId, { missionSet: new Set(), estimatedDays: 0, unestimatedCount: 0 });
    }
  }

  for (const missionId of missionIds) {
    const mission = missionsById[missionId];
    if (!mission) continue;
    if (mission.teamId !== activeTeamId || mission.projectId !== activeProjectId) continue;
    if (!isMissionActive(mission)) continue;

    // workAreaId filter (undefined mission workArea → include in all areas)
    if (
      mission.workAreaId !== undefined &&
      effectiveWorkAreaIds.length > 0 &&
      !effectiveWorkAreaIds.includes(mission.workAreaId)
    ) {
      continue;
    }

    for (const goal of mission.goals) {
      if (!isGoalActive(goal)) continue;
      const { assigneeId } = goal;
      if (!assigneeId) continue;

      let row = byUser.get(assigneeId);
      if (!row) {
        row = { missionSet: new Set(), estimatedDays: 0, unestimatedCount: 0 };
        byUser.set(assigneeId, row);
      }

      row.missionSet.add(mission.id);

      const parsedDays = parseEtaDays(goal.eta);
      const days = parsedDays ?? DEFAULT_MISSION_DAYS;
      row.estimatedDays += days;
      if (parsedDays === null) {
        row.unestimatedCount += 1;
      }
    }
  }

  return Array.from(byUser.entries()).map(([userId, row]) => {
    const user = usersById[userId];
    const membership = teamMembershipsByKey[`${activeTeamId}:${userId}`];
    const effectiveCapacityDays = capacityDays ?? DEFAULT_WEEKLY_CAPACITY_DAYS;
    const estimatedDays = Math.round(row.estimatedDays * 10) / 10;
    return {
      userId,
      displayName: user?.displayName ?? userId,
      role: membership?.role ?? '',
      activeMissionCount: row.missionSet.size,
      estimatedDays,
      estimatedHours: Math.round(estimatedDays * HOURS_PER_WORKDAY * 10) / 10,
      unestimatedMissionCount: row.unestimatedCount,
      capacityDays: effectiveCapacityDays,
      capacityHours: effectiveCapacityDays * HOURS_PER_WORKDAY,
    };
  });
}

// ── React hook ────────────────────────────────────────────────────────────────

export function useWorkloadProjection(): WorkloadRowDto[] {
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);
  const assignedWorkAreaIds = useProjectWorkspaceStore(s => s.assignedWorkAreaIds);
  const missionIds = useProjectWorkspaceStore(s => s.missionIds);
  const missionsById = useProjectWorkspaceStore(s => s.missionsById);
  const usersById = useProjectWorkspaceStore(s => s.usersById);
  const teamMembershipsByKey = useProjectWorkspaceStore(s => s.teamMembershipsByKey);
  const projectsById = useProjectWorkspaceStore(s => s.projectsById);
  const revision = useProjectWorkspaceStore(s => s.revision);

  const { data: bootstrap } = useBootstrapQuery();
  const capacityDays = bootstrap?.ok ? bootstrap.context.workloadCapacityDays : undefined;

  // effectiveWorkAreaIds is derived from the project's active work areas ∩ assigned
  const effectiveWorkAreaIds = useMemo(() => {
    const project = projectsById[activeProjectId];
    const active = project?.activeWorkAreaIds ?? [];
    if (assignedWorkAreaIds.length === 0) return active;
    return active.filter(id => assignedWorkAreaIds.includes(id));
  }, [activeProjectId, assignedWorkAreaIds, projectsById]);

  return useMemo(
    () =>
      computeWorkloadRows({
        activeTeamId,
        activeProjectId,
        effectiveWorkAreaIds,
        missionIds,
        missionsById,
        usersById,
        teamMembershipsByKey,
        revision,
        capacityDays,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      activeTeamId,
      activeProjectId,
      effectiveWorkAreaIds,
      missionIds,
      missionsById,
      usersById,
      teamMembershipsByKey,
      revision,
      capacityDays,
    ],
  );
}
