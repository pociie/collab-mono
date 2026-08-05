import { createHash } from 'node:crypto';
import {
  createWorkspaceStorageComposition,
  type WorkspaceStorageCompositionDescriptor,
} from '@collab/feature-workspace-model/composition';
import type { WorkspaceStorageEndpointStatus } from '@collab/feature-workspace-model/inbound';
import {
  ConfigureWorkspaceStorageUseCase,
  CreateWorkspaceDocumentUseCase,
  ReadWorkspaceStorageStatusUseCase,
  ReloadWorkspaceStorageUseCase,
  SwitchWorkspaceStorageUseCase,
  TestWorkspaceStorageUseCase,
  UpdateWorkspaceMissionStatusUseCase,
  WriteWorkspaceExtractionRecordUseCase,
  WriteWorkspaceMissionDeployRecordUseCase,
} from '../../application/use-cases/workspace-storage/workspace-storage.use-cases.js';
import { ProvisionWorkspaceStorageUseCase } from '../../application/use-cases/workspace-storage/provision-workspace-storage.use-case.js';
import type { WorkspaceStorageOperationsPort } from '../../application/ports/outbound/workspace-storage-operations.js';
import { WorkspaceStorageConfigService } from '../../adapters/outbound/storage/runtime-config/workspace-storage-config.service.js';
import {
  WorkspaceStorageSession,
  type WorkspaceStorageStatus,
} from '../../adapters/outbound/storage/workspace-storage-session.js';
import { WorkspaceStorageWriter } from '../../adapters/outbound/storage/workspace-storage-writer.js';
import { WorkspaceStorageAdapterFactory } from './workspace-storage-adapter.factory.js';
import {
  CONFIGURE_WORKSPACE_STORAGE,
  CREATE_WORKSPACE_DOCUMENT,
  PROVISION_WORKSPACE_STORAGE,
  READ_WORKSPACE_STORAGE_STATUS,
  RELOAD_WORKSPACE_STORAGE,
  SWITCH_WORKSPACE_STORAGE,
  TEST_WORKSPACE_STORAGE,
  UPDATE_WORKSPACE_MISSION_STATUS,
  WORKSPACE_STORAGE_COMPOSITION,
  WRITE_WORKSPACE_EXTRACTION_RECORD,
  WRITE_WORKSPACE_MISSION_DEPLOY_RECORD,
} from './workspace-storage.tokens.js';

export const WORKSPACE_STORAGE_PROVIDERS = [
  WorkspaceStorageConfigService,
  WorkspaceStorageAdapterFactory,
  WorkspaceStorageSession,
  WorkspaceStorageWriter,
  {
    provide: WORKSPACE_STORAGE_COMPOSITION,
    useFactory: (
      config: WorkspaceStorageConfigService,
      session: WorkspaceStorageSession,
      adapters: WorkspaceStorageAdapterFactory,
      writer: WorkspaceStorageWriter,
    ): WorkspaceStorageCompositionDescriptor =>
      createWorkspaceStorageComposition({
        provisioner: {
          async provision(input) {
            return {
              ok: false,
              provider: input.provider,
              phase: 'inspect',
              failureCode: 'unavailable',
              retryable: true,
              reconciliationRequired: false,
              diagnostics: ['endpoint-unreachable'],
            };
          },
        },
        receiptDigester: {
          digest: canonicalReceipt =>
            createHash('sha256').update(canonicalReceipt, 'utf8').digest('base64url'),
        },
        readStatus: () => releaseWorkspaceStorageStatus(session.status),
        configureStorage: input => config.configure(input),
        reloadStorage: () => session.reload(),
        switchStorage: adapter => session.setAdapter(adapter),
        syncNotionManifests: input => writer.syncNotionManifests(input),
        createObsidianAdapter: input => adapters.createObsidianAdapter(input),
        createNotionAdapter: input =>
          adapters.createNotionAdapter({
            notionToken: input.notionToken ?? config.notionToken,
            notionDocumentsDbId: input.notionDocumentsDbId ?? config.notionDocumentsDbId,
          }),
        readConfiguredNotionDocumentsDbId: () => config.notionDocumentsDbId,
        persistDiscoveredNotionDocumentsDbId: id => config.configure({ notionDocumentsDbId: id }),
      }),
    inject: [
      WorkspaceStorageConfigService,
      WorkspaceStorageSession,
      WorkspaceStorageAdapterFactory,
      WorkspaceStorageWriter,
    ],
  },
  {
    provide: ProvisionWorkspaceStorageUseCase,
    useFactory: (composition: WorkspaceStorageOperationsPort) =>
      new ProvisionWorkspaceStorageUseCase(composition),
    inject: [WORKSPACE_STORAGE_COMPOSITION],
  },
  {
    provide: ReadWorkspaceStorageStatusUseCase,
    useFactory: (composition: WorkspaceStorageOperationsPort) =>
      new ReadWorkspaceStorageStatusUseCase(composition),
    inject: [WORKSPACE_STORAGE_COMPOSITION],
  },
  {
    provide: ConfigureWorkspaceStorageUseCase,
    useFactory: (composition: WorkspaceStorageOperationsPort) =>
      new ConfigureWorkspaceStorageUseCase(composition),
    inject: [WORKSPACE_STORAGE_COMPOSITION],
  },
  {
    provide: TestWorkspaceStorageUseCase,
    useFactory: (composition: WorkspaceStorageOperationsPort) =>
      new TestWorkspaceStorageUseCase(composition),
    inject: [WORKSPACE_STORAGE_COMPOSITION],
  },
  {
    provide: SwitchWorkspaceStorageUseCase,
    useFactory: (composition: WorkspaceStorageOperationsPort) =>
      new SwitchWorkspaceStorageUseCase(composition),
    inject: [WORKSPACE_STORAGE_COMPOSITION],
  },
  {
    provide: ReloadWorkspaceStorageUseCase,
    useFactory: (composition: WorkspaceStorageOperationsPort) =>
      new ReloadWorkspaceStorageUseCase(composition),
    inject: [WORKSPACE_STORAGE_COMPOSITION],
  },
  {
    provide: CreateWorkspaceDocumentUseCase,
    useFactory: (writer: WorkspaceStorageWriter) => new CreateWorkspaceDocumentUseCase(writer),
    inject: [WorkspaceStorageWriter],
  },
  {
    provide: WriteWorkspaceExtractionRecordUseCase,
    useFactory: (writer: WorkspaceStorageWriter) =>
      new WriteWorkspaceExtractionRecordUseCase(writer),
    inject: [WorkspaceStorageWriter],
  },
  {
    provide: UpdateWorkspaceMissionStatusUseCase,
    useFactory: (writer: WorkspaceStorageWriter) => new UpdateWorkspaceMissionStatusUseCase(writer),
    inject: [WorkspaceStorageWriter],
  },
  {
    provide: WriteWorkspaceMissionDeployRecordUseCase,
    useFactory: (writer: WorkspaceStorageWriter) =>
      new WriteWorkspaceMissionDeployRecordUseCase(writer),
    inject: [WorkspaceStorageWriter],
  },
  { provide: READ_WORKSPACE_STORAGE_STATUS, useExisting: ReadWorkspaceStorageStatusUseCase },
  { provide: CONFIGURE_WORKSPACE_STORAGE, useExisting: ConfigureWorkspaceStorageUseCase },
  { provide: TEST_WORKSPACE_STORAGE, useExisting: TestWorkspaceStorageUseCase },
  { provide: SWITCH_WORKSPACE_STORAGE, useExisting: SwitchWorkspaceStorageUseCase },
  { provide: RELOAD_WORKSPACE_STORAGE, useExisting: ReloadWorkspaceStorageUseCase },
  { provide: PROVISION_WORKSPACE_STORAGE, useExisting: ProvisionWorkspaceStorageUseCase },
  { provide: CREATE_WORKSPACE_DOCUMENT, useExisting: CreateWorkspaceDocumentUseCase },
  {
    provide: WRITE_WORKSPACE_EXTRACTION_RECORD,
    useExisting: WriteWorkspaceExtractionRecordUseCase,
  },
  { provide: UPDATE_WORKSPACE_MISSION_STATUS, useExisting: UpdateWorkspaceMissionStatusUseCase },
  {
    provide: WRITE_WORKSPACE_MISSION_DEPLOY_RECORD,
    useExisting: WriteWorkspaceMissionDeployRecordUseCase,
  },
];

export function releaseWorkspaceStorageStatus(
  status: WorkspaceStorageStatus,
): WorkspaceStorageEndpointStatus {
  const error =
    status.error === 'storage.unavailable' || status.error === 'storage.unconfigured'
      ? status.error
      : undefined;
  return {
    current: status.current,
    available: status.available,
    configured: {
      obsidian: status.obsidianConfigured,
      notion: status.notionConfigured,
    },
    revision: status.revision,
    lastSyncedAt: status.lastSyncedAt,
    itemCount: status.itemCount,
    refreshMs: status.refreshMs,
    error,
  };
}
