export type TeamPresenceView = 'online' | 'away' | 'offline';

export interface TeamNavigationItemView {
  id: string;
  name: string;
  short: string;
  accent: string;
  language: string;
  role: string;
}

export interface TeamNavigationMemberView {
  userId: string;
  displayName: string;
  initials: string;
  color: string;
  presence: TeamPresenceView;
}

export interface TeamNavigationView {
  activeTeamId: string;
  teams: TeamNavigationItemView[];
  members: TeamNavigationMemberView[];
}

export interface TeamNavigationReader {
  read(activeTeamId?: string): Promise<TeamNavigationView>;
}
