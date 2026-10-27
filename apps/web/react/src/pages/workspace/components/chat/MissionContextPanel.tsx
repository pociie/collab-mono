import type {
  MissionOrchestrationPlan,
  MissionOrchestrationRuntimeProjection,
} from '@/application/workflows/mission-orchestration-plan';
import type { WorkspaceMissionSnapshotDto } from '@collab/app-board';
import styles from '@/pages/workspace/workspace.module.css';

const STATUS_LABELS: Record<string, string> = {
  not_started: '실행 전',
  planned: '계획됨',
  queued: '대기',
  running: '작업 중',
  waiting_context: '컨텍스트 대기',
  waiting_approval: '승인 대기',
  completed: '완료',
  fulfilled: '완료',
  failed: '실패',
  rejected: '거절',
  cancelled: '중단',
};

const ACTIVE_STATUSES = new Set(['queued', 'running', 'waiting_context', 'waiting_approval']);

export function MissionContextLoadingPanel({
  mission,
  error,
}: {
  mission: WorkspaceMissionSnapshotDto;
  error?: string;
}) {
  const goals = [...mission.goals].sort((left, right) => left.order - right.order);
  return (
    <section className={styles.chatMissionCard} aria-label="전달된 미션 컨텍스트">
      <header>
        <div>
          <span>MISSION CONTEXT</span>
          <strong>{mission.title}</strong>
          <p>{mission.detail?.purpose ?? '등록된 미션과 Goal을 분석합니다.'}</p>
        </div>
        <em data-state={error ? 'failed' : 'running'}>
          {error ? '분석 실패' : 'AI 워크플로 분석 중'}
        </em>
      </header>

      <div className={styles.chatMissionDeliverable}>
        <span>최종 결과</span>
        <p>{mission.detail?.deliverable ?? '미션에 등록된 결과물'}</p>
      </div>

      <div className={styles.chatMissionGoals}>
        {goals.map((goal, index) => (
          <article key={goal.id} data-state={goal.status}>
            <b>{index + 1}</b>
            <div>
              <strong>{goal.title}</strong>
              <p>{goal.detail?.purpose ?? goal.detail?.deliverable ?? goal.category ?? 'Goal'}</p>
              <small>Agent·Architecture·Swarm 분석 대기</small>
            </div>
            <em>{STATUS_LABELS[goal.status] ?? goal.status}</em>
          </article>
        ))}
      </div>

      <div
        className={styles.chatMissionBlockers}
        data-state={error ? 'error' : 'loading'}
        role="status"
      >
        <span>
          •{' '}
          {error ??
            '/chat AI에 미션·Goal과 Loop Architecture 도메인·계획·다중 Agent 지침을 전달했습니다.'}
        </span>
      </div>

      <footer>
        <span>
          AI 응답이 검증되면 실제 Agent 구성과 관계가 이 카드와 워크플로우 탭에 표시됩니다.
        </span>
        <button type="button" disabled>
          <span aria-hidden="true">◌</span>
          {error ? '워크플로 확인 필요' : '워크플로 분석 중'}
        </button>
      </footer>
    </section>
  );
}

export function MissionContextPanel({
  plan,
  runtime,
  preparing = false,
  executeDisabledReason,
  onExecute,
}: {
  plan: MissionOrchestrationPlan;
  runtime: MissionOrchestrationRuntimeProjection;
  preparing?: boolean;
  executeDisabledReason?: string;
  onExecute(): void;
}) {
  const isActive = ACTIVE_STATUSES.has(runtime.status);
  const readinessBlocked = preparing || plan.readiness.status !== 'ready';
  const disabled = isActive || readinessBlocked || Boolean(executeDisabledReason);
  const buttonLabel = preparing
    ? '미션 준비 중'
    : isActive
      ? '미션 실행 중'
      : plan.readiness.status === 'settled'
        ? '모든 Goal 완료'
        : plan.readiness.status === 'blocked'
          ? '실행 준비 필요'
          : runtime.status === 'completed'
            ? '미션 다시 실행'
            : '미션 실행';

  return (
    <section className={styles.chatMissionCard} aria-label="선택된 미션">
      <header>
        <div>
          <span>MISSION</span>
          <strong>{plan.missionTitle}</strong>
          <p>{plan.domainObjective}</p>
        </div>
        <em data-state={isActive ? 'active' : runtime.status}>
          {preparing ? '작업 구성 중' : (STATUS_LABELS[runtime.status] ?? runtime.status)}
        </em>
      </header>

      <div className={styles.chatMissionDeliverable}>
        <span>최종 결과</span>
        <p>{plan.deliverable}</p>
      </div>

      <div className={styles.chatMissionGoals}>
        {plan.goals.map((goal, index) => {
          const status = runtime.goalStatuses[goal.id] ?? goal.status;
          return (
            <article key={goal.id} data-state={status}>
              <b>{index + 1}</b>
              <div>
                <strong>{goal.title}</strong>
                <p>{goal.task}</p>
                <small>
                  {goal.agent.role} · {goal.agent.id}
                </small>
              </div>
              <em>{STATUS_LABELS[status] ?? status}</em>
            </article>
          );
        })}
      </div>

      {(preparing || plan.readiness.blockers.length > 0 || executeDisabledReason) && (
        <div className={styles.chatMissionBlockers} role="status">
          {!preparing &&
            plan.readiness.blockers.map(blocker => <span key={blocker}>• {blocker}</span>)}
          {executeDisabledReason && <span>• {executeDisabledReason}</span>}
        </div>
      )}

      <footer>
        <span>Agent Architecture와 Swarm은 오른쪽 AI 미션 워크플로우 탭에서 확인합니다.</span>
        <button type="button" onClick={onExecute} disabled={disabled}>
          <span aria-hidden="true">▶</span>
          {buttonLabel}
        </button>
      </footer>
    </section>
  );
}
