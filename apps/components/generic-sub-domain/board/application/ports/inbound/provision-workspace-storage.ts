import type {
  ProvisionWorkspaceStorageInput,
  WorkspaceStorageProvisionResult,
} from '@collab/feature-workspace-model/inbound';

export type {
  ProvisionWorkspaceStorageInput,
  WorkspaceStorageProvisionResult,
} from '@collab/feature-workspace-model/inbound';

export interface ProvisionWorkspaceStorage {
  conduct(input: ProvisionWorkspaceStorageInput): Promise<WorkspaceStorageProvisionResult>;
}
