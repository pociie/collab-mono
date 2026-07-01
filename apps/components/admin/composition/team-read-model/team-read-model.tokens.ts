export type { ReadTeamAgentSettings } from '../../application/ports/inbound/read-team-agent-settings.js';
export type { ReadTeamDashboardSummary } from '../../application/ports/inbound/read-team-dashboard-summary.js';
export type { ReadTeamNavigation } from '../../application/ports/inbound/read-team-navigation.js';
export type { ListTeamStoreRecords } from '../../application/ports/inbound/read-team-store-records.js';
export type { ReadTeamWorkAreas } from '../../application/ports/inbound/read-team-work-areas.js';
export type { ReadTeamWorkspaceContext } from '../../application/ports/inbound/read-team-workspace-context.js';
export type { UpdateTeamAgentSettings } from '../../application/ports/inbound/update-team-agent-settings.js';

export const READ_TEAM_NAVIGATION = Symbol('READ_TEAM_NAVIGATION');
export const READ_TEAM_DASHBOARD_SUMMARY = Symbol('READ_TEAM_DASHBOARD_SUMMARY');
export const READ_TEAM_WORK_AREAS = Symbol('READ_TEAM_WORK_AREAS');
export const READ_TEAM_WORKSPACE_CONTEXT = Symbol('READ_TEAM_WORKSPACE_CONTEXT');
export const READ_TEAM_AGENT_SETTINGS = Symbol('READ_TEAM_AGENT_SETTINGS');
export const UPDATE_TEAM_AGENT_SETTINGS = Symbol('UPDATE_TEAM_AGENT_SETTINGS');
export const LIST_TEAM_STORE_RECORDS = Symbol('LIST_TEAM_STORE_RECORDS');
