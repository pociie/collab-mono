import type { MouseEvent } from 'react';
import { withSlotBoundary } from '@/lib/rsc';
import { DashboardPanel } from '@/pages/dashboard/dashboard-slots';
import { RemoteSlot } from '@/lib/rsc';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor';
import { extractDocumentMissionsWorkflow } from '@/application/workflows/mission-commands';
import { DocumentBoard } from './document-board.client.js';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceDocumentUiStore } from '@/stores/workspace-document-ui-store';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority';

function DocumentBoardRscInner({ teamId }: { teamId: string }) {
  return (
    <DashboardPanel label="문서 대시보드" variant="bare">
      <DocumentBoard teamId={teamId} />
    </DashboardPanel>
  );
}

function DocumentViewerRscInner({
  teamId,
  activeDocId,
}: {
  teamId: string;
  activeDocId?: string | null;
}) {
  const authority = useTeamSessionAuthority(teamId || undefined);
  const setActiveDocument = useWorkspaceDocumentUiStore(s => s.setActiveDocument);
  const activeDocumentId = useWorkspaceDocumentUiStore(s => s.activeDocumentId);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);
  const executor = useMutationExecutor();

  const docParam = activeDocId ? `&docId=${encodeURIComponent(activeDocId)}` : '';

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as Element;
    const extractAllButton = target.closest('[data-extract-all-anchor-ids]') as HTMLElement | null;
    if (extractAllButton) {
      if (!authority.canWrite) return;
      const documentId = activeDocId ?? activeDocumentId;
      if (!documentId || !activeProjectId || extractAllButton.dataset.running === 'true') return;

      let anchorIds: string[] = [];
      try {
        const parsed = JSON.parse(extractAllButton.dataset.extractAllAnchorIds ?? '[]');
        if (Array.isArray(parsed)) {
          anchorIds = parsed.filter((value): value is string => typeof value === 'string');
        }
      } catch {
        return;
      }
      if (anchorIds.length === 0) return;

      event.preventDefault();
      event.stopPropagation();
      const defaultLabel = extractAllButton.dataset.defaultLabel ?? '모든 미션 추출하기';
      extractAllButton.dataset.running = 'true';
      extractAllButton.setAttribute('disabled', 'true');
      extractAllButton.textContent = '추출 중…';

      void executor
        .runSettled(extractDocumentMissionsWorkflow, {
          documentId,
          projectId: activeProjectId,
          sourceAnchorIds: anchorIds,
        })
        .finally(() => {
          extractAllButton.dataset.running = 'false';
          extractAllButton.removeAttribute('disabled');
          extractAllButton.textContent = defaultLabel;
        });
      return;
    }

    const extractButton = target.closest('[data-inline-extract-anchor-id]') as HTMLElement | null;
    const anchorId = extractButton?.dataset.inlineExtractAnchorId;
    if (anchorId) {
      if (!authority.canWrite) return;
      const documentId = activeDocId ?? activeDocumentId;
      if (!documentId || !activeProjectId || extractButton.dataset.running === 'true') return;

      event.preventDefault();
      event.stopPropagation();

      const defaultLabel = extractButton.dataset.defaultLabel ?? '미션 추출하기';
      extractButton.dataset.running = 'true';
      extractButton.setAttribute('disabled', 'true');
      extractButton.textContent = '추출 중…';

      void executor
        .runSettled(extractDocumentMissionsWorkflow, {
          documentId,
          projectId: activeProjectId,
          sourceAnchorIds: [anchorId],
        })
        .finally(() => {
          extractButton.dataset.running = 'false';
          extractButton.removeAttribute('disabled');
          extractButton.textContent = defaultLabel;
        });
      return;
    }

    const span = target.closest('[data-doc-id]');
    const docId = (span as HTMLElement | null)?.dataset?.docId;
    if (docId) setActiveDocument(docId);
  }

  return (
    <DashboardPanel label="Active DOCS" variant="bare">
      <div onClick={handleClick}>
        <RemoteSlot
          endpoint={`/workspace.rsc?view=viewer&teamId=${encodeURIComponent(teamId)}${docParam}`}
        />
      </div>
    </DashboardPanel>
  );
}

export const DocumentBoardSlot = withSlotBoundary({
  slotId: 'docs-board',
  loadingLabel: '문서 대시보드를 불러오는 중입니다',
  errorTitle: '문서 대시보드를 불러오지 못했습니다',
  errorDetail: 'Workspace 서비스 상태를 확인해 주세요.',
})(DocumentBoardRscInner);

export const DocumentViewerSlot = withSlotBoundary({
  slotId: 'doc-viewer',
  loadingLabel: '활성 문서를 불러오는 중입니다',
  errorTitle: '활성 문서를 불러오지 못했습니다',
  errorDetail: '다른 패널은 계속 사용할 수 있습니다.',
})(DocumentViewerRscInner);
