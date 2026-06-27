/** @deprecated Import from `@collab/feature-workspace-model/rsc`. */
export {
  createWorkspaceRscComponents,
} from './adapters/inbound/rsc/index.js';
export type {
  MissionLane,
  WorkspaceRscDependencies,
} from './adapters/inbound/rsc/index.js';

export type {
  ColabDoc,
  ColabGoal,
  ColabMission,
  ColabMissionStatus,
  ColabStep,
  ColabWorkflow,
  ColabWorkflowStatus,
} from './adapters/outbound/storage/collab-doc.js';
export {
  projectWorkspaceData,
  projectWorkspaceDocs,
  projectWorkspaceOverview,
} from './adapters/outbound/storage/workspace-projection.js';
export type {
  SyncDiagnostic,
  SyncDiagnosticCode,
  SyncSelectionContext,
  WorkAreaCatalog,
  WorkAreaCatalogEntry,
  WorkspaceStorageAdapter,
  WorkspaceStoreSnapshot,
} from './adapters/outbound/storage/workspace-projection.js';

export { ObsidianApiClient } from './adapters/outbound/obsidian/obsidian-api-client.js';
export { WorkspaceObsidianAdapter } from './adapters/outbound/obsidian/workspace-obsidian.adapter.js';
export type {
  CreateObsidianDocumentInput,
  CreateObsidianDocumentResult,
  WriteMissionDeployRecordInput,
} from './adapters/outbound/obsidian/workspace-obsidian.adapter.js';
export { WorkspaceNotionAdapter } from './adapters/outbound/notion/workspace-notion.adapter.js';
export type {
  FindOrCreateResult,
  NotionSchemaCheck,
  NotionSchemaMismatch,
  SidecarSyncContext,
  SidecarWriteScope,
} from './adapters/outbound/notion/workspace-notion.adapter.js';
