const REPOSITORY = 'pociie/collab-mono';
const DEFAULT_GATEWAY_HOST = 'https://project-7qa0p.vercel.app';
const REQUIRED_SECRETS = [
  {
    name: 'github_token',
    envKey: 'GITHUB_TOKEN',
    events: ['push', 'pull_request', 'manual'],
    preflight: 'github-scorecard-token',
  },
  {
    name: 'turbo_token',
    envKey: 'TURBO_TOKEN',
    events: ['push', 'pull_request', 'manual'],
  },
  {
    name: 'turbo_team',
    envKey: 'TURBO_TEAM',
    events: ['push', 'pull_request', 'manual'],
  },
  {
    name: 'local_deploy_root',
    envKey: 'COLLAB_LOCAL_DEPLOY_ROOT',
    events: ['push', 'pull_request', 'manual'],
    validation: 'absolute-path',
  },
];

export default async function handler(request, response) {
  const result = await handle(request);
  if (response) {
    response.statusCode = result.status;
    response.setHeader('content-type', 'application/json; charset=utf-8');
    response.setHeader('cache-control', 'no-store');
    response.end(JSON.stringify(result.body, null, 2));
    return;
  }

  return json(result.body, result.status);
}

async function handle(request) {
  const url = new URL(absoluteRequestUrl(request));
  const dryRun = ['1', 'true', 'yes'].includes(url.searchParams.get('dryRun') ?? '');
  const method = (request.method || 'GET').toUpperCase();

  if (!['GET', 'POST'].includes(method)) {
    return {
      status: 405,
      body: summary([
        {
          status: 'blocker',
          id: 'operator:method',
          message: 'Use GET for Vercel Cron or POST for manual sync.',
        },
      ]),
    };
  }

  const auth = authorize(request);
  if (!auth.ok) {
    return {
      status: 401,
      body: summary([
        {
          status: 'blocker',
          id: 'operator:authorization',
          message: auth.message,
        },
      ]),
    };
  }

  const findings = [
    {
      status: 'pass',
      id: 'operator:authorization',
      message: `Authorized by ${auth.source}.`,
    },
  ];
  const gatewayHost = normalizeBaseUrl(
    process.env.WOODPECKER_GATEWAY_PUBLIC_HOST || publicHostFromUrl(url) || DEFAULT_GATEWAY_HOST,
  );
  const woodpeckerToken = process.env.WOODPECKER_TOKEN || '';

  add(
    findings,
    gatewayHost ? 'pass' : 'blocker',
    'operator:gateway-host',
    gatewayHost
      ? `Woodpecker gateway host is configured: ${gatewayHost}`
      : 'WOODPECKER_GATEWAY_PUBLIC_HOST is missing or invalid.',
  );
  add(
    findings,
    woodpeckerToken ? 'pass' : 'blocker',
    'operator:woodpecker-token',
    woodpeckerToken
      ? 'WOODPECKER_TOKEN is available in Vercel runtime env.'
      : 'WOODPECKER_TOKEN is missing from Vercel runtime env.',
  );

  const sourceValues = new Map();
  for (const secret of REQUIRED_SECRETS) {
    const value = process.env[secret.envKey] || '';
    sourceValues.set(secret.name, value);
    add(
      findings,
      value ? 'pass' : 'blocker',
      `operator:source:${secret.name}`,
      value
        ? `Vercel runtime source env is available for ${secret.name}.`
        : `Vercel runtime source env is missing for ${secret.name}: ${secret.envKey}`,
    );

    if (secret.validation === 'absolute-path' && value) {
      add(
        findings,
        value.startsWith('/') ? 'pass' : 'blocker',
        `operator:validation:${secret.name}`,
        value.startsWith('/')
          ? `${secret.name} source value is an absolute path.`
          : `${secret.name} source value must be an absolute path.`,
      );
    }
  }

  if (sourceValues.get('github_token')) {
    await preflightGithubToken({
      token: sourceValues.get('github_token'),
      repoFullName: REPOSITORY,
      findings,
    });
  }

  if (hasBlocker(findings)) {
    return { status: 500, body: summary(findings, { dryRun, synced: [] }) };
  }

  const repoLookup = await requestJson({
    url: woodpeckerApiUrl(gatewayHost, `/api/repos/lookup/${REPOSITORY}`),
    token: woodpeckerToken,
  });
  const repoId = repoLookup.body?.id ?? repoLookup.body?.repo_id;
  add(
    findings,
    repoLookup.ok && Number.isInteger(repoId) ? 'pass' : 'blocker',
    'woodpecker:repo-lookup',
    repoLookup.ok && Number.isInteger(repoId)
      ? `Woodpecker repository resolved: ${REPOSITORY}`
      : `Woodpecker repository lookup failed: HTTP ${repoLookup.status}`,
    repoLookup.message ? [repoLookup.message] : [],
  );

  if (hasBlocker(findings)) {
    return { status: 502, body: summary(findings, { dryRun, synced: [] }) };
  }

  const existingResult = await requestJson({
    url: woodpeckerApiUrl(gatewayHost, `/api/repos/${repoId}/secrets?perPage=100`),
    token: woodpeckerToken,
  });
  const existingNames = new Set(
    Array.isArray(existingResult.body) ? existingResult.body.map(secret => secret.name) : [],
  );
  add(
    findings,
    existingResult.ok && Array.isArray(existingResult.body) ? 'pass' : 'blocker',
    'woodpecker:secret-list',
    existingResult.ok && Array.isArray(existingResult.body)
      ? 'Woodpecker repository secrets are listable.'
      : `Woodpecker repository secret listing failed: HTTP ${existingResult.status}`,
    existingResult.message ? [existingResult.message] : [],
  );

  if (hasBlocker(findings)) {
    return { status: 502, body: summary(findings, { dryRun, synced: [] }) };
  }

  const synced = [];
  for (const secret of REQUIRED_SECRETS) {
    const exists = existingNames.has(secret.name);
    if (dryRun) {
      synced.push({
        name: secret.name,
        action: exists ? 'would-update' : 'would-create',
      });
      continue;
    }

    const result = await requestJson({
      url: woodpeckerApiUrl(
        gatewayHost,
        exists ? `/api/repos/${repoId}/secrets/${encodeURIComponent(secret.name)}` : `/api/repos/${repoId}/secrets`,
      ),
      method: exists ? 'PATCH' : 'POST',
      token: woodpeckerToken,
      body: {
        name: secret.name,
        value: sourceValues.get(secret.name),
        events: secret.events,
      },
    });
    synced.push({
      name: secret.name,
      action: exists ? 'updated' : 'created',
      status: result.status,
    });
    add(
      findings,
      result.ok ? 'pass' : 'blocker',
      `woodpecker:secret-sync:${secret.name}`,
      result.ok
        ? `Woodpecker repository secret ${exists ? 'updated' : 'created'}: ${secret.name}`
        : `Woodpecker repository secret sync failed for ${secret.name}: HTTP ${result.status}`,
      result.message ? [result.message] : [],
    );
  }

  return {
    status: hasBlocker(findings) ? 502 : 200,
    body: summary(findings, { dryRun, synced }),
  };
}

async function preflightGithubToken({ token, repoFullName, findings }) {
  const [owner, repo] = repoFullName.split('/');
  const headers = {
    accept: 'application/vnd.github+json',
    authorization: `Bearer ${token}`,
    'x-github-api-version': '2022-11-28',
  };

  const repoResult = await requestJson({
    url: `https://api.github.com/repos/${owner}/${repo}`,
    headers,
  });
  add(
    findings,
    repoResult.ok ? 'pass' : 'blocker',
    'github-scorecard-token:rest-repo',
    repoResult.ok
      ? 'GitHub REST repository lookup succeeded.'
      : `GitHub REST repository lookup failed: HTTP ${repoResult.status}`,
    repoResult.message ? [repoResult.message] : [],
  );

  const commitsResult = await requestJson({
    url: `https://api.github.com/repos/${owner}/${repo}/commits?per_page=1`,
    headers,
  });
  add(
    findings,
    commitsResult.ok ? 'pass' : 'blocker',
    'github-scorecard-token:rest-commits',
    commitsResult.ok
      ? 'GitHub REST commit list lookup succeeded.'
      : `GitHub REST commit list lookup failed: HTTP ${commitsResult.status}`,
    commitsResult.message ? [commitsResult.message] : [],
  );

  const graphQlResult = await requestJson({
    url: 'https://api.github.com/graphql',
    method: 'POST',
    headers: {
      accept: 'application/json',
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
    body: {
      query: `
        query CollabScorecardTokenPreflight($owner: String!, $repo: String!) {
          repository(owner: $owner, name: $repo) {
            id
            isPrivate
            defaultBranchRef {
              name
              target {
                ... on Commit {
                  history(first: 1) {
                    totalCount
                    nodes { oid }
                  }
                }
              }
            }
          }
        }
      `,
      variables: { owner, repo },
    },
  });
  const graphQlErrors = graphQlResult.body?.errors ?? [];
  const history = graphQlResult.body?.data?.repository?.defaultBranchRef?.target?.history;
  add(
    findings,
    graphQlResult.ok && graphQlErrors.length === 0 && Number.isInteger(history?.totalCount)
      ? 'pass'
      : 'blocker',
    'github-scorecard-token:graphql-commit-history',
    graphQlResult.ok && graphQlErrors.length === 0 && Number.isInteger(history?.totalCount)
      ? 'GitHub GraphQL default branch commit history lookup succeeded.'
      : `GitHub GraphQL default branch commit history lookup failed: HTTP ${graphQlResult.status}`,
    graphQlErrors.map(error => error.message).slice(0, 3),
  );
}

async function requestJson({ url, method = 'GET', token = '', headers = {}, body }) {
  try {
    const response = await fetch(url, {
      method,
      headers: {
        accept: 'application/json',
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
    const text = await response.text();
    const parsed = text ? JSON.parse(text) : null;
    return {
      ok: response.ok,
      status: response.status,
      body: parsed,
      message: parsed?.message || parsed?.error || '',
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      body: null,
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

function authorize(request) {
  const header = headerValue(request.headers, 'authorization');
  const syncToken = process.env.WOODPECKER_SECRET_SYNC_TOKEN || '';
  const cronToken = process.env.CRON_SECRET || '';
  const accepted = [
    ['WOODPECKER_SECRET_SYNC_TOKEN', syncToken],
    ['CRON_SECRET', cronToken],
  ].filter(([, value]) => value);

  if (accepted.length === 0) {
    return {
      ok: false,
      message: 'No sync authorization token is configured in Vercel runtime env.',
    };
  }

  const match = accepted.find(([, value]) => header === `Bearer ${value}`);
  if (!match) {
    return {
      ok: false,
      message: 'Authorization header does not match a configured sync token.',
    };
  }

  return {
    ok: true,
    source: match[0],
  };
}

function woodpeckerApiUrl(gatewayHost, path) {
  return new URL(path, gatewayHost).toString();
}

function publicHostFromUrl(url) {
  return `${url.protocol}//${url.host}`;
}

function absoluteRequestUrl(request) {
  try {
    return new URL(request.url).toString();
  } catch {
    const proto = headerValue(request.headers, 'x-forwarded-proto') || 'https';
    const host = headerValue(request.headers, 'x-forwarded-host') || headerValue(request.headers, 'host');
    return `${proto}://${host}${request.url || '/'}`;
  }
}

function headerValue(headers, name) {
  if (typeof headers?.get === 'function') return headers.get(name) || '';
  const value = headers?.[name.toLowerCase()] || headers?.[name];
  return Array.isArray(value) ? value[0] || '' : value || '';
}

function normalizeBaseUrl(value) {
  try {
    const url = new URL(value);
    url.hash = '';
    url.search = '';
    url.pathname = url.pathname.replace(/\/+$/, '');
    return url.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
}

function add(findings, status, id, message, evidence = []) {
  findings.push({ status, id, message, evidence: evidence.filter(Boolean) });
}

function hasBlocker(findings) {
  return findings.some(finding => finding.status === 'blocker');
}

function summary(findings, extra = {}) {
  return {
    schemaVersion: 'collab-vercel-woodpecker-secret-sync/v1',
    ok: !hasBlocker(findings),
    blockers: findings.filter(finding => finding.status === 'blocker').length,
    warnings: findings.filter(finding => finding.status === 'warn').length,
    passes: findings.filter(finding => finding.status === 'pass').length,
    repository: REPOSITORY,
    syncedAt: new Date().toISOString(),
    ...extra,
    findings,
  };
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
