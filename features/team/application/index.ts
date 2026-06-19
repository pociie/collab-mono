// ── Inbound Ports ─────────────────────────────────────────────────────────────
export {
  FoundTeamContract,
  FoundTeamInputSchema,
} from './ports/inbound/found-team.js';
export type {
  FoundTeam,
  FoundTeamInput,
} from './ports/inbound/found-team.js';
export {
  bindInbound,
  defineInboundContract,
} from './ports/inbound/inbound-contract.js';
export type {
  InboundContract,
} from './ports/inbound/inbound-contract.js';
export type { EnrollMember } from './ports/inbound/enroll-member.js';
export type { DepartMember } from './ports/inbound/depart-member.js';
export type { ReassignRole } from './ports/inbound/reassign-role.js';
export type { ArchiveTeam } from './ports/inbound/archive-team.js';
export type { AddCustomWorkArea } from './ports/inbound/add-custom-work-area.js';
export type { RemoveCustomWorkArea } from './ports/inbound/remove-custom-work-area.js';
export type { EnrollProject } from './ports/inbound/enroll-project.js';
export type { ArchiveProject } from './ports/inbound/archive-project.js';
export type { ConnectRepository } from './ports/inbound/connect-repository.js';
export type { DisconnectRepository } from './ports/inbound/disconnect-repository.js';
export type { AttachKnowledgeSource } from './ports/inbound/attach-knowledge-source.js';
export type { DetachKnowledgeSource } from './ports/inbound/detach-knowledge-source.js';
export type { ActivateAgent } from './ports/inbound/activate-agent.js';
export type { DeactivateAgent } from './ports/inbound/deactivate-agent.js';
export type { EnableWorkArea } from './ports/inbound/enable-work-area.js';
export type { DisableWorkArea } from './ports/inbound/disable-work-area.js';
export type { ConfigureCollaborationFlow } from './ports/inbound/configure-collaboration-flow.js';
export type { RemoveCollaborationFlow } from './ports/inbound/remove-collaboration-flow.js';
export type { ToggleQualityMetric } from './ports/inbound/toggle-quality-metric.js';
export type { UpdateExecutionSettings } from './ports/inbound/update-execution-settings.js';
export type { UpdateCommunicationSettings } from './ports/inbound/update-communication-settings.js';

// ── Outbound Ports ────────────────────────────────────────────────────────────
export type {
  PersonalSettingsView,
  PersonalSettingsReader,
} from './ports/outbound/personal-settings-reader.js';
export type { PersonalSettingsWriter } from './ports/outbound/personal-settings-writer.js';

export type {
  TeamRepository,
  ProjectRepository,
  HarnessConfigRepository,
} from './ports/outbound/repositories.js';
export type { AgentReader, AgentSummary } from './ports/outbound/agent-reader.js';
export type { EventPublisher, TeamDomainEvent } from './ports/outbound/event-publisher.js';
export type {
  HarnessMetricCatalogReader,
  MetricCatalogEntry,
} from './ports/outbound/harness-metric-catalog-reader.js';
export type {
  ProjectDashboardView,
  TeamDashboardReader,
  TeamDashboardView,
  TeamMemberDashboardView,
} from './ports/outbound/team-dashboard-reader.js';
export type {
  TeamNavigationItemView,
  TeamNavigationMemberView,
  TeamNavigationReader,
  TeamNavigationView,
  TeamPresenceView,
} from './ports/outbound/team-navigation-reader.js';

// ── Use Case Factories ────────────────────────────────────────────────────────
export { createFoundTeamUseCase } from './use-cases/found-team-use-case.js';
export { createEnrollMemberUseCase, TeamNotFoundError } from './use-cases/enroll-member-use-case.js';
export { createDepartMemberUseCase } from './use-cases/depart-member-use-case.js';
export { createReassignRoleUseCase } from './use-cases/reassign-role-use-case.js';
export { createArchiveTeamUseCase } from './use-cases/archive-team-use-case.js';
export { createAddCustomWorkAreaUseCase } from './use-cases/add-custom-work-area-use-case.js';
export { createRemoveCustomWorkAreaUseCase } from './use-cases/remove-custom-work-area-use-case.js';
export { createEnrollProjectUseCase } from './use-cases/enroll-project-use-case.js';
export { createArchiveProjectUseCase, ProjectNotFoundError } from './use-cases/archive-project-use-case.js';
export { createConnectRepositoryUseCase } from './use-cases/connect-repository-use-case.js';
export { createDisconnectRepositoryUseCase } from './use-cases/disconnect-repository-use-case.js';
export { createAttachKnowledgeSourceUseCase } from './use-cases/attach-knowledge-source-use-case.js';
export { createDetachKnowledgeSourceUseCase } from './use-cases/detach-knowledge-source-use-case.js';
export { createActivateAgentUseCase, AgentNotFoundError } from './use-cases/activate-agent-use-case.js';
export { createDeactivateAgentUseCase } from './use-cases/deactivate-agent-use-case.js';
export { createEnableWorkAreaUseCase } from './use-cases/enable-work-area-use-case.js';
export { createDisableWorkAreaUseCase } from './use-cases/disable-work-area-use-case.js';
export { createConfigureCollaborationFlowUseCase } from './use-cases/configure-collaboration-flow-use-case.js';
export { createRemoveCollaborationFlowUseCase, HarnessConfigNotFoundError } from './use-cases/remove-collaboration-flow-use-case.js';
export { createToggleQualityMetricUseCase } from './use-cases/toggle-quality-metric-use-case.js';
export { createUpdateExecutionSettingsUseCase } from './use-cases/update-execution-settings-use-case.js';
export { createUpdateCommunicationSettingsUseCase } from './use-cases/update-communication-settings-use-case.js';
