// ── Team ──────────────────────────────────────────────────────────────────────
export type { MemberRole, TeamStatus } from './team/team-role.js';

export type { Membership, WorkArea, Team } from './team/team.js';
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
} from './team/team.js';

export {
  isOwner,
  memberOf,
  hasMinimumStaff,
  canEnrollMember,
} from './team/team-policy.js';

// ── Project ───────────────────────────────────────────────────────────────────
export type { ProjectStatus } from './project/project-status.js';

export type {
  RepositoryPurpose,
  RepositoryKind,
  SyncMode,
  RepositoryConnection,
} from './project/repository-connection.js';

export type { KnowledgeSourceOrigin, KnowledgeSource } from './project/knowledge-source.js';

export type { Project } from './project/project.js';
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
} from './project/project.js';

export {
  isConfigurable,
  isAgentActive,
  isWorkAreaEnabled,
  hasConnection,
  connectionOf,
  knowledgeSourceOf,
} from './project/project-policy.js';

// ── Harness ───────────────────────────────────────────────────────────────────
export type { FlowLimits, AgentCollaborationFlow } from './harness/collaboration-flow.js';
export { defaultFlowLimits } from './harness/collaboration-flow.js';

export type { MetricGate, MetricModule, QualityMetric } from './harness/quality-metric.js';

export type {
  RuntimeEnvironment,
  ImportOrder,
  ApiSpecFormat,
  ExecutionSettings,
  CommunicationSettings,
} from './harness/execution-settings.js';
export {
  defaultExecutionSettings,
  defaultCommunicationSettings,
} from './harness/execution-settings.js';

export type { HarnessConfig, MetricSeed } from './harness/harness-config.js';
export {
  harnessConfigInitialized,
  collaborationFlowConfigured,
  collaborationFlowRemoved,
  qualityMetricToggled,
  executionSettingsUpdated,
  communicationSettingsUpdated,
  FlowNotFoundError,
  MetricNotFoundError,
} from './harness/harness-config.js';

export {
  isFlowActive,
  isMetricEnabled,
  flowOf,
  metricOf,
} from './harness/harness-policy.js';
