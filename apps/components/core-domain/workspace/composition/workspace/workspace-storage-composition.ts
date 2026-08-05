import type { ColabDoc, WorkspaceStoreSnapshot } from '../../read-model.js';
import type {
  ConfigureWorkspaceStorage,
  ConfigureWorkspaceStorageInput,
  ReadWorkspaceStorageStatus,
  ReloadWorkspaceStorage,
  ReloadWorkspaceStorageResult,
  ProvisionWorkspaceStorage,
  SwitchWorkspaceStorage,
  TestWorkspaceStorage,
  WorkspaceStorageAdapterKind,
  WorkspaceStorageEndpointStatus,
  WriteMissionDeployRecordInput,
} from '../../inbound.js';
import type {
  WorkspaceStorageProvisionSuccessEvidence,
  WorkspaceStorageProvisioner,
  WorkspaceStorageProvisioningOutcome,
  WorkspaceStorageReceiptDigester,
} from '../../application/ports/outbound/workspace-storage-provisioning.js';
import { createProvisionWorkspaceStorageUseCase } from '../../application/use-cases/provision-workspace-storage-use-case.js';
import { WorkspaceNotionAdapter } from '../../adapters/outbound/notion/workspace-notion.adapter.js';
import {
  WorkspaceNotionStorageProvisioner,
  type WorkspaceNotionStorageProvisionerDependencies,
} from '../../adapters/outbound/notion/workspace-notion-provisioner.adapter.js';
import { WorkspaceObsidianAdapter } from '../../adapters/outbound/obsidian/workspace-obsidian.adapter.js';
import {
  createTestWorkspaceStorageUseCase,
  type TestWorkspaceStorageDependencies,
  type WorkspaceNotionStorageTestAdapter,
  type WorkspaceObsidianStorageTestAdapter,
  type WorkspaceStorageTestSnapshot,
} from '../../application/use-cases/test-workspace-storage-use-case.js';
import {
  createSyncWorkspaceNotionManifestsUseCase,
  createWorkspaceDocumentWriteUseCase,
  createWorkspaceExtractionRecordWriteUseCase,
  createWorkspaceMissionDeployRecordWriteUseCase,
  createWorkspaceMissionStatusUpdateUseCase,
  type WorkspaceNotionManifestWriter,
  type WorkspaceObsidianDocumentWriter,
  type WorkspaceStorageWriteSnapshot,
  type WorkspaceStorageWriteSnapshotDocument,
  type WorkspaceStorageWriteStatus,
  type WorkspaceStorageWriterDependencies,
} from '../../application/use-cases/workspace-storage-writer-use-cases.js';

export type {
  TestWorkspaceStorageDependencies,
  WorkspaceNotionManifestWriter,
  WorkspaceNotionStorageProvisionerDependencies,
  WorkspaceNotionStorageTestAdapter,
  WorkspaceObsidianDocumentWriter,
  WorkspaceObsidianStorageTestAdapter,
  WorkspaceStorageProvisioner,
  WorkspaceStorageProvisioningOutcome,
  WorkspaceStorageProvisionSuccessEvidence,
  WorkspaceStorageReceiptDigester,
  WorkspaceStorageTestSnapshot,
  WorkspaceStorageWriteSnapshot,
  WorkspaceStorageWriteSnapshotDocument,
  WorkspaceStorageWriteStatus,
  WorkspaceStorageWriterDependencies,
};

export function createWorkspaceNotionStorageProvisioner(
  dependencies: WorkspaceNotionStorageProvisionerDependencies,
): WorkspaceStorageProvisioner {
  return new WorkspaceNotionStorageProvisioner(dependencies);
}

export interface WorkspaceStorageCompositionDependencies extends TestWorkspaceStorageDependencies {
  readonly provisioner: WorkspaceStorageProvisioner;
  readonly receiptDigester: WorkspaceStorageReceiptDigester;
  readStatus(): WorkspaceStorageEndpointStatus;
  configureStorage(input: ConfigureWorkspaceStorageInput): Promise<void>;
  reloadStorage(): Promise<void>;
  switchStorage(adapter: WorkspaceStorageAdapterKind): Promise<void>;
  syncNotionManifests(input: {
    scope: 'full';
    triggeredBy: 'manual-sync';
  }): Promise<{ synced: number; skipped: number; errors: number }>;
}

export interface WorkspaceStorageCompositionDescriptor {
  readonly configureStorage: ConfigureWorkspaceStorage;
  readonly provisionStorage: ProvisionWorkspaceStorage;
  readonly readStorageStatus: ReadWorkspaceStorageStatus;
  readonly reloadStorage: ReloadWorkspaceStorage;
  readonly switchStorage: SwitchWorkspaceStorage;
  readonly testStorage: TestWorkspaceStorage;
}

export function createWorkspaceStorageComposition(
  dependencies: WorkspaceStorageCompositionDependencies,
): WorkspaceStorageCompositionDescriptor {
  const readStorageStatus: ReadWorkspaceStorageStatus = {
    conduct: () => dependencies.readStatus(),
  };

  const configureStorage: ConfigureWorkspaceStorage = {
    async conduct(input) {
      await dependencies.configureStorage(input);
      await dependencies.reloadStorage();
      return dependencies.readStatus();
    },
  };

  const reloadStorage: ReloadWorkspaceStorage = {
    async conduct(): Promise<ReloadWorkspaceStorageResult> {
      await dependencies.reloadStorage();
      const status = dependencies.readStatus();
      const manifestSync =
        status.current === 'notion' && status.configured.notion
          ? await dependencies.syncNotionManifests({
              scope: 'full',
              triggeredBy: 'manual-sync',
            })
          : undefined;

      return {
        ...status,
        ...(manifestSync ? { manifestSync } : {}),
      };
    },
  };

  const switchStorage: SwitchWorkspaceStorage = {
    async conduct(adapter) {
      await dependencies.switchStorage(adapter);
      return dependencies.readStatus();
    },
  };

  return {
    configureStorage,
    provisionStorage: createProvisionWorkspaceStorageUseCase({
      provisioner: dependencies.provisioner,
      receiptDigester: dependencies.receiptDigester,
    }),
    readStorageStatus,
    reloadStorage,
    switchStorage,
    testStorage: createTestWorkspaceStorageUseCase({
      createObsidianAdapter: input => dependencies.createObsidianAdapter(input),
      createNotionAdapter: input => dependencies.createNotionAdapter(input),
      readConfiguredNotionDocumentsDbId: () => dependencies.readConfiguredNotionDocumentsDbId(),
      persistDiscoveredNotionDocumentsDbId: id =>
        dependencies.persistDiscoveredNotionDocumentsDbId(id),
    }),
  };
}

export interface WorkspaceStorageWriter<TCreateInput extends { teamId: string }, TContext> {
  syncNotionManifests(
    context: TContext,
  ): Promise<{ synced: number; skipped: number; errors: number }>;
  createDocument(input: TCreateInput): Promise<{
    documentId: string;
    path: string;
    revision: string;
    syncedAt?: string;
  }>;
  writeMissionDeployRecord(input: unknown): Promise<void>;
  writeExtractionRecord(input: { documentId: string; extractedAnchorIds: string[] }): Promise<void>;
  updateMissionStatus(input: {
    missionId: string;
    documentId: string;
    status: 'deployed' | 'active' | 'pending';
  }): Promise<void>;
}

export function createWorkspaceStorageWriter<
  TCreateInput extends { teamId: string },
  TCreateResult extends { documentId: string; path: string },
  TContext,
  TDocument,
>(
  dependencies: WorkspaceStorageWriterDependencies<
    TCreateInput,
    TCreateResult,
    TContext,
    TDocument
  >,
): WorkspaceStorageWriter<TCreateInput, TContext> {
  return {
    syncNotionManifests: createSyncWorkspaceNotionManifestsUseCase(dependencies),
    createDocument: createWorkspaceDocumentWriteUseCase(dependencies),
    writeMissionDeployRecord: createWorkspaceMissionDeployRecordWriteUseCase(dependencies),
    writeExtractionRecord: createWorkspaceExtractionRecordWriteUseCase(dependencies),
    updateMissionStatus: createWorkspaceMissionStatusUpdateUseCase(dependencies),
  };
}

export interface CreateWorkspaceObsidianDocumentResult {
  documentId: string;
  path: string;
}

export interface WorkspaceNotionDatabaseResult {
  id: string;
  isNew: boolean;
}

export interface WorkspaceNotionSchemaMismatch {
  property: string;
  expected: string;
  actual?: string;
}

export interface WorkspaceNotionSchemaCheck {
  workAreaOptions: string[];
  missingPropertyNames: string[];
  typeMismatches: WorkspaceNotionSchemaMismatch[];
}

export type WorkspaceSidecarWriteScope = 'full' | 'missions-only' | 'doc-only';

export interface WorkspaceSidecarSyncContext {
  scope: WorkspaceSidecarWriteScope;
  triggeredBy: 'manual-sync' | 'mission-extract' | 'settings-save';
}

export interface WorkspaceStorageReader {
  loadSnapshot(): Promise<WorkspaceStoreSnapshot>;
}

export interface WorkspaceStorageReaderConfig {
  adapter?: WorkspaceStorageAdapterKind;
  notionToken?: string;
  notionDocumentsDbId?: string;
  obsidianApiUrl?: string;
  obsidianApiKey?: string;
  defaultTeamId: string;
}

class NoWorkspaceStorageReader implements WorkspaceStorageReader {
  async loadSnapshot(): Promise<WorkspaceStoreSnapshot> {
    return {
      source: 'none',
      revision: 'unconfigured',
      syncedAt: '',
      documentCount: 0,
      documents: [],
      overviews: [],
      summaries: [],
      deadlines: [],
      excludedDocumentCount: 0,
    };
  }
}

export function createWorkspaceStorageReader(
  config: WorkspaceStorageReaderConfig,
): WorkspaceStorageReader {
  if (!config.adapter) return new NoWorkspaceStorageReader();
  return config.adapter === 'obsidian'
    ? createWorkspaceObsidianStoragePort(config)
    : createWorkspaceNotionStoragePort(config);
}

export interface WorkspaceObsidianStoragePort extends WorkspaceStorageReader {
  ping(): Promise<{
    authenticated: boolean;
    versions?: { obsidian?: string };
    manifest?: { version?: string };
  }>;
  listKindFolders(): Promise<string[]>;
  needsInitialization(): Promise<boolean>;
  initializeVaultStructure(areaIds: string[]): Promise<void>;
  createDocument(input: {
    teamId: string;
    projectId: string;
    workAreaId: string;
    title: string;
    dueDate: string;
    markdown: string;
  }): Promise<CreateWorkspaceObsidianDocumentResult>;
  writeMissionDeployRecord(input: WriteMissionDeployRecordInput): Promise<void>;
  writeExtractionRecord(documentId: string, extractedAnchorIds: string[]): Promise<void>;
  updateSidecarMissionStatus(
    document: ColabDoc,
    missionId: string,
    status: 'deployed' | 'active' | 'pending',
  ): Promise<void>;
}

export function createWorkspaceObsidianStoragePort(
  config: Omit<WorkspaceStorageReaderConfig, 'adapter' | 'notionToken' | 'notionDocumentsDbId'>,
): WorkspaceObsidianStoragePort {
  return new WorkspaceObsidianAdapter(
    config.obsidianApiUrl ?? '',
    config.obsidianApiKey ?? '',
    config.defaultTeamId,
  );
}

export interface WorkspaceNotionStoragePort extends WorkspaceStorageReader {
  findOrCreateDatabase(): Promise<WorkspaceNotionDatabaseResult>;
  ensureSchema(workAreaOptions?: string[]): Promise<WorkspaceNotionSchemaCheck>;
  syncAllManifests(context: WorkspaceSidecarSyncContext): Promise<{
    synced: number;
    skipped: number;
    errors: number;
  }>;
}

export function createWorkspaceNotionStoragePort(
  config: Omit<WorkspaceStorageReaderConfig, 'adapter' | 'obsidianApiUrl' | 'obsidianApiKey'>,
): WorkspaceNotionStoragePort {
  return new WorkspaceNotionAdapter(
    config.notionToken ?? '',
    config.notionDocumentsDbId ?? '',
    config.defaultTeamId,
  );
}
