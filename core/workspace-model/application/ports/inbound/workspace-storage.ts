export type WorkspaceStorageAdapterKind = 'obsidian' | 'notion';

export interface WriteMissionDeployRecordInput {
  missionId: string;
  reportId: string;
  title: string;
  confirmedAt: string;
  metadata: {
    document?: { id: string; title: string };
    mission: {
      id: string;
      title: string;
      teamName: string;
      assigneeId?: string;
      collaboratorIds: string[];
      reviewerIds: string[];
    };
    goals: Array<{
      id: string;
      title: string;
      category: string;
      agentKind?: string | null;
      status?: string;
      progress?: number;
    }>;
  };
}

export type WorkspaceStorageDiagnosticSeverity = 'info' | 'warning' | 'error';

export interface WorkspaceStorageEndpointStatus {
  current?: WorkspaceStorageAdapterKind;
  available: WorkspaceStorageAdapterKind[];
  configured: Record<WorkspaceStorageAdapterKind, boolean>;
  revision?: string;
  lastSyncedAt?: string;
  itemCount?: number;
  refreshMs?: number;
  error?: string;
  details?: Record<string, unknown>;
}

export interface ConfigureWorkspaceStorageInput {
  adapter?: WorkspaceStorageAdapterKind;
  notionToken?: string;
  notionDocumentsDbId?: string;
  obsidianApiUrl?: string;
  obsidianApiKey?: string;
}

export interface TestWorkspaceStorageInput extends ConfigureWorkspaceStorageInput {
  adapter: WorkspaceStorageAdapterKind;
  areaIds?: string[];
}

export interface WorkspaceStorageTestDiagnostic {
  code: string;
  severity: WorkspaceStorageDiagnosticSeverity;
  message: string;
  target?: string;
}

export interface WorkspaceStorageTestResult {
  ok: boolean;
  adapter: WorkspaceStorageAdapterKind;
  itemCount?: number;
  discovered?: Record<string, string>;
  diagnostics: WorkspaceStorageTestDiagnostic[];
}

export interface ReloadWorkspaceStorageResult extends WorkspaceStorageEndpointStatus {
  manifestSync?: {
    synced: number;
    skipped: number;
    errors: number;
  };
}

export interface ReadWorkspaceStorageStatus {
  conduct(): WorkspaceStorageEndpointStatus;
}

export interface ConfigureWorkspaceStorage {
  conduct(input: ConfigureWorkspaceStorageInput): Promise<WorkspaceStorageEndpointStatus>;
}

export interface TestWorkspaceStorage {
  conduct(input: TestWorkspaceStorageInput): Promise<WorkspaceStorageTestResult>;
}

export interface SwitchWorkspaceStorage {
  conduct(adapter: WorkspaceStorageAdapterKind): Promise<WorkspaceStorageEndpointStatus>;
}

export interface ReloadWorkspaceStorage {
  conduct(): Promise<ReloadWorkspaceStorageResult>;
}
