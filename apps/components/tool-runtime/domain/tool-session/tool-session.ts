export type ToolRuntimeSessionSource = 'preset-open' | 'tool-handshake' | 'preview-frame';

export type ToolRuntimeSession = {
  id: string;
  toolId: string;
  surfaceId?: string;
  origin: string;
  openedAt: string;
  lastSeenAt?: string;
  source: ToolRuntimeSessionSource;
};

export function createToolRuntimeSession(input: {
  id?: string;
  toolId: string;
  surfaceId?: string;
  origin: string;
  source: ToolRuntimeSessionSource;
  now?: Date;
}): ToolRuntimeSession {
  const now = input.now ?? new Date();
  return {
    id: input.id ?? `${input.toolId}--${input.surfaceId ?? 'global'}--${now.getTime()}`,
    toolId: input.toolId,
    surfaceId: input.surfaceId,
    origin: input.origin,
    openedAt: now.toISOString(),
    lastSeenAt: now.toISOString(),
    source: input.source,
  };
}
