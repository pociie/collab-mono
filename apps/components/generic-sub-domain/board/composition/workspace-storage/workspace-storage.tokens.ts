export type {
  ConfigureWorkspaceStorage,
  ConfigureWorkspaceStorageInput,
  ReadWorkspaceStorageStatus,
  ReloadWorkspaceStorage,
  ReloadWorkspaceStorageResult,
  SwitchWorkspaceStorage,
  TestWorkspaceStorage,
  TestWorkspaceStorageInput,
  UpdateWorkspaceMissionStatus,
  WriteWorkspaceExtractionRecord,
  WriteWorkspaceMissionDeployRecord,
} from '../../application/ports/inbound/workspace-storage.js';
export type { ProvisionWorkspaceStorage } from '../../application/ports/inbound/provision-workspace-storage.js';
export type {
  CreateWorkspaceDocument,
  CreateWorkspaceDocumentInput,
  CreateWorkspaceDocumentResult,
} from '../../application/ports/inbound/create-workspace-document.js';

export const READ_WORKSPACE_STORAGE_STATUS = Symbol('READ_WORKSPACE_STORAGE_STATUS');
export const CONFIGURE_WORKSPACE_STORAGE = Symbol('CONFIGURE_WORKSPACE_STORAGE');
export const TEST_WORKSPACE_STORAGE = Symbol('TEST_WORKSPACE_STORAGE');
export const SWITCH_WORKSPACE_STORAGE = Symbol('SWITCH_WORKSPACE_STORAGE');
export const RELOAD_WORKSPACE_STORAGE = Symbol('RELOAD_WORKSPACE_STORAGE');
export const PROVISION_WORKSPACE_STORAGE = Symbol('PROVISION_WORKSPACE_STORAGE');
export const WORKSPACE_STORAGE_COMPOSITION = Symbol('WORKSPACE_STORAGE_COMPOSITION');
export const CREATE_WORKSPACE_DOCUMENT = Symbol('CREATE_WORKSPACE_DOCUMENT');
export const WRITE_WORKSPACE_EXTRACTION_RECORD = Symbol('WRITE_WORKSPACE_EXTRACTION_RECORD');
export const UPDATE_WORKSPACE_MISSION_STATUS = Symbol('UPDATE_WORKSPACE_MISSION_STATUS');
export const WRITE_WORKSPACE_MISSION_DEPLOY_RECORD = Symbol(
  'WRITE_WORKSPACE_MISSION_DEPLOY_RECORD',
);
