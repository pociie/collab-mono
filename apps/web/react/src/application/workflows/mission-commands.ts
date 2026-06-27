/**
 * Mission command workflows — Phase 7 item 5 (SSD-14)
 *
 * Three mutations for goal-level mission state changes:
 *   assignMission   — set goal.assigneeId (pool → mine / pool → others)
 *   unassignMission — clear goal.assigneeId (mine / others → pool)
 *   updateMission   — update goal status or progress (from Mission editor)
 *
 * Optimistic updates immediately patch useProjectWorkspaceStore so the board
 * projection (useMissionBoardProjection) reflects the change without waiting
 * for the server round-trip. The server stores the change in an in-memory
 * overlay (MissionOverlayService) so it survives workspace reloads.
 *
 * afterCommit effects (workspace refresh + revision revalidation) are wired
 * in Phase 7 items 12-13.
 */

import { defineMutation } from '../mutations/application-mutation.js';
import { refresh } from '../mutations/effects/refresh.js';
import { projectWorkspaceResource } from '../resources/project-workspace-resource.js';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore.js';
import type { GoalStatusDto } from '@collab/workspace-contracts';

const WORKSPACE_ADMIN = '/workspace-admin' as const;

function workspaceScope() {
  const { activeTeamId, activeProjectId, currentUserId } = useProjectWorkspaceStore.getState();
  return { teamId: activeTeamId, projectId: activeProjectId, userId: currentUserId };
}

async function postJson(url: string, body: object): Promise<Response> {
  return fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
}

async function patchJson(url: string, body: object): Promise<Response> {
  return fetch(url, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
}

// ── Zustand goal patcher ───────────────────────────────────────────────────────

function patchGoalInStore(
  missionId: string,
  goalId: string,
  patch: Partial<{ assigneeId: string | undefined; status: GoalStatusDto; progress: number }>,
): void {
  useProjectWorkspaceStore.setState(s => {
    const mission = s.missionsById[missionId];
    if (!mission) return s;
    return {
      missionsById: {
        ...s.missionsById,
        [missionId]: {
          ...mission,
          goals: mission.goals.map(g => (g.id === goalId ? { ...g, ...patch } : g)),
        },
      },
    };
  });
}

// ── assignMission ──────────────────────────────────────────────────────────────

export interface AssignMissionInput {
  goalId: string;
  missionId: string;
  assigneeId: string;
}

interface AssignCheckpoint {
  missionId: string;
  goalId: string;
  prevAssigneeId: string | undefined;
}

export const assignMissionWorkflow = defineMutation<AssignMissionInput, void, AssignCheckpoint>({
  optimistic: {
    apply({ missionId, goalId, assigneeId }, _runtime): AssignCheckpoint {
      const store = useProjectWorkspaceStore.getState();
      const goal = store.missionsById[missionId]?.goals.find(g => g.id === goalId);
      const checkpoint: AssignCheckpoint = {
        missionId,
        goalId,
        prevAssigneeId: goal?.assigneeId,
      };
      patchGoalInStore(missionId, goalId, { assigneeId });
      return checkpoint;
    },
    rollback({ missionId, goalId, prevAssigneeId }, _runtime): void {
      patchGoalInStore(missionId, goalId, { assigneeId: prevAssigneeId });
    },
  },

  async execute({ goalId, missionId, assigneeId }) {
    const res = await postJson(`${WORKSPACE_ADMIN}/mission/assign`, { goalId, missionId, assigneeId });
    if (!res.ok) throw new Error(`assignMission failed: ${res.status}`);
  },

  afterCommit: [
    refresh(projectWorkspaceResource, () => workspaceScope()),
  ],
});

// ── unassignMission ────────────────────────────────────────────────────────────

export interface UnassignMissionInput {
  goalId: string;
  missionId: string;
}

interface UnassignCheckpoint {
  missionId: string;
  goalId: string;
  prevAssigneeId: string | undefined;
}

export const unassignMissionWorkflow = defineMutation<UnassignMissionInput, void, UnassignCheckpoint>({
  optimistic: {
    apply({ missionId, goalId }, _runtime): UnassignCheckpoint {
      const store = useProjectWorkspaceStore.getState();
      const goal = store.missionsById[missionId]?.goals.find(g => g.id === goalId);
      const checkpoint: UnassignCheckpoint = {
        missionId,
        goalId,
        prevAssigneeId: goal?.assigneeId,
      };
      patchGoalInStore(missionId, goalId, { assigneeId: undefined });
      return checkpoint;
    },
    rollback({ missionId, goalId, prevAssigneeId }, _runtime): void {
      patchGoalInStore(missionId, goalId, { assigneeId: prevAssigneeId });
    },
  },

  async execute({ goalId, missionId }) {
    const res = await postJson(`${WORKSPACE_ADMIN}/mission/unassign`, { goalId, missionId });
    if (!res.ok) throw new Error(`unassignMission failed: ${res.status}`);
  },

  afterCommit: [
    refresh(projectWorkspaceResource, () => workspaceScope()),
  ],
});

// ── extractDocumentMissions ────────────────────────────────────────────────────

export interface ExtractDocumentMissionsInput {
  documentId: string;
  projectId: string;
  sourceAnchorIds: string[];
  expectedRevision?: string;
}

interface ExtractDocumentMissionsOutput {
  ok: boolean;
  extracted: string[];
  skipped: string[];
}

export const extractDocumentMissionsWorkflow = defineMutation<
  ExtractDocumentMissionsInput,
  ExtractDocumentMissionsOutput
>({
  async execute({ documentId, projectId, sourceAnchorIds, expectedRevision }) {
    const res = await postJson(`${WORKSPACE_ADMIN}/mission/extract`, {
      documentId,
      projectId,
      sourceAnchorIds,
      expectedRevision,
    });
    if (!res.ok) throw new Error(`extractDocumentMissions failed: ${res.status}`);
    return res.json() as Promise<ExtractDocumentMissionsOutput>;
  },

  afterCommit: [
    refresh(projectWorkspaceResource, () => workspaceScope()),
    {
      async run({ runtime }) {
        const { activeTeamId, currentUserId, activeDocumentId } =
          useProjectWorkspaceStore.getState();
        const userParam = currentUserId ? `&userId=${encodeURIComponent(currentUserId)}` : '';
        const docParam = activeDocumentId ? `&docId=${encodeURIComponent(activeDocumentId)}` : '';
        runtime.invalidateRscGeneration(
          `/workspace.rsc?view=viewer&teamId=${encodeURIComponent(activeTeamId)}${userParam}${docParam}`,
        );
      },
    },
  ],
});

// ── setMissionActive ───────────────────────────────────────────────────────────

export interface SetMissionActiveInput {
  missionId: string;
  documentId?: string;
}

interface SetMissionActiveCheckpoint {
  missionId: string;
}

export const setMissionActiveWorkflow = defineMutation<
  SetMissionActiveInput,
  void,
  SetMissionActiveCheckpoint
>({
  optimistic: {
    apply({ missionId }, _runtime): SetMissionActiveCheckpoint {
      useProjectWorkspaceStore.setState(s => {
        const mission = s.missionsById[missionId];
        if (!mission) return s;
        return {
          missionsById: {
            ...s.missionsById,
            [missionId]: { ...mission, status: 'active' },
          },
        };
      });
      return { missionId };
    },
    rollback({ missionId }, _runtime): void {
      useProjectWorkspaceStore.setState(s => {
        const mission = s.missionsById[missionId];
        if (!mission) return s;
        return {
          missionsById: {
            ...s.missionsById,
            [missionId]: { ...mission, status: 'deployed' },
          },
        };
      });
    },
  },

  async execute({ missionId, documentId }) {
    const res = await postJson(`${WORKSPACE_ADMIN}/mission/set-active`, { missionId, documentId });
    if (!res.ok) throw new Error(`setMissionActive failed: ${res.status}`);
  },

  afterCommit: [
    refresh(projectWorkspaceResource, () => workspaceScope()),
  ],
});

// ── updateMission ──────────────────────────────────────────────────────────────

export interface UpdateMissionInput {
  goalId: string;
  missionId: string;
  status?: GoalStatusDto;
  progress?: number;
}

interface UpdateCheckpoint {
  missionId: string;
  goalId: string;
  prevStatus: GoalStatusDto;
  prevProgress: number;
}

export const updateMissionWorkflow = defineMutation<UpdateMissionInput, void, UpdateCheckpoint>({
  optimistic: {
    apply({ missionId, goalId, status, progress }, _runtime): UpdateCheckpoint {
      const store = useProjectWorkspaceStore.getState();
      const goal = store.missionsById[missionId]?.goals.find(g => g.id === goalId);
      const checkpoint: UpdateCheckpoint = {
        missionId,
        goalId,
        prevStatus: goal?.status ?? 'planned',
        prevProgress: goal?.progress ?? 0,
      };
      const patch: Partial<{ status: GoalStatusDto; progress: number }> = {};
      if (status !== undefined) patch.status = status;
      if (progress !== undefined) patch.progress = progress;
      if (Object.keys(patch).length > 0) patchGoalInStore(missionId, goalId, patch);
      return checkpoint;
    },
    rollback({ missionId, goalId, prevStatus, prevProgress }, _runtime): void {
      patchGoalInStore(missionId, goalId, { status: prevStatus, progress: prevProgress });
    },
  },

  async execute({ goalId, missionId, status, progress }) {
    const res = await patchJson(`${WORKSPACE_ADMIN}/mission/goal`, { goalId, missionId, status, progress });
    if (!res.ok) throw new Error(`updateMission failed: ${res.status}`);
  },

  afterCommit: [
    refresh(projectWorkspaceResource, () => workspaceScope()),
  ],
});
