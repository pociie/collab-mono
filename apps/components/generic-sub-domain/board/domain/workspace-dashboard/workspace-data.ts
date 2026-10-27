import type {
  GoalStatusDto,
  WorkspaceDocumentSnapshotDto,
  WorkspaceSyncDiagnosticDto,
} from '../project-workspace/project-workspace-snapshot.js';

export interface WorkspaceDataGoalDto {
  id: string;
  missionId: string;
  title: string;
  category?: string;
  order: number;
  status: GoalStatusDto;
  progress: number;
  /** Set from mission overlay if assign/unassign was called; otherwise undefined. */
  assigneeId?: string;
  /** Raw assignee name from vault — RSC layer resolves to assigneeId via team context. */
  assigneeName?: string;
  eta?: string;
  due?: string;
  suggestedAgentKinds: string[];
  source?: 'doc' | 'manual';
  fromDocId?: string;
  detail?: WorkspaceMissionDetailDto;
}

export interface WorkspaceMissionDetailDto {
  purpose?: string;
  deliverable?: string;
  dependencies?: string;
  completionCriteria?: string;
  validation?: string;
  stopConditions?: string;
}

export interface WorkspaceDataMissionDto {
  id: string;
  title: string;
  teamId: string;
  projectId: string;
  workAreaId?: string;
  status: 'deployed' | 'active' | 'pending';
  source: 'doc' | 'manual';
  fromDocId?: string;
  reportId?: string;
  detail?: WorkspaceMissionDetailDto;
  goals: WorkspaceDataGoalDto[];
}

export interface WorkspaceDataDto {
  revision: string;
  source: 'obsidian' | 'notion' | 'none';
  syncedAt: string;
  diagnostics?: WorkspaceSyncDiagnosticDto[];
  documents: WorkspaceDocumentSnapshotDto[];
  missions: WorkspaceDataMissionDto[];
  activeDocumentId?: string;
}
