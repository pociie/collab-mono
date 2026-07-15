import { useState } from 'react';
import type { PageProps } from '@/pages/types';
import { PageHeader } from '@/features/display/ui/index';
import { HistoryTraceExplorerSection } from '@/pages/history/sections';
import { useHistoryTraceViewModel } from '@/pages/history/history-trace-view-model';
import {
  HistoryDocumentReaderPanel,
  HistoryHierarchyPanel,
  HistorySearchResultsPanel,
} from '@/pages/history/components/history-trace-panels';
import pageStyles from '@/pages/page-layout.module.css';

export default function HistoryPage(_: PageProps) {
  const [query, setQuery] = useState('');
  const [selectedTraceId, setSelectedTraceId] = useState<string | undefined>(undefined);
  const history = useHistoryTraceViewModel(query, selectedTraceId);

  return (
    <div className={pageStyles.page}>
      <PageHeader
        eyebrow="Tracker Read Model"
        title="작업 이력"
        description="DOCS에서 Mission, Goal, Workflow, 산출물까지 이어지는 추적 레이아웃입니다."
      />

      <div className={pageStyles.toolbar}>
        <div className={pageStyles.statusItems}>
          <input
            className="input"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="DOCS / Mission / Workflow 검색"
            aria-label="작업 이력 검색"
          />
          <span className={pageStyles.toolbarMeta}>
            docs {history.totalDocuments}개 · mission {history.totalMissions}개 · goal{' '}
            {history.totalGoals}개 · output {history.totalOutputs}개
          </span>
        </div>
      </div>

      <div className={pageStyles.content}>
        <HistoryTraceExplorerSection
          slots={{
            'history-search': (
              <HistorySearchResultsPanel
                results={history.searchResults}
                selectedTraceId={history.selectedTraceId}
                unloaded={history.unloaded}
                query={query}
                onSelectTrace={setSelectedTraceId}
              />
            ),
            'history-hierarchy': (
              <HistoryHierarchyPanel
                documents={history.documents}
                manualMissions={history.manualMissions}
                selectedTraceId={history.selectedTraceId}
                onSelectTrace={setSelectedTraceId}
              />
            ),
            'history-document': <HistoryDocumentReaderPanel reader={history.reader} />,
          }}
        />
      </div>
    </div>
  );
}
