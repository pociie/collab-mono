export type {
  TeamDashboardSummaryDto,
  TeamMemberSummaryDto,
  ProjectSummaryDto,
  MemberRoleDtoValue,
} from './contracts/team-dashboard-summary.js';
export { parseTeamDashboardSummary } from './contracts/team-dashboard-summary.js';

export type {
  PersonalSettingsDto,
  UpdatePersonalSettingsDto,
} from './contracts/personal-settings.js';
export {
  parsePersonalSettings,
  PersonalSettingsSchema,
} from './contracts/personal-settings.js';
export type {
  TeamNavigationDto,
  TeamNavigationItemDto,
  TeamNavigationMemberDto,
  TeamPresenceDto,
} from './contracts/team-navigation.js';
export { parseTeamNavigation } from './contracts/team-navigation.js';

export type {
  WorkAreaDto,
  WorkAreaCatalogDto,
} from './contracts/work-area.js';
export { parseWorkAreaCatalog } from './contracts/work-area.js';

export type {
  WorkspaceContextDto,
  WorkspaceContextUserDto,
  WorkspaceContextTeamDto,
  WorkspaceContextMembershipDto,
  WorkspaceContextMembershipRole,
  WorkspaceContextProjectDto,
  WorkspaceContextWorkAreaDto,
  WorkspaceContextPersonalDto,
} from './contracts/workspace-context.js';

export type {
  TeamServiceClient,
} from './client/team-service-client.js';
export {
  createTeamServiceClient,
  TeamServiceClientError,
} from './client/team-service-client.js';

export type { PluginSettingsDto } from './contracts/plugin-settings.js';
export { parsePluginSettings } from './contracts/plugin-settings.js';

export type {
  WorkAreaRole,
  TeamAgentPolicy,
  LocalAgentDefinition,
  CollabAgentEntry,
  ModelProvider,
  WorkflowAIToolPolicy,
  ContextEvidenceSource,
  TeamAgentSettingsDto,
  LocalWorkflowDeclaration,
  ConfidenceLowConfidenceAction,
  ConfidencePolicy,
  PersonalAgentOverride,
  ModelAuthEntry,
  PersonalAgentSettingsDto,
  StepContextDto,
  WorkflowPlanTrigger,
  WorkflowPlanGate,
  WorkflowPlanStep,
  WorkflowWarning,
  WorkflowPlan,
  WorkflowValidationStatus,
  MergedWorkflowStep,
} from './contracts/agent-settings.js';

export { DEFAULT_MODEL_PROVIDERS, defaultModelProviders } from './contracts/default-model-providers.js';
