export type GoalWorkspaceStatusDto =
  | 'planned'
  | 'executing'
  | 'decision_pending'
  | 'fulfilled'
  | 'rejected';

export interface GoalWorkspaceSummaryDto {
  id: string;
  missionId: string;
  title: string;
  category?: string;
  owner?: string;
  order: number;
  status: GoalWorkspaceStatusDto;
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
}

export interface MissionWorkspaceSummaryDto {
  missionId: string;
  goals: GoalWorkspaceSummaryDto[];
}

const GOAL_STATUSES = new Set<GoalWorkspaceStatusDto>([
  'planned',
  'executing',
  'decision_pending',
  'fulfilled',
  'rejected',
]);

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
  context: string,
): string | undefined {
  const value = record[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw new TypeError(`${context}.${key} must be a string when provided.`);
  }
  return value;
}

function requireNumber(
  record: Record<string, unknown>,
  key: string,
  context: string,
): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${context}.${key} must be a finite number.`);
  }
  return value;
}

function parseGoalWorkspaceSummary(
  value: unknown,
  index: number,
): GoalWorkspaceSummaryDto {
  const context = `MissionWorkspaceSummaryDto.goals[${index}]`;
  if (!isRecord(value)) {
    throw new TypeError(`${context} must be an object.`);
  }

  const status = requireString(value, 'status', context);
  if (!GOAL_STATUSES.has(status as GoalWorkspaceStatusDto)) {
    throw new TypeError(`${context}.status is not supported.`);
  }

  const source = optionalString(value, 'source', context);
  if (source && source !== 'doc' && source !== 'manual') {
    throw new TypeError(`${context}.source is not supported.`);
  }
  const suggestedAgentKinds = value.suggestedAgentKinds;
  if (
    suggestedAgentKinds !== undefined &&
    (!Array.isArray(suggestedAgentKinds) ||
      !suggestedAgentKinds.every(kind => typeof kind === 'string'))
  ) {
    throw new TypeError(`${context}.suggestedAgentKinds must be a string array.`);
  }
  return {
    id: requireString(value, 'id', context),
    missionId: requireString(value, 'missionId', context),
    title: requireString(value, 'title', context),
    category: optionalString(value, 'category', context),
    owner: optionalString(value, 'owner', context),
    order: requireNumber(value, 'order', context),
    status: status as GoalWorkspaceStatusDto,
    progress: requireNumber(value, 'progress', context),
    pendingAdjustmentCount: requireNumber(value, 'pendingAdjustmentCount', context),
    outputCount: requireNumber(value, 'outputCount', context),
    source: source as GoalWorkspaceSummaryDto['source'],
    fromDoc: optionalString(value, 'fromDoc', context),
    eta: optionalString(value, 'eta', context),
    due: optionalString(value, 'due', context),
    suggestedAgentKinds,
    ownerInitials: optionalString(value, 'ownerInitials', context),
    ownerColor: optionalString(value, 'ownerColor', context),
  };
}

export function parseMissionWorkspaceSummary(
  value: unknown,
): MissionWorkspaceSummaryDto {
  const context = 'MissionWorkspaceSummaryDto';
  if (!isRecord(value)) {
    throw new TypeError(`${context} must be an object.`);
  }
  if (!Array.isArray(value.goals)) {
    throw new TypeError(`${context}.goals must be an array.`);
  }

  return {
    missionId: requireString(value, 'missionId', context),
    goals: value.goals.map(parseGoalWorkspaceSummary),
  };
}
