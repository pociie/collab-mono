import { describe, expect, it, vi } from 'vitest';
import {
  createSyncWorkspaceNotionManifestsUseCase,
  createWorkspaceExtractionRecordWriteUseCase,
  createWorkspaceMissionDeployRecordWriteUseCase,
  createWorkspaceMissionStatusUpdateUseCase,
} from '../application/use-cases/workspace-storage-writer-use-cases.js';

describe('workspace storage writer projection reloads', () => {
  it('reloads Notion after a successful manifest mutation', async () => {
    const dependencies = fixture();
    const result = await createSyncWorkspaceNotionManifestsUseCase(dependencies as never)({
      scope: 'full',
    });

    expect(result).toEqual({ synced: 2, skipped: 0, errors: 0 });
    expect(dependencies.reloadFrom).toHaveBeenCalledWith('notion', true);
    expect(dependencies.reloadFrom).toHaveBeenCalledTimes(1);
  });

  it('reloads Obsidian after every successful mission, extraction, and status mutation', async () => {
    const dependencies = fixture();

    await createWorkspaceMissionDeployRecordWriteUseCase(dependencies as never)({
      missionId: 'mission-1',
    });
    await createWorkspaceExtractionRecordWriteUseCase(dependencies as never)({
      documentId: 'document-1',
      extractedAnchorIds: ['anchor-1'],
    });
    await createWorkspaceMissionStatusUpdateUseCase(dependencies as never)({
      documentId: 'document-1',
      missionId: 'mission-1',
      status: 'active',
    });

    expect(dependencies.obsidian.writeMissionDeployRecord).toHaveBeenCalledTimes(1);
    expect(dependencies.obsidian.writeExtractionRecord).toHaveBeenCalledTimes(1);
    expect(dependencies.obsidian.updateSidecarMissionStatus).toHaveBeenCalledTimes(1);
    expect(dependencies.reloadFrom).toHaveBeenNthCalledWith(1, 'obsidian', true);
    expect(dependencies.reloadFrom).toHaveBeenNthCalledWith(2, 'obsidian', true);
    expect(dependencies.reloadFrom).toHaveBeenNthCalledWith(3, 'obsidian', true);
  });

  it('does not claim a reload when a mutation fails', async () => {
    const dependencies = fixture();
    dependencies.obsidian.writeExtractionRecord.mockRejectedValueOnce(
      new Error('provider request req-secret failed'),
    );

    await expect(
      createWorkspaceExtractionRecordWriteUseCase(dependencies as never)({
        documentId: 'document-1',
        extractedAnchorIds: ['anchor-1'],
      }),
    ).rejects.toThrow('provider request req-secret failed');
    expect(dependencies.reloadFrom).not.toHaveBeenCalled();
  });
});

function fixture() {
  const obsidian = {
    createDocument: vi.fn(),
    writeMissionDeployRecord: vi.fn(async () => undefined),
    writeExtractionRecord: vi.fn(async () => undefined),
    updateSidecarMissionStatus: vi.fn(async () => undefined),
  };
  return {
    obsidian,
    readStatus: vi.fn(() => ({
      adapter: 'obsidian' as const,
      obsidianConfigured: true,
      notionConfigured: true,
      defaultTeamId: 'team-1',
    })),
    readSnapshot: vi.fn(() => ({
      revision: 'revision-1',
      syncedAt: '2026-08-05T00:00:00.000Z',
      documents: [{ doc: { id: 'document-1' } }],
    })),
    reloadFrom: vi.fn(async () => undefined),
    createObsidianWriter: vi.fn(() => obsidian),
    createNotionWriter: vi.fn(() => ({
      syncAllManifests: vi.fn(async () => ({ synced: 2, skipped: 0, errors: 0 })),
    })),
  };
}
