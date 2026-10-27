import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LOOPBACK_HOST = '127.0.0.1';
const HEALTH_TIMEOUT_MS = 20_000;
const SOCKET_TIMEOUT_MS = 180_000;
const TEST_OPAQUE_SESSION = 'live-codex-canary-session-cookie-0001';
const TEST_PRINCIPAL_ID = 'live-codex-canary-user';
const TEST_TEAM_ID = 'live-codex-canary-team';
const TEST_TRUSTED_ORIGIN = 'http://localhost:5173';
const MODEL = process.env['COLLAB_LIVE_CODEX_MODEL']?.trim() || 'gpt-6.1-sol';
const SERVICE_IDENTITIES = JSON.stringify([
  {
    serviceId: 'live-canary-admin',
    audience: 'admin',
    token: 'live-canary-admin-token-value-00000001',
    capabilities: ['team:read'],
  },
  {
    serviceId: 'live-canary-board',
    audience: 'board',
    token: 'live-canary-board-token-value-00000001',
    capabilities: ['workspace:read'],
  },
]);

assert.equal(
  process.env['COLLAB_LIVE_CODEX_CANARY'],
  '1',
  'Set COLLAB_LIVE_CODEX_CANARY=1 to acknowledge a real Codex CLI invocation.',
);

const directPrompts = [
  requiredRuntimeText('COLLAB_LIVE_CODEX_CANARY_DIRECT_PROMPT_1'),
  requiredRuntimeText('COLLAB_LIVE_CODEX_CANARY_DIRECT_PROMPT_2'),
];
const documentPrompt = requiredRuntimeText('COLLAB_LIVE_CODEX_CANARY_DOCUMENT_PROMPT');
const documentTitle = requiredRuntimeText('COLLAB_LIVE_CODEX_CANARY_DOCUMENT_TITLE');
const expectedMissionCount = optionalPositiveInteger(
  'COLLAB_LIVE_CODEX_CANARY_EXPECTED_MISSION_COUNT',
);
const expectedGoalCount = optionalPositiveInteger('COLLAB_LIVE_CODEX_CANARY_EXPECTED_GOAL_COUNT');
const requireReasoningSummary =
  process.env['COLLAB_LIVE_CODEX_CANARY_REQUIRE_REASONING_SUMMARY']?.trim() === '1';
const blockedMissionContext = {
  schema: 'collab.mission-goal-execution.v1',
  mission: {
    id: 'live-codex-canary-blocked-mission',
    title: 'Blocked mission context must not suppress a direct reply',
  },
  goals: [
    {
      id: 'live-codex-canary-blocked-goal',
      title: 'Await user context',
      category: 'planning',
      status: 'planned',
      settled: false,
      agent: {
        id: 'unresolved-agent-live-codex-canary',
        role: 'spec',
        instructions: '',
      },
      dependsOn: [],
      effectClaims: [{ resource: 'work-area:spec', mode: 'write' }],
      requiresApproval: false,
      validationStatus: 'blocked',
    },
  ],
};
const packageRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const builtServer = path.join(packageRoot, 'dist', 'main.js');
assert.ok(existsSync(builtServer), `Missing ${builtServer}; run the package build first.`);

let gateway;
let teamServer;
let runtimeRoot;
const sockets = [];
const childOutput = [];
let report;

try {
  runtimeRoot = await mkdtemp(path.join(tmpdir(), 'collab-live-codex-chat-canary-'));
  teamServer = createTeamSettingsStub();
  const teamPort = await listenOnEphemeralLoopback(teamServer);
  const gatewayPort = await allocateEphemeralLoopbackPort();
  const runtimeEnv = {
    ...process.env,
    NODE_ENV: 'development',
    CHAT_PORT: String(gatewayPort),
    TEAM_SERVICE_URL: `http://${LOOPBACK_HOST}:${teamPort}`,
    COLLAB_ROOT: runtimeRoot,
    INIT_CWD: runtimeRoot,
    COLLAB_ROUTING_KNOWLEDGE_PROVIDER: 'none',
    COLLAB_AGENT_EXECUTION_DRIVER: 'unified',
    COLLAB_AGENT_EXECUTION_SURFACE: 'local_cli',
    COLLAB_CODEX_CLI_ENABLED: '1',
    COLLAB_MODEL_STEP_ENGINE: 'mastra',
    COLLAB_CHAT_SERVICE_IDENTITIES_JSON: SERVICE_IDENTITIES,
    COLLAB_TRUSTED_ORIGINS: TEST_TRUSTED_ORIGIN,
  };

  gateway = spawn(process.execPath, ['--env-file-if-exists=../../../../.env', builtServer], {
    cwd: runtimeRoot,
    env: runtimeEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  collectOutput(gateway, childOutput);
  const health = await waitForHealth(gatewayPort, gateway);
  assert.deepEqual(health, { ok: true, service: 'chat-gateway' });

  const directResults = [];
  for (const [index, content] of directPrompts.entries()) {
    const result = await runSocketPrompt({
      port: gatewayPort,
      requestRefId: `live-codex-direct-${index + 1}`,
      content,
      executionShape: { kind: 'direct_response' },
      contextRefs:
        index === 0
          ? [
              {
                kind: 'mission_doc',
                id: blockedMissionContext.mission.id,
                label: blockedMissionContext.mission.title,
                body: JSON.stringify(blockedMissionContext),
              },
            ]
          : undefined,
    });
    sockets.push(result.socket);
    assert.equal(result.reply.requestRef?.id, `live-codex-direct-${index + 1}`);
    assert.ok(String(result.reply.content ?? '').trim().length > 0);
    assert.equal(result.orchestratorReasoningUpdateCount, 0);
    assert.ok(result.executionTraceSummaries.length > 0);
    assert.ok(
      result.executionTraceSummaries.every(
        message =>
          !message.includes('orchestrator-dynamic') &&
          !message.includes('agent claim') &&
          !message.includes('런타임 프로필'),
      ),
    );
    assert.equal(
      result.modelReasoningUpdateCount > 0,
      result.modelReasoningDeltaCount > 0,
      'Provider reasoning summaries must reach both run state and the client stream.',
    );
    if (requireReasoningSummary) assert.ok(result.modelReasoningUpdateCount > 0);
    directResults.push({
      terminalReply: true,
      requestRefContinuity: true,
      nonEmptyContent: true,
      ...(index === 0 ? { blockedMissionContextDidNotSuppressReply: true } : {}),
      deltaCount: result.deltaCount,
      executionTraceSummaryCount: result.executionTraceSummaries.length,
      orchestratorReasoningUpdateCount: result.orchestratorReasoningUpdateCount,
      modelReasoningUpdateCount: result.modelReasoningUpdateCount,
      modelReasoningDeltaCount: result.modelReasoningDeltaCount,
      providerReasoningSummaryObserved: result.modelReasoningUpdateCount > 0,
      durationMs: result.durationMs,
    });
    await closeWebSocket(result.socket);
  }

  const documentResult = await runSocketPrompt({
    port: gatewayPort,
    requestRefId: 'live-codex-document-draft',
    content: documentPrompt,
    executionShape: {
      kind: 'bounded_task',
      primaryTaskBoundaryRef: 'request:live-codex-document-draft',
      outputContractRef: 'contract:markdown-document-draft',
    },
    taskRef: {
      id: 'live-codex-document-draft',
      label: 'Markdown document canary',
      status: 'running',
    },
  });
  sockets.push(documentResult.socket);
  const document = String(documentResult.reply.content ?? '').trim();
  assert.equal(documentResult.reply.requestRef?.id, 'live-codex-document-draft');
  assert.ok(document.startsWith(`# ${documentTitle}`));
  assert.ok(!document.includes('```'));
  assert.ok(!document.startsWith('---'));
  assert.equal(documentResult.deltaCount, 1);
  const missionContractRequested = documentPrompt.includes('Mission 추출 계약: collab-anchor-v1');
  const missionGoalContractRequested = documentPrompt.includes(
    'Mission-Goal 구조 계약: collab-mission-goals-v1',
  );
  if (missionContractRequested) {
    assert.match(document, /^## Missions\s*$/mu);
    assert.match(document, /<!--\s*collab:anchor\s+id="mission-[a-z0-9-]+"\s*-->/u);
    for (const label of ['목적', '산출물', '의존성', '완료 기준', '검증', '중단 조건']) {
      assert.match(document, new RegExp(`(?:^|\\n)\\s*(?:[-*]\\s+)?(?:\\*\\*)?${label}`, 'u'));
    }
  }
  if (missionGoalContractRequested) {
    assert.match(document, /^#### Goals\s*$/gimu);
    assert.match(document, /^##### Goal:\s+\S.*$/gimu);
  }
  const missionCount = [
    ...document.matchAll(/<!--\s*collab:anchor\s+id="mission-[a-z0-9-]+"\s*-->/gu),
  ].length;
  const goalCount = [...document.matchAll(/^##### Goal:\s+\S.*$/gimu)].length;
  if (expectedMissionCount !== undefined) assert.equal(missionCount, expectedMissionCount);
  if (expectedGoalCount !== undefined) assert.equal(goalCount, expectedGoalCount);
  await closeWebSocket(documentResult.socket);

  report = {
    status: 'passed',
    engine: 'mastra',
    executionSurface: 'local_cli',
    provider: 'codex',
    model: MODEL,
    promptCount: 3,
    assertions: {
      health: true,
      directCases: directResults,
      documentCase: {
        terminalReply: true,
        requestRefContinuity: true,
        exactTitleHeading: true,
        noFenceOrFrontmatter: true,
        missionContractSatisfied: missionContractRequested,
        missionGoalContractSatisfied: missionGoalContractRequested,
        missionCount,
        goalCount,
        acceptedCandidatePublishedOnce: true,
        durationMs: documentResult.durationMs,
      },
    },
  };
} catch (error) {
  const exitState = gateway
    ? {
        exitCode: gateway.exitCode,
        signalCode: gateway.signalCode,
        outputBytes: childOutput.reduce((total, bytes) => total + bytes, 0),
      }
    : undefined;
  throw new Error(`Live Codex /chat canary failed (${safeErrorCode(error)}).`, {
    cause: exitState,
  });
} finally {
  for (const socket of sockets) await closeWebSocket(socket);
  await terminateChild(gateway);
  await closeServer(teamServer);
  await removeTemporaryRoot(runtimeRoot);
}

assert.ok(report);
assert.ok(!gateway || gateway.exitCode !== null || gateway.signalCode !== null);
assert.equal(teamServer?.listening, false);
assert.ok(sockets.every(socket => socket.readyState === WebSocket.CLOSED));
assert.ok(!runtimeRoot || !existsSync(runtimeRoot));
process.stdout.write(`${JSON.stringify({ ...report, cleanup: true }, null, 2)}\n`);

function requiredRuntimeText(name) {
  const value = process.env[name]?.trim();
  assert.ok(value, `${name} must be supplied at runtime and is never stored by this canary.`);
  return value;
}

function optionalPositiveInteger(name) {
  const value = process.env[name]?.trim();
  if (!value) return undefined;
  const parsed = Number(value);
  assert.ok(Number.isSafeInteger(parsed) && parsed > 0, `${name} must be a positive integer.`);
  return parsed;
}

function createTeamSettingsStub() {
  return createServer((request, response) => {
    response.setHeader('content-type', 'application/json');
    if (!isLoopbackAddress(request.socket.remoteAddress)) {
      response.statusCode = 403;
      response.end(JSON.stringify({ error: 'loopback_only' }));
      return;
    }
    const requestUrl = new URL(request.url ?? '/', `http://${LOOPBACK_HOST}`);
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
          expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
        }),
      );
      return;
    }
    if (requestUrl.pathname === '/team/agent-settings') {
      response.end(
        JSON.stringify({
          defaultModel: MODEL,
          modelProviders: [{ id: 'codex', kind: 'openai', models: [MODEL] }],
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
              providerId: 'codex',
              connectionRef: 'model-connection:live-canary:codex-cli',
              connectionMethod: 'cli',
              credentialStatus: 'ready',
              capabilities: ['text.generate'],
              selectedModel: MODEL,
              availableModels: [MODEL],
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

async function runSocketPrompt({
  port,
  requestRefId,
  content,
  executionShape,
  taskRef,
  contextRefs,
}) {
  const startedAt = Date.now();
  const socket = new WebSocket(
    `ws://${LOOPBACK_HOST}:${port}/socket.io/?EIO=4&transport=websocket`,
    {
      headers: {
        cookie: `collab_session=${TEST_OPAQUE_SESSION}`,
        origin: TEST_TRUSTED_ORIGIN,
      },
    },
  );
  let connected = false;
  let deltaCount = 0;
  let orchestratorReasoningUpdateCount = 0;
  let modelReasoningUpdateCount = 0;
  let modelReasoningDeltaCount = 0;
  const executionTraceSummaries = [];
  const modelReasoningLengthByRun = new Map();
  let lastGuardrail;
  let lastRuntimeSignal;
  let stage = 'created';

  return await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      socket.close();
      reject(new Error(`socket_timeout:${stage}`));
    }, SOCKET_TIMEOUT_MS);
    const fail = code => {
      clearTimeout(timeout);
      socket.close();
      reject(new Error(code));
    };

    socket.addEventListener('open', () => {
      stage = 'transport_open';
    });
    socket.addEventListener('error', () => fail(`socket_transport_error:${stage}`));
    socket.addEventListener('close', event => {
      if (stage !== 'completed') fail(`socket_closed:${event.code}`);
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
          if (connected) return;
          connected = true;
          stage = 'prompt_sent';
          socket.send(
            `42/chat,${JSON.stringify([
              'send_chat_prompt',
              {
                teamId: TEST_TEAM_ID,
                userId: TEST_PRINCIPAL_ID,
                content,
                providerId: 'codex',
                model: MODEL,
                reasoningEffort: 'medium',
                executionShape,
                ...(contextRefs ? { contextRefs } : {}),
                requestRef: {
                  id: requestRefId,
                  label: 'Live Codex canary',
                  excerpt: 'runtime-only prompt',
                },
                ...(taskRef ? { taskRef } : {}),
                history: [],
              },
            ])}`,
          );
          return;
        }
        if (message.startsWith('44/chat,')) {
          fail('socket_namespace_rejected');
          return;
        }
        if (!message.startsWith('42/chat,')) return;
        const [eventName, payload] = JSON.parse(message.slice('42/chat,'.length));
        if (eventName === 'chat_reply_error' || eventName === 'exception') {
          fail(
            `socket_terminal_error:${eventName}:${safePayloadFailure(payload)}:${lastRuntimeSignal ?? 'no_runtime_signal'}:${lastGuardrail ?? 'no_guardrail'}`,
          );
          return;
        }
        if (eventName === 'run_trace_event' || eventName === 'chat_trace_event') {
          lastRuntimeSignal = safeRuntimeSignal(payload?.event);
        }
        if (
          (eventName === 'chat_trace_event' || eventName === 'run_trace_event') &&
          payload?.event?.type === 'guardrail'
        ) {
          lastGuardrail = safeGuardrailFailure(payload.event);
          return;
        }
        if (eventName === 'orchestrator_run_updated') {
          if (String(payload?.run?.reasoningStream ?? '').trim()) {
            orchestratorReasoningUpdateCount += 1;
          }
          return;
        }
        if (eventName === 'sub_agent_run_updated') {
          const runId = String(payload?.run?.id ?? 'unknown');
          const reasoningLength = String(payload?.run?.reasoningStream ?? '').length;
          const previousLength = modelReasoningLengthByRun.get(runId) ?? 0;
          if (reasoningLength > previousLength) modelReasoningUpdateCount += 1;
          modelReasoningLengthByRun.set(runId, Math.max(previousLength, reasoningLength));
          return;
        }
        if (eventName === 'chat_reasoning_delta') {
          assert.equal(payload?.requestRef?.id, requestRefId);
          assert.equal(payload?.source, 'model');
          assert.equal(payload?.format, 'summary_delta');
          if (String(payload?.delta ?? '').length > 0) modelReasoningDeltaCount += 1;
          return;
        }
        if (
          eventName === 'run_trace_event' &&
          [
            'routing_decision',
            'context_resolved',
            'model_started',
            'dynamic_workflow_plan',
            'handoff',
            'file_plan',
            'output_created',
            'error',
          ].includes(payload?.event?.type) &&
          typeof payload?.event?.summary === 'string'
        ) {
          executionTraceSummaries.push(payload.event.summary);
          return;
        }
        if (eventName === 'chat_reply_delta') {
          assert.equal(payload?.requestRef?.id, requestRefId);
          deltaCount += 1;
          return;
        }
        if (eventName === 'chat_reply') {
          clearTimeout(timeout);
          stage = 'completed';
          resolve({
            socket,
            reply: payload,
            deltaCount,
            executionTraceSummaries,
            orchestratorReasoningUpdateCount,
            modelReasoningUpdateCount,
            modelReasoningDeltaCount,
            durationMs: Date.now() - startedAt,
          });
        }
      } catch (error) {
        fail(safeErrorCode(error));
      }
    });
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

function collectOutput(child, output) {
  child.stdout?.on('data', chunk => output.push(chunk.length));
  child.stderr?.on('data', chunk => output.push(chunk.length));
}

async function waitForHealth(port, child) {
  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  const url = `http://${LOOPBACK_HOST}:${port}/health`;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error('gateway_exited_before_health');
    try {
      const response = await fetch(url);
      if (response.ok) return await response.json();
    } catch {
      // The child may still be binding its loopback socket.
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('gateway_health_timeout');
}

async function terminateChild(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const gracefulExit = once(child, 'exit');
  child.kill('SIGTERM');
  const exited = await Promise.race([
    gracefulExit.then(() => true),
    new Promise(resolve => setTimeout(() => resolve(false), 2_000)),
  ]);
  if (exited) return;
  const forcedExit = once(child, 'exit');
  child.kill('SIGKILL');
  await forcedExit;
}

async function closeServer(server) {
  if (!server?.listening) return;
  await new Promise((resolve, reject) => {
    server.close(error => (error ? reject(error) : resolve()));
  });
}

async function closeWebSocket(socket) {
  if (!socket || socket.readyState === WebSocket.CLOSED) return;
  const closed = new Promise(resolve => socket.addEventListener('close', resolve, { once: true }));
  socket.close();
  await Promise.race([closed, new Promise(resolve => setTimeout(resolve, 1_000))]);
}

async function removeTemporaryRoot(root) {
  if (!root) return;
  await rm(root, { recursive: true, force: true });
}

function isLoopbackAddress(address) {
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
}

function safeErrorCode(error) {
  if (!(error instanceof Error)) return 'unknown_error';
  return error.message.replace(/[^A-Za-z0-9._:-]/g, '_').slice(0, 120) || 'unknown_error';
}

function safePayloadFailure(payload) {
  if (typeof payload === 'string') {
    return payload.replace(/[^A-Za-z0-9._:-]/g, '_').slice(0, 120) || 'string_error';
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return 'unknown_payload';
  for (const key of ['code', 'reason', 'message', 'status']) {
    if (typeof payload[key] === 'string') {
      const safe = payload[key].replace(/[^A-Za-z0-9._:-]/g, '_').slice(0, 96);
      if (safe) return `${key}:${safe}`;
    }
  }
  return `keys:${Object.keys(payload)
    .sort()
    .join('_')
    .replace(/[^A-Za-z0-9._:-]/g, '_')
    .slice(0, 96)}`;
}

function safeGuardrailFailure(event) {
  const detail = event?.detail;
  const fields = [];
  if (typeof event?.summary === 'string') fields.push(`summary:${safeAscii(event.summary)}`);
  if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
    for (const key of ['reason', 'code', 'status']) {
      if (typeof detail[key] === 'string') fields.push(`${key}:${safeAscii(detail[key])}`);
    }
    fields.push(`detailKeys:${Object.keys(detail).sort().join('_')}`);
  }
  return fields.join(':').slice(0, 320) || 'guardrail_without_detail';
}

function safeRuntimeSignal(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) return 'trace_without_event';
  const fields = [`type:${safeAscii(String(event.type ?? 'unknown'))}`];
  if (typeof event.status === 'string') fields.push(`status:${safeAscii(event.status)}`);
  const detail = event.detail;
  if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
    for (const key of ['reason', 'code', 'status']) {
      if (typeof detail[key] === 'string') fields.push(`${key}:${safeAscii(detail[key])}`);
    }
    fields.push(`detailKeys:${Object.keys(detail).sort().join('_')}`);
  }
  return fields.join(':').slice(0, 320);
}

function safeAscii(value) {
  const ascii = value.replace(/[^A-Za-z0-9._:-]/g, '_').slice(0, 120);
  if (/[A-Za-z0-9]/.test(ascii)) return ascii;
  return `non_ascii_${value.length}`;
}
