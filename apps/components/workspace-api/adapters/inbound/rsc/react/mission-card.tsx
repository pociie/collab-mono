import type { CSSProperties } from 'react';
import type { GoalStatus } from './goal-workspace-list.js';

export type MissionCardView = {
  id: string;
  title: string;
  status: GoalStatus;
  owner?: string;
  /** ISO date string, e.g. "2026-06-28" */
  dueDate?: string;
  pendingAdjustmentCount: number;
  outputCount: number;
  progress: number;
};

export type MissionCardClassNames = {
  root?: string;
  statusDot?: string;
  body?: string;
  title?: string;
  meta?: string;
  metaBadge?: string;
  statusBadge?: string;
  statusBadgeDot?: string;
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
  executing:        'var(--info)',
  decision_pending: 'var(--warn)',
  fulfilled:        'var(--success)',
  rejected:         'var(--danger)',
};

export function MissionCard({
  mission,
  classNames = {},
}: {
  mission: MissionCardView;
  classNames?: MissionCardClassNames;
}) {
  const tone = STATUS_COLOR[mission.status];
  const rootStyle = {
    '--mission-tone': tone,
    '--urgent-shadow': mission.status === 'decision_pending'
      ? 'inset 3px 0 0 var(--warn)'
      : 'inset 3px 0 0 transparent',
  } as CSSProperties;

  return (
    <div
      className={classNames.root}
      style={rootStyle}
      data-status={mission.status}
    >
      <span className={classNames.statusDot} />

      <div className={classNames.body}>
        <div className={classNames.title}>{mission.title}</div>
        <div className={classNames.meta}>
          {mission.pendingAdjustmentCount > 0 && (
            <span className={classNames.metaBadge} data-variant="warn">
              조정 {mission.pendingAdjustmentCount}
            </span>
          )}
          {mission.outputCount > 0 && (
            <span className={classNames.metaBadge} data-variant="muted">
              산출물 {mission.outputCount}
            </span>
          )}
          {mission.dueDate && (
            <span className={classNames.metaBadge} data-variant="subtle">
              {mission.dueDate}
            </span>
          )}
        </div>
      </div>

      <span className={classNames.statusBadge}>
        <span className={classNames.statusBadgeDot} />
        {STATUS_LABEL[mission.status]}
      </span>
    </div>
  );
}
