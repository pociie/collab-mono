const DEFAULT_ORIGIN_KEY = 'woodpeckerOrigin';
const INTERNAL_PATH_PARAM = '_woodpecker_proxy_path';
const HEALTH_PATH = '_gateway/health';
const HOP_BY_HOP_HEADERS = [
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'host',
  'content-length',
];

export const config = {
  runtime: 'edge',
};

export default async function handler(request) {
  const requestUrl = new URL(request.url);
  const proxyPath = normalizeProxyPath(requestUrl.searchParams.get(INTERNAL_PATH_PARAM));
  requestUrl.searchParams.delete(INTERNAL_PATH_PARAM);

  if (proxyPath === HEALTH_PATH) {
    return health(request);
  }

  const origin = await readWoodpeckerOrigin();
  if (!origin.ok) {
    return json(
      {
        ok: false,
        gateway: 'woodpecker',
        reason: origin.reason,
      },
      503,
    );
  }

  const targetUrl = buildTargetUrl(origin.value, proxyPath, requestUrl.searchParams);
  const headers = proxyHeaders(request.headers, request);
  let response;
  try {
    response = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
      redirect: 'manual',
    });
  } catch (error) {
    return json(
      {
        ok: false,
        gateway: 'woodpecker',
        reason: 'woodpecker-origin-fetch-failed',
        origin: origin.value,
        error: error instanceof Error ? error.message : String(error),
      },
      502,
    );
  }

  return proxyResponse(response, origin.value, publicHost(request));
}

async function health(request) {
  const origin = await readWoodpeckerOrigin();
  const checkOrigin = new URL(request.url).searchParams.get('checkOrigin') === '1';
  let originReachable = null;

  if (checkOrigin && origin.ok) {
    originReachable = await isReachable(origin.value);
  }

  return json(
    {
      ok: origin.ok && (originReachable ?? true),
      gateway: 'woodpecker',
      originConfigured: origin.ok,
      originReachable,
      publicHost: publicHost(request),
      checkedAt: new Date().toISOString(),
    },
    origin.ok && originReachable !== false ? 200 : 503,
  );
}

async function readWoodpeckerOrigin() {
  const edgeConfig = process.env.EDGE_CONFIG;
  const key = process.env.WOODPECKER_EDGE_CONFIG_ORIGIN_KEY || DEFAULT_ORIGIN_KEY;

  if (!edgeConfig) {
    return { ok: false, reason: 'missing-edge-config-env' };
  }

  const itemUrl = edgeConfigItemUrl(edgeConfig, key);
  if (!itemUrl) {
    return { ok: false, reason: 'invalid-edge-config-env' };
  }

  const response = await fetch(itemUrl, {
    headers: {
      accept: 'application/json',
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    return { ok: false, reason: `edge-config-read-failed-${response.status}` };
  }

  const value = await response.json();
  const normalized = normalizeHttpsOrigin(value);
  if (!normalized) {
    return { ok: false, reason: 'invalid-woodpecker-origin' };
  }

  return { ok: true, value: normalized };
}

function edgeConfigItemUrl(edgeConfig, key) {
  try {
    const url = new URL(edgeConfig);
    const basePath = url.pathname.replace(/\/+$/, '');
    url.pathname = `${basePath}/item/${encodeURIComponent(key)}`;
    return url.toString();
  } catch {
    return null;
  }
}

function normalizeHttpsOrigin(value) {
  if (typeof value !== 'string') return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return '';
    url.username = '';
    url.password = '';
    url.hash = '';
    url.search = '';
    url.pathname = url.pathname.replace(/\/+$/, '');
    return url.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
}

function normalizeProxyPath(path) {
  return (path ?? '').replace(/^\/+/, '');
}

function buildTargetUrl(origin, proxyPath, searchParams) {
  const target = new URL(`/${proxyPath}`, origin);
  for (const [key, value] of searchParams) {
    target.searchParams.append(key, value);
  }
  return target;
}

function proxyHeaders(sourceHeaders, request) {
  const headers = new Headers(sourceHeaders);
  for (const header of HOP_BY_HOP_HEADERS) headers.delete(header);
  headers.set('x-forwarded-host', publicHost(request).replace(/^https?:\/\//, ''));
  headers.set('x-forwarded-proto', 'https');
  headers.set('x-collab-woodpecker-gateway', '1');
  return headers;
}

function proxyResponse(response, origin, publicBaseUrl) {
  const headers = new Headers(response.headers);
  for (const header of HOP_BY_HOP_HEADERS) headers.delete(header);
  headers.set('cache-control', 'no-store');

  const location = headers.get('location');
  if (location) {
    headers.set('location', rewriteHeaderValue(location, origin, publicBaseUrl));
  }

  const setCookie = headers.get('set-cookie');
  if (setCookie) {
    headers.set(
      'set-cookie',
      rewriteHeaderValue(setCookie, new URL(origin).hostname, new URL(publicBaseUrl).hostname),
    );
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function rewriteHeaderValue(value, from, to) {
  return value.split(from).join(to);
}

function publicHost(request) {
  const configured = process.env.WOODPECKER_GATEWAY_PUBLIC_HOST;
  if (configured) return configured.replace(/\/+$/, '');
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

async function isReachable(origin) {
  try {
    const response = await fetch(origin, {
      method: 'HEAD',
      redirect: 'manual',
      cache: 'no-store',
    });
    return response.status >= 200 && response.status < 500;
  } catch {
    try {
      const response = await fetch(origin, {
        method: 'GET',
        redirect: 'manual',
        cache: 'no-store',
      });
      return response.status >= 200 && response.status < 500;
    } catch {
      return false;
    }
  }
}

function json(body, status) {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}
