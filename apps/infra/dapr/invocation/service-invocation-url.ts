export interface DaprServiceInvocationUrlOptions {
  appId: string;
  method?: string;
  sidecarHttpPort?: number | string;
  sidecarHost?: string;
  protocol?: 'http' | 'https';
}

export function createDaprServiceInvocationUrl(options: DaprServiceInvocationUrlOptions): string {
  const appId = normalizeAppId(options.appId);
  const sidecarHttpPort = normalizeSidecarHttpPort(options.sidecarHttpPort);
  const protocol = options.protocol ?? 'http';
  const sidecarHost = options.sidecarHost ?? process.env['DAPR_HTTP_HOST'] ?? '127.0.0.1';
  const baseUrl = `${protocol}://${sidecarHost}:${sidecarHttpPort}/v1.0/invoke/${encodeURIComponent(appId)}/method`;
  const method = normalizeMethodPath(options.method);
  return method ? `${baseUrl}${method}` : baseUrl;
}

function normalizeAppId(appId: string): string {
  const normalized = appId.trim();
  if (!normalized) {
    throw new Error('Dapr invocation requires a non-empty appId.');
  }
  return normalized;
}

function normalizeSidecarHttpPort(port: number | string | undefined): string {
  const rawPort = String(port ?? process.env['DAPR_HTTP_PORT'] ?? '').trim();
  if (!rawPort) {
    throw new Error('Dapr invocation requires sidecarHttpPort or DAPR_HTTP_PORT.');
  }
  if (!/^\d+$/.test(rawPort)) {
    throw new Error(`Dapr sidecar HTTP port must be numeric. Received: ${rawPort}`);
  }
  return rawPort;
}

function normalizeMethodPath(method: string | undefined): string {
  const value = method?.trim();
  if (!value) return '';
  return value.startsWith('/') ? value : `/${value}`;
}
