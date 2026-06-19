'use client';

import { useState, useCallback } from 'react';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor';
import { extractDocumentMissionsWorkflow } from '@/application/workflows/mission-commands';

export function CandidateExtractionBar() {
  const activeDocumentId  = useProjectWorkspaceStore(s => s.activeDocumentId);
  const activeProjectId   = useProjectWorkspaceStore(s => s.activeProjectId);
  const documentsById     = useProjectWorkspaceStore(s => s.documentsById);
  const executor          = useMutationExecutor();
  const [running, setRunning]  = useState(false);

  const doc                 = activeDocumentId ? documentsById[activeDocumentId] : undefined;
  const candidateAnchorIds  = doc?.candidateAnchorIds ?? [];
  const total               = (doc?.candidateCount ?? 0) || candidateAnchorIds.length;
  const extractable         = candidateAnchorIds.length;

  const handleExtract = useCallback(() => {
    if (!activeDocumentId || !activeProjectId || extractable === 0 || running) return;
    setRunning(true);
    void executor
      .run(extractDocumentMissionsWorkflow, {
        documentId: activeDocumentId,
        projectId:  activeProjectId,
        sourceAnchorIds: candidateAnchorIds,
      })
      .finally(() => setRunning(false));
  }, [activeDocumentId, activeProjectId, candidateAnchorIds, extractable, executor, running]);

  if (total === 0) return null;

  const extracted = total - extractable;

  return (
    <div className="plugin-doc-viewer__extraction-bar">
      {extracted > 0 && (
        <span className="plugin-doc-viewer__extraction-count">
          ✓ {extracted}개 추출됨
        </span>
      )}
      {extractable > 0 && (
        <button
          type="button"
          className="plugin-doc-viewer__extract-btn"
          data-running={running ? 'true' : 'false'}
          disabled={running}
          onClick={handleExtract}
          aria-label={`${extractable}개 항목에서 Mission 추출`}
        >
          {running ? '추출 중…' : `Mission 후보 ${extractable}개 추출`}
        </button>
      )}
    </div>
  );
}
