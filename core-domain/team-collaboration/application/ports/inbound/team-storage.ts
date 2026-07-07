export type TeamStorageAdapterKind = 'obsidian' | 'notion';

export type TeamStorageDiagnosticSeverity = 'info' | 'warning' | 'error';

export interface TeamStorageEndpointStatus {
  current?: TeamStorageAdapterKind;
  available: TeamStorageAdapterKind[];
  configured: Record<TeamStorageAdapterKind, boolean>;
  revision?: string;
  lastSyncedAt?: string;
  itemCount?: number;
  refreshMs?: number;
  error?: string;
  details?: Record<string, unknown>;
}

export interface ConfigureTeamStorageInput {
  adapter?: TeamStorageAdapterKind;
  notionToken?: string;
  notionTeamsDbId?: string;
  obsidianApiUrl?: string;
  obsidianApiKey?: string;
}

export interface TestTeamStorageInput extends ConfigureTeamStorageInput {
  adapter: TeamStorageAdapterKind;
}

export interface TeamStorageTestDiagnostic {
  code: string;
  severity: TeamStorageDiagnosticSeverity;
  message: string;
  target?: string;
}

export interface TeamStorageTestResult {
  ok: boolean;
  adapter: TeamStorageAdapterKind;
  itemCount?: number;
  discovered?: Record<string, string>;
  diagnostics: TeamStorageTestDiagnostic[];
}

export interface ReadTeamStorageStatus {
  conduct(): TeamStorageEndpointStatus;
}

export interface ConfigureTeamStorage {
  conduct(input: ConfigureTeamStorageInput): Promise<TeamStorageEndpointStatus>;
}

export interface TestTeamStorage {
  conduct(input: TestTeamStorageInput): Promise<TeamStorageTestResult>;
}

export interface SwitchTeamStorage {
  conduct(adapter: TeamStorageAdapterKind): Promise<TeamStorageEndpointStatus>;
}

export interface ReloadTeamStorage {
  conduct(): Promise<TeamStorageEndpointStatus>;
}
