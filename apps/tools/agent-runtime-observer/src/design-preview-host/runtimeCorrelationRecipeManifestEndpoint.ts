import { RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST } from './runtimeCorrelationRecipeRegistryManifest';

export const RUNTIME_CORRELATION_RECIPE_MANIFEST_PATH =
  '/design-editor/component-recipe-registry-manifest' as const;

type ManifestRequest = {
  method?: string;
  url?: string;
};

type ManifestResponse = {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: string): void;
};

export function handleRuntimeCorrelationRecipeManifestRequest(
  req: ManifestRequest,
  res: ManifestResponse,
  next: () => void,
) {
  const requestUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
  if (requestUrl.pathname !== RUNTIME_CORRELATION_RECIPE_MANIFEST_PATH) {
    next();
    return;
  }
  if ((req.method ?? 'GET') !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { error: 'Component recipe registry manifest is read-only.' });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  sendJson(res, 200, RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST);
}

function sendJson(res: ManifestResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}
