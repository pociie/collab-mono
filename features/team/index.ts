// ── Domain ────────────────────────────────────────────────────────────────────
export type { MemberRole, TeamStatus } from './domain/index.js';

export type { Membership, WorkArea, Team } from './domain/index.js';
export {
  teamFounded,
  memberEnrolled,
  memberDeparted,
  roleReassigned,
  teamArchived,
  workAreaAdded,
  workAreaRemoved,
  MemberAlreadyEnrolledError,
  MemberNotFoundError,
  SoleOwnerDepartureError,
  WorkAreaAlreadyExistsError,
  WorkAreaNotFoundError,
} from './domain/index.js';
export { isOwner, memberOf, hasMinimumStaff, canEnrollMember } from './domain/index.js';

export type { ProjectStatus } from './domain/index.js';
export type {
  RepositoryPurpose,
  RepositoryKind,
  SyncMode,
  RepositoryConnection,
} from './domain/index.js';
export type { KnowledgeSourceOrigin, KnowledgeSource } from './domain/index.js';
export type { Project } from './domain/index.js';
export {
  projectEnrolled,
  projectArchived,
  repositoryConnected,
  repositoryDisconnected,
  knowledgeSourceAttached,
  knowledgeSourceDetached,
  agentActivated,
  agentDeactivated,
  workAreaEnabled,
  workAreaDisabled,
  ConfigurationFrozenError,
  ConnectionNotFoundError,
  KnowledgeSourceNotFoundError,
} from './domain/index.js';
export {
  isConfigurable,
  isAgentActive,
  isWorkAreaEnabled,
  hasConnection,
  connectionOf,
  knowledgeSourceOf,
} from './domain/index.js';

export type { FlowLimits, AgentCollaborationFlow } from './domain/index.js';
export { defaultFlowLimits } from './domain/index.js';
export type { MetricGate, MetricModule, QualityMetric } from './domain/index.js';
export type {
  RuntimeEnvironment,
  ImportOrder,
  ApiSpecFormat,
  ExecutionSettings,
  CommunicationSettings,
} from './domain/index.js';
export { defaultExecutionSettings, defaultCommunicationSettings } from './domain/index.js';
export type { HarnessConfig, MetricSeed } from './domain/index.js';
export {
  harnessConfigInitialized,
  collaborationFlowConfigured,
  collaborationFlowRemoved,
  qualityMetricToggled,
  executionSettingsUpdated,
  communicationSettingsUpdated,
  FlowNotFoundError,
  MetricNotFoundError,
} from './domain/index.js';
export { isFlowActive, isMetricEnabled, flowOf, metricOf } from './domain/index.js';

// ── Application ───────────────────────────────────────────────────────────────
export type {
  FoundTeam,
  EnrollMember,
  DepartMember,
  ReassignRole,
  ArchiveTeam,
  AddCustomWorkArea,
  RemoveCustomWorkArea,
  EnrollProject,
  ArchiveProject,
  ConnectRepository,
  DisconnectRepository,
  AttachKnowledgeSource,
  DetachKnowledgeSource,
  ActivateAgent,
  DeactivateAgent,
  EnableWorkArea,
  DisableWorkArea,
  ConfigureCollaborationFlow,
  RemoveCollaborationFlow,
  ToggleQualityMetric,
  UpdateExecutionSettings,
  UpdateCommunicationSettings,
} from './application/index.js';

export type {
  PersonalSettingsView,
  PersonalSettingsReader,
  PersonalSettingsWriter,
  TeamRepository,
  ProjectRepository,
  HarnessConfigRepository,
  AgentReader,
  AgentSummary,
  EventPublisher,
  TeamDomainEvent,
  HarnessMetricCatalogReader,
  MetricCatalogEntry,
  TeamNavigationItemView,
  TeamNavigationMemberView,
  TeamNavigationReader,
  TeamNavigationView,
  TeamPresenceView,
} from './application/index.js';

export {
  TeamNotFoundError,
  ProjectNotFoundError,
  AgentNotFoundError,
  HarnessConfigNotFoundError,
} from './application/index.js';
