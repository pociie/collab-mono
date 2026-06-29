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
import { useWorkspaceDocumentUiStore } from '@/stores/workspace-document-ui-store.js';
import {
  getWorkspaceGoalSnapshot,
  getWorkspaceScopeSnapshot,
  patchWorkspaceMissionGoal,
  patchWorkspaceMissionStatus,
} from '@/stores/project-workspace-updates.js';
import { httpJson, httpVoid } from '@/application/http/http-client.js';
import type { GoalStatusDto } from '@collab/workspace-contracts';

const WORKSPACE_ADMIN = '/workspace-admin' as const;

function workspaceScope() {
  return getWorkspaceScopeSnapshot();
}

async function postJson(url: string, body: object, errorMessage: string): Promise<void> {
  await httpVoid(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
    errorMessage,
  });
}

async function postJsonResult<T>(url: string, body: object, errorMessage: string): Promise<T> {
  return httpJson<T>(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
    errorMessage,
  });
}

async function patchJson(url: string, body: object, errorMessage: string): Promise<void> {
  await httpVoid(url, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
    errorMessage,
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
      const goal = getWorkspaceGoalSnapshot(missionId, goalId);
      const checkpoint: AssignCheckpoint = {
        missionId,
        goalId,
        prevAssigneeId: goal?.assigneeId,
      };
      patchWorkspaceMissionGoal(missionId, goalId, { assigneeId });
      return checkpoint;
    },
    rollback({ missionId, goalId, prevAssigneeId }, _runtime): void {
      patchWorkspaceMissionGoal(missionId, goalId, { assigneeId: prevAssigneeId });
    },
  },

  async execute({ goalId, missionId, assigneeId }) {
    await postJson(
      `${WORKSPACE_ADMIN}/mission/assign`,
      { goalId, missionId, assigneeId },
      '미션 담당자를 지정하지 못했습니다.',
    );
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
      const goal = getWorkspaceGoalSnapshot(missionId, goalId);
      const checkpoint: UnassignCheckpoint = {
        missionId,
        goalId,
        prevAssigneeId: goal?.assigneeId,
      };
      patchWorkspaceMissionGoal(missionId, goalId, { assigneeId: undefined });
      return checkpoint;
    },
    rollback({ missionId, goalId, prevAssigneeId }, _runtime): void {
      patchWorkspaceMissionGoal(missionId, goalId, { assigneeId: prevAssigneeId });
    },
  },

  async execute({ goalId, missionId }) {
    await postJson(
      `${WORKSPACE_ADMIN}/mission/unassign`,
      { goalId, missionId },
      '미션 담당자 지정을 해제하지 못했습니다.',
    );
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
    return postJsonResult<ExtractDocumentMissionsOutput>(
      `${WORKSPACE_ADMIN}/mission/extract`,
      {
        documentId,
        projectId,
        sourceAnchorIds,
        expectedRevision,
      },
      '문서에서 미션을 추출하지 못했습니다.',
    );
  },

  afterCommit: [
    refresh(projectWorkspaceResource, () => workspaceScope()),
    {
      async run({ runtime }) {
        const { teamId, userId } = getWorkspaceScopeSnapshot();
        const { activeDocumentId } = useWorkspaceDocumentUiStore.getState();
        const userParam = userId ? `&userId=${encodeURIComponent(userId)}` : '';
        const docParam = activeDocumentId ? `&docId=${encodeURIComponent(activeDocumentId)}` : '';
        runtime.invalidateRscGeneration(
          `/workspace.rsc?view=viewer&teamId=${encodeURIComponent(teamId)}${userParam}${docParam}`,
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
      patchWorkspaceMissionStatus(missionId, 'active');
      return { missionId };
    },
    rollback({ missionId }, _runtime): void {
      patchWorkspaceMissionStatus(missionId, 'deployed');
    },
  },

  async execute({ missionId, documentId }) {
    await postJson(
      `${WORKSPACE_ADMIN}/mission/set-active`,
      { missionId, documentId },
      '미션을 활성화하지 못했습니다.',
    );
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
      const goal = getWorkspaceGoalSnapshot(missionId, goalId);
      const checkpoint: UpdateCheckpoint = {
        missionId,
        goalId,
        prevStatus: goal?.status ?? 'planned',
        prevProgress: goal?.progress ?? 0,
      };
      const patch: Partial<{ status: GoalStatusDto; progress: number }> = {};
      if (status !== undefined) patch.status = status;
      if (progress !== undefined) patch.progress = progress;
      if (Object.keys(patch).length > 0) patchWorkspaceMissionGoal(missionId, goalId, patch);
      return checkpoint;
    },
    rollback({ missionId, goalId, prevStatus, prevProgress }, _runtime): void {
      patchWorkspaceMissionGoal(missionId, goalId, { status: prevStatus, progress: prevProgress });
    },
  },

  async execute({ goalId, missionId, status, progress }) {
    await patchJson(
      `${WORKSPACE_ADMIN}/mission/goal`,
      { goalId, missionId, status, progress },
      '미션 목표 상태를 업데이트하지 못했습니다.',
    );
  },

  afterCommit: [
    refresh(projectWorkspaceResource, () => workspaceScope()),
  ],
});
