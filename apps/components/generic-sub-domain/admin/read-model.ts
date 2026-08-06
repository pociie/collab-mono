export type { WorkAreaCatalogDto, WorkAreaDto } from './domain/work-area-catalog/index.js';
export { parseWorkAreaCatalog } from './domain/work-area-catalog/index.js';

export type {
  StorageAdapterKind,
  StorageCombinedTestResultDto,
  StorageDiagnosticSeverity,
  StorageEndpointStatusDto,
  StorageMergedStatusDto,
  StorageServiceKind,
  StorageTestDiagnosticDto,
  StorageTestResultDto,
} from './domain/storage-endpoint/index.js';

export type {
  ProjectSummaryDto,
  MemberRoleDtoValue,
  TeamDashboardSummaryDto,
  TeamMemberSummaryDto,
  TeamNavigationDto,
  TeamNavigationItemDto,
  TeamNavigationMemberDto,
  TeamPresenceDto,
  WorkspaceContextDto,
  WorkspaceContextMembershipDto,
  WorkspaceContextMembershipRole,
  WorkspaceContextPersonalDto,
  WorkspaceContextProjectDto,
  WorkspaceContextTeamDto,
  WorkspaceContextUserDto,
  WorkspaceContextWorkAreaDto,
} from './domain/team-read-model/index.js';
export { parseTeamDashboardSummary, parseTeamNavigation } from './domain/team-read-model/index.js';

export type {
  CollabAgentEntry,
  ContextEvidenceSource,
  ConfidenceLowConfidenceAction,
  ConfidencePolicy,
  LocalAgentDefinition,
  LocalWorkflowDeclaration,
  MergedWorkflowStep,
  ModelAuthEntry,
  ModelProvider,
  PersonalAgentOverride,
  PersonalAgentSettingsDto,
  StepContextDto,
  TeamAgentPolicy,
  TeamAgentSettingsDto,
  WorkAreaRole,
  WorkflowAIToolPolicy,
  WorkflowPlan,
  WorkflowPlanGate,
  WorkflowPlanStep,
  WorkflowPlanTrigger,
  WorkflowValidationStatus,
  WorkflowWarning,
} from './domain/agent-settings/index.js';
export { DEFAULT_MODEL_PROVIDERS, defaultModelProviders } from './domain/agent-settings/index.js';
export type { ModelConnectionCapability } from './domain/model-connection/index.js';

export type { PersonalSettingsDto } from './domain/personal-settings/index.js';
export { parsePersonalSettings, PersonalSettingsSchema } from './domain/personal-settings/index.js';

export type { PluginSettingsDto } from './domain/plugin-settings/index.js';
export { parsePluginSettings } from './domain/plugin-settings/index.js';

export type {
  AuthSessionDto,
  AuthUserDto,
  BootstrapStatusDto,
  SafeBootstrapFailureCodeDto,
  SafeErrorDto,
  SetupFailureDto,
  SetupProgressDto,
  SetupStepStateDto,
  StorageAdministrationDto,
  StorageHealthDto,
  SystemCapabilityDto,
  TeamCapabilityDto,
  TeamRoleDto,
} from './application/security-control/security-http.contracts.js';
