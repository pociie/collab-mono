export interface DashboardDocumentDto {
  id: string;
  title: string;
  active: boolean;
  workAreaId: string;
  workAreaLabel: string;
  dueDate: string;
  source: string;
  icon?: string;
  candidateCount?: number;
}

export interface DashboardMissionCardDto {
  id: string;
  title: string;
  source: 'doc' | 'manual';
  fromDoc?: string;
  eta?: string;
  due?: string;
  suggestedAgentKinds: string[];
  assigneeName?: string;
  assigneeInitials?: string;
  assigneeColor?: string;
}

export interface DashboardDocumentCategoryDto {
  id: string;
  label: string;
  color: string;
  documents: {
    id: string;
    title: string;
    summary: string;
    workAreaId: string;
    dueDate: string;
    source: string;
  }[];
  missions?: DashboardMissionCardDto[];
}

export type DashboardDocumentBlockType =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'paragraph'
  | 'bullet'
  | 'list'
  | 'callout'
  | 'todo'
  | 'code'
  | 'table'
  | 'divider'
  | 'mission'
  | 'raw'
  | 'meta';

export interface DashboardDocumentBlockDto {
  id: string;
  type: DashboardDocumentBlockType;
  text: string;
  markdown?: string;
  ordered?: boolean;
  items?: string[];
  language?: string;
  icon?: string;
  tone?: 'default' | 'primary' | 'warn';
  checked?: boolean;
  candidate?: boolean;
  extracted?: boolean;
}

export interface DashboardActiveDocumentDto {
  id: string;
  title: string;
  workAreaId: string;
  workAreaLabel: string;
  dueDate: string;
  source: string;
  meta: string;
  candidateCount: number;
  candidateAnchorIds?: string[];
  lines: string[];
  icon?: string;
  updatedLabel?: string;
  blocks?: DashboardDocumentBlockDto[];
}

export interface WorkspaceDashboardOverviewDto {
  teamId: string;
  activeMissionId: string;
  categories: DashboardDocumentCategoryDto[];
  documents: DashboardDocumentDto[];
  activeDocument: DashboardActiveDocumentDto;
  source?: 'obsidian' | 'notion';
  revision?: string;
  syncedAt?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireString(record: Record<string, unknown>, key: string, context: string): string {
  const value = record[key];
  if (typeof value !== 'string') {
    throw new TypeError(`${context}.${key} must be a string.`);
  }
  return value;
}

function requireNumber(record: Record<string, unknown>, key: string, context: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${context}.${key} must be a finite number.`);
  }
  return value;
}

function requireBoolean(record: Record<string, unknown>, key: string, context: string): boolean {
  const value = record[key];
  if (typeof value !== 'boolean') {
    throw new TypeError(`${context}.${key} must be a boolean.`);
  }
  return value;
}

function requireDateString(record: Record<string, unknown>, key: string, context: string): string {
  const value = requireString(record, key, context);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new TypeError(`${context}.${key} must use YYYY-MM-DD format.`);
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

function optionalNumber(
  record: Record<string, unknown>,
  key: string,
  context: string,
): number | undefined {
  const value = record[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${context}.${key} must be a finite number when provided.`);
  }
  return value;
}

function parseDocument(value: unknown, index: number): DashboardDocumentDto {
  const context = `WorkspaceDashboardOverviewDto.documents[${index}]`;
  if (!isRecord(value)) throw new TypeError(`${context} must be an object.`);
  return {
    id: requireString(value, 'id', context),
    title: requireString(value, 'title', context),
    active: requireBoolean(value, 'active', context),
    workAreaId: requireString(value, 'workAreaId', context),
    workAreaLabel: requireString(value, 'workAreaLabel', context),
    dueDate: requireDateString(value, 'dueDate', context),
    source: requireString(value, 'source', context),
    icon: optionalString(value, 'icon', context),
    candidateCount: optionalNumber(value, 'candidateCount', context),
  };
}

function parseMissionCard(value: unknown, context: string): DashboardMissionCardDto {
  if (!isRecord(value)) throw new TypeError(`${context} must be an object.`);
  const source = requireString(value, 'source', context);
  if (source !== 'doc' && source !== 'manual') {
    throw new TypeError(`${context}.source is not supported.`);
  }
  if (
    !Array.isArray(value.suggestedAgentKinds) ||
    !value.suggestedAgentKinds.every(kind => typeof kind === 'string')
  ) {
    throw new TypeError(`${context}.suggestedAgentKinds must be a string array.`);
  }
  return {
    id: requireString(value, 'id', context),
    title: requireString(value, 'title', context),
    source,
    fromDoc: optionalString(value, 'fromDoc', context),
    eta: optionalString(value, 'eta', context),
    due: optionalString(value, 'due', context),
    suggestedAgentKinds: value.suggestedAgentKinds,
    assigneeName: optionalString(value, 'assigneeName', context),
    assigneeInitials: optionalString(value, 'assigneeInitials', context),
    assigneeColor: optionalString(value, 'assigneeColor', context),
  };
}

function parseCategory(value: unknown, index: number): DashboardDocumentCategoryDto {
  const context = `WorkspaceDashboardOverviewDto.categories[${index}]`;
  if (!isRecord(value)) throw new TypeError(`${context} must be an object.`);
  if (!Array.isArray(value.documents)) {
    throw new TypeError(`${context}.documents must be an array.`);
  }
  const missions = value.missions;
  if (missions !== undefined && !Array.isArray(missions)) {
    throw new TypeError(`${context}.missions must be an array when provided.`);
  }
  return {
    id: requireString(value, 'id', context),
    label: requireString(value, 'label', context),
    color: requireString(value, 'color', context),
    documents: value.documents.map((document, documentIndex) => {
      const documentContext = `${context}.documents[${documentIndex}]`;
      if (!isRecord(document)) {
        throw new TypeError(`${documentContext} must be an object.`);
      }
      return {
        id: requireString(document, 'id', documentContext),
        title: requireString(document, 'title', documentContext),
        summary: requireString(document, 'summary', documentContext),
        workAreaId: requireString(document, 'workAreaId', documentContext),
        dueDate: requireDateString(document, 'dueDate', documentContext),
        source: requireString(document, 'source', documentContext),
      };
    }),
    missions: missions?.map((mission, missionIndex) =>
      parseMissionCard(mission, `${context}.missions[${missionIndex}]`),
    ),
  };
}

function parseBlock(value: unknown, index: number): DashboardDocumentBlockDto {
  const context = `WorkspaceDashboardOverviewDto.activeDocument.blocks[${index}]`;
  if (!isRecord(value)) throw new TypeError(`${context} must be an object.`);
  const type = requireString(value, 'type', context);
  const validTypes: DashboardDocumentBlockType[] = [
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'paragraph',
    'bullet',
    'list',
    'callout',
    'todo',
    'code',
    'table',
    'divider',
    'mission',
    'raw',
    'meta',
  ];
  if (!validTypes.includes(type as DashboardDocumentBlockType)) {
    throw new TypeError(`${context}.type is not supported.`);
  }
  const tone = optionalString(value, 'tone', context);
  if (tone && !['default', 'primary', 'warn'].includes(tone)) {
    throw new TypeError(`${context}.tone is not supported.`);
  }
  const optionalBoolean = (key: string) => {
    const candidate = value[key];
    if (candidate === undefined) return undefined;
    if (typeof candidate !== 'boolean') {
      throw new TypeError(`${context}.${key} must be a boolean when provided.`);
    }
    return candidate;
  };
  const items = value.items;
  if (
    items !== undefined &&
    (!Array.isArray(items) || !items.every(item => typeof item === 'string'))
  ) {
    throw new TypeError(`${context}.items must be a string array when provided.`);
  }
  return {
    id: requireString(value, 'id', context),
    type: type as DashboardDocumentBlockType,
    text: requireString(value, 'text', context),
    markdown: optionalString(value, 'markdown', context),
    ordered: optionalBoolean('ordered'),
    items,
    language: optionalString(value, 'language', context),
    icon: optionalString(value, 'icon', context),
    tone: tone as DashboardDocumentBlockDto['tone'],
    checked: optionalBoolean('checked'),
    candidate: optionalBoolean('candidate'),
    extracted: optionalBoolean('extracted'),
  };
}

function parseActiveDocument(value: unknown): DashboardActiveDocumentDto {
  const context = 'WorkspaceDashboardOverviewDto.activeDocument';
  if (!isRecord(value)) throw new TypeError(`${context} must be an object.`);
  if (!Array.isArray(value.lines) || !value.lines.every(line => typeof line === 'string')) {
    throw new TypeError(`${context}.lines must be a string array.`);
  }
  if (value.blocks !== undefined && !Array.isArray(value.blocks)) {
    throw new TypeError(`${context}.blocks must be an array when provided.`);
  }
  if (
    value.candidateAnchorIds !== undefined &&
    (!Array.isArray(value.candidateAnchorIds) ||
      !value.candidateAnchorIds.every(anchorId => typeof anchorId === 'string'))
  ) {
    throw new TypeError(`${context}.candidateAnchorIds must be a string array when provided.`);
  }
  return {
    id: requireString(value, 'id', context),
    title: requireString(value, 'title', context),
    workAreaId: requireString(value, 'workAreaId', context),
    workAreaLabel: requireString(value, 'workAreaLabel', context),
    dueDate: requireDateString(value, 'dueDate', context),
    source: requireString(value, 'source', context),
    meta: requireString(value, 'meta', context),
    candidateCount: requireNumber(value, 'candidateCount', context),
    candidateAnchorIds: value.candidateAnchorIds as string[] | undefined,
    lines: value.lines,
    icon: optionalString(value, 'icon', context),
    updatedLabel: optionalString(value, 'updatedLabel', context),
    blocks: value.blocks?.map(parseBlock),
  };
}

export function parseWorkspaceDashboardOverview(value: unknown): WorkspaceDashboardOverviewDto {
  const context = 'WorkspaceDashboardOverviewDto';
  if (!isRecord(value)) throw new TypeError(`${context} must be an object.`);
  if (!Array.isArray(value.categories)) {
    throw new TypeError(`${context}.categories must be an array.`);
  }
  if (!Array.isArray(value.documents)) {
    throw new TypeError(`${context}.documents must be an array.`);
  }
  const source = optionalString(value, 'source', context);
  if (source && !['obsidian', 'notion'].includes(source)) {
    throw new TypeError(`${context}.source is not supported.`);
  }
  return {
    teamId: requireString(value, 'teamId', context),
    activeMissionId: requireString(value, 'activeMissionId', context),
    categories: value.categories.map(parseCategory),
    documents: value.documents.map(parseDocument),
    activeDocument: parseActiveDocument(value.activeDocument),
    source: source as WorkspaceDashboardOverviewDto['source'],
    revision: optionalString(value, 'revision', context),
    syncedAt: optionalString(value, 'syncedAt', context),
  };
}
