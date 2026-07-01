import type {
  StorageAdapterKind,
  StorageEndpointStatusDto,
  StorageTestResultDto,
} from '../../../read-model.js';
import type {
  ConfigureWorkspaceStorageInput,
  TestWorkspaceStorageInput,
  WriteMissionDeployRecordInput,
} from '@collab/feature-workspace-model/inbound';

export type {
  ConfigureWorkspaceStorageInput,
  TestWorkspaceStorageInput,
  WriteMissionDeployRecordInput,
} from '@collab/feature-workspace-model/inbound';

export interface ReloadWorkspaceStorageResult extends StorageEndpointStatusDto {
  readonly manifestSync?: {
    readonly synced: number;
    readonly skipped: number;
    readonly errors: number;
  };
}

export interface ReadWorkspaceStorageStatus {
  conduct(): StorageEndpointStatusDto;
}

export interface ConfigureWorkspaceStorage {
  conduct(input: ConfigureWorkspaceStorageInput): Promise<StorageEndpointStatusDto>;
}

export interface TestWorkspaceStorage {
  conduct(input: TestWorkspaceStorageInput): Promise<StorageTestResultDto>;
}

export interface SwitchWorkspaceStorage {
  conduct(adapter: StorageAdapterKind): Promise<StorageEndpointStatusDto>;
}

export interface ReloadWorkspaceStorage {
  conduct(): Promise<ReloadWorkspaceStorageResult>;
}

export interface WriteWorkspaceExtractionRecord {
  conduct(input: {
    readonly documentId: string;
    readonly extractedAnchorIds: string[];
  }): Promise<void>;
}

export interface UpdateWorkspaceMissionStatus {
  conduct(input: {
    readonly missionId: string;
    readonly documentId: string;
    readonly status: 'deployed' | 'active' | 'pending';
  }): Promise<void>;
}

export interface WriteWorkspaceMissionDeployRecord {
  conduct(input: WriteMissionDeployRecordInput): Promise<void>;
}
