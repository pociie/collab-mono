export type StorageAdapterKind = 'obsidian' | 'notion';

export interface StorageConfigStatus {
  current?: StorageAdapterKind;
  available: StorageAdapterKind[];
  vaultPath?: string;
  notionConfigured: boolean;
  revision?: string;
  lastSyncedAt?: string;
  itemCount?: number;
  refreshMs?: number;
  error?: string;
}

export interface StorageConfigReader {
  read(): Promise<StorageConfigStatus>;
}
