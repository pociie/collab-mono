export type StorageAdapterKind = 'obsidian' | 'notion';

export type StorageServiceKind = 'team' | 'workspace';

export type StorageDiagnosticSeverity = 'info' | 'warning' | 'error';

export interface StorageEndpointStatusDto {
  service: StorageServiceKind;
  current?: StorageAdapterKind;
  available: StorageAdapterKind[];
  configured: Record<StorageAdapterKind, boolean>;
  revision?: string;
  lastSyncedAt?: string;
  itemCount?: number;
  refreshMs?: number;
  error?: string;
  details?: Record<string, unknown>;
}

export interface StorageMergedStatusDto {
  current?: StorageAdapterKind;
  available: StorageAdapterKind[];
  endpoints: {
    team: StorageEndpointStatusDto;
    workspace: StorageEndpointStatusDto;
  };
  configured: Record<StorageAdapterKind, boolean>;
  counts: {
    teams?: number;
    documents?: number;
  };
  errors: string[];
}

export interface StorageTestDiagnosticDto {
  code: string;
  severity: StorageDiagnosticSeverity;
  message: string;
  target?: string;
}

export interface StorageTestResultDto {
  ok: boolean;
  adapter: StorageAdapterKind;
  service: StorageServiceKind;
  itemCount?: number;
  discovered?: Record<string, string>;
  diagnostics: StorageTestDiagnosticDto[];
}

export interface StorageCombinedTestResultDto {
  ok: boolean;
  adapter: StorageAdapterKind;
  endpoints: Partial<Record<StorageServiceKind, StorageTestResultDto>>;
  counts: {
    teams?: number;
    documents?: number;
  };
  discovered: Record<string, string>;
  diagnostics: StorageTestDiagnosticDto[];
  error?: string;
}
