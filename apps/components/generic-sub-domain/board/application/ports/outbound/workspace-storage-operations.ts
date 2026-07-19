import type {
  ConfigureWorkspaceStorageInput,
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
