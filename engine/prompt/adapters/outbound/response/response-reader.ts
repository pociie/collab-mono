export const object = (value: unknown): Record<string, unknown> | undefined => (
  value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined
);

export const array = (value: unknown): unknown[] => Array.isArray(value) ? value : [];

export const string = (value: unknown): string | undefined => (
  typeof value === 'string' && value.trim() ? value.trim() : undefined
);

export const strings = (value: unknown): string[] => (
  array(value).map(string).filter((item): item is string => Boolean(item))
);

export const property = (value: Record<string, unknown>, names: string[]): unknown => {
  const name = names.find((candidate) => value[candidate] !== undefined);
  return name ? value[name] : undefined;
};

export const stringify = (value: unknown): string => {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
};

export const jsonCandidate = (rawResponse: string): string | undefined => {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(rawResponse);
  if (fenced?.[1]) return fenced[1].trim();

  const start = rawResponse.indexOf('{');
  const end = rawResponse.lastIndexOf('}');
  return start >= 0 && end > start ? rawResponse.slice(start, end + 1) : undefined;
};
