import type {
  ConfigureWorkspaceStorage,
  ReadWorkspaceStorageStatus,
  ReloadWorkspaceStorage,
  SwitchWorkspaceStorage,
  TestWorkspaceStorage,
} from '../../inbound.js';
import type {
  MissionWorkspaceSummaryDto,
  WorkspaceDashboardDeadlinesDto,
  WorkspaceDashboardOverviewDto,
  WorkspaceDataDto,
} from '../../read-model.js';

export const WORKSPACE_MODEL_COMPOSITION_PORTS = {
  configureStorage: Symbol.for('workspace-model.configureStorage'),
  createDocument: Symbol.for('workspace-model.createDocument'),
  readDashboardDeadlines: Symbol.for('workspace-model.readDashboardDeadlines'),
  readDashboardOverview: Symbol.for('workspace-model.readDashboardOverview'),
  readDataView: Symbol.for('workspace-model.readDataView'),
  readDiagnostics: Symbol.for('workspace-model.readDiagnostics'),
  readMissionSummary: Symbol.for('workspace-model.readMissionSummary'),
  readRevision: Symbol.for('workspace-model.readRevision'),
  readStorageStatus: Symbol.for('workspace-model.readStorageStatus'),
  reloadStorage: Symbol.for('workspace-model.reloadStorage'),
  switchStorage: Symbol.for('workspace-model.switchStorage'),
  testStorage: Symbol.for('workspace-model.testStorage'),
} as const;

export interface ReadWorkspaceDataViewPort {
  conduct(input: { teamId: string; projectId?: string }): Promise<WorkspaceDataDto>;
}

export interface ReadWorkspaceDashboardOverviewPort {
  conduct(input: {
    teamId: string;
    activeDocId?: string;
  }): Promise<WorkspaceDashboardOverviewDto>;
}

export interface ReadWorkspaceDashboardDeadlinesPort {
  conduct(input: { teamId: string }): Promise<WorkspaceDashboardDeadlinesDto>;
}

export interface ReadStoredMissionSummaryPort {
  conduct(input: { missionId: string }): Promise<MissionWorkspaceSummaryDto | undefined>;
}

export interface ReadWorkspaceRevisionPort {
  conduct(): Promise<{ revision: string; syncedAt?: string }>;
}

export interface WorkspaceModelCompositionDescriptor {
  readonly configureStorage: ConfigureWorkspaceStorage;
  readonly readDashboardDeadlines: ReadWorkspaceDashboardDeadlinesPort;
  readonly readDashboardOverview: ReadWorkspaceDashboardOverviewPort;
  readonly readDataView: ReadWorkspaceDataViewPort;
  readonly readMissionSummary: ReadStoredMissionSummaryPort;
  readonly readRevision: ReadWorkspaceRevisionPort;
  readonly readStorageStatus: ReadWorkspaceStorageStatus;
  readonly reloadStorage: ReloadWorkspaceStorage;
  readonly switchStorage: SwitchWorkspaceStorage;
  readonly testStorage: TestWorkspaceStorage;
}
