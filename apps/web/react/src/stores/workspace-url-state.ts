const TEAM_ID_PARAM = 'teamId';

export function syncTeamIdToUrl(teamId: string): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.set(TEAM_ID_PARAM, teamId);
  window.history.replaceState(window.history.state, '', url);
}
