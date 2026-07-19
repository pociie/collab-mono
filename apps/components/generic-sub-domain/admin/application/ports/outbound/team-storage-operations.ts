import type {
  ConfigureTeamStorageInput,
  TeamStorageAdapterKind,
  TeamStorageEndpointStatus,
  TeamStorageTestResult,
  TestTeamStorageInput,
} from '@collab/feature-team-collaboration/inbound';

export interface TeamStorageOperationsPort {
  readonly configureStorage: {
    conduct(input: ConfigureTeamStorageInput): Promise<TeamStorageEndpointStatus>;
  };
  readonly readStorageStatus: {
    conduct(): TeamStorageEndpointStatus;
  };
  readonly reloadStorage: {
    conduct(): Promise<TeamStorageEndpointStatus>;
  };
  readonly switchStorage: {
    conduct(adapter: TeamStorageAdapterKind): Promise<TeamStorageEndpointStatus>;
  };
  readonly testStorage: {
    conduct(input: TestTeamStorageInput): Promise<TeamStorageTestResult>;
  };
}
