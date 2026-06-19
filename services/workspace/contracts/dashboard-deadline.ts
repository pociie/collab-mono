export interface DashboardDeadlineMissionDto {
  id: string;
  title: string;
  due: string;
  suggestedAgentKinds: string[];
  assigneeInitials?: string;
  assigneeColor?: string;
  fromDoc?: string;
}

export interface WorkspaceDashboardDeadlinesDto {
  teamId: string;
  missions: DashboardDeadlineMissionDto[];
}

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

function optionalString(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = record[key];
  return typeof value === 'string' ? value : undefined;
}

function parseMission(
  value: unknown,
  index: number,
): DashboardDeadlineMissionDto {
  const context = `WorkspaceDashboardDeadlinesDto.missions[${index}]`;
  if (!isRecord(value)) throw new TypeError(`${context} must be an object.`);
  if (
    !Array.isArray(value.suggestedAgentKinds) ||
    !value.suggestedAgentKinds.every(k => typeof k === 'string')
  ) {
    throw new TypeError(`${context}.suggestedAgentKinds must be a string array.`);
  }
  return {
    id: requireString(value, 'id', context),
    title: requireString(value, 'title', context),
    due: requireString(value, 'due', context),
    suggestedAgentKinds: value.suggestedAgentKinds,
    assigneeInitials: optionalString(value, 'assigneeInitials'),
    assigneeColor: optionalString(value, 'assigneeColor'),
    fromDoc: optionalString(value, 'fromDoc'),
  };
}

export function parseWorkspaceDashboardDeadlines(
  value: unknown,
): WorkspaceDashboardDeadlinesDto {
  const context = 'WorkspaceDashboardDeadlinesDto';
  if (!isRecord(value)) throw new TypeError(`${context} must be an object.`);
  if (!Array.isArray(value.missions)) {
    throw new TypeError(`${context}.missions must be an array.`);
  }
  return {
    teamId: requireString(value, 'teamId', context),
    missions: value.missions.map(parseMission),
  };
}
