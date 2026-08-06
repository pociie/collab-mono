import type { WorkspaceStorageAdapterKind } from '../ports/inbound/workspace-storage.js';

export interface WorkspaceStorageWriteStatus {
  readonly adapter?: WorkspaceStorageAdapterKind;
  readonly obsidianConfigured: boolean;
  readonly notionConfigured: boolean;
  readonly defaultTeamId: string;
}

export interface WorkspaceStorageWriteSnapshotDocument {
  readonly doc: {
    readonly id: string;
  };
}

export interface WorkspaceStorageWriteSnapshot<TDocument = unknown> {
  readonly revision: string;
  readonly syncedAt: string;
  readonly documents: readonly TDocument[];
}

export interface WorkspaceObsidianDocumentWriter<TCreateInput, TCreateResult, TDocument> {
  createDocument(input: TCreateInput): Promise<TCreateResult>;
  writeMissionDeployRecord(input: unknown): Promise<void>;
  writeExtractionRecord(documentId: string, extractedAnchorIds: string[]): Promise<void>;
  updateSidecarMissionStatus(
    document: TDocument,
    missionId: string,
    status: 'deployed' | 'active' | 'pending',
  ): Promise<void>;
}

export interface WorkspaceNotionManifestWriter<TContext> {
  syncAllManifests(context: TContext): Promise<{
    synced: number;
    skipped: number;
    errors: number;
  }>;
}

export interface WorkspaceStorageWriterDependencies<
  TCreateInput extends { teamId: string },
  TCreateResult extends { documentId: string; path: string },
  TContext,
  TDocument,
> {
  readStatus(): WorkspaceStorageWriteStatus;
  readSnapshot(): WorkspaceStorageWriteSnapshot<TDocument>;
  reloadFrom(adapter: WorkspaceStorageAdapterKind, propagateError: boolean): Promise<void>;
  createObsidianWriter(
    defaultTeamId?: string,
  ): WorkspaceObsidianDocumentWriter<TCreateInput, TCreateResult, TDocument>;
  createNotionWriter(): WorkspaceNotionManifestWriter<TContext>;
}

export function createSyncWorkspaceNotionManifestsUseCase<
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
) {
  return async (
    context: TContext,
  ): Promise<{ synced: number; skipped: number; errors: number }> => {
    if (!dependencies.readStatus().notionConfigured) {
      return { synced: 0, skipped: 0, errors: 0 };
    }
    const result = await dependencies.createNotionWriter().syncAllManifests(context);
    await dependencies.reloadFrom('notion', true);
    return result;
  };
}

export function createWorkspaceDocumentWriteUseCase<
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
) {
  return async (
    input: TCreateInput,
  ): Promise<{
    documentId: string;
    path: string;
    revision: string;
    syncedAt?: string;
  }> => {
    const status = dependencies.readStatus();
    if (status.adapter !== 'obsidian' || !status.obsidianConfigured) {
      throw new Error('문서 작성은 현재 Obsidian 저장소가 활성화된 경우에만 지원됩니다.');
    }

    const result = await dependencies
      .createObsidianWriter(status.defaultTeamId || input.teamId)
      .createDocument(input);

    await dependencies.reloadFrom('obsidian', true);
    const snapshot = dependencies.readSnapshot();

    return {
      documentId: result.documentId,
      path: result.path,
      revision: snapshot.revision,
      syncedAt: snapshot.syncedAt || undefined,
    };
  };
}

export function createWorkspaceMissionDeployRecordWriteUseCase<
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
) {
  return async (input: unknown): Promise<void> => {
    const status = dependencies.readStatus();
    if (status.adapter !== 'obsidian' || !status.obsidianConfigured) return;
    await dependencies.createObsidianWriter().writeMissionDeployRecord(input);
    await dependencies.reloadFrom('obsidian', true);
  };
}

export function createWorkspaceExtractionRecordWriteUseCase<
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
) {
  return async (input: { documentId: string; extractedAnchorIds: string[] }): Promise<void> => {
    const status = dependencies.readStatus();
    if (status.adapter !== 'obsidian' || !status.obsidianConfigured) return;
    await dependencies
      .createObsidianWriter()
      .writeExtractionRecord(input.documentId, input.extractedAnchorIds);
    await dependencies.reloadFrom('obsidian', true);
  };
}

export function createWorkspaceMissionStatusUpdateUseCase<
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
) {
  return async (input: {
    missionId: string;
    documentId: string;
    status: 'deployed' | 'active' | 'pending';
  }): Promise<void> => {
    const status = dependencies.readStatus();
    if (status.adapter !== 'obsidian' || !status.obsidianConfigured) return;

    const document = dependencies
      .readSnapshot()
      .documents.find(
        (candidate): candidate is TDocument & WorkspaceStorageWriteSnapshotDocument =>
          isWorkspaceStorageWriteSnapshotDocument(candidate) &&
          candidate.doc.id === input.documentId,
      );
    if (!document) return;

    await dependencies
      .createObsidianWriter()
      .updateSidecarMissionStatus(document, input.missionId, input.status);
    await dependencies.reloadFrom('obsidian', true);
  };
}

function isWorkspaceStorageWriteSnapshotDocument(
  candidate: unknown,
): candidate is WorkspaceStorageWriteSnapshotDocument {
  return (
    !!candidate &&
    typeof candidate === 'object' &&
    'doc' in candidate &&
    !!(candidate as { doc?: unknown }).doc &&
    typeof (candidate as { doc: { id?: unknown } }).doc.id === 'string'
  );
}
