'use client';

import { useCallback, useState } from 'react';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor';
import { extractDocumentMissionsWorkflow } from '@/application/workflows/mission-commands';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';

interface InlineMissionExtractButtonProps {
  anchorId: string;
}

export function InlineMissionExtractButton({ anchorId }: InlineMissionExtractButtonProps) {
  const activeDocumentId = useProjectWorkspaceStore(s => s.activeDocumentId);
  const activeProjectId  = useProjectWorkspaceStore(s => s.activeProjectId);
  const executor         = useMutationExecutor();
  const [running, setRunning] = useState(false);

  const handleExtract = useCallback(() => {
    if (!activeDocumentId || !activeProjectId || running) return;
    setRunning(true);
    void executor
      .run(extractDocumentMissionsWorkflow, {
        documentId: activeDocumentId,
        projectId: activeProjectId,
        sourceAnchorIds: [anchorId],
      })
      .finally(() => setRunning(false));
  }, [activeDocumentId, activeProjectId, anchorId, executor, running]);

  return (
    <button
      type="button"
      className="plugin-doc-viewer__inline-extract-btn"
      data-running={running ? 'true' : 'false'}
      disabled={running}
      onClick={handleExtract}
      aria-label="이 문단에서 미션 추출"
    >
      {running ? '추출 중…' : '미션 추출'}
    </button>
  );
}
