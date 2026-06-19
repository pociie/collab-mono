import { TeamMemberCard } from './team-member-card.js';
import type {
  TeamMemberView,
  TeamMemberCardClassNames,
} from './team-member-card.js';

export type TeamMemberListClassNames = TeamMemberCardClassNames & {
  list?: string;
  empty?: string;
};

export function TeamMemberList({
  members,
  classNames = {},
}: {
  members: TeamMemberView[];
  classNames?: TeamMemberListClassNames;
}) {
  if (members.length === 0) {
    return <div className={classNames.empty}>팀원 없음</div>;
  }

  return (
    <div className={classNames.list}>
      {members.map(member => (
        <TeamMemberCard key={member.userId} member={member} classNames={classNames} />
      ))}
    </div>
  );
}
