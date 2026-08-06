import type {
  ProvisionWorkspaceStorageInput,
  WorkspaceStorageProvisionResult,
} from '@collab/feature-workspace-model/inbound';

export interface InternalWorkspaceProvisioningRequest extends ProvisionWorkspaceStorageInput {
  readonly configuredResourceId?: string;
  readonly storageCredential: string;
}

export interface ProvisionInternalWorkspaceStorage {
  provision(request: unknown): Promise<WorkspaceStorageProvisionResult>;
}

export const INTERNAL_WORKSPACE_PROVISIONING = Symbol('INTERNAL_WORKSPACE_PROVISIONING');
