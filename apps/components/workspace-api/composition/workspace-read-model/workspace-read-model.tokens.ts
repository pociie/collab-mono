export type { ReadDashboardDeadlines as ReadWorkspaceDashboardDeadlines } from '../../application/ports/inbound/read-dashboard-deadlines.js';
export type { ReadDashboardOverview as ReadWorkspaceDashboardOverview } from '../../application/ports/inbound/read-dashboard-overview.js';
export type { ReadStoredMissionSummary } from '../../application/ports/inbound/read-stored-mission-summary.js';
export type { ReadWorkspaceData as ReadWorkspaceDataView } from '../../application/ports/inbound/read-workspace-data.js';
export type {
  ReadWorkspaceDiagnostics,
  ReadWorkspaceRevision,
} from '../../application/ports/inbound/read-workspace-runtime.js';

export const READ_WORKSPACE_DATA_VIEW = Symbol('READ_WORKSPACE_DATA_VIEW');
export const READ_WORKSPACE_DASHBOARD_OVERVIEW = Symbol('READ_WORKSPACE_DASHBOARD_OVERVIEW');
export const READ_WORKSPACE_DASHBOARD_DEADLINES = Symbol('READ_WORKSPACE_DASHBOARD_DEADLINES');
export const READ_STORED_MISSION_SUMMARY = Symbol('READ_STORED_MISSION_SUMMARY');
export const READ_WORKSPACE_REVISION = Symbol('READ_WORKSPACE_REVISION');
export const READ_WORKSPACE_DIAGNOSTICS = Symbol('READ_WORKSPACE_DIAGNOSTICS');
