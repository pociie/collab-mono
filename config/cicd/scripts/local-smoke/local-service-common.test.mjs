import assert from 'node:assert/strict';
import test from 'node:test';
import {
  expandServiceSelection,
  isOwnedServiceProcess,
  parseServiceSelection,
  processStartedAt,
  serviceProcessEnv,
  withLocalSmokeInternalServiceIdentity,
  withLocalSmokeReportingAuthority,
  withLocalSmokeServiceIdentities,
} from './local-service-common.mjs';

test('binds process ownership to its workspace, executable, and start time', () => {
  const startedAt = processStartedAt(process.pid);
  const service = {
    pid: process.pid,
    command: [process.execPath],
    processStartedAt: startedAt,
  };

  assert.notEqual(startedAt, '');
  assert.equal(isOwnedServiceProcess({ workspaceRoot: process.cwd() }, service), true);
  assert.equal(
    isOwnedServiceProcess(
      { workspaceRoot: process.cwd() },
      { ...service, processStartedAt: 'stale' },
    ),
    false,
  );
});

test('projects the deployment target port into a service port environment variable', () => {
  const runtimeEnv = { CHAT_PORT: '3001', OTHER: 'preserved' };
  assert.deepEqual(serviceProcessEnv(runtimeEnv, { port: 3301, portEnv: 'CHAT_PORT' }), {
    CHAT_PORT: '3301',
    OTHER: 'preserved',
  });
  assert.equal(runtimeEnv.CHAT_PORT, '3001');
});

test('preserves the runtime environment when a service has no port environment variable', () => {
  const runtimeEnv = { OTHER: 'preserved' };
  assert.equal(serviceProcessEnv(runtimeEnv, { port: 5173 }), runtimeEnv);
});

test('projects deployment target chat and reporting origins into the web process environment', () => {
  const runtimeEnv = {
    COLLAB_CHAT_HTTP_ORIGIN: 'http://localhost:3001',
    COLLAB_REPORT_HTTP_ORIGIN: 'http://localhost:3004',
    COLLAB_REPORT_RSC_ORIGIN: 'http://localhost:13004',
    OTHER: 'preserved',
  };
  const target = {
    services: [
      { id: 'web', url: 'http://127.0.0.1:5173' },
      { id: 'chat', url: 'http://127.0.0.1:3301/internal/path' },
      { id: 'report', url: 'http://127.0.0.1:3404/report' },
      { id: 'report-rsc', url: 'http://127.0.0.1:13404/health' },
    ],
  };

  assert.deepEqual(serviceProcessEnv(runtimeEnv, { id: 'web', port: 5173 }, target), {
    COLLAB_CHAT_HTTP_ORIGIN: 'http://127.0.0.1:3301',
    COLLAB_REPORT_HTTP_ORIGIN: 'http://127.0.0.1:3404',
    COLLAB_REPORT_RSC_ORIGIN: 'http://127.0.0.1:13404',
    OTHER: 'preserved',
  });
  assert.equal(runtimeEnv.COLLAB_CHAT_HTTP_ORIGIN, 'http://localhost:3001');
  assert.equal(runtimeEnv.COLLAB_REPORT_HTTP_ORIGIN, 'http://localhost:3004');
  assert.equal(runtimeEnv.COLLAB_REPORT_RSC_ORIGIN, 'http://localhost:13004');
});

test('rejects a web start when a required deployment target service URL is unavailable or unsafe', () => {
  assert.throws(
    () => serviceProcessEnv({}, { id: 'web', port: 5173 }, { services: [] }),
    /must define a chat service URL/,
  );
  assert.throws(
    () =>
      serviceProcessEnv(
        {},
        { id: 'web', port: 5173 },
        {
          services: [
            { id: 'chat', url: 'http://127.0.0.1:3301' },
            { id: 'report', url: 'grpc:\/\/127.0.0.1:5001' },
            { id: 'report-rsc', url: 'http://127.0.0.1:13004' },
          ],
        },
      ),
    /report service URL must use HTTP\(S\)/,
  );
});

test('provisions matching least-privilege identities for profiles containing chat', () => {
  const tokens = ['a'.repeat(43), 'b'.repeat(43)];
  const result = withLocalSmokeServiceIdentities({}, ['chat'], () => tokens.shift());
  const chat = JSON.parse(result.COLLAB_CHAT_SERVICE_IDENTITIES_JSON);
  const admin = JSON.parse(result.COLLAB_ADMIN_SERVICE_IDENTITIES_JSON);
  const board = JSON.parse(result.COLLAB_BOARD_SERVICE_IDENTITIES_JSON);

  assert.deepEqual(chat, [admin[0], board[0]]);
  assert.deepEqual(admin[0].capabilities, ['team:read']);
  assert.deepEqual(board[0].capabilities, ['workspace:read']);
  assert.equal(admin[0].token, 'a'.repeat(43));
  assert.equal(board[0].token, 'b'.repeat(43));
});

test('does not provision identities when chat is outside the selected profile', () => {
  const env = { EXISTING: 'value' };
  assert.equal(withLocalSmokeServiceIdentities(env, ['web']), env);
});

test('preserves a complete explicit identity configuration', () => {
  const env = {
    COLLAB_CHAT_SERVICE_IDENTITIES_JSON: 'chat',
    COLLAB_ADMIN_SERVICE_IDENTITIES_JSON: 'admin',
    COLLAB_BOARD_SERVICE_IDENTITIES_JSON: 'board',
  };
  assert.equal(withLocalSmokeServiceIdentities(env, ['chat']), env);
});

test('rejects partial identity configuration instead of mixing credentials', () => {
  assert.throws(
    () =>
      withLocalSmokeServiceIdentities({ COLLAB_CHAT_SERVICE_IDENTITIES_JSON: 'configured' }, [
        'chat',
      ]),
    /must be configured together/,
  );
});

test('provisions a least-privilege reporting identity for profiles containing report', () => {
  const result = withLocalSmokeReportingAuthority({}, ['report'], () => 'r'.repeat(43));
  assert.deepEqual(JSON.parse(result.COLLAB_REPORTING_SERVICE_IDENTITIES_JSON), [
    {
      serviceId: 'local-smoke-report-reader',
      token: 'r'.repeat(43),
      capabilities: ['report:read'],
    },
  ]);
});

test('preserves explicit reporting authority and profiles without report', () => {
  const configured = { COLLAB_REPORTING_SERVICE_IDENTITIES_JSON: 'configured' };
  assert.equal(withLocalSmokeReportingAuthority(configured, ['report']), configured);
  const unrelated = { OTHER: 'value' };
  assert.equal(withLocalSmokeReportingAuthority(unrelated, ['web']), unrelated);
});

test('provisions one internal identity only when team and workspace restart together', () => {
  const result = withLocalSmokeInternalServiceIdentity(
    { OTHER: 'preserved' },
    ['workspace', 'team'],
    () => 'i'.repeat(43),
  );
  assert.deepEqual(result, {
    OTHER: 'preserved',
    COLLAB_INTERNAL_SERVICE_TOKEN: 'i'.repeat(43),
  });
  const unrelated = { OTHER: 'preserved' };
  assert.equal(withLocalSmokeInternalServiceIdentity(unrelated, ['web']), unrelated);
});

test('normalizes explicit service selections and expands atomic restart groups', () => {
  assert.deepEqual(parseServiceSelection('web, team,web'), ['web', 'team']);
  assert.deepEqual(parseServiceSelection(undefined), []);

  const target = {
    services: [
      { id: 'web' },
      { id: 'workspace' },
      { id: 'workspace-rsc' },
      { id: 'team' },
      { id: 'team-rsc' },
      { id: 'chat' },
      { id: 'chat-rsc' },
      { id: 'report' },
      { id: 'report-rsc' },
    ],
    restartGroups: [
      {
        id: 'session-authority',
        services: ['workspace', 'workspace-rsc', 'team', 'team-rsc', 'chat', 'chat-rsc'],
      },
      { id: 'reporting-runtime', services: ['web', 'report', 'report-rsc'] },
    ],
  };

  assert.deepEqual(expandServiceSelection(target, ['team-rsc']), [
    'workspace',
    'workspace-rsc',
    'team',
    'team-rsc',
    'chat',
    'chat-rsc',
  ]);
  assert.deepEqual(expandServiceSelection(target, ['report']), ['web', 'report', 'report-rsc']);
  assert.deepEqual(expandServiceSelection(target, ['web']), ['web', 'report', 'report-rsc']);
});
