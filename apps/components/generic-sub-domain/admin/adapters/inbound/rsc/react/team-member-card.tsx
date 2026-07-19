import type { CSSProperties } from 'react';

export type MemberRoleView = 'owner' | 'member' | 'observer';

export type TeamMemberView = {
  userId: string;
  displayName: string;
  title?: string;
  role: MemberRoleView;
  /** 진행 중인 미션 수 */
  activeMissionCount: number;
  /** 완료된 미션 수 */
  completedMissionCount: number;
  initials?: string;
  color?: string;
  assignedDays?: number;
  capacityDays?: number;
};

export type TeamMemberCardClassNames = {
  root?: string;
  avatar?: string;
  body?: string;
  name?: string;
  title?: string;
  meta?: string;
  roleBadge?: string;
  statList?: string;
  statItem?: string;
  statValue?: string;
  statLabel?: string;
};

const ROLE_LABEL: Record<MemberRoleView, string> = {
  owner: '오너',
  member: '멤버',
  observer: '옵저버',
};

export function TeamMemberCard({
  member,
  classNames = {},
}: {
  member: TeamMemberView;
  classNames?: TeamMemberCardClassNames;
}) {
  const initials =
    member.initials ??
    member.displayName
      .split(' ')
      .map(w => w[0] ?? '')
      .join('')
      .slice(0, 2)
      .toUpperCase();

  const capacity = member.capacityDays ?? 5;
  const assigned = member.assignedDays ?? member.activeMissionCount * 1.25;
  const ratio = capacity > 0 ? assigned / capacity : 0;
  const tone =
    ratio >= 0.95
      ? 'var(--danger)'
      : ratio >= 0.7
        ? 'var(--warn)'
        : ratio >= 0.3
          ? 'var(--success)'
          : 'var(--fg-subtle)';
  const rootStyle = {
    '--member-role-color':
      member.role === 'owner'
        ? 'var(--primary)'
        : member.role === 'member'
          ? 'var(--fg-muted)'
          : 'var(--fg-subtle)',
    '--member-color': member.color ?? 'var(--primary)',
    '--member-load-tone': tone,
    '--member-load': `${Math.min(100, ratio * 100)}%`,
  } as CSSProperties;

  return (
    <div className={classNames.root} style={rootStyle} data-role={member.role}>
      <div className={classNames.avatar}>{initials}</div>

      <div className={classNames.body}>
        <div className={classNames.meta}>
          <span className={classNames.name}>{member.displayName}</span>
          {member.title && <span className={classNames.title}>{member.title}</span>}
          <span className={classNames.roleBadge}>{ROLE_LABEL[member.role]}</span>
          <span className={classNames.statLabel}>
            <strong>{assigned.toFixed(1)}d</strong> / {capacity}d
          </span>
        </div>
        <div className={classNames.statList}>
          <span className={classNames.statItem} />
          {ratio > 1 && <span className={classNames.statValue} />}
        </div>
      </div>
      <span className={classNames.statLabel}>{member.activeMissionCount}건</span>
    </div>
  );
}
