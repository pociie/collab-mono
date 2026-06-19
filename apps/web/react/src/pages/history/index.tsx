import { useState } from 'react';
import type { PageProps } from '@/pages/types';
import { LayoutPlaceholder, PageHeader } from '@/features/display/ui/index';
import { HistoryTraceExplorerSection } from '@/pages/history/sections';
import pageStyles from '@/pages/page-layout.module.css';

export default function HistoryPage(_: PageProps) {
  const [query, setQuery] = useState('');

  return (
    <div className={pageStyles.page}>
      <PageHeader
        eyebrow="Tracker Read Model"
        title="작업 이력"
        description="DOCS에서 Mission, Goal, Workflow, 산출물까지 이어지는 추적 레이아웃입니다."
      />

      <div className={pageStyles.toolbar}>
        <input
          className="input"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="DOCS / Mission / Workflow 검색"
          aria-label="작업 이력 검색"
        />
      </div>

      <div className={pageStyles.content}>
        <HistoryTraceExplorerSection
          slots={{
            'history-search': (
                <LayoutPlaceholder
                  slotId="history-search"
                  title="Search Results"
                  description={query ? `"${query}" 검색 결과` : '문서와 미션 탐색 목록'}
                  variant="list"
                  rows={8}
                  icon="search"
                />
            ),
            'history-hierarchy': (
                <LayoutPlaceholder
                  slotId="history-hierarchy"
                  title="Trace Hierarchy"
                  description="DOCS → Mission → Goal → Workflow"
                  variant="timeline"
                  rows={8}
                  icon="branch"
                />
            ),
            'history-document': (
                <LayoutPlaceholder
                  slotId="history-document"
                  title="Document Reader"
                  description="선택한 문서와 인라인 Trace Evidence"
                  variant="document"
                  rows={12}
                  icon="file"
                />
            ),
          }}
        />
      </div>
    </div>
  );
}
