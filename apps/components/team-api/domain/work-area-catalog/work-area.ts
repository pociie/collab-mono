export interface WorkAreaDto {
  workAreaId: string;
  label: string;
  color?: string;
  description?: string;
  order?: number;
}

export interface WorkAreaCatalogDto {
  teamId: string;
  workAreas: WorkAreaDto[];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function requireString(r: Record<string, unknown>, key: string, ctx: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new TypeError(`${ctx}.${key} must be a string`);
  return v;
}

function optionalString(r: Record<string, unknown>, key: string): string | undefined {
  const v = r[key];
  return typeof v === 'string' ? v : undefined;
}

function optionalNumber(r: Record<string, unknown>, key: string): number | undefined {
  const v = r[key];
  if (v === undefined) return undefined;
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`${key} must be a number`);
  return v;
}

function parseWorkArea(v: unknown, i: number): WorkAreaDto {
  const ctx = `WorkAreaDto[${i}]`;
  if (!isRecord(v)) throw new TypeError(`${ctx} must be an object`);
  return {
    workAreaId:  requireString(v, 'workAreaId', ctx),
    label:       requireString(v, 'label', ctx),
    color:       optionalString(v, 'color'),
    description: optionalString(v, 'description'),
    order:       optionalNumber(v, 'order'),
  };
}

export function parseWorkAreaCatalog(raw: unknown): WorkAreaCatalogDto {
  const ctx = 'WorkAreaCatalogDto';
  if (!isRecord(raw)) throw new TypeError(`${ctx} must be an object`);
  if (!Array.isArray(raw['workAreas'])) throw new TypeError(`${ctx}.workAreas must be an array`);
  return {
    teamId:    requireString(raw, 'teamId', ctx),
    workAreas: raw['workAreas'].map(parseWorkArea),
  };
}
