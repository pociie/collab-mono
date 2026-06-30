import type {
  ConfigureTeamStorage,
  ReadTeamStorageStatus,
  ReloadTeamStorage,
  SwitchTeamStorage,
  TestTeamStorage,
} from '../../inbound.js';
import type {
  TeamAgentSettingsDto,
  TeamDashboardSummaryDto,
  TeamNavigationDto,
  WorkAreaCatalogDto,
  WorkspaceContextDto,
} from '../../read-model.js';

export const TEAM_COLLABORATION_COMPOSITION_PORTS = {
  configureStorage: Symbol.for('team-collaboration.configureStorage'),
  listStoreRecords: Symbol.for('team-collaboration.listStoreRecords'),
  readAgentSettings: Symbol.for('team-collaboration.readAgentSettings'),
  readDashboardSummary: Symbol.for('team-collaboration.readDashboardSummary'),
  readNavigation: Symbol.for('team-collaboration.readNavigation'),
  readStorageStatus: Symbol.for('team-collaboration.readStorageStatus'),
  readWorkAreas: Symbol.for('team-collaboration.readWorkAreas'),
  readWorkspaceContext: Symbol.for('team-collaboration.readWorkspaceContext'),
  reloadStorage: Symbol.for('team-collaboration.reloadStorage'),
  switchStorage: Symbol.for('team-collaboration.switchStorage'),
  testStorage: Symbol.for('team-collaboration.testStorage'),
  updateAgentSettings: Symbol.for('team-collaboration.updateAgentSettings'),
} as const;

export interface ReadTeamNavigationPort {
  conduct(input: { activeTeamId?: string }): Promise<TeamNavigationDto>;
}

export interface ReadTeamDashboardSummaryPort {
  conduct(input: { teamId: string }): Promise<TeamDashboardSummaryDto>;
}

export interface ReadTeamWorkAreasPort {
  conduct(input: { teamId: string }): Promise<WorkAreaCatalogDto>;
}

export interface ReadTeamWorkspaceContextPort {
  conduct(input: { teamId: string; userId: string }): Promise<WorkspaceContextDto>;
}

export interface ReadTeamAgentSettingsPort {
  conduct(input: { teamId: string }): Promise<TeamAgentSettingsDto>;
}

export interface UpdateTeamAgentSettingsPort {
  conduct(input: {
    teamId: string;
    patch: Partial<TeamAgentSettingsDto>;
  }): Promise<TeamAgentSettingsDto>;
}

export interface TeamCollaborationCompositionDescriptor {
  readonly configureStorage: ConfigureTeamStorage;
  readonly readAgentSettings: ReadTeamAgentSettingsPort;
  readonly readDashboardSummary: ReadTeamDashboardSummaryPort;
  readonly readNavigation: ReadTeamNavigationPort;
  readonly readStorageStatus: ReadTeamStorageStatus;
  readonly readWorkAreas: ReadTeamWorkAreasPort;
  readonly readWorkspaceContext: ReadTeamWorkspaceContextPort;
  readonly reloadStorage: ReloadTeamStorage;
  readonly switchStorage: SwitchTeamStorage;
  readonly testStorage: TestTeamStorage;
  readonly updateAgentSettings: UpdateTeamAgentSettingsPort;
}
