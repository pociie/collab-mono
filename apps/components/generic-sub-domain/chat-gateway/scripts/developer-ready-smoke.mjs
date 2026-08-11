import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const LOOPBACK_HOST = '127.0.0.1';
const HEALTH_TIMEOUT_MS = 20_000;
const PROCESS_TIMEOUT_MS = 20_000;
const SOCKET_TIMEOUT_MS = 20_000;
const DETERMINISTIC_PROMPT = 'developer-ready deterministic prompt';
const WORKSPACELESS_PROMPT = 'developer-ready workspace-independent communication prompt';
const SOCKET_REQUEST_REF_ID = 'developer-ready-socket-request';
const WORKSPACELESS_SOCKET_REQUEST_REF_ID = 'developer-ready-workspaceless-socket-request';
const TEST_OPAQUE_SESSION = 'developer-ready-session-cookie-0001';
const TEST_PRINCIPAL_ID = 'developer-ready-user';
const TEST_TEAM_ID = 'developer-ready-team';
const TEST_TRUSTED_ORIGIN = 'http://localhost:5173';
const TEST_SERVICE_IDENTITIES = JSON.stringify([
  {
    serviceId: 'developer-ready-admin',
    audience: 'admin',
    token: 'developer-ready-admin-test-token-0001',
    capabilities: ['team:read'],
  },
  {
    serviceId: 'developer-ready-board',
    audience: 'board',
    token: 'developer-ready-board-test-token-0001',
    capabilities: ['workspace:read'],
  },
]);

const packageRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const builtServer = path.join(packageRoot, 'dist', 'main.js');
const builtCli = path.join(packageRoot, 'dist', 'cli.js');

for (const entrypoint of [builtServer, builtCli]) {
  assert.ok(
    existsSync(entrypoint),
    `Missing ${entrypoint}; run the package build before developer-ready-smoke.`,
  );
}

let gateway;
let socket;
let teamServer;
let collabRoot;
let result;
const childOutput = [];

try {
  collabRoot = await mkdtemp(path.join(tmpdir(), 'collab-chat-gateway-smoke-'));
  teamServer = createTeamSettingsStub();
  const teamPort = await listenOnEphemeralLoopback(teamServer);
  const gatewayPort = await allocateEphemeralLoopbackPort();
  const deterministicEnv = {
    ...process.env,
    NODE_ENV: 'test',
    CHAT_PORT: String(gatewayPort),
    TEAM_SERVICE_URL: `http://${LOOPBACK_HOST}:${teamPort}`,
    COLLAB_ROOT: collabRoot,
    INIT_CWD: collabRoot,
    COLLAB_ROUTING_KNOWLEDGE_PROVIDER: 'none',
    COLLAB_AGENT_EXECUTION_DRIVER: 'unified',
    COLLAB_AGENT_EXECUTION_SURFACE: 'local_cli',
    COLLAB_CHAT_SERVICE_IDENTITIES_JSON: TEST_SERVICE_IDENTITIES,
    COLLAB_CHAT_TEST_SESSION: TEST_OPAQUE_SESSION,
    COLLAB_CHAT_TEST_PRINCIPAL_ID: TEST_PRINCIPAL_ID,
    COLLAB_CHAT_TEST_TEAM_ID: TEST_TEAM_ID,
    COLLAB_TRUSTED_ORIGINS: TEST_TRUSTED_ORIGIN,
    CHAT_GATEWAY_TEST_RUNTIME: '1',
  };

  gateway = spawn(process.execPath, [builtServer], {
    cwd: collabRoot,
    env: deterministicEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  collectOutput(gateway, childOutput, 'gateway');

  const health = await waitForHealth(gatewayPort, gateway);
  assert.deepEqual(health, { ok: true, service: 'chat-gateway' });

  const cli = await runProcess(
    process.execPath,
    [
      builtCli,
      '--content',
      DETERMINISTIC_PROMPT,
      '--team',
      'developer-ready-team',
      '--user',
      'developer-ready-user',
      '--provider',
      'test-runtime',
      '--model',
      'test-runtime-model',
      '--workspace',
      collabRoot,
      '--json',
    ],
    {
      cwd: collabRoot,
      env: deterministicEnv,
    },
  );
  assert.equal(cli.code, 0, `CLI failed:\n${cli.stderr}\n${cli.stdout}`);
  const cliEvents = jsonLines(cli.stdout);
  const cliReply = eventPayload(cliEvents, 'chat_reply');
  assert.match(String(cliReply.content), /model=test-runtime-model/);
  assert.match(
    String(cliReply.content),
    new RegExp(`prompt=${escapeRegExp(DETERMINISTIC_PROMPT)}`),
  );
  assertRequestRefContinuity(cliEvents);

  const workspacelessCli = await runProcess(
    process.execPath,
    [
      builtCli,
      '--content',
      WORKSPACELESS_PROMPT,
      '--team',
      'developer-ready-team',
      '--user',
      'developer-ready-user',
      '--provider',
      'test-runtime',
      '--model',
      'test-runtime-model',
      '--json',
    ],
    {
      cwd: collabRoot,
      env: deterministicEnv,
    },
  );
  assert.equal(
    workspacelessCli.code,
    0,
    `Workspace-independent CLI failed:\n${workspacelessCli.stderr}\n${workspacelessCli.stdout}`,
  );
  const workspacelessCliEvents = jsonLines(workspacelessCli.stdout);
  const workspacelessCliReply = eventPayload(workspacelessCliEvents, 'chat_reply');
  assert.match(String(workspacelessCliReply.content), /model=test-runtime-model/);
  assert.match(
    String(workspacelessCliReply.content),
    new RegExp(`prompt=${escapeRegExp(WORKSPACELESS_PROMPT)}`),
  );
  assertRequestRefContinuity(workspacelessCliEvents);

  const workspaceSocketFailure = await captureSocketPromptFailure({
    port: gatewayPort,
    workspacePath: collabRoot,
    requestRefId: SOCKET_REQUEST_REF_ID,
    content: 'developer-ready socket prompt',
  });
  assert.match(workspaceSocketFailure.message, /resource\.not-found/);

  const workspacelessSocketResult = await runSocketPrompt({
    port: gatewayPort,
    requestRefId: WORKSPACELESS_SOCKET_REQUEST_REF_ID,
    content: 'developer-ready workspace-independent socket prompt',
  });
  socket = workspacelessSocketResult.socket;
  assert.equal(
    workspacelessSocketResult.orchestratorRequestRefId,
    WORKSPACELESS_SOCKET_REQUEST_REF_ID,
  );
  assert.equal(workspacelessSocketResult.reply.requestRef?.id, WORKSPACELESS_SOCKET_REQUEST_REF_ID);
  assert.match(String(workspacelessSocketResult.reply.content), /model=test-runtime-model/);
  assert.match(
    String(workspacelessSocketResult.reply.content),
    /prompt=developer-ready workspace-independent socket prompt/,
  );

  result = {
    status: 'passed',
    loopbackHost: LOOPBACK_HOST,
    ports: {
      gateway: gatewayPort,
      teamSettings: teamPort,
    },
    assertions: {
      health: true,
      deterministicCliReply: true,
      cliRequestRefContinuity: true,
      workspacelessCliReply: true,
      workspacelessCliRequestRefContinuity: true,
      socketIoProtocolHandshake: true,
      workspaceSocketRejected: true,
      workspacelessSocketTerminalReply: true,
      workspacelessSocketRequestRefContinuity: true,
    },
  };
} catch (error) {
  if (childOutput.length > 0) {
    process.stderr.write(`${childOutput.join('')}\n`);
  }
  throw error;
} finally {
  await closeWebSocket(socket);
  await terminateChild(gateway);
  await closeServer(teamServer);
  await removeTemporaryRoot(collabRoot);
}

assert.ok(result);
assert.ok(!gateway || gateway.exitCode !== null || gateway.signalCode !== null);
assert.equal(teamServer?.listening, false);
assert.ok(!socket || socket.readyState === WebSocket.CLOSED);
assert.ok(!collabRoot || !existsSync(collabRoot));
process.stdout.write(
  `${JSON.stringify(
    {
      ...result,
      assertions: {
        ...result.assertions,
        cleanup: true,
      },
    },
    null,
    2,
  )}\n`,
);

function createTeamSettingsStub() {
  return createServer((request, response) => {
    if (!isLoopbackAddress(request.socket.remoteAddress)) {
      response.statusCode = 403;
      response.end(JSON.stringify({ error: 'loopback_only' }));
      return;
    }
    const requestUrl = new URL(request.url ?? '/', `http://${LOOPBACK_HOST}`);
    response.setHeader('content-type', 'application/json');
    if (requestUrl.pathname === '/auth/session') {
      if (request.headers.cookie !== `collab_session=${TEST_OPAQUE_SESSION}`) {
        response.statusCode = 401;
        response.end(JSON.stringify({ authenticated: false }));
        return;
      }
      response.end(
        JSON.stringify({
          authenticated: true,
          user: { userId: TEST_PRINCIPAL_ID },
          memberships: [{ teamId: TEST_TEAM_ID, role: 'member', projectIds: [] }],
          expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
        }),
      );
      return;
    }
    if (requestUrl.pathname === '/team/agent-settings') {
      response.end(
        JSON.stringify({
          defaultModel: 'test-runtime-model',
          modelProviders: [
            {
              id: 'test-runtime',
              kind: 'openai',
              models: ['test-runtime-model'],
            },
          ],
          entries: [],
          declarations: [],
        }),
      );
      return;
    }
    if (requestUrl.pathname === '/team/personal-agent-settings') {
      response.end(JSON.stringify({ modelAuth: [] }));
      return;
    }
    response.statusCode = 404;
    response.end(JSON.stringify({ error: 'not_found' }));
  });
}

async function listenOnEphemeralLoopback(server) {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, LOOPBACK_HOST, () => {
      server.off('error', reject);
      resolve();
    });
  });
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  return address.port;
}

async function allocateEphemeralLoopbackPort() {
  const server = createServer();
  const port = await listenOnEphemeralLoopback(server);
  await closeServer(server);
  return port;
}

function collectOutput(child, output, label) {
  child.stdout?.on('data', chunk => output.push(`[${label}:stdout] ${chunk}`));
  child.stderr?.on('data', chunk => output.push(`[${label}:stderr] ${chunk}`));
}

async function waitForHealth(port, child) {
  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  const url = `http://${LOOPBACK_HOST}:${port}/health`;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Chat Gateway exited before health check with code ${child.exitCode}.`);
    }
    try {
      const response = await fetch(url);
      if (response.ok) return await response.json();
    } catch {
      // The child may still be binding its loopback socket.
    }
    await delay(100);
  }
  throw new Error(`Timed out waiting for ${url}.`);
}

async function runProcess(command, args, options) {
  const child = spawn(command, args, {
    ...options,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  child.stdout.on('data', chunk => {
    stdout += chunk;
  });
  child.stderr.on('data', chunk => {
    stderr += chunk;
  });
  const timeout = setTimeout(() => child.kill('SIGKILL'), PROCESS_TIMEOUT_MS);
  try {
    const [code, signal] = await once(child, 'exit');
    return { code, signal, stdout, stderr };
  } finally {
    clearTimeout(timeout);
  }
}

function jsonLines(output) {
  return output
    .split(/\r?\n/)
    .filter(Boolean)
    .map(line => JSON.parse(line));
}

function eventPayload(events, eventName) {
  const event = events.find(candidate => candidate.event === eventName);
  assert.ok(
    event,
    `Expected ${eventName}; observed ${events
      .map(candidate => `${candidate.event}:${JSON.stringify(candidate.payload)}`)
      .join(', ')}`,
  );
  return event.payload;
}

function assertRequestRefContinuity(events) {
  const terminalReply = eventPayload(events, 'chat_reply');
  const requestRefId = terminalReply.requestRef?.id;
  assert.equal(typeof requestRefId, 'string');
  const eventsWithRequestRef = events.filter(event => event.payload?.requestRef?.id);
  assert.ok(eventsWithRequestRef.length > 1);
  for (const event of eventsWithRequestRef) {
    assert.equal(event.payload.requestRef.id, requestRefId);
  }
}

async function runSocketPrompt({ port, workspacePath, requestRefId, content }) {
  const socket = new WebSocket(
    `ws://${LOOPBACK_HOST}:${port}/socket.io/?EIO=4&transport=websocket`,
    {
      headers: {
        cookie: `collab_session=${TEST_OPAQUE_SESSION}`,
        origin: TEST_TRUSTED_ORIGIN,
      },
    },
  );
  let namespaceConnected = false;
  let orchestratorRequestRefId;
  let socketStage = 'created';

  return await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.close();
      reject(new Error(`Timed out waiting for the Socket.IO terminal reply at ${socketStage}.`));
    }, SOCKET_TIMEOUT_MS);

    const fail = error => {
      clearTimeout(timeout);
      socket.close();
      reject(error);
    };

    socket.addEventListener('open', () => {
      socketStage = 'transport_open';
    });
    socket.addEventListener('error', event => {
      fail(new Error(`Socket.IO WebSocket transport failed at ${socketStage}: ${event.message}.`));
    });
    socket.addEventListener('close', event => {
      fail(new Error(`Socket.IO WebSocket closed before terminal reply with code ${event.code}.`));
    });
    socket.addEventListener('message', event => {
      try {
        const message = String(event.data);
        socketStage = `message_${message.slice(0, 16)}`;
        if (message === '2') {
          socket.send('3');
          return;
        }
        if (message.startsWith('0')) {
          socket.send('40/chat,');
          return;
        }
        if (message.startsWith('40/chat')) {
          if (namespaceConnected) return;
          namespaceConnected = true;
          socket.send(
            `42/chat,${JSON.stringify([
              'send_chat_prompt',
              {
                teamId: 'developer-ready-team',
                userId: 'developer-ready-user',
                content,
                providerId: 'test-runtime',
                model: 'test-runtime-model',
                ...(workspacePath === undefined ? {} : { workspacePath }),
                requestRef: {
                  id: requestRefId,
                  label: 'Developer-ready socket smoke',
                  excerpt: content,
                },
                history: [],
              },
            ])}`,
          );
          return;
        }
        if (message.startsWith('44/chat,')) {
          const failure = JSON.parse(message.slice('44/chat,'.length));
          fail(new Error(`Socket.IO namespace rejected: ${String(failure?.message ?? 'unknown')}`));
          return;
        }
        if (!message.startsWith('42/chat,')) return;
        const [eventName, payload] = JSON.parse(message.slice('42/chat,'.length));
        if (eventName === 'chat_reply_error' || eventName === 'exception') {
          fail(
            new Error(
              `Socket prompt failed with ${eventName}: ${String(payload?.message ?? 'unknown')}`,
            ),
          );
          return;
        }
        if (eventName === 'orchestrator_run_started') {
          orchestratorRequestRefId = payload?.run?.requestRefId;
          return;
        }
        if (eventName === 'chat_reply') {
          clearTimeout(timeout);
          resolve({
            socket,
            reply: payload,
            orchestratorRequestRefId,
          });
        }
      } catch (error) {
        fail(error);
      }
    });
  });
}

async function captureSocketPromptFailure(input) {
  try {
    const unexpected = await runSocketPrompt(input);
    await closeWebSocket(unexpected.socket);
    throw new Error('Expected the workspace-bearing socket prompt to be rejected.');
  } catch (error) {
    assert.ok(error instanceof Error);
    return error;
  }
}

async function terminateChild(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const gracefulExit = once(child, 'exit');
  child.kill('SIGTERM');
  const exited = await Promise.race([
    gracefulExit.then(() => true),
    delay(2_000).then(() => false),
  ]);
  if (exited) return;
  const forcedExit = once(child, 'exit');
  child.kill('SIGKILL');
  await forcedExit;
}

async function closeServer(server) {
  if (!server?.listening) return;
  await new Promise((resolve, reject) => {
    server.close(error => {
      if (error) reject(error);
      else resolve();
    });
  });
}

async function closeWebSocket(socket) {
  if (!socket || socket.readyState === WebSocket.CLOSED) return;
  const closed = new Promise(resolve => {
    socket.addEventListener('close', resolve, { once: true });
  });
  if (socket.readyState < WebSocket.CLOSING) socket.close();
  await Promise.race([closed, delay(2_000)]);
}

async function removeTemporaryRoot(root) {
  if (!root) return;
  await rm(root, { recursive: true, force: true });
}

function isLoopbackAddress(address) {
  return address === LOOPBACK_HOST || address === '::1' || address === `::ffff:${LOOPBACK_HOST}`;
}

function delay(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds));
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
