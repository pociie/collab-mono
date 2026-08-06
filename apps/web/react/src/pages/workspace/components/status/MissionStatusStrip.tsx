import { LayoutAction } from '@/features/display/ui';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useWorkspaceMissionUiStore } from '@/stores/workspace-mission-ui-store';
import { useWorkspaceSessionStore } from '@/pages/workspace/workspace-session';
import type { WorkspaceGoalSnapshotDto } from '@collab/app-board';
import styles from '@/pages/workspace/workspace.module.css';

const GOAL_STATUS_LABEL: Record<string, string> = {
  planned: '대기',
  executing: '진행',
  decision_pending: '조정',
  fulfilled: '완료',
  rejected: '반려',
};

// Map goal order → agent color/icon (matches prototype WORKFLOW_AGENT_META)
const AGENT_ORDER_META = [
  { color: '#6366f1', icon: '📄' }, // spec
  { color: '#B5489E', icon: '🎨' }, // design
  { color: '#10b981', icon: '💻' }, // code
  { color: '#f59e0b', icon: '✓' }, // review
  { color: '#3BB371', icon: '⚡' }, // qa
] as const;

const MISSION_STATUS_COLOR: Record<string, string> = {
  deployed: 'var(--success)',
  active: 'var(--info)',
  pending: 'var(--fg-subtle)',
};

const MISSION_STATUS_LABEL: Record<string, string> = {
  deployed: '배포됨',
  active: '진행 중',
  pending: '대기',
};

function getModeLabel(index: number, total: number): string {
  if (total <= 1) return '단일';
  if (index === 0) return '선행';
  if (index === total - 1) return '검증';
  return '병렬';
}

function getModeColor(mode: string, status: string): string {
  if (status === 'fulfilled') return 'var(--success)';
  if (mode === '병렬') return 'var(--primary-soft-fg)';
  return 'var(--fg-subtle)';
}

function getProgressBarColor(status: string): string {
  switch (status) {
    case 'executing':
      return 'var(--primary)';
    case 'fulfilled':
      return 'var(--success)';
    case 'decision_pending':
      return 'var(--warn)';
    default:
      return 'var(--fg-subtle)';
  }
}

interface StepCardProps {
  goal: WorkspaceGoalSnapshotDto;
  index: number;
  total: number;
}

function StepCard({ goal, index, total }: StepCardProps) {
  const active = goal.status === 'executing';
  const done = goal.status === 'fulfilled';
  const warn = goal.status === 'decision_pending';
  const mode = getModeLabel(index, total);
  const agentMeta = AGENT_ORDER_META[Math.min(index, AGENT_ORDER_META.length - 1)];

  const cardClass = [
    styles.stepCard,
    active ? styles.stepCardActive : '',
    done ? styles.stepCardDone : '',
    warn ? styles.stepCardWarn : '',
  ]
    .filter(Boolean)
    .join(' ');

  const stateClass = [styles.stepCardState, active ? styles.stepCardStateActive : '']
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={cardClass}
      title={`${goal.title} — ${GOAL_STATUS_LABEL[goal.status] ?? goal.status}`}
    >
      <div className={styles.stepCardTop}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0, flex: 1 }}>
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: 6,
              flexShrink: 0,
              background: agentMeta.color + '22',
              color: agentMeta.color,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 10,
            }}
          >
            {agentMeta.icon}
          </span>
          <span
            className={styles.stepCardLabel}
            style={{ color: active ? 'var(--primary-soft-fg)' : 'var(--fg)' }}
          >
            {goal.title}
          </span>
        </div>
        <span className={styles.stepCardMode} style={{ color: getModeColor(mode, goal.status) }}>
          {mode}
        </span>
      </div>

      <div className={styles.stepCardProgressWrap}>
        <div
          className={styles.stepCardProgressBar}
          style={{
            width: `${goal.progress}%`,
            background: getProgressBarColor(goal.status),
          }}
        />
      </div>

      <div className={stateClass}>
        {GOAL_STATUS_LABEL[goal.status] ?? goal.status} · {goal.progress}%
      </div>
    </button>
  );
}

function EmptyMissionState() {
  return (
    <div className={styles.statusStrip}>
      <div className={styles.statusItems}>
        <div className={styles.statusItem}>
          <strong>—</strong>
          <span>Mission을 선택해 주세요</span>
        </div>
      </div>
    </div>
  );
}

export function MissionStatusStrip() {
  const selectedMissionId = useWorkspaceMissionUiStore(s => s.selectedMissionId);
  const missionsById = useProjectWorkspaceStore(s => s.missionsById);
  const openDocDrawer = useWorkspaceSessionStore(s => s.openDocDrawer);
  const openSubmitModal = useWorkspaceSessionStore(s => s.openSubmitModal);

  const mission = selectedMissionId ? missionsById[selectedMissionId] : undefined;

  if (!mission) return <EmptyMissionState />;

  const goals = [...mission.goals].sort((a, b) => a.order - b.order);
  const statusColor = MISSION_STATUS_COLOR[mission.status] ?? 'var(--fg-subtle)';
  const cols = Math.min(Math.max(goals.length, 1), 6);

  return (
    <div className={styles.statusStrip} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
      {/* Header row */}
      <div className={styles.stepHeader}>
        <div className={styles.stepHeaderLeft}>
          <span className={styles.missionId}>{mission.id.slice(0, 8)}</span>
          <span className={styles.missionTitleText}>{mission.title}</span>
          <span className={styles.missionStatusDot} style={{ color: statusColor }}>
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: statusColor,
                flexShrink: 0,
                display: 'inline-block',
              }}
            />
            {MISSION_STATUS_LABEL[mission.status] ?? mission.status}
          </span>
        </div>
        <div className={styles.statusItems}>
          <LayoutAction onClick={openDocDrawer}>미션 문서</LayoutAction>
          <LayoutAction primary onClick={openSubmitModal}>
            작업 제출
          </LayoutAction>
        </div>
      </div>

      {/* Step cards grid */}
      {goals.length > 0 && (
        <div
          className={styles.stepGrid}
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {goals.map((goal, i) => (
            <StepCard key={goal.id} goal={goal} index={i} total={goals.length} />
          ))}
        </div>
      )}
    </div>
  );
}
