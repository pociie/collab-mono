// ── Inbound Ports ─────────────────────────────────────────────────────────────
export { FoundTeamContract, FoundTeamInputSchema } from './ports/inbound/found-team.js';
export type { FoundTeam, FoundTeamInput } from './ports/inbound/found-team.js';
export { bindInbound, defineInboundContract } from './ports/inbound/inbound-contract.js';
export type { InboundContract } from './ports/inbound/inbound-contract.js';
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
export type {
  ConfigureTeamStorage,
  ConfigureTeamStorageInput,
  ReadTeamStorageStatus,
  ReloadTeamStorage,
  SwitchTeamStorage,
  TeamStorageAdapterKind,
  TeamStorageDiagnosticSeverity,
  TeamStorageEndpointStatus,
  TeamStorageTestDiagnostic,
  TeamStorageTestResult,
  TestTeamStorage,
  TestTeamStorageInput,
} from './ports/inbound/team-storage.js';

// ── Outbound Ports ────────────────────────────────────────────────────────────
export type {
  PersonalSettingsView,
  PersonalSettingsReader,
} from './ports/outbound/personal-settings-reader.js';
export type { PersonalSettingsWriter } from './ports/outbound/personal-settings-writer.js';
export type {
  InvitationCodeSecurity,
  IssuedInvitationCode,
  ProtectedInvitationCode,
} from './ports/outbound/invitation-code-security.js';
export type {
  InvitationSecurityAuditAction,
  InvitationSecurityAuditEvent,
  InvitationSecurityAuditPublisher,
  InvitationVerificationFailureCause,
} from './ports/outbound/invitation-security-audit.js';
export type {
  InvitationSecurityRecord,
  InvitationSecurityRepository,
} from './ports/outbound/invitation-security-repository.js';
export type {
  ClaimedTeamInvitationMembershipIntent,
  TeamInvitationMembershipReceiptDigester,
  TeamInvitationMembershipWriteFailure,
  TeamInvitationMembershipWriteFailureCode,
  TeamInvitationMembershipWriteOutcome,
  TeamInvitationMembershipWriteResult,
  TeamInvitationMembershipWriteSuccess,
  TeamInvitationMembershipWriter,
} from './ports/outbound/team-invitation-membership-writer.js';
export type {
  TeamDirectoryCollaborations,
  TeamDirectoryMembershipRecord,
  TeamDirectoryProjectRecord,
  TeamDirectoryTeamRecord,
  TeamDirectoryUserRecord,
  TeamInvitationDirectory,
  TeamMembershipDirectory,
  TeamProjectDirectory,
  TeamRecordDirectory,
  TeamUserDirectory,
} from './ports/outbound/team-directory.js';
export type {
  TeamDirectoryProvisioner,
  TeamDirectoryProvisioningOutcome,
  TeamDirectoryProvisioningSuccessEvidence,
  TeamDirectoryReceiptDigester,
} from './ports/outbound/team-directory-provisioning.js';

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
export { createFoundTeamUseCase } from './use-cases/team-founding/found-team-use-case.js';
export {
  createEnrollMemberUseCase,
  TeamNotFoundError,
} from './use-cases/team-membership/enroll-member-use-case.js';
export { createDepartMemberUseCase } from './use-cases/team-membership/depart-member-use-case.js';
export { createReassignRoleUseCase } from './use-cases/team-membership/reassign-role-use-case.js';
export { createTeamMemberAdministrationUseCase } from './use-cases/team-membership/administer-team-members-use-case.js';
export { createArchiveTeamUseCase } from './use-cases/team-lifecycle/archive-team-use-case.js';
export { createAddCustomWorkAreaUseCase } from './use-cases/team-work-area/add-custom-work-area-use-case.js';
export { createRemoveCustomWorkAreaUseCase } from './use-cases/team-work-area/remove-custom-work-area-use-case.js';
export { createEnrollProjectUseCase } from './use-cases/project-enrollment/enroll-project-use-case.js';
export {
  createArchiveProjectUseCase,
  ProjectNotFoundError,
} from './use-cases/project-enrollment/archive-project-use-case.js';
export { createConnectRepositoryUseCase } from './use-cases/project-repository-connection/connect-repository-use-case.js';
export { createDisconnectRepositoryUseCase } from './use-cases/project-repository-connection/disconnect-repository-use-case.js';
export { createAttachKnowledgeSourceUseCase } from './use-cases/project-knowledge-source/attach-knowledge-source-use-case.js';
export { createDetachKnowledgeSourceUseCase } from './use-cases/project-knowledge-source/detach-knowledge-source-use-case.js';
export {
  createActivateAgentUseCase,
  AgentNotFoundError,
} from './use-cases/project-agent-activation/activate-agent-use-case.js';
export { createDeactivateAgentUseCase } from './use-cases/project-agent-activation/deactivate-agent-use-case.js';
export { createEnableWorkAreaUseCase } from './use-cases/project-work-area-assignment/enable-work-area-use-case.js';
export { createDisableWorkAreaUseCase } from './use-cases/project-work-area-assignment/disable-work-area-use-case.js';
export { createConfigureCollaborationFlowUseCase } from './use-cases/collaboration-flow/configure-collaboration-flow-use-case.js';
export {
  createRemoveCollaborationFlowUseCase,
  HarnessConfigNotFoundError,
} from './use-cases/collaboration-flow/remove-collaboration-flow-use-case.js';
export { createToggleQualityMetricUseCase } from './use-cases/quality-metric/toggle-quality-metric-use-case.js';
export { createUpdateExecutionSettingsUseCase } from './use-cases/execution-settings/update-execution-settings-use-case.js';
export { createUpdateCommunicationSettingsUseCase } from './use-cases/execution-settings/update-communication-settings-use-case.js';
export {
  TeamInvitationIdentityConflictError,
  TeamInvitationNotFoundError,
  createClaimTeamInvitationUseCase,
  createIssueTeamInvitationUseCase,
  createReconcileStuckTeamInvitationsUseCase,
  createRedeemTeamInvitationUseCase,
  createRevokeTeamInvitationUseCase,
  createRotateTeamInvitationUseCase,
} from './use-cases/invitation/index.js';
export {
  InvitationRedemptionUnavailableError,
  InvitationSecurityStateConflictError,
  createTeamInvitationSecurityLifecycle,
} from './use-cases/invitation-security/index.js';
export { createEnsureClaimedTeamInvitationMembershipUseCase } from './use-cases/invitation-redemption-membership/index.js';
export { createProvisionTeamDirectoryUseCase } from './use-cases/team-directory/provision-team-directory-use-case.js';
