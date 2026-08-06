import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const LOOPBACK_HOST = '127.0.0.1';
const HEALTH_TIMEOUT_MS = 20_000;
const PROCESS_TIMEOUT_MS = 20_000;
const SOCKET_TIMEOUT_MS = 20_000;
const DETERMINISTIC_PROMPT = 'developer-ready deterministic prompt';
const WORKSPACELESS_PROMPT = '승인 여부가 필요한지 설명해줘';
const WORKSPACELESS_SOCKET_PROMPT = '정책 승인 여부가 필요한지 설명해줘';
const COMMUNICATION_MODEL = 'codex-mini-latest';
const SOCKET_REQUEST_REF_ID = 'developer-ready-socket-request';
const WORKSPACELESS_SOCKET_REQUEST_REF_ID = 'developer-ready-workspaceless-socket-request';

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
  const legacyGatewayPort = await allocateEphemeralLoopbackPort();
  const deterministicEnv = {
    ...process.env,
    NODE_ENV: 'test',
    TEAM_SERVICE_URL: `http://${LOOPBACK_HOST}:${teamPort}`,
    COLLAB_ROOT: collabRoot,
    INIT_CWD: collabRoot,
    COLLAB_ROUTING_KNOWLEDGE_PROVIDER: 'none',
    COLLAB_AGENT_EXECUTION_DRIVER: 'unified',
    COLLAB_AGENT_EXECUTION_SURFACE: 'local_cli',
    CHAT_GATEWAY_TEST_RUNTIME: '1',
  };
  const legacyEnv = {
    ...deterministicEnv,
    CHAT_PORT: String(legacyGatewayPort),
  };

  gateway = spawn(process.execPath, [builtServer], {
    cwd: collabRoot,
    env: legacyEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  collectOutput(gateway, childOutput, 'legacy-gateway');

  const legacyHealth = await waitForHealth(legacyGatewayPort, gateway);
  assert.deepEqual(legacyHealth, { ok: true, service: 'chat-gateway' });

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
      env: legacyEnv,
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
  assertLegacyExecutionEvents(cliEvents);

  const socketResult = await runSocketPrompt({
    port: legacyGatewayPort,
    workspacePath: collabRoot,
    requestRefId: SOCKET_REQUEST_REF_ID,
    content: 'developer-ready socket prompt',
  });
  socket = socketResult.socket;
  assert.equal(socketResult.orchestratorRequestRefId, SOCKET_REQUEST_REF_ID);
  assert.equal(socketResult.reply.requestRef?.id, SOCKET_REQUEST_REF_ID);
  assert.match(String(socketResult.reply.content), /model=test-runtime-model/);
  assert.match(String(socketResult.reply.content), /prompt=developer-ready socket prompt/);
  assertLegacyExecutionEvents(socketResult.events);

  await closeWebSocket(socket);
  socket = undefined;
  await terminateChild(gateway);
  gateway = undefined;

  const activationRootBefore = await directoryByteSnapshot(collabRoot);
  const activatedGatewayPort = await allocateEphemeralLoopbackPort();
  const activationEnv = {
    ...deterministicEnv,
    CHAT_PORT: String(activatedGatewayPort),
    COLLAB_PROMPT_RUN_COMMUNICATION_MODE: 'enabled',
  };
  gateway = spawn(process.execPath, [builtServer], {
    cwd: collabRoot,
    env: activationEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  collectOutput(gateway, childOutput, 'communication-gateway');

  const activatedHealth = await waitForHealth(activatedGatewayPort, gateway);
  assert.deepEqual(activatedHealth, { ok: true, service: 'chat-gateway' });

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
      env: activationEnv,
    },
  );
  assert.equal(
    workspacelessCli.code,
    0,
    `Workspace-independent CLI failed:\n${workspacelessCli.stderr}\n${workspacelessCli.stdout}`,
  );
  const workspacelessCliEvents = jsonLines(workspacelessCli.stdout);
  const workspacelessCliReply = eventPayload(workspacelessCliEvents, 'chat_reply');
  assert.match(String(workspacelessCliReply.content), new RegExp(`model=${COMMUNICATION_MODEL}`));
  assert.doesNotMatch(String(workspacelessCliReply.content), /model=test-runtime-model/);
  assert.match(
    String(workspacelessCliReply.content),
    new RegExp(`prompt=${escapeRegExp(WORKSPACELESS_PROMPT)}`),
  );
  assertRequestRefContinuity(workspacelessCliEvents);
  assertDirectCommunicationEvents(workspacelessCliEvents);

  const workspacelessSocketResult = await runSocketPrompt({
    port: activatedGatewayPort,
    requestRefId: WORKSPACELESS_SOCKET_REQUEST_REF_ID,
    content: WORKSPACELESS_SOCKET_PROMPT,
  });
  socket = workspacelessSocketResult.socket;
  assert.equal(
    workspacelessSocketResult.orchestratorRequestRefId,
    WORKSPACELESS_SOCKET_REQUEST_REF_ID,
  );
  assert.equal(workspacelessSocketResult.reply.requestRef?.id, WORKSPACELESS_SOCKET_REQUEST_REF_ID);
  assert.match(
    String(workspacelessSocketResult.reply.content),
    new RegExp(`model=${COMMUNICATION_MODEL}`),
  );
  assert.doesNotMatch(String(workspacelessSocketResult.reply.content), /model=test-runtime-model/);
  assert.match(
    String(workspacelessSocketResult.reply.content),
    new RegExp(`prompt=${escapeRegExp(WORKSPACELESS_SOCKET_PROMPT)}`),
  );
  assertDirectCommunicationEvents(workspacelessSocketResult.events);

  await closeWebSocket(socket);
  socket = undefined;
  await terminateChild(gateway);
  gateway = undefined;
  const activationRootAfter = await directoryByteSnapshot(collabRoot);
  assert.deepEqual(activationRootAfter, activationRootBefore);

  result = {
    status: 'passed',
    loopbackHost: LOOPBACK_HOST,
    ports: {
      legacyGateway: legacyGatewayPort,
      activatedGateway: activatedGatewayPort,
      teamSettings: teamPort,
    },
    assertions: {
      health: true,
      deterministicCliReply: true,
      cliRequestRefContinuity: true,
      workspacelessCliReply: true,
      workspacelessCliRequestRefContinuity: true,
      socketIoProtocolHandshake: true,
      socketTerminalReply: true,
      socketRequestRefContinuity: true,
      workspacelessSocketTerminalReply: true,
      workspacelessSocketRequestRefContinuity: true,
      workspacelessCommunicationCatalogModel: true,
      workspacelessCommunicationDirectTopology: true,
      temporaryRootByteStability: true,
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
    if (requestUrl.pathname === '/team/agent-settings') {
      response.end(
        JSON.stringify({
          defaultModel: 'test-runtime-model',
          modelProviders: [
            {
              id: 'test-runtime',
              kind: 'openai',
              models: ['test-runtime-model', COMMUNICATION_MODEL],
            },
          ],
          entries: [],
          declarations: [],
        }),
      );
      return;
    }
    if (requestUrl.pathname === '/team/personal-agent-settings') {
      response.end(
        JSON.stringify({
          modelAuth: [
            {
              providerId: 'test-runtime',
              connectionMethod: 'apiKey',
              authenticated: true,
              apiKey: 'developer-ready-test-api-key',
            },
          ],
        }),
      );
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

function eventsNamed(events, eventName) {
  return events.filter(candidate => candidate.event === eventName);
}

function assertSingleOrchestratorRun(events) {
  const terminalReply = eventPayload(events, 'chat_reply');
  const requestRefId = terminalReply.requestRef?.id;
  const orchestratorStarts = eventsNamed(events, 'orchestrator_run_started');
  assert.equal(orchestratorStarts.length, 1);
  assert.equal(orchestratorStarts[0]?.payload?.run?.requestRefId, requestRefId);

  const orchestratorRuns = events
    .filter(candidate => candidate.event.startsWith('orchestrator_run_'))
    .map(candidate => candidate.payload?.run)
    .filter(Boolean);
  assert.ok(orchestratorRuns.length > 0);
  assert.equal(new Set(orchestratorRuns.map(run => run.id)).size, 1);
  for (const run of orchestratorRuns) {
    assert.equal(run.requestRefId, requestRefId);
  }
}

function assertSingleSuccessfulTerminal(events) {
  assert.equal(eventsNamed(events, 'chat_reply').length, 1);
  assert.equal(eventsNamed(events, 'chat_reply_error').length, 0);
}

function assertLegacyExecutionEvents(events) {
  assertRequestRefContinuity(events);
  assertSingleOrchestratorRun(events);
  assertSingleSuccessfulTerminal(events);
  assert.ok(eventsNamed(events, 'sub_agent_run_started').length > 0);
}

function assertDirectCommunicationEvents(events) {
  assertRequestRefContinuity(events);
  assertSingleOrchestratorRun(events);
  assertSingleSuccessfulTerminal(events);
  assert.equal(eventsNamed(events, 'chat_reply_started').length, 1);
  assert.equal(eventsNamed(events, 'chat_reasoning_delta').length, 1);
  assert.equal(eventsNamed(events, 'chat_reply_delta').length, 1);
  assert.equal(eventsNamed(events, 'sub_agent_run_started').length, 0);
  assert.equal(eventsNamed(events, 'sub_agent_run_updated').length, 0);
  for (const event of events) {
    assert.doesNotMatch(event.event, /approval|coordination|workspace/i);
  }
}

async function runSocketPrompt({ port, workspacePath, requestRefId, content }) {
  const socket = new WebSocket(
    `ws://${LOOPBACK_HOST}:${port}/socket.io/?EIO=4&transport=websocket`,
  );
  let namespaceConnected = false;
  let orchestratorRequestRefId;
  const events = [];

  return await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.close();
      reject(new Error('Timed out waiting for the Socket.IO terminal reply.'));
    }, SOCKET_TIMEOUT_MS);

    const fail = error => {
      clearTimeout(timeout);
      socket.close();
      reject(error);
    };

    socket.addEventListener('error', () => {
      fail(new Error('Socket.IO WebSocket transport failed.'));
    });
    socket.addEventListener('message', event => {
      try {
        const message = String(event.data);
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
        if (!message.startsWith('42/chat,')) return;
        const [eventName, payload] = JSON.parse(message.slice('42/chat,'.length));
        events.push({ event: eventName, payload });
        if (eventName === 'chat_reply_error') {
          fail(new Error(`Socket prompt failed: ${JSON.stringify(payload)}`));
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
            events,
          });
        }
      } catch (error) {
        fail(error);
      }
    });
  });
}

async function directoryByteSnapshot(root) {
  const snapshot = [];

  async function visit(directory, relativeRoot) {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((left, right) => {
      if (left.name < right.name) return -1;
      if (left.name > right.name) return 1;
      return 0;
    });

    for (const entry of entries) {
      const relativePath = relativeRoot ? `${relativeRoot}/${entry.name}` : entry.name;
      const absolutePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        snapshot.push({ kind: 'directory', path: relativePath });
        await visit(absolutePath, relativePath);
        continue;
      }
      if (entry.isFile()) {
        const bytes = await readFile(absolutePath);
        snapshot.push({ kind: 'file', path: relativePath, bytes: bytes.toString('base64') });
        continue;
      }
      snapshot.push({ kind: 'other', path: relativePath });
    }
  }

  await visit(root, '');
  return snapshot;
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
