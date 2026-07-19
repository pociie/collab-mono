import { WorkspaceProjectionReader } from '../../adapters/outbound/read-model/workspace-projection.reader.js';
import {
  ReadStoredMissionSummaryUseCase,
  ReadWorkspaceDashboardDeadlinesUseCase,
  ReadWorkspaceDashboardOverviewUseCase,
  ReadWorkspaceDataViewUseCase,
  ReadWorkspaceDiagnosticsUseCase,
  ReadWorkspaceRevisionUseCase,
} from '../../application/use-cases/workspace-read-model/workspace-read-model.use-cases.js';
import {
  READ_STORED_MISSION_SUMMARY,
  READ_WORKSPACE_DASHBOARD_DEADLINES,
  READ_WORKSPACE_DASHBOARD_OVERVIEW,
  READ_WORKSPACE_DATA_VIEW,
  READ_WORKSPACE_DIAGNOSTICS,
  READ_WORKSPACE_REVISION,
} from './workspace-read-model.tokens.js';

export const WORKSPACE_QUERY_PROVIDERS = [
  WorkspaceProjectionReader,
  {
    provide: ReadWorkspaceDataViewUseCase,
    useFactory: (projection: WorkspaceProjectionReader) =>
      new ReadWorkspaceDataViewUseCase(projection),
    inject: [WorkspaceProjectionReader],
  },
  {
    provide: ReadWorkspaceDashboardOverviewUseCase,
    useFactory: (projection: WorkspaceProjectionReader) =>
      new ReadWorkspaceDashboardOverviewUseCase(projection),
    inject: [WorkspaceProjectionReader],
  },
  {
    provide: ReadWorkspaceDashboardDeadlinesUseCase,
    useFactory: (projection: WorkspaceProjectionReader) =>
      new ReadWorkspaceDashboardDeadlinesUseCase(projection),
    inject: [WorkspaceProjectionReader],
  },
  {
    provide: ReadStoredMissionSummaryUseCase,
    useFactory: (projection: WorkspaceProjectionReader) =>
      new ReadStoredMissionSummaryUseCase(projection),
    inject: [WorkspaceProjectionReader],
  },
  {
    provide: ReadWorkspaceRevisionUseCase,
    useFactory: (projection: WorkspaceProjectionReader) =>
      new ReadWorkspaceRevisionUseCase(projection),
    inject: [WorkspaceProjectionReader],
  },
  {
    provide: ReadWorkspaceDiagnosticsUseCase,
    useFactory: (projection: WorkspaceProjectionReader) =>
      new ReadWorkspaceDiagnosticsUseCase(projection),
    inject: [WorkspaceProjectionReader],
  },
  { provide: READ_WORKSPACE_DATA_VIEW, useExisting: ReadWorkspaceDataViewUseCase },
  {
    provide: READ_WORKSPACE_DASHBOARD_OVERVIEW,
    useExisting: ReadWorkspaceDashboardOverviewUseCase,
  },
  {
    provide: READ_WORKSPACE_DASHBOARD_DEADLINES,
    useExisting: ReadWorkspaceDashboardDeadlinesUseCase,
  },
  { provide: READ_STORED_MISSION_SUMMARY, useExisting: ReadStoredMissionSummaryUseCase },
  { provide: READ_WORKSPACE_REVISION, useExisting: ReadWorkspaceRevisionUseCase },
  { provide: READ_WORKSPACE_DIAGNOSTICS, useExisting: ReadWorkspaceDiagnosticsUseCase },
];
