import type { WorkspacePreparedGraph as WorkspacePreparedGraphSnapshot } from '@collab/feature-workspace-model/composition';
import type { GoalStatusDto } from '../../read-model.js';
import type { WorkspaceDataMissionDto } from '../../read-model.js';

export interface WorkspaceExtractedMissionCandidate {
  readonly documentId: string;
  readonly anchorId: string;
  readonly title: string;
  readonly teamId: string;
  readonly projectId: string;
  readonly workAreaId?: string;
  readonly detail?: {
    readonly purpose?: string;
    readonly deliverable?: string;
    readonly dependencies?: string;
    readonly completionCriteria?: string;
    readonly validation?: string;
    readonly stopConditions?: string;
  };
  readonly goals?: readonly {
    readonly title: string;
    readonly detail?: {
      readonly purpose?: string;
      readonly deliverable?: string;
      readonly dependencies?: string;
      readonly completionCriteria?: string;
      readonly validation?: string;
      readonly stopConditions?: string;
    };
  }[];
}

export const WORKSPACE_CACHE = Symbol('WORKSPACE_CACHE');
export const WORKSPACE_JOURNAL = Symbol('WORKSPACE_JOURNAL');
export const WORKSPACE_MISSION_OVERLAY = Symbol('WORKSPACE_MISSION_OVERLAY');
export const WORKSPACE_PREPARED_GRAPH = Symbol('WORKSPACE_PREPARED_GRAPH');
export const WORKSPACE_SUBSCRIPTION_DISPATCH_PORT = Symbol('WORKSPACE_SUBSCRIPTION_DISPATCH_PORT');

export interface WorkspaceMissionOverlay {
  confirmDeploy(missionId: string, reportId?: string): void;
  isConfirmedDeployed(missionId: string): boolean;
  getReportId(missionId: string): string | undefined;
  setActive(missionId: string): void;
  isActive(missionId: string): boolean;
  assign(goalId: string, assigneeId: string): void;
  unassign(goalId: string): void;
  updateGoal(goalId: string, patch: { status?: GoalStatusDto; progress?: number }): void;
  hasOverlay(goalId: string): boolean;
  recordExtraction(documentId: string, sourceAnchorIds: string[]): string[];
  extractMissions(candidates: readonly WorkspaceExtractedMissionCandidate[]): string[];
  getExtractedMissions(): WorkspaceDataMissionDto[];
  getExtractionVersion(): number;
  isExtracted(documentId: string, anchorId: string): boolean;
  applyToGoals<
    TGoal extends {
      id: string;
      assigneeId?: string;
      status: GoalStatusDto;
      progress: number;
    },
  >(
    goals: TGoal[],
  ): TGoal[];
}

export interface WorkspacePreparedGraph {
  set(graph: WorkspacePreparedGraphSnapshot): void;
  get(): WorkspacePreparedGraphSnapshot;
  clear(): void;
  isReady(): boolean;
}

export interface WorkspaceSubscriptionDispatchInput {
  readonly route: string;
  readonly payload: unknown;
}

export interface WorkspaceSubscriptionDispatchPort {
  dispatch(input: WorkspaceSubscriptionDispatchInput): Promise<void>;
}
