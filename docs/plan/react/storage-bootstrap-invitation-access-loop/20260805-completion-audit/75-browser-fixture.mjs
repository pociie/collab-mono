#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const LOOPBACK_HOST = '127.0.0.1';
const DEFAULT_PORT = 3399;
const DEFAULT_WORKSPACE_PORT = 3400;
const MAX_REQUEST_BYTES = 64 * 1024;
const MANIFEST_URL = new URL('./76-browser-matrix-manifest.json', import.meta.url);

const manifest = JSON.parse(await readFile(MANIFEST_URL, 'utf8'));
const payloads = manifest.fixturePayloadCatalog;
const knownScenarios = new Set(Object.keys(manifest.scenarioCatalog));
const invitationTransitions = new Map();
const pendingDelayMs = boundedInteger(
  process.env.COLLAB_BROWSER_FIXTURE_DELAY_MS,
  4_000,
  250,
  30_000,
);
const rscDelayMs = boundedInteger(process.env.COLLAB_BROWSER_FIXTURE_RSC_DELAY_MS, 0, 0, 30_000);
const ports = parsePorts(
  process.env.COLLAB_BROWSER_FIXTURE_PORTS ??
    process.env.COLLAB_BROWSER_FIXTURE_PORT ??
    String(DEFAULT_PORT),
);
const workspacePort = boundedInteger(
  process.env.COLLAB_BROWSER_FIXTURE_WORKSPACE_PORT,
  manifest.fixture.workspacePort ?? DEFAULT_WORKSPACE_PORT,
  1024,
  65535,
);

function boundedInteger(raw, fallback, minimum, maximum) {
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new TypeError(`Expected an integer from ${minimum} through ${maximum}.`);
  }
  return value;
}

function parsePorts(raw) {
  const values = [
    ...new Set(
      raw
        .split(',')
        .map(value => value.trim())
        .filter(Boolean),
    ),
  ];
  if (values.length === 0) throw new TypeError('At least one loopback port is required.');
  return values.map(value => boundedInteger(value, DEFAULT_PORT, 1024, 65535));
}

function scenarioFrom(request, url) {
  const candidates = [
    url.searchParams.get('fixture'),
    headerValue(request.headers['x-collab-fixture']),
    fixtureFromReferrer(request.headers.referer),
    fixtureFromCookie(request.headers.cookie),
  ];
  const selected = candidates.find(candidate => candidate && knownScenarios.has(candidate));
  return selected ?? 'vp-01';
}

function headerValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function fixtureFromReferrer(referrer) {
  if (!referrer) return undefined;
  try {
    return new URL(referrer).searchParams.get('fixture') ?? undefined;
  } catch {
    return undefined;
  }
}

function fixtureFromCookie(cookieHeader) {
  if (!cookieHeader) return undefined;
  for (const pair of cookieHeader.split(';')) {
    const [name, ...rest] = pair.trim().split('=');
    if (name === 'collab_fixture') return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

function profileFor(scenario) {
  return manifest.scenarioCatalog[scenario] ?? manifest.scenarioCatalog['vp-01'];
}

function payload(ref) {
  const selected = payloads[ref];
  if (!selected) throw new TypeError(`Unknown fixture payload reference: ${ref}`);
  return selected;
}

function responseHeaders(request, contentType = 'application/json; charset=utf-8') {
  const origin = headerValue(request.headers.origin);
  const allowedOrigin = manifest.fixture.allowedBrowserOrigins.includes(origin)
    ? origin
    : undefined;
  return {
    'cache-control': 'no-store, max-age=0',
    'content-type': contentType,
    'cross-origin-resource-policy': 'same-site',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'x-content-type-options': 'nosniff',
    ...(allowedOrigin
      ? {
          'access-control-allow-origin': allowedOrigin,
          'access-control-allow-credentials': 'true',
          vary: 'Origin',
        }
      : {}),
  };
}

function sendJson(request, response, status, body, extraHeaders = {}) {
  response.writeHead(status, { ...responseHeaders(request), ...extraHeaders });
  response.end(JSON.stringify(body));
}

function sendEmpty(request, response, status, extraHeaders = {}) {
  response.writeHead(status, { ...responseHeaders(request), ...extraHeaders });
  response.end();
}

function sendEmptyRsc(request, response) {
  response.writeHead(200, responseHeaders(request, 'text/x-component; charset=utf-8'));
  response.end('0:null\n');
}

function sendPayload(request, response, ref, options = {}) {
  const selected = payload(ref);
  const deliver = () =>
    sendJson(request, response, selected.status, selected.body, options.headers);
  if (options.delay) {
    setTimeout(deliver, pendingDelayMs);
    return;
  }
  deliver();
}

async function discardRequestBody(request) {
  let received = 0;
  for await (const chunk of request) {
    received += chunk.length;
    if (received > MAX_REQUEST_BYTES) throw new FixtureRequestError(413, 'request.too-large');
  }
}

class FixtureRequestError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

function safeErrorRef(status) {
  if (status === 413) return 'error.request-too-large';
  return 'error.not-found';
}

function authenticatedSessionRef(profile, scenario) {
  if (
    profile.principal === 'invited-member' &&
    invitationTransitions.get(scenario)?.accepted === true
  ) {
    return 'session.invited-member';
  }
  return profile.sessionRef;
}

function setupRef(profile) {
  return profile.setupRef ?? 'setup.storage-default';
}

function personalSettingsRef(profile) {
  return profile.personalSettingsRef ?? 'personal-settings.not-found';
}

function navigationRef(profile) {
  return profile.navigationRef ?? 'navigation.allowed';
}

function dashboardRef(profile) {
  return profile.dashboardRef ?? 'dashboard.allowed';
}

function storageAllowed(profile) {
  return profile.principal === 'storage-admin' || profile.principal === 'owner-storage';
}

function teamAdministrationAllowed(profile) {
  return profile.principal === 'owner' || profile.principal === 'owner-storage';
}

async function handleRequest(request, response) {
  const url = new URL(request.url ?? '/', `http://${LOOPBACK_HOST}`);
  const scenario = scenarioFrom(request, url);
  const profile = profileFor(scenario);
  const method = request.method ?? 'GET';
  const origin = headerValue(request.headers.origin);

  process.stdout.write(
    `${JSON.stringify({
      event: 'fixture-request',
      method,
      pathname: url.pathname,
      localPort: request.socket.localPort,
      scenario,
    })}\n`,
  );

  if (method === 'OPTIONS') {
    return sendEmpty(request, response, 204, {
      'access-control-allow-headers': 'content-type, x-collab-fixture',
      'access-control-allow-methods': 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS',
    });
  }

  if (
    method !== 'GET' &&
    method !== 'HEAD' &&
    origin &&
    !manifest.fixture.allowedBrowserOrigins.includes(origin)
  ) {
    return sendPayload(request, response, 'error.forbidden');
  }

  if (method !== 'GET' && method !== 'HEAD') await discardRequestBody(request);

  if (method === 'GET' && url.pathname === '/') {
    return sendJson(request, response, 200, {
      fixture: 'collab-browser-visual-matrix',
      scenario,
      manifest: '/__fixture/manifest',
      health: '/__fixture/health',
    });
  }
  if (method === 'GET' && url.pathname === '/__fixture/health') {
    return sendJson(request, response, 200, {
      ok: true,
      fixture: 'collab-browser-visual-matrix',
      schemaVersion: manifest.schemaVersion,
    });
  }
  if (method === 'GET' && url.pathname === '/__fixture/manifest') {
    return sendJson(request, response, 200, manifest);
  }
  if (method === 'POST' && url.pathname === '/__fixture/reset') {
    invitationTransitions.delete(scenario);
    return sendEmpty(request, response, 204);
  }

  if (method === 'GET' && url.pathname === '/bootstrap/status') {
    return sendPayload(request, response, profile.bootstrapStatusRef, {
      delay: profile.delayBootstrapStatus === true,
    });
  }
  if (method === 'GET' && url.pathname === '/auth/session') {
    return sendPayload(request, response, authenticatedSessionRef(profile, scenario), {
      delay: profile.delaySession === true,
    });
  }
  if (method === 'GET' && url.pathname === '/bootstrap/setup') {
    return sendPayload(request, response, setupRef(profile), {
      delay: profile.delaySetup === true,
    });
  }
  if (method === 'POST' && url.pathname === '/bootstrap/unlock') {
    return sendPayload(request, response, profile.unlockRef ?? setupRef(profile), {
      delay: profile.delayUnlock === true,
      headers: {
        'set-cookie': `collab_fixture=${encodeURIComponent(scenario)}; Path=/; HttpOnly; SameSite=Strict`,
      },
    });
  }
  if (method === 'POST' && url.pathname === '/bootstrap/storage/test') {
    return sendPayload(request, response, profile.storageTestRef ?? 'storage.test-succeeded', {
      delay: profile.delayStorageTest === true,
    });
  }
  if (method === 'GET' && url.pathname === '/bootstrap/storage/schema') {
    return sendPayload(request, response, profile.schemaRef ?? 'schema.compatible');
  }
  if (method === 'POST' && url.pathname === '/bootstrap/storage/provision') {
    return sendPayload(request, response, profile.provisionRef ?? 'setup.team-ready', {
      delay: profile.delayProvision === true,
    });
  }
  if (method === 'POST' && url.pathname === '/bootstrap/team') {
    return sendPayload(request, response, profile.teamSubmitRef ?? 'operation.prepared', {
      delay: profile.delayTeamSubmit === true,
    });
  }
  if (method === 'POST' && url.pathname === '/bootstrap/team/resume') {
    return sendPayload(request, response, profile.teamResumeRef ?? 'operation.prepared', {
      delay: profile.delayTeamResume === true,
    });
  }
  if (method === 'POST' && url.pathname === '/bootstrap/complete') {
    return sendPayload(request, response, profile.completeRef ?? 'error.completion-ambiguous', {
      delay: profile.delayComplete !== false,
    });
  }

  if (method === 'POST' && url.pathname === '/auth/invitations/redeem') {
    if (profile.invitationOutcome === 'accepted') {
      invitationTransitions.set(scenario, { accepted: true });
      return sendPayload(request, response, 'invitation.accepted', {
        delay: profile.delayInvitation === true,
      });
    }
    return sendPayload(request, response, 'error.invitation-generic', {
      delay: profile.delayInvitation === true,
    });
  }
  if (method === 'GET' && url.pathname === '/auth/users') {
    return profile.devPicker === true
      ? sendPayload(request, response, 'auth-users.fixture')
      : sendPayload(request, response, 'error.not-found');
  }
  if (method === 'POST' && url.pathname === '/auth/login') {
    return profile.devPicker === true
      ? sendPayload(request, response, 'session.member')
      : sendPayload(request, response, 'error.not-found');
  }
  if (method === 'POST' && url.pathname === '/auth/logout') {
    return sendPayload(request, response, 'session.anonymous');
  }

  if (method === 'GET' && url.pathname === '/team/personal-settings') {
    return sendPayload(request, response, personalSettingsRef(profile), {
      delay: profile.delayPersonalSettings === true,
    });
  }
  if (method === 'PATCH' && url.pathname === '/team/personal-settings') {
    return sendPayload(request, response, 'personal-settings.member');
  }
  if (method === 'GET' && url.pathname === '/team/navigation') {
    return sendPayload(request, response, navigationRef(profile), {
      delay: profile.delayNavigation === true,
    });
  }
  if (method === 'GET' && url.pathname === '/team/dashboard-summary') {
    return sendPayload(request, response, dashboardRef(profile), {
      delay: profile.delayDashboard === true,
    });
  }

  if (method === 'GET' && url.pathname === '/workspace/project-snapshot') {
    return sendPayload(request, response, 'workspace.member', {
      delay: profile.delayWorkspace === true,
    });
  }
  if (method === 'GET' && url.pathname === '/workspace/revision') {
    return sendPayload(request, response, 'workspace.revision');
  }

  if (method === 'GET' && url.pathname === '/admin/storage/status') {
    return sendPayload(request, response, 'storage.health');
  }
  if (method === 'GET' && url.pathname === '/admin/storage') {
    if (!storageAllowed(profile)) return sendPayload(request, response, 'error.forbidden');
    const ref =
      request.socket.localPort === workspacePort
        ? 'storage.endpoint-workspace'
        : 'storage.endpoint-team';
    return sendPayload(request, response, ref);
  }
  if (url.pathname === '/admin/storage' || url.pathname.startsWith('/admin/storage/')) {
    if (!storageAllowed(profile)) return sendPayload(request, response, 'error.forbidden');
    if (method === 'GET') return sendPayload(request, response, 'storage.administration');
    return sendPayload(request, response, 'storage.safe-operation');
  }

  const membersMatch = url.pathname.match(/^\/admin\/teams\/[^/]+\/members(?:\/[^/]+)?$/);
  if (membersMatch) {
    if (!teamAdministrationAllowed(profile))
      return sendPayload(request, response, 'error.forbidden');
    return method === 'GET'
      ? sendPayload(request, response, 'team.members')
      : sendPayload(request, response, 'team.members');
  }
  const invitationsMatch = url.pathname.match(
    /^\/admin\/teams\/[^/]+\/invitations(?:\/[^/]+(?:\/(?:rotate|recover))?)?$/,
  );
  if (invitationsMatch) {
    if (!teamAdministrationAllowed(profile))
      return sendPayload(request, response, 'error.forbidden');
    if (method === 'GET') return sendPayload(request, response, 'team.invitations');
    if (method === 'DELETE') return sendEmpty(request, response, 204);
    return sendPayload(request, response, 'team.invitation-operation-safe');
  }

  if (method === 'GET' && /\.(?:rsc)$/.test(url.pathname)) {
    setTimeout(() => sendEmptyRsc(request, response), rscDelayMs);
    return;
  }

  return sendPayload(request, response, 'error.not-found');
}

function requestListener(request, response) {
  void handleRequest(request, response).catch(error => {
    const status = error instanceof FixtureRequestError ? error.status : 500;
    if (!response.headersSent) sendPayload(request, response, safeErrorRef(status));
    else response.end();
  });
}

const servers = ports.map(port => {
  const server = createServer(requestListener);
  server.on('clientError', (_error, socket) => {
    socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
  });
  server.listen(port, LOOPBACK_HOST, () => {
    process.stdout.write(`collab browser fixture ready on http://${LOOPBACK_HOST}:${port}\n`);
  });
  return server;
});

function closeServers() {
  for (const server of servers) server.close();
}

process.once('SIGINT', closeServers);
process.once('SIGTERM', closeServers);
