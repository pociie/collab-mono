import type { GoalWorkspace } from '../../read-model.js';
import type { GoalAchievementStatus } from '../../domain/workflow/workflow-execution.js';
import {
  MissionOverlayContext,
  type ExtractedMissionCandidate,
  type ExtractedMissionProjection,
  type GoalOverlay,
} from '../../domain/mission/mission-overlay-context.js';
import {
  PreparedWorkflowGraph,
  type WorkspacePreparedGraph,
} from '../../domain/workflow/prepared-workflow-graph.js';
import {
  GoalWorkspaceFeedbackCache,
  type CachedFeedbackEntry,
} from '../../domain/goal-workspace/goal-workspace-feedback-cache.js';

export type { CachedFeedbackEntry, GoalOverlay, WorkspacePreparedGraph };

export interface WorkspaceMissionOverlayContext {
  confirmDeploy(missionId: string, reportId?: string): void;
  isConfirmedDeployed(missionId: string): boolean;
  getReportId(missionId: string): string | undefined;
  setActive(missionId: string): void;
  isActive(missionId: string): boolean;
  assign(goalId: string, assigneeId: string): void;
  unassign(goalId: string): void;
  updateGoal(goalId: string, patch: GoalOverlay): void;
  hasOverlay(goalId: string): boolean;
  recordExtraction(documentId: string, sourceAnchorIds: string[]): string[];
  extractMissions(candidates: readonly ExtractedMissionCandidate[]): string[];
  getExtractedMissions(): ExtractedMissionProjection[];
  getExtractionVersion(): number;
  isExtracted(documentId: string, anchorId: string): boolean;
  applyToGoals<
    TGoal extends {
      id: string;
      assigneeId?: string;
      status: GoalAchievementStatus;
      progress: number;
    },
  >(
    goals: TGoal[],
  ): TGoal[];
}

export interface WorkspacePreparedGraphStore {
  set(graph: WorkspacePreparedGraph): void;
  get(): WorkspacePreparedGraph;
  clear(): void;
  isReady(): boolean;
}

export interface GoalWorkspaceCache {
  invalidate(goalId: string): void;
  get(goalId: string): GoalWorkspace | undefined;
  set(goalId: string, workspace: GoalWorkspace): void;
  record(entry: CachedFeedbackEntry): void;
  getFeedback(adjustmentId: string): CachedFeedbackEntry[];
  clear(): void;
}

export function createWorkspaceMissionOverlay(): WorkspaceMissionOverlayContext {
  return new MissionOverlayContext();
}

export function createWorkspacePreparedGraphStore(): WorkspacePreparedGraphStore {
  return new PreparedWorkflowGraph();
}

export function createGoalWorkspaceCache(): GoalWorkspaceCache {
  return new GoalWorkspaceFeedbackCache();
}
