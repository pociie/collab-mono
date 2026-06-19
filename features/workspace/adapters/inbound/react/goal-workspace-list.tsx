import type { CSSProperties } from 'react';

export type GoalStatus =
  | 'planned'
  | 'executing'
  | 'decision_pending'
  | 'fulfilled'
  | 'rejected';

export type GoalView = {
  id: string;
  missionId?: string;
  missionStatus?: string;
  title: string;
  category?: string;
  owner?: string;
  status: GoalStatus;
  progress: number;
  pendingAdjustmentCount: number;
  outputCount: number;
  source?: 'doc' | 'manual';
  fromDoc?: string;
  eta?: string;
  due?: string;
  suggestedAgentKinds?: string[];
  ownerInitials?: string;
  ownerColor?: string;
};

export type GoalCardClassNames = {
  root?: string;
  header?: string;
  title?: string;
  statusBadge?: string;
  statusDot?: string;
  meta?: string;
  progressWrap?: string;
  progressFill?: string;
  progressLabel?: string;
  eta?: string;
  agentList?: string;
  agentBadge?: string;
  owner?: string;
  ownerAvatar?: string;
  list?: string;
  empty?: string;
};

const STATUS_LABEL: Record<GoalStatus, string> = {
  planned:          '대기',
  executing:        '진행',
  decision_pending: '조정',
  fulfilled:        '완료',
  rejected:         '반려',
};

const STATUS_COLOR: Record<GoalStatus, string> = {
  planned:          'var(--fg-subtle)',
  executing:        'var(--primary)',
  decision_pending: 'var(--warn)',
  fulfilled:        'var(--success)',
  rejected:         'var(--danger)',
};

function GoalCard({
  goal,
  classNames = {},
}: {
  goal: GoalView;
  classNames?: GoalCardClassNames;
}) {
  const statusColor = STATUS_COLOR[goal.status];
  const isFulfilled = goal.progress === 100;
  const rootStyle = {
    '--status-color': isFulfilled ? 'var(--success)' : statusColor,
    '--progress': `${goal.progress}%`,
  } as CSSProperties;

  return (
    <div className={classNames.root} style={rootStyle} data-status={goal.status} data-mission-status={goal.missionStatus}>
      <div className={classNames.header}>
        <span className={classNames.title}>{goal.title}</span>
        {goal.eta && <span className={classNames.eta}>{goal.eta}</span>}
      </div>

      <div className={classNames.progressWrap}>
        <div className={classNames.agentList}>
          {(goal.suggestedAgentKinds ?? []).map(kind => (
            <span key={kind} className={classNames.agentBadge} data-kind={kind}>
              {kind.slice(0, 1).toUpperCase()}
            </span>
          ))}
        </div>
        {goal.owner ? (
          <span className={classNames.owner}>
            {goal.ownerInitials && (
              <span
                className={classNames.ownerAvatar}
                style={{ background: goal.ownerColor }}
              >
                {goal.ownerInitials}
              </span>
            )}
            {goal.owner}
          </span>
        ) : (
          <span className={classNames.statusBadge}>
            <span className={classNames.statusDot} />
            {STATUS_LABEL[goal.status]}
          </span>
        )}
      </div>
    </div>
  );
}

export function GoalWorkspaceList({
  goals,
  classNames,
}: {
  goals: GoalView[];
  classNames?: GoalCardClassNames;
}) {
  if (goals.length === 0) {
    return <div className={classNames?.empty}>목표 없음</div>;
  }

  return (
    <div className={classNames?.list}>
      {goals.map(goal => (
        <GoalCard key={goal.id} goal={goal} classNames={classNames} />
      ))}
    </div>
  );
}
