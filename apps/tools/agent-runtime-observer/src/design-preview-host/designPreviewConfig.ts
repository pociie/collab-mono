export type DesignPreviewHostMode = 'disabled' | 'dev-only' | 'enabled';

export type DesignPreviewHostConfig = {
  enabled: boolean;
  mode: DesignPreviewHostMode;
  allowedOrigins: string[];
};

export const DEFAULT_DESIGN_EDITOR_ORIGINS = ['http://127.0.0.1:5180', 'http://localhost:5180'];

type ResolveConfigInput = {
  queryDesignPreviewHost?: string | null;
  queryDesignEditorOrigins?: string | null;
  envDesignPreviewHost?: string | boolean;
  envDesignEditorOrigins?: string;
  isDev: boolean;
};

export function resolveDesignPreviewHostConfig(): DesignPreviewHostConfig {
  const query =
    typeof window === 'undefined'
      ? new URLSearchParams()
      : new URLSearchParams(window.location.search);
  const env = import.meta.env as ImportMetaEnv & {
    VITE_AGENT_OBSERVER_DESIGN_PREVIEW_HOST?: string | boolean;
    VITE_AGENT_OBSERVER_DESIGN_EDITOR_ORIGINS?: string;
  };

  return createDesignPreviewHostConfig({
    queryDesignPreviewHost: query.get('designPreviewHost'),
    queryDesignEditorOrigins: query.get('designEditorOrigins'),
    envDesignPreviewHost: env.VITE_AGENT_OBSERVER_DESIGN_PREVIEW_HOST,
    envDesignEditorOrigins: env.VITE_AGENT_OBSERVER_DESIGN_EDITOR_ORIGINS,
    isDev: env.DEV,
  });
}

export function createDesignPreviewHostConfig(input: ResolveConfigInput): DesignPreviewHostConfig {
  const mode =
    parseDesignPreviewHostMode(input.queryDesignPreviewHost) ??
    parseDesignPreviewHostMode(input.envDesignPreviewHost) ??
    'dev-only';

  return {
    mode,
    enabled: mode === 'enabled' || (mode === 'dev-only' && input.isDev),
    allowedOrigins: parseDesignEditorOrigins(
      input.queryDesignEditorOrigins ?? input.envDesignEditorOrigins,
    ),
  };
}

export function parseDesignPreviewHostMode(
  value: string | boolean | null | undefined,
): DesignPreviewHostMode | null {
  if (value === true) return 'enabled';
  if (value === false) return 'disabled';
  if (value === null || value === undefined) return null;
  const normalized = String(value).trim().toLowerCase();
  if (!normalized) return null;
  if (
    normalized === '1' ||
    normalized === 'true' ||
    normalized === 'on' ||
    normalized === 'enabled'
  )
    return 'enabled';
  if (
    normalized === '0' ||
    normalized === 'false' ||
    normalized === 'off' ||
    normalized === 'disabled'
  )
    return 'disabled';
  if (normalized === 'dev' || normalized === 'dev-only' || normalized === 'development')
    return 'dev-only';
  return null;
}

export function parseDesignEditorOrigins(value: string | null | undefined): string[] {
  const rawOrigins =
    value
      ?.split(',')
      .map(item => item.trim())
      .filter(Boolean) ?? [];
  const origins = rawOrigins.length > 0 ? rawOrigins : DEFAULT_DESIGN_EDITOR_ORIGINS;
  return uniqueOrigins(
    origins.map(normalizeOrigin).filter((origin): origin is string => Boolean(origin)),
  );
}

export function originIsAllowed(origin: string, allowedOrigins: string[]): boolean {
  return allowedOrigins.includes('*') || allowedOrigins.includes(origin);
}

function normalizeOrigin(value: string): string | null {
  if (value === '*') return value;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function uniqueOrigins(origins: string[]) {
  return [...new Set(origins)];
}
