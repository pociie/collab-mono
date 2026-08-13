import assert from 'node:assert/strict';
import test from 'node:test';
import {
  serviceProcessEnv,
  withLocalSmokeReportingAuthority,
  withLocalSmokeServiceIdentities,
} from './local-service-common.mjs';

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
