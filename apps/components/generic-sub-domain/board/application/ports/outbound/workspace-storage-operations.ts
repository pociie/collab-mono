import type {
  ConfigureWorkspaceStorageInput,
  ProvisionWorkspaceStorage,
  ReloadWorkspaceStorageResult,
  TestWorkspaceStorageInput,
  WorkspaceStorageAdapterKind,
  WorkspaceStorageEndpointStatus,
  WorkspaceStorageTestResult,
} from '@collab/feature-workspace-model/inbound';

export interface WorkspaceStorageOperationsPort {
  readonly configureStorage: {
    conduct(input: ConfigureWorkspaceStorageInput): Promise<WorkspaceStorageEndpointStatus>;
  };
  readonly readStorageStatus: {
    conduct(): WorkspaceStorageEndpointStatus;
  };
  readonly provisionStorage: ProvisionWorkspaceStorage;
  readonly reloadStorage: {
    conduct(): Promise<ReloadWorkspaceStorageResult>;
  };
  readonly switchStorage: {
    conduct(adapter: WorkspaceStorageAdapterKind): Promise<WorkspaceStorageEndpointStatus>;
  };
  readonly testStorage: {
    conduct(input: TestWorkspaceStorageInput): Promise<WorkspaceStorageTestResult>;
  };
}
