import { PersonalSettingsService } from '../../adapters/outbound/personal-settings/personal-settings.service.js';
import { TeamProjectionReader } from '../../adapters/outbound/read-model/team-projection.reader.js';
import { TeamAgentSettingsStorage } from '../../adapters/outbound/storage/team-agent-settings.storage.js';
import {
  ReadTeamAgentSettingsUseCase,
  UpdateTeamAgentSettingsUseCase,
} from '../../application/use-cases/team-agent-settings/team-agent-settings.use-cases.js';
import {
  ListTeamStoreRecordsUseCase,
  ReadTeamDashboardSummaryUseCase,
  ReadTeamNavigationUseCase,
  ReadTeamWorkspaceContextUseCase,
  ReadTeamWorkAreasUseCase,
} from '../../application/use-cases/team-read-model/team-read-model.use-cases.js';
import {
  LIST_TEAM_STORE_RECORDS,
  READ_TEAM_AGENT_SETTINGS,
  READ_TEAM_DASHBOARD_SUMMARY,
  READ_TEAM_NAVIGATION,
  READ_TEAM_WORKSPACE_CONTEXT,
  READ_TEAM_WORK_AREAS,
  UPDATE_TEAM_AGENT_SETTINGS,
} from './team-read-model.tokens.js';

export const TEAM_QUERY_PROVIDERS = [
  TeamProjectionReader,
  {
    provide: ReadTeamNavigationUseCase,
    useFactory: (projection: TeamProjectionReader) =>
      new ReadTeamNavigationUseCase(projection),
    inject: [TeamProjectionReader],
  },
  {
    provide: ReadTeamDashboardSummaryUseCase,
    useFactory: (projection: TeamProjectionReader) =>
      new ReadTeamDashboardSummaryUseCase(projection),
    inject: [TeamProjectionReader],
  },
  {
    provide: ReadTeamWorkAreasUseCase,
    useFactory: (projection: TeamProjectionReader) =>
      new ReadTeamWorkAreasUseCase(projection),
    inject: [TeamProjectionReader],
  },
  {
    provide: ReadTeamWorkspaceContextUseCase,
    useFactory: (
      projection: TeamProjectionReader,
      personalSettings: PersonalSettingsService,
    ) => new ReadTeamWorkspaceContextUseCase(projection, personalSettings),
    inject: [TeamProjectionReader, PersonalSettingsService],
  },
  {
    provide: ReadTeamAgentSettingsUseCase,
    useFactory: (agentSettings: TeamAgentSettingsStorage) =>
      new ReadTeamAgentSettingsUseCase(agentSettings),
    inject: [TeamAgentSettingsStorage],
  },
  {
    provide: UpdateTeamAgentSettingsUseCase,
    useFactory: (agentSettings: TeamAgentSettingsStorage) =>
      new UpdateTeamAgentSettingsUseCase(agentSettings),
    inject: [TeamAgentSettingsStorage],
  },
  {
    provide: ListTeamStoreRecordsUseCase,
    useFactory: (projection: TeamProjectionReader) =>
      new ListTeamStoreRecordsUseCase(projection),
    inject: [TeamProjectionReader],
  },
  { provide: READ_TEAM_NAVIGATION, useExisting: ReadTeamNavigationUseCase },
  { provide: READ_TEAM_DASHBOARD_SUMMARY, useExisting: ReadTeamDashboardSummaryUseCase },
  { provide: READ_TEAM_WORK_AREAS, useExisting: ReadTeamWorkAreasUseCase },
  { provide: READ_TEAM_WORKSPACE_CONTEXT, useExisting: ReadTeamWorkspaceContextUseCase },
  { provide: READ_TEAM_AGENT_SETTINGS, useExisting: ReadTeamAgentSettingsUseCase },
  { provide: UPDATE_TEAM_AGENT_SETTINGS, useExisting: UpdateTeamAgentSettingsUseCase },
  { provide: LIST_TEAM_STORE_RECORDS, useExisting: ListTeamStoreRecordsUseCase },
];
