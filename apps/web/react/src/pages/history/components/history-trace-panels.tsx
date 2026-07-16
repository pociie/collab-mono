import type { ReactNode } from 'react';
import { Icon } from '@/features/display/ui';
import type {
  HistoryDocumentTraceView,
  HistoryGoalTraceView,
  HistoryMissionTraceView,
  HistoryReaderView,
  HistorySearchResultView,
} from '@/pages/history/history-trace-view-model';
import styles from './history-trace-panels.module.css';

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
      <Icon name="search" size={22} />
      <strong>{title}</strong>
      <span>{description}</span>
    </div>
  );
}

function kindLabel(kind: HistorySearchResultView['kind']): string {
  if (kind === 'document') return 'DOCS';
  if (kind === 'mission') return 'Mission';
  if (kind === 'goal') return 'Goal';
  return 'Output';
}

function statusLabel(status: string | undefined): string {
  return status ? status.replace(/_/g, ' ') : 'linked';
}

function GoalRow({
  goal,
  selectedTraceId,
  onSelectTrace,
}: {
  goal: HistoryGoalTraceView;
  selectedTraceId?: string;
  onSelectTrace: (traceId: string) => void;
}) {
  return (
    <button
      className={`${styles.treeLeaf} ${selectedTraceId === goal.traceId ? styles.selected : ''}`}
      type="button"
      onClick={() => onSelectTrace(goal.traceId)}
      aria-pressed={selectedTraceId === goal.traceId}
    >
      <Icon name="check" size={14} />
      <span>{goal.title}</span>
      <small>{goal.progress}%</small>
    </button>
  );
}

function MissionTree({
  mission,
  selectedTraceId,
  onSelectTrace,
}: {
  mission: HistoryMissionTraceView;
  selectedTraceId?: string;
  onSelectTrace: (traceId: string) => void;
}) {
  return (
    <div className={styles.treeGroup}>
      <button
        className={`${styles.treeNode} ${
          selectedTraceId === mission.traceId ? styles.selected : ''
        }`}
        type="button"
        onClick={() => onSelectTrace(mission.traceId)}
        aria-pressed={selectedTraceId === mission.traceId}
      >
        <Icon name="sparkles" size={14} />
        <span>{mission.title}</span>
        <small>{mission.status}</small>
      </button>
      <div className={styles.treeChildren}>
        {mission.goals.map(goal => (
          <GoalRow
            key={goal.id}
            goal={goal}
            selectedTraceId={selectedTraceId}
            onSelectTrace={onSelectTrace}
          />
        ))}
        {mission.reportId ? (
          <button
            className={`${styles.treeLeaf} ${
              selectedTraceId === `output:${mission.reportId}` ? styles.selected : ''
            }`}
            type="button"
            onClick={() => onSelectTrace(`output:${mission.reportId}`)}
            aria-pressed={selectedTraceId === `output:${mission.reportId}`}
          >
            <Icon name="folder" size={14} />
            <span>Report {mission.reportId}</span>
            <small>output</small>
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function HistorySearchResultsPanel({
  results,
  selectedTraceId,
  unloaded,
  query,
  onSelectTrace,
}: {
  results: HistorySearchResultView[];
  selectedTraceId?: string;
  unloaded: boolean;
  query: string;
  onSelectTrace: (traceId: string) => void;
}) {
  return (
    <PanelShell
      eyebrow="Search Results"
      title="추적 검색"
      description="문서, mission, goal, output reference를 workspace snapshot에서 검색합니다."
    >
      {results.length === 0 ? (
        <EmptyState
          title={unloaded ? '워크스페이스 로딩 중' : '검색 결과 없음'}
          description={
            unloaded
              ? 'project workspace snapshot이 hydrate되면 trace 결과가 표시됩니다.'
              : query
                ? '검색어와 일치하는 문서나 미션이 없습니다.'
                : '활성 프로젝트에 문서 또는 mission이 필요합니다.'
          }
        />
      ) : (
        <div className={styles.stack}>
          {results.map(result => (
            <button
              className={`${styles.resultCard} ${
                selectedTraceId === result.traceId ? styles.selected : ''
              }`}
              key={result.id}
              type="button"
              onClick={() => onSelectTrace(result.traceId)}
              aria-pressed={selectedTraceId === result.traceId}
            >
              <div className={styles.between}>
                <span className={styles.kindPill} data-kind={result.kind}>
                  {kindLabel(result.kind)}
                </span>
                <span className={styles.statusText}>{statusLabel(result.status)}</span>
              </div>
              <strong>{result.title}</strong>
              <p>{result.description}</p>
            </button>
          ))}
        </div>
      )}
    </PanelShell>
  );
}

export function HistoryHierarchyPanel({
  documents,
  manualMissions,
  selectedTraceId,
  onSelectTrace,
}: {
  documents: HistoryDocumentTraceView[];
  manualMissions: HistoryMissionTraceView[];
  selectedTraceId?: string;
  onSelectTrace: (traceId: string) => void;
}) {
  return (
    <PanelShell
      eyebrow="Trace Hierarchy"
      title="DOCS → Mission → Goal"
      description="문서에서 파생된 mission과 output reference를 계층으로 확인합니다."
    >
      {documents.length === 0 && manualMissions.length === 0 ? (
        <EmptyState
          title="계층 없음"
          description="활성 프로젝트에 연결된 trace source가 없습니다."
        />
      ) : (
        <div className={styles.stack}>
          {documents.map(document => (
            <div className={styles.treeCard} key={document.id}>
              <button
                className={`${styles.treeNode} ${
                  selectedTraceId === document.traceId ? styles.selected : ''
                }`}
                type="button"
                onClick={() => onSelectTrace(document.traceId)}
                aria-pressed={selectedTraceId === document.traceId}
              >
                <Icon name="file" size={14} />
                <span>{document.title}</span>
                <small>{document.candidateCount} candidates</small>
              </button>
              <div className={styles.treeChildren}>
                {document.missions.length === 0 ? (
                  <span className={styles.emptyLine}>linked mission 없음</span>
                ) : (
                  document.missions.map(mission => (
                    <MissionTree
                      key={mission.id}
                      mission={mission}
                      selectedTraceId={selectedTraceId}
                      onSelectTrace={onSelectTrace}
                    />
                  ))
                )}
              </div>
            </div>
          ))}
          {manualMissions.length > 0 ? (
            <div className={styles.treeCard}>
              <div className={styles.manualHeader}>Manual mission</div>
              <div className={styles.treeChildren}>
                {manualMissions.map(mission => (
                  <MissionTree
                    key={mission.id}
                    mission={mission}
                    selectedTraceId={selectedTraceId}
                    onSelectTrace={onSelectTrace}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </PanelShell>
  );
}

function MetaCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={styles.metaCard}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

export function HistoryDocumentReaderPanel({ reader }: { reader: HistoryReaderView }) {
  const { selected, document, mission, goal, relatedMissions, relatedGoals } = reader;

  return (
    <PanelShell
      eyebrow="Document Reader"
      title="Trace Evidence"
      description="선택한 항목의 원천 문서, mission, goal, output reference를 확인합니다."
    >
      {!selected ? (
        <EmptyState
          title="선택 항목 없음"
          description="왼쪽 검색 결과나 계층에서 항목을 선택해 주세요."
        />
      ) : (
        <article className={styles.reader}>
          <div className={styles.readerHeader}>
            <span className={styles.kindPill} data-kind={selected.kind}>
              {kindLabel(selected.kind)}
            </span>
            <h2>{selected.title}</h2>
            <p>{selected.description}</p>
          </div>

          <div className={styles.metaGrid}>
            <MetaCard label="documents" value={document ? 1 : 0} />
            <MetaCard label="missions" value={relatedMissions.length} />
            <MetaCard label="goals" value={relatedGoals.length} />
            <MetaCard label="output" value={selected.reportId ? 1 : 0} />
          </div>

          {document ? (
            <section className={styles.readerSection}>
              <h4>
                {document.icon ? `${document.icon} ` : ''}
                {document.title}
              </h4>
              <p className={styles.muted}>
                {document.workAreaLabel} · {document.source} · due {document.dueDate}
              </p>
              <div className={styles.anchorGrid}>
                {document.candidateAnchorIds.length === 0 ? (
                  <span className={styles.emptyLine}>candidate anchor 없음</span>
                ) : (
                  document.candidateAnchorIds.map(anchorId => (
                    <span className={styles.anchorChip} key={anchorId}>
                      {anchorId}
                    </span>
                  ))
                )}
              </div>
            </section>
          ) : (
            <section className={styles.readerSection}>
              <h4>Document body unavailable</h4>
              <p className={styles.muted}>
                선택 항목은 아직 document source와 연결되지 않았습니다. 본문 block reader는 trace
                hierarchy DTO가 추가되면 활성화합니다.
              </p>
            </section>
          )}

          {mission ? (
            <section className={styles.readerSection}>
              <h4>Selected Mission</h4>
              <div className={styles.detailRow}>
                <span>{mission.title}</span>
                <strong>{mission.status}</strong>
              </div>
              <p className={styles.muted}>
                {mission.workAreaLabel} · {mission.source}
                {mission.reportId ? ` · report ${mission.reportId}` : ''}
              </p>
            </section>
          ) : null}

          {goal ? (
            <section className={styles.readerSection}>
              <h4>Selected Goal</h4>
              <div className={styles.detailRow}>
                <span>{goal.title}</span>
                <strong>{goal.status}</strong>
              </div>
              <p className={styles.muted}>
                {goal.assigneeName ?? 'unassigned'} · progress {goal.progress}%
                {goal.due ? ` · due ${goal.due}` : ''}
              </p>
            </section>
          ) : null}

          <section className={styles.readerSection}>
            <h4>Related Goals</h4>
            <div className={styles.stack}>
              {relatedGoals.length === 0 ? (
                <span className={styles.emptyLine}>연결된 goal 없음</span>
              ) : (
                relatedGoals.slice(0, 8).map(relatedGoal => (
                  <div className={styles.goalEvidence} key={relatedGoal.id}>
                    <span>{relatedGoal.title}</span>
                    <strong>{relatedGoal.status}</strong>
                  </div>
                ))
              )}
            </div>
          </section>
        </article>
      )}
    </PanelShell>
  );
}
