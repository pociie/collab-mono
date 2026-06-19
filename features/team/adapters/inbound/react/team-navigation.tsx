import type { CSSProperties } from 'react';
import type {
  TeamNavigationMemberView,
  TeamNavigationView,
} from '../../../application/ports/outbound/team-navigation-reader.js';

export function TeamNavigation({ navigation }: { navigation: TeamNavigationView }) {
  const activeTeam =
    navigation.teams.find(team => team.id === navigation.activeTeamId) ??
    navigation.teams[0];

  if (!activeTeam) return null;

  return (
    <>
      <div className="rsc-team-navigation">
        <div className="section-title rsc-team-navigation__label">Current team</div>
        <div className="rsc-team-navigation__switcher">
          <div className="rsc-team-navigation__current">
            <span
              className="rsc-team-navigation__badge"
              style={{ '--team-accent': activeTeam.accent } as CSSProperties}
            >
              {activeTeam.short}
            </span>
            <span className="rsc-team-navigation__meta">
              <strong>{activeTeam.name}</strong>
              <small>{activeTeam.language} · {activeTeam.role}</small>
            </span>
          </div>

          <div className="rsc-team-navigation__list">
            {navigation.teams.map(team => {
              const active = team.id === activeTeam.id;
              return (
                <button
                  key={team.id}
                  type="button"
                  className="rsc-team-navigation__team"
                  data-team-id={team.id}
                  data-active={active ? 'true' : 'false'}
                  aria-pressed={active}
                >
                  <span
                    className="rsc-team-navigation__dot"
                    style={{ '--team-accent': team.accent } as CSSProperties}
                  />
                  <span>{team.name}</span>
                  <small>{team.language}</small>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rsc-team-members">
        <div className="sidebar-section">현재 팀 멤버</div>
        {navigation.members.map(member => (
          <div key={member.userId} className="rsc-team-members__member">
            <span
              className="rsc-team-members__avatar"
              style={{ '--member-color': member.color } as CSSProperties}
              data-presence={member.presence}
            >
              {member.initials}
            </span>
            <span>{member.displayName}</span>
          </div>
        ))}
      </div>
    </>
  );
}

export function SidebarCurrentUser({ member }: { member: TeamNavigationMemberView }) {
  return (
    <div className="rsc-sidebar-user">
      <div
        className="rsc-sidebar-user__avatar"
        style={{ '--member-color': member.color } as CSSProperties}
      >
        {member.initials}
      </div>
      <div className="rsc-sidebar-user__info">
        <div className="rsc-sidebar-user__name">{member.displayName}</div>
        <div className="rsc-sidebar-user__team">현재 팀</div>
      </div>
    </div>
  );
}
