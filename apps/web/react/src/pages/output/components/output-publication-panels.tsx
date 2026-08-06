import type { ReactNode } from 'react';
import { Icon } from '@/features/display/ui';
import type {
  OutputGoalView,
  OutputPublicationStatusView,
  OutputReportView,
} from '@/pages/output/output-publication-view-model';
import styles from './output-publication-panels.module.css';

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

function statusLabel(status: OutputGoalView['status']): string {
  if (status === 'decision_pending') return 'decision';
  if (status === 'fulfilled') return 'fulfilled';
  if (status === 'executing') return 'executing';
  if (status === 'rejected') return 'rejected';
  return 'planned';
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={styles.metric}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function GoalEvidence({ goal }: { goal: OutputGoalView }) {
  return (
    <article className={styles.goalEvidence}>
      <div className={styles.between}>
        <strong>{goal.title}</strong>
        <span className={styles.statusPill} data-status={goal.status}>
          {statusLabel(goal.status)}
        </span>
      </div>
      <p>
        {goal.category} · {goal.assigneeName ?? 'unassigned'} · progress {goal.progress}%
        {goal.due ? ` · due ${goal.due}` : ''}
      </p>
    </article>
  );
}

export function OutputReportCanvasPanel({
  reports,
  selectedReport,
  unloaded,
  onSelectReport,
}: {
  reports: OutputReportView[];
  selectedReport?: OutputReportView;
  unloaded: boolean;
  onSelectReport: (reportId: string) => void;
}) {
  return (
    <PanelShell
      eyebrow="Final Report Canvas"
      title="최종 산출물 검토"
      description="workspace mission과 goal evidence에서 파생한 output review입니다."
    >
      {reports.length === 0 ? (
        <EmptyState
          title={unloaded ? '워크스페이스 로딩 중' : '산출물 후보 없음'}
          description={
            unloaded
              ? 'project workspace snapshot이 hydrate되면 output 후보가 표시됩니다.'
              : '활성 프로젝트에 mission이 필요합니다.'
          }
        />
      ) : (
        <div className={styles.canvasGrid}>
          <aside className={styles.reportRail}>
            {reports.map(report => (
              <button
                className={`${styles.reportOption} ${
                  selectedReport?.id === report.id ? styles.selected : ''
                }`}
                key={report.id}
                type="button"
                onClick={() => onSelectReport(report.id)}
                aria-pressed={selectedReport?.id === report.id}
              >
                <span>{report.title}</span>
                <small>
                  {report.reportId ? `report ${report.reportId}` : 'report draft 필요'} ·{' '}
                  {report.progress}%
                </small>
              </button>
            ))}
          </aside>

          {!selectedReport ? (
            <EmptyState
              title="선택된 output 없음"
              description="왼쪽 후보에서 mission을 선택하세요."
            />
          ) : (
            <article className={styles.reportPaper}>
              <div className={styles.paperHeader}>
                <span className={styles.eyebrow}>{selectedReport.workAreaLabel}</span>
                <h2>{selectedReport.title}</h2>
                <p>
                  이 문서는 실제 report body DTO가 아닌 workspace snapshot에서 구성한 review
                  surface입니다. report section 저장 계약이 추가되면 본문 편집을 활성화합니다.
                </p>
              </div>

              <div className={styles.metricGrid}>
                <Metric label="progress" value={`${selectedReport.progress}%`} />
                <Metric label="goals" value={selectedReport.goals.length} />
                <Metric label="completed" value={selectedReport.completedGoalCount} />
                <Metric label="decisions" value={selectedReport.pendingDecisionCount} />
              </div>

              <section className={styles.reportSection}>
                <h4>Source Evidence</h4>
                <p>
                  {selectedReport.sourceDocumentTitle
                    ? `${selectedReport.sourceDocumentTitle} · candidates ${selectedReport.sourceDocumentCandidateCount}`
                    : '연결된 source document가 없는 manual mission입니다.'}
                </p>
              </section>

              <section className={styles.reportSection}>
                <h4>Goal Outcomes</h4>
                <div className={styles.stack}>
                  {selectedReport.goals.map(goal => (
                    <GoalEvidence goal={goal} key={goal.id} />
                  ))}
                </div>
              </section>

              <section className={styles.reportSection}>
                <h4>AI Final Review</h4>
                <p>
                  최종 AI 견해는 report draft/read-model 계약이 추가된 뒤 저장된 report section에서
                  읽어옵니다. 현재 화면은 mission 결과와 evidence completeness를 승인 전에 검토하기
                  위한 운영 view입니다.
                </p>
              </section>
            </article>
          )}
        </div>
      )}
    </PanelShell>
  );
}

export function PublicationSettingsPanel({
  publication,
  selectedReport,
  confirming,
  confirmError,
  confirmSuccess,
  canConfirm,
  onConfirm,
}: {
  publication: OutputPublicationStatusView;
  selectedReport?: OutputReportView;
  confirming: boolean;
  confirmError?: string;
  confirmSuccess?: string;
  canConfirm: boolean;
  onConfirm: () => void;
}) {
  const confirmDisabled =
    !canConfirm || confirming || !publication.ready || !selectedReport?.reportId;

  return (
    <PanelShell
      eyebrow="Publication Settings"
      title="배포 설정"
      description="저장소 readiness와 실제 confirm-deploy command 조건을 확인합니다."
    >
      <div className={styles.stack}>
        <section className={styles.settingsCard}>
          <div className={styles.between}>
            <strong>Storage adapter</strong>
            <span
              className={styles.statusPill}
              data-status={publication.ready ? 'fulfilled' : 'planned'}
            >
              {publication.ready ? 'ready' : 'blocked'}
            </span>
          </div>
          <p>
            {publication.adapterLabel} · team items {publication.teamItemCount} · workspace docs{' '}
            {publication.documentItemCount}
          </p>
          {publication.loading ? <p>저장소 상태를 불러오는 중입니다.</p> : null}
        </section>

        <section className={styles.settingsCard}>
          <strong>Command readiness</strong>
          {publication.guardReasons.length === 0 ? (
            <p>선택한 report는 `/workspace-admin/mission/confirm-deploy`로 확정할 수 있습니다.</p>
          ) : (
            <ul className={styles.guardList}>
              {publication.guardReasons.map(reason => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          )}
          {publication.errors.length > 0 ? (
            <ul className={styles.guardList}>
              {publication.errors.map(error => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          ) : null}
        </section>

        <section className={styles.settingsCard}>
          <strong>Publish actions</strong>
          <div className={styles.actionGrid}>
            <button className={styles.disabledButton} type="button" disabled>
              PDF export 계약 필요
            </button>
            <button className={styles.disabledButton} type="button" disabled>
              Preview renderer 계약 필요
            </button>
            <button
              className={styles.primaryButton}
              type="button"
              disabled={confirmDisabled}
              onClick={onConfirm}
            >
              {confirming ? '저장 중...' : '저장 실행'}
            </button>
          </div>
          {confirmError ? <p className={styles.errorText}>{confirmError}</p> : null}
          {confirmSuccess ? <p className={styles.successText}>{confirmSuccess}</p> : null}
        </section>
      </div>
    </PanelShell>
  );
}
