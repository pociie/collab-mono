export type TeamPresenceDto = 'online' | 'away' | 'offline';

export interface TeamNavigationItemDto {
  id: string;
  name: string;
  short: string;
  accent: string;
  language: string;
  role: string;
}

export interface TeamNavigationMemberDto {
  userId: string;
  displayName: string;
  initials: string;
  color: string;
  presence: TeamPresenceDto;
}

export interface TeamNavigationDto {
  activeTeamId: string;
  teams: TeamNavigationItemDto[];
  members: TeamNavigationMemberDto[];
}

const PRESENCES = new Set<TeamPresenceDto>(['online', 'away', 'offline']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireString(
  record: Record<string, unknown>,
  key: string,
  context: string,
): string {
  const value = record[key];
  if (typeof value !== 'string') {
    throw new TypeError(`${context}.${key} must be a string.`);
  }
  return value;
}

function parseTeam(value: unknown, index: number): TeamNavigationItemDto {
  const context = `TeamNavigationDto.teams[${index}]`;
  if (!isRecord(value)) throw new TypeError(`${context} must be an object.`);
  return {
    id: requireString(value, 'id', context),
    name: requireString(value, 'name', context),
    short: requireString(value, 'short', context),
    accent: requireString(value, 'accent', context),
    language: requireString(value, 'language', context),
    role: requireString(value, 'role', context),
  };
}

function parseMember(value: unknown, index: number): TeamNavigationMemberDto {
  const context = `TeamNavigationDto.members[${index}]`;
  if (!isRecord(value)) throw new TypeError(`${context} must be an object.`);
  const presence = requireString(value, 'presence', context);
  if (!PRESENCES.has(presence as TeamPresenceDto)) {
    throw new TypeError(`${context}.presence is not supported.`);
  }
  return {
    userId: requireString(value, 'userId', context),
    displayName: requireString(value, 'displayName', context),
    initials: requireString(value, 'initials', context),
    color: requireString(value, 'color', context),
    presence: presence as TeamPresenceDto,
  };
}

export function parseTeamNavigation(value: unknown): TeamNavigationDto {
  const context = 'TeamNavigationDto';
  if (!isRecord(value)) throw new TypeError(`${context} must be an object.`);
  if (!Array.isArray(value.teams)) throw new TypeError(`${context}.teams must be an array.`);
  if (!Array.isArray(value.members)) throw new TypeError(`${context}.members must be an array.`);
  return {
    activeTeamId: requireString(value, 'activeTeamId', context),
    teams: value.teams.map(parseTeam),
    members: value.members.map(parseMember),
  };
}
