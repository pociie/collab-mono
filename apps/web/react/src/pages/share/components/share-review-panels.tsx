import type { ReactNode } from 'react';
import { Icon } from '@/features/display/ui';
import type {
  ShareCommentThreadView,
  ShareGoalView,
  ShareMissionReviewView,
  ShareReviewMode,
} from '@/pages/share/share-review-view-model';
import styles from './share-review-panels.module.css';

function PanelShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.panel}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>{eyebrow}</span>
        <h3>{title}</h3>
        <p>{description}</p>
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className={styles.empty}>
      <Icon name="file" size={22} />
      <strong>{title}</strong>
      <span>{description}</span>
    </div>
  );
}

function statusLabel(status: ShareGoalView['status']): string {
  if (status === 'decision_pending') return 'Decision';
  if (status === 'fulfilled') return 'Fulfilled';
  if (status === 'executing') return 'Executing';
  if (status === 'rejected') return 'Rejected';
  return 'Planned';
}

function progressBucket(progress: number): '0' | '25' | '50' | '75' | '100' {
  if (progress <= 0) return '0';
  if (progress <= 25) return '25';
  if (progress <= 50) return '50';
  if (progress <= 75) return '75';
  return '100';
}

function GoalSummaryCard({ goal }: { goal: ShareGoalView }) {
  return (
    <article className={styles.goalCard}>
      <div className={styles.between}>
        <span className={styles.title}>{goal.title}</span>
        <span className={styles.statusPill} data-status={goal.status}>
          {statusLabel(goal.status)}
        </span>
      </div>
      <div className={styles.progressTrack} aria-label={`progress ${goal.progress}%`}>
        <div className={styles.progressBar} data-progress={progressBucket(goal.progress)} />
      </div>
      <div className={styles.between}>
        <span className={styles.subtle}>
          {goal.assigneeName ?? 'Unassigned'} · {goal.sourceLabel}
        </span>
        <span className={styles.subtle}>{goal.due ?? 'no due'}</span>
      </div>
    </article>
  );
}

export function ReviewGoalRailPanel({
  missions,
  selectedMissionId,
  unloaded,
  onSelectMission,
}: {
  missions: ShareMissionReviewView[];
  selectedMissionId?: string;
  unloaded: boolean;
  onSelectMission: (missionId: string) => void;
}) {
  return (
    <PanelShell
      eyebrow="Goal Rail"
      title="검토 목표"
      description="활성 프로젝트의 mission과 goal 상태를 탐색합니다."
    >
      {missions.length === 0 ? (
        <EmptyState
          title={unloaded ? '워크스페이스 로딩 중' : '검토 대상 없음'}
          description={
            unloaded
              ? 'workspace snapshot이 hydrate되면 mission 목표가 표시됩니다.'
              : '활성 프로젝트에 mission이 필요합니다.'
          }
        />
      ) : (
        <div className={styles.stack}>
          {missions.map(mission => (
            <button
              key={mission.id}
              type="button"
              className={`${styles.missionButton} ${
                mission.id === selectedMissionId ? styles.missionButtonActive : ''
              }`}
              onClick={() => onSelectMission(mission.id)}
              aria-pressed={mission.id === selectedMissionId}
            >
              <div className={styles.between}>
                <span className={styles.title}>{mission.title}</span>
                <span className={styles.pill}>{mission.progress}%</span>
              </div>
              <p className={styles.muted}>
                {mission.workAreaLabel} · goals {mission.goals.length} · decisions{' '}
                {mission.openDecisionCount}
              </p>
              <div className={styles.progressTrack}>
                <div
                  className={styles.progressBar}
                  data-progress={progressBucket(mission.progress)}
                />
              </div>
            </button>
          ))}
        </div>
      )}
    </PanelShell>
  );
}

function ReportMetric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={styles.metaCard}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

export function ReportCanvasPanel({
  mission,
  mode,
}: {
  mission?: ShareMissionReviewView;
  mode: ShareReviewMode;
}) {
  return (
    <PanelShell
      eyebrow="Report Canvas"
      title={mode === 'edit' ? '보고서 편집 검토' : '보고서 코멘트 검토'}
      description="선택된 mission과 goal에서 파생한 review draft입니다."
    >
      {!mission ? (
        <EmptyState title="보고서 없음" description="왼쪽 goal rail에서 mission을 선택해 주세요." />
      ) : (
        <article className={styles.reportCanvas}>
          <span className={styles.eyebrow}>{mission.workAreaLabel}</span>
          <h2 className={styles.reportTitle}>{mission.title}</h2>
          <p className={styles.reportLead}>
            이 report draft는 workspace mission snapshot에서 파생됩니다. 저장 가능한 report draft와
            inline comment는 ReportReviewDto가 추가된 뒤 활성화합니다.
          </p>

          <div className={styles.reportMetaGrid}>
            <ReportMetric label="progress" value={`${mission.progress}%`} />
            <ReportMetric label="goals" value={mission.goals.length} />
            <ReportMetric label="decisions" value={mission.openDecisionCount} />
          </div>

          <section className={styles.reportSection}>
            <h4>Source Evidence</h4>
            <p className={styles.muted}>
              {mission.sourceDocumentTitle
                ? `Source document: ${mission.sourceDocumentTitle}`
                : 'No source document is attached to this mission yet.'}
            </p>
          </section>

          <section className={styles.reportSection}>
            <h4>Goal Review</h4>
            <div className={styles.stack}>
              {mission.goals.map(goal => (
                <GoalSummaryCard key={goal.id} goal={goal} />
              ))}
            </div>
          </section>

          <button className={styles.disabledAction} type="button" disabled>
            {mode === 'edit' ? 'Report section edit command 필요' : 'Inline comment command 필요'}
          </button>
        </article>
      )}
    </PanelShell>
  );
}

export function CommentThreadRailPanel({ comments }: { comments: ShareCommentThreadView[] }) {
  return (
    <PanelShell
      eyebrow="Comment Threads"
      title="코멘트 스레드"
      description="decision_pending goal을 review comment 후보로 표시합니다."
    >
      {comments.length === 0 ? (
        <EmptyState
          title="열린 코멘트 후보 없음"
          description="decision_pending 목표가 생기면 이 영역에 검토 후보가 표시됩니다."
        />
      ) : (
        <div className={styles.stack}>
          {comments.map(comment => (
            <article className={styles.threadCard} data-status={comment.status} key={comment.id}>
              <div className={styles.between}>
                <span className={styles.title}>{comment.anchorLabel}</span>
                <span className={styles.statusPill} data-status="decision_pending">
                  Blocked
                </span>
              </div>
              <strong className={styles.muted}>{comment.title}</strong>
              <p className={styles.subtle}>{comment.description}</p>
            </article>
          ))}
          <button className={styles.disabledAction} type="button" disabled>
            ReviewCommentDto command 필요
          </button>
        </div>
      )}
    </PanelShell>
  );
}
