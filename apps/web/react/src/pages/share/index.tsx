import { useState } from 'react';
import type { PageProps } from '@/pages/types';
import {
  LayoutAction,
  LayoutPlaceholder,
  LayoutTabs,
  PageHeader,
} from '@/features/display/ui/index';
import { useNavigator } from '@/features/route/navigator';
import { ShareReportReviewSection } from '@/pages/share/sections';
import pageStyles from '@/pages/page-layout.module.css';

const REVIEW_MODES = [
  { id: 'comment', label: 'Comment' },
  { id: 'edit', label: 'Edit' },
] as const;
type ReviewMode = typeof REVIEW_MODES[number]['id'];

export default function SharePage(_: PageProps) {
  const { navigate } = useNavigator();
  const [mode, setMode] = useState<ReviewMode>('comment');

  return (
    <div className={pageStyles.page}>
      <PageHeader
        eyebrow="Report Review"
        title="공유 및 피드백"
        description="보고서 본문을 중심으로 목표 선택과 코멘트 스레드를 함께 검토합니다."
        actions={
          <>
            <LayoutAction>변경 이력</LayoutAction>
            <LayoutAction primary onClick={() => navigate('output')}>최종 제출</LayoutAction>
          </>
        }
      />

      <div className={pageStyles.toolbar}>
        <div className={pageStyles.statusItems}>
          <strong style={{ fontSize: 12 }}>PRD 네트워크 타입 검토 보고서</strong>
          <span style={{ color: 'var(--fg-subtle)', fontSize: 11 }}>검토자 3명 · 열린 코멘트 4개</span>
        </div>
        <div style={{ marginLeft: 'auto' }}>
          <LayoutTabs items={REVIEW_MODES} value={mode} onChange={setMode} />
        </div>
      </div>

      <div className={pageStyles.content}>
        <ShareReportReviewSection
          slots={{
            'goal-rail': (
                <LayoutPlaceholder
                  slotId="goal-rail"
                  title="Goal Rail"
                  description="Mission 목표와 검토 상태 탐색"
                  variant="timeline"
                  rows={7}
                  icon="list"
                />
            ),
            'report-canvas': (
                <LayoutPlaceholder
                  slotId="report-canvas"
                  title={`Report Canvas · ${mode}`}
                  description={mode === 'edit' ? '직접 편집 가능한 보고서 본문' : '인라인 코멘트 앵커가 표시되는 보고서 본문'}
                  variant="report"
                  rows={14}
                  icon="file"
                />
            ),
            'comment-rail': (
                <LayoutPlaceholder
                  slotId="comment-rail"
                  title="Comment Threads"
                  description="본문 앵커와 연결된 검토 대화"
                  variant="chat"
                  icon="users"
                />
            ),
          }}
        />
      </div>
    </div>
  );
}
