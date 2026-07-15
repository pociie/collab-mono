import { useState } from 'react';
import type { PageProps } from '@/pages/types';
import { LayoutAction, LayoutTabs, PageHeader } from '@/features/display/ui/index';
import { useNavigator } from '@/features/route/navigator';
import { ShareReportReviewSection } from '@/pages/share/sections';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { useShareReviewViewModel } from '@/pages/share/share-review-view-model';
import {
  CommentThreadRailPanel,
  ReportCanvasPanel,
  ReviewGoalRailPanel,
} from '@/pages/share/components/share-review-panels';
import pageStyles from '@/pages/page-layout.module.css';

const REVIEW_MODES = [
  { id: 'comment', label: 'Comment' },
  { id: 'edit', label: 'Edit' },
] as const;
type ReviewMode = (typeof REVIEW_MODES)[number]['id'];

export default function SharePage(_: PageProps) {
  const { navigate } = useNavigator();
  const [mode, setMode] = useState<ReviewMode>('comment');
  const review = useShareReviewViewModel();
  const selectMission = useWorkspaceMissionUiStore(state => state.selectMission);

  return (
    <div className={pageStyles.page}>
      <PageHeader
        eyebrow="Report Review"
        title="공유 및 피드백"
        description="보고서 본문을 중심으로 목표 선택과 코멘트 스레드를 함께 검토합니다."
        actions={
          <>
            <LayoutAction onClick={() => navigate('history')}>변경 이력</LayoutAction>
            <LayoutAction primary onClick={() => navigate('output')}>
              최종 제출
            </LayoutAction>
          </>
        }
      />

      <div className={pageStyles.toolbar}>
        <div className={pageStyles.statusItems}>
          <strong className={pageStyles.toolbarTitle}>
            {review.selectedMission?.title ?? '검토할 mission 없음'}
          </strong>
          <span className={pageStyles.toolbarMeta}>
            mission {review.missionCount}개 · goal {review.goalCount}개 · decision{' '}
            {review.openDecisionCount}개
          </span>
        </div>
        <div className={pageStyles.toolbarEnd}>
          <LayoutTabs items={REVIEW_MODES} value={mode} onChange={setMode} />
        </div>
      </div>

      <div className={pageStyles.content}>
        <ShareReportReviewSection
          slots={{
            'goal-rail': (
              <ReviewGoalRailPanel
                missions={review.missions}
                selectedMissionId={review.selectedMissionId}
                unloaded={review.unloaded}
                onSelectMission={selectMission}
              />
            ),
            'report-canvas': <ReportCanvasPanel mission={review.selectedMission} mode={mode} />,
            'comment-rail': <CommentThreadRailPanel comments={review.comments} />,
          }}
        />
      </div>
    </div>
  );
}
