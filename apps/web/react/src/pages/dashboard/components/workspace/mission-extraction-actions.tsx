'use client';

import { useState, useCallback, useMemo } from 'react';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceDocumentUiStore } from '@/stores/workspace-document-ui-store';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor';
import { extractDocumentMissionsWorkflow } from '@/application/workflows/mission-commands';

export function MissionExtractionActions() {
  const activeDocumentId = useWorkspaceDocumentUiStore(s => s.activeDocumentId);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);
  const documentsById = useProjectWorkspaceStore(s => s.documentsById);
  const executor = useMutationExecutor();
  const [running, setRunning] = useState(false);

  const doc = activeDocumentId ? documentsById[activeDocumentId] : undefined;
  const candidateAnchorIds = useMemo(
    () => doc?.candidateAnchorIds ?? [],
    [doc?.candidateAnchorIds],
  );
  const count = candidateAnchorIds.length;

  const handleExtract = useCallback(() => {
    if (!activeDocumentId || !activeProjectId || count === 0 || running) return;
    setRunning(true);
    void executor
      .runSettled(extractDocumentMissionsWorkflow, {
        documentId: activeDocumentId,
        projectId: activeProjectId,
        sourceAnchorIds: candidateAnchorIds,
      })
      .finally(() => setRunning(false));
  }, [activeDocumentId, activeProjectId, candidateAnchorIds, count, executor, running]);

  if (count === 0) return null;

  return (
    <button
      type="button"
      className="mission-extract-btn"
      data-running={running ? 'true' : 'false'}
      disabled={running}
      onClick={handleExtract}
      aria-label={`${count}개 항목에서 Mission 추출`}
    >
      {running ? '추출 중…' : `Mission 후보 ${count}개 추출`}
    </button>
  );
}
