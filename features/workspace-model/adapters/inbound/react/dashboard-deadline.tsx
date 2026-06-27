import type { DashboardDeadlineMissionView, WorkspaceDashboardDeadlineView } from '../../../application/ports/outbound/dashboard-deadline-reader.js';

function daysLeft(due: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((new Date(due).getTime() - today.getTime()) / 86_400_000);
}

function dueLabel(days: number): string {
  if (days < 0) return `D+${Math.abs(days)}`;
  if (days === 0) return 'D-day';
  return `D-${days}`;
}

const BUCKETS = [
  { id: 'urgent', label: '긴급 · D-1 이하', matches: (days: number) => days <= 1 },
  { id: 'week', label: '이번 주 · D-2~7', matches: (days: number) => days >= 2 && days <= 7 },
  { id: 'later', label: '여유 · D-8 이상', matches: (days: number) => days > 7 },
] as const;

function DeadlineMission({ mission }: { mission: DashboardDeadlineMissionView }) {
  const days = daysLeft(mission.due);
  return (
    <li className="rsc-deadline-item">
      <div>
        <strong>{mission.title}</strong>
        <span>
          {mission.suggestedAgentKinds.map(kind => (
            <i key={kind} data-kind={kind}>{kind.slice(0, 1).toUpperCase()}</i>
          ))}
          {mission.fromDoc && <small>{mission.fromDoc}</small>}
        </span>
      </div>
      <time>{dueLabel(days)}</time>
      {mission.assigneeInitials ? (
        <span
          className="rsc-deadline-item__assignee"
          style={{ background: mission.assigneeColor }}
        >
          {mission.assigneeInitials}
        </span>
      ) : (
        <small>미할당</small>
      )}
    </li>
  );
}

export function DashboardDeadlineList({
  deadline,
}: {
  deadline: WorkspaceDashboardDeadlineView;
}) {
  if (deadline.missions.length === 0) {
    return (
      <div className="rsc-deadline-list rsc-deadline-list--empty">
        <span>마감 임박 Mission이 없습니다</span>
      </div>
    );
  }

  return (
    <div className="rsc-deadline-list">
      {BUCKETS.map(bucket => {
        const missions = deadline.missions
          .filter(mission => bucket.matches(daysLeft(mission.due)))
          .sort((left, right) => left.due.localeCompare(right.due));
        if (missions.length === 0) return null;
        return (
          <section key={bucket.id} data-bucket={bucket.id}>
            <header>
              <span>{bucket.label}</span>
              <small>{missions.length}</small>
            </header>
            <ul>
              {missions.map(mission => (
                <DeadlineMission key={mission.id} mission={mission} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
