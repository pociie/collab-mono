'use client';
import type { CSSProperties } from 'react';
import { useDocumentGroups } from '@/application/selectors/document-selectors';
import { useEnabledWorkAreas } from '@/application/queries/use-enabled-work-areas';
import { useStorageStatusQuery } from '@/application/queries/use-storage-status-query';
import {
  useWorkspaceDocumentUiStore,
  type DocumentViewMode,
} from '@/stores/workspace-document-ui-store';

const DEFAULT_DOC_ICON = '📄';

interface DocumentBoardProps {
  teamId: string;
}

const VIEW_LABELS: Record<DocumentViewMode, string> = {
  all: '전체',
  'by-work-area': '범주별',
  'by-deadline': '마감별',
  'by-source': '출처별',
  search: '검색',
};

const VIEW_MODES: DocumentViewMode[] = ['all', 'by-work-area', 'by-deadline', 'by-source'];

function DocumentBoardInner({ teamId }: DocumentBoardProps) {
  const activeDocumentId = useWorkspaceDocumentUiStore(s => s.activeDocumentId);
  const documentViewMode = useWorkspaceDocumentUiStore(s => s.documentViewMode);
  const setDocumentViewMode = useWorkspaceDocumentUiStore(s => s.setDocumentViewMode);
  const setActiveDocument = useWorkspaceDocumentUiStore(s => s.setActiveDocument);

  const { data: storageStatus } = useStorageStatusQuery();
  const adapter = storageStatus?.current ?? 'default';
  const { enabledIds } = useEnabledWorkAreas(teamId, adapter);

  const { groups, totalCount } = useDocumentGroups(enabledIds);

  return (
    <div className="rsc-document-board">
      <header className="rsc-document-board__intro">
        <div>
          <strong>문서 대시보드</strong>
          <p>문서 카드를 클릭해 ACTIVE DOCS에서 확인하세요.</p>
        </div>
        <div className="rsc-document-board__filters">
          {VIEW_MODES.map(mode => (
            <button
              key={mode}
              type="button"
              data-active={documentViewMode === mode ? 'true' : 'false'}
              onClick={() => setDocumentViewMode(mode)}
            >
              {VIEW_LABELS[mode]}
            </button>
          ))}
        </div>
      </header>
      <div className="rsc-document-board__toolbar">
        <span>{VIEW_LABELS[documentViewMode]} · 문서 카드</span>
        <small>문서 {totalCount}건</small>
      </div>

      <div className="rsc-document-board__categories">
        {groups.map(group => (
          <section
            key={group.id}
            className="rsc-document-board__category"
            style={{ '--category-color': group.color ?? 'var(--fg-subtle)' } as CSSProperties}
          >
            <header>
              {group.label} <small>{group.documents.length}</small>
            </header>
            <div>
              {group.documents.map(document => (
                <button
                  key={document.id}
                  type="button"
                  className="rsc-document-board__doc-card"
                  data-active={(activeDocumentId ?? '') === document.id ? 'true' : 'false'}
                  onClick={() => setActiveDocument(document.id)}
                >
                  <span className="rsc-document-board__doc-icon">
                    {document.icon ?? DEFAULT_DOC_ICON}
                  </span>
                  <span className="rsc-document-board__doc-copy">
                    <span className="rsc-document-board__doc-title">{document.title}</span>
                    <span className="rsc-document-board__doc-meta">
                      <span>{document.workAreaLabel}</span>
                      <time dateTime={document.dueDate}>마감 {document.dueDate}</time>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export function DocumentBoard({ teamId }: DocumentBoardProps) {
  return <DocumentBoardInner teamId={teamId} />;
}
