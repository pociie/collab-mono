// Composition Root
//
// [Phase 1 — In-process / React SPA]
//   createTeamComposition()으로 In-Memory 구현체를 조립.
//   apps/web에서 직접 import해 사용한다.
//   agentRepo를 외부에서 주입하면 features/agent-runtime 구성과 저장소를 공유할 수 있다.
//
// [Phase 2 — apps/services/team-api 분리]
//   동일한 팩토리를 NestJS AppModule이 import한다.
//   In-Memory 구현체 → MongoDB 구현체로 교체.
//   Dapr EventPublisher 어댑터를 주입한다.

import { createHarnessMetricCatalogReader } from './adapters/outbound/agent-acl/create-harness-metric-catalog-reader.js';
import { InMemoryTeamRepository } from './adapters/outbound/in-memory/in-memory-team-repository.js';
import { InMemoryProjectRepository } from './adapters/outbound/in-memory/in-memory-project-repository.js';
import { InMemoryHarnessConfigRepository } from './adapters/outbound/in-memory/in-memory-harness-config-repository.js';
import {
  bindInbound,
  createFoundTeamUseCase,
  FoundTeamContract,
  createEnrollMemberUseCase,
  createDepartMemberUseCase,
  createReassignRoleUseCase,
  createArchiveTeamUseCase,
  createAddCustomWorkAreaUseCase,
  createRemoveCustomWorkAreaUseCase,
  createEnrollProjectUseCase,
  createArchiveProjectUseCase,
  createConnectRepositoryUseCase,
  createDisconnectRepositoryUseCase,
  createAttachKnowledgeSourceUseCase,
  createDetachKnowledgeSourceUseCase,
  createActivateAgentUseCase,
  createDeactivateAgentUseCase,
  createEnableWorkAreaUseCase,
  createDisableWorkAreaUseCase,
  createConfigureCollaborationFlowUseCase,
  createRemoveCollaborationFlowUseCase,
  createToggleQualityMetricUseCase,
  createUpdateExecutionSettingsUseCase,
  createUpdateCommunicationSettingsUseCase,
} from './application/index.js';
import type {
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
  EventPublisher,
  HarnessMetricCatalogReader,
  AgentReader,
} from './application/index.js';

export type TeamComposition = {
  // 구성
  foundTeam: FoundTeam;
  enrollMember: EnrollMember;
  departMember: DepartMember;
  reassignRole: ReassignRole;
  archiveTeam: ArchiveTeam;
  addCustomWorkArea: AddCustomWorkArea;
  removeCustomWorkArea: RemoveCustomWorkArea;
  // 편성
  enrollProject: EnrollProject;
  archiveProject: ArchiveProject;
  // 연결
  connectRepository: ConnectRepository;
  disconnectRepository: DisconnectRepository;
  attachKnowledgeSource: AttachKnowledgeSource;
  detachKnowledgeSource: DetachKnowledgeSource;
  activateAgent: ActivateAgent;
  deactivateAgent: DeactivateAgent;
  enableWorkArea: EnableWorkArea;
  disableWorkArea: DisableWorkArea;
  // 하네스
  configureCollaborationFlow: ConfigureCollaborationFlow;
  removeCollaborationFlow: RemoveCollaborationFlow;
  toggleQualityMetric: ToggleQualityMetric;
  updateExecutionSettings: UpdateExecutionSettings;
  updateCommunicationSettings: UpdateCommunicationSettings;
};

// ACL 팩토리 공개 — 앱 레이어에서 agentReader 주입 시 사용
export { createAgentReader } from './adapters/outbound/agent-acl/create-agent-reader.js';
export { createHarnessMetricCatalogReader } from './adapters/outbound/agent-acl/create-harness-metric-catalog-reader.js';

export const createTeamComposition = (ports?: {
  agentReader?: AgentReader;
  eventPublisher?: EventPublisher;
  harnessMetricCatalogReader?: HarnessMetricCatalogReader;
}): TeamComposition => {
  const teamRepo    = new InMemoryTeamRepository();
  const projectRepo = new InMemoryProjectRepository();
  const harnessRepo = new InMemoryHarnessConfigRepository();

  const agentReader = ports?.agentReader;
  const catalogReader = ports?.harnessMetricCatalogReader ?? createHarnessMetricCatalogReader();

  const ep = ports?.eventPublisher;
  const foundTeam = createFoundTeamUseCase(
    teamRepo,
    harnessRepo,
    catalogReader,
    ep,
  );

  return {
    foundTeam: {
      conduct: bindInbound(FoundTeamContract, input => foundTeam.conduct(input)),
    },
    enrollMember:          createEnrollMemberUseCase(teamRepo, ep),
    departMember:          createDepartMemberUseCase(teamRepo),
    reassignRole:          createReassignRoleUseCase(teamRepo),
    archiveTeam:           createArchiveTeamUseCase(teamRepo),
    addCustomWorkArea:     createAddCustomWorkAreaUseCase(teamRepo),
    removeCustomWorkArea:  createRemoveCustomWorkAreaUseCase(teamRepo),
    enrollProject:         createEnrollProjectUseCase(projectRepo, ep),
    archiveProject:        createArchiveProjectUseCase(projectRepo),
    connectRepository:     createConnectRepositoryUseCase(projectRepo),
    disconnectRepository:  createDisconnectRepositoryUseCase(projectRepo),
    attachKnowledgeSource: createAttachKnowledgeSourceUseCase(projectRepo),
    detachKnowledgeSource: createDetachKnowledgeSourceUseCase(projectRepo),
    activateAgent:         createActivateAgentUseCase(projectRepo, agentReader),
    deactivateAgent:       createDeactivateAgentUseCase(projectRepo),
    enableWorkArea:        createEnableWorkAreaUseCase(projectRepo),
    disableWorkArea:       createDisableWorkAreaUseCase(projectRepo),
    configureCollaborationFlow:    createConfigureCollaborationFlowUseCase(harnessRepo),
    removeCollaborationFlow:       createRemoveCollaborationFlowUseCase(harnessRepo),
    toggleQualityMetric:           createToggleQualityMetricUseCase(harnessRepo, catalogReader),
    updateExecutionSettings:       createUpdateExecutionSettingsUseCase(harnessRepo),
    updateCommunicationSettings:   createUpdateCommunicationSettingsUseCase(harnessRepo),
  };
};

// In-Memory 구현체 공개 — apps/services/team-api에서 Phase 2 전환 시 교체 대상
export { InMemoryTeamRepository } from './adapters/outbound/in-memory/in-memory-team-repository.js';
export { InMemoryProjectRepository } from './adapters/outbound/in-memory/in-memory-project-repository.js';
export { InMemoryHarnessConfigRepository } from './adapters/outbound/in-memory/in-memory-harness-config-repository.js';
