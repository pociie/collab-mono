import type { StorageEndpointStatusDto, StorageTestResultDto } from '@collab/app-team-api';
import type { WorkspaceStorageCompositionDescriptor } from '@collab/feature-workspace-model/composition';
import type {
  WorkspaceStorageAdapterKind,
  WorkspaceStorageEndpointStatus,
  WriteMissionDeployRecordInput,
} from '@collab/feature-workspace-model/inbound';
import type { WorkspaceStorageWriterPort } from '../../ports/outbound/workspace-storage-writer.js';
import type {
  ConfigureWorkspaceStorage,
  ConfigureWorkspaceStorageInput,
  ReadWorkspaceStorageStatus,
  ReloadWorkspaceStorage,
  ReloadWorkspaceStorageResult,
  SwitchWorkspaceStorage,
  TestWorkspaceStorage,
  TestWorkspaceStorageInput,
  UpdateWorkspaceMissionStatus,
  WriteWorkspaceExtractionRecord,
  WriteWorkspaceMissionDeployRecord,
} from '../../ports/inbound/workspace-storage.js';
import type { CreateWorkspaceDocument } from '../../ports/inbound/create-workspace-document.js';
import type {
  CreateWorkspaceDocumentInput,
  CreateWorkspaceDocumentResult,
} from '../../../inbound.js';

function toEndpointStatus(status: WorkspaceStorageEndpointStatus): StorageEndpointStatusDto {
  return {
    service: 'workspace',
    current: status.current,
    available: status.available,
    configured: status.configured,
    revision: status.revision,
    lastSyncedAt: status.lastSyncedAt,
    itemCount: status.itemCount,
    refreshMs: status.refreshMs,
    error: status.error,
    details: status.details,
  };
}

export class ReadWorkspaceStorageStatusUseCase implements ReadWorkspaceStorageStatus {
  constructor(private readonly composition: WorkspaceStorageCompositionDescriptor) {}

  conduct(): StorageEndpointStatusDto {
    return toEndpointStatus(this.composition.readStorageStatus.conduct());
  }
}

export class ConfigureWorkspaceStorageUseCase implements ConfigureWorkspaceStorage {
  constructor(private readonly composition: WorkspaceStorageCompositionDescriptor) {}

  async conduct(input: ConfigureWorkspaceStorageInput): Promise<StorageEndpointStatusDto> {
    return toEndpointStatus(await this.composition.configureStorage.conduct(input));
  }
}

export class TestWorkspaceStorageUseCase implements TestWorkspaceStorage {
  constructor(private readonly composition: WorkspaceStorageCompositionDescriptor) {}

  async conduct(input: TestWorkspaceStorageInput): Promise<StorageTestResultDto> {
    const result = await this.composition.testStorage.conduct(input);
    return {
      ok: result.ok,
      adapter: input.adapter,
      service: 'workspace',
      itemCount: result.itemCount,
      discovered: result.discovered,
      diagnostics: result.diagnostics,
    };
  }
}

export class SwitchWorkspaceStorageUseCase implements SwitchWorkspaceStorage {
  constructor(private readonly composition: WorkspaceStorageCompositionDescriptor) {}

  async conduct(adapter: WorkspaceStorageAdapterKind): Promise<StorageEndpointStatusDto> {
    return toEndpointStatus(await this.composition.switchStorage.conduct(adapter));
  }
}

export class ReloadWorkspaceStorageUseCase implements ReloadWorkspaceStorage {
  constructor(private readonly composition: WorkspaceStorageCompositionDescriptor) {}

  async conduct(): Promise<ReloadWorkspaceStorageResult> {
    const result = await this.composition.reloadStorage.conduct();
    return {
      ...toEndpointStatus(result),
      ...(result.manifestSync ? { manifestSync: result.manifestSync } : {}),
    };
  }
}

export class CreateWorkspaceDocumentUseCase implements CreateWorkspaceDocument {
  constructor(private readonly writer: WorkspaceStorageWriterPort) {}

  conduct(input: CreateWorkspaceDocumentInput): Promise<CreateWorkspaceDocumentResult> {
    return this.writer.createDocument(input);
  }
}

export class WriteWorkspaceExtractionRecordUseCase implements WriteWorkspaceExtractionRecord {
  constructor(private readonly writer: WorkspaceStorageWriterPort) {}

  conduct(input: { documentId: string; extractedAnchorIds: string[] }): Promise<void> {
    return this.writer.writeExtractionRecord(input.documentId, input.extractedAnchorIds);
  }
}

export class UpdateWorkspaceMissionStatusUseCase implements UpdateWorkspaceMissionStatus {
  constructor(private readonly writer: WorkspaceStorageWriterPort) {}

  conduct(input: {
    missionId: string;
    documentId: string;
    status: 'deployed' | 'active' | 'pending';
  }): Promise<void> {
    return this.writer.updateSidecarMissionStatus(input.missionId, input.documentId, input.status);
  }
}

export class WriteWorkspaceMissionDeployRecordUseCase implements WriteWorkspaceMissionDeployRecord {
  constructor(private readonly writer: WorkspaceStorageWriterPort) {}

  conduct(input: WriteMissionDeployRecordInput): Promise<void> {
    return this.writer.writeMissionDeployRecord(input);
  }
}
