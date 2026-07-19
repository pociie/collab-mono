#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const defaultScenarioPath = 'e2e/resources/chat-runtime-quality-scenarios.json';
const defaultSaveDir = '.tmp/e2e/chat-runtime';
const mcpServerEntry = fileURLToPath(
  new URL('../../apps/agent/collab-agent-mcp/dist/server.js', import.meta.url),
);

function parseArgs(argv) {
  const args = {
    scenarioPath: defaultScenarioPath,
    saveDir: defaultSaveDir,
    save: true,
    failFast: true,
    list: false,
    debugInput: false,
    scenarioIds: [],
    connection: undefined,
    providerId: process.env.COLLAB_CHAT_PROVIDER,
    model: process.env.COLLAB_CHAT_MODEL,
    reasoningEffort: process.env.COLLAB_CHAT_REASONING,
    timeoutMs: undefined,
    workspacePath: process.env.COLLAB_ROOT || process.cwd(),
    retries: 2,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key.startsWith('--')) continue;
    if (key === '--list') {
      args.list = true;
      continue;
    }
    if (key === '--no-save') {
      args.save = false;
      continue;
    }
    if (key === '--keep-going') {
      args.failFast = false;
      continue;
    }
    if (key === '--debug-input') {
      args.debugInput = true;
      continue;
    }
    if (value === undefined || value.startsWith('--')) continue;
    if (key === '--scenarios') args.scenarioPath = value;
    if (key === '--scenario')
      args.scenarioIds.push(
        ...value
          .split(',')
          .map(item => item.trim())
          .filter(Boolean),
      );
    if (key === '--save-dir') args.saveDir = value;
    if (key === '--connection') args.connection = value;
    if (key === '--provider') args.providerId = value;
    if (key === '--model') args.model = value;
    if (key === '--reasoning') args.reasoningEffort = value;
    if (key === '--timeout') args.timeoutMs = Number(value);
    if (key === '--workspace') args.workspacePath = value;
    if (key === '--retries') args.retries = Number(value);
    index += 1;
  }

  return args;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function toolPayloadFrom(result) {
  const text = result.content?.[0]?.text;
  if (!text) throw new Error('MCP tool result did not include text content.');
  return JSON.parse(text);
}

async function loadScenarios(path) {
  const raw = await readFile(path, 'utf8');
  const document = JSON.parse(raw);
  assert(Array.isArray(document.scenarios), `${path} must contain scenarios array.`);
  return document;
}

function envForMcp() {
  return {
    ...process.env,
    COLLAB_USER_ID: process.env.COLLAB_USER_ID || process.env.ACTIVE_USER_ID || 'test.collab',
    COLLAB_TEAM_ID: process.env.COLLAB_TEAM_ID || 'product',
    COLLAB_PROJECT_ID: process.env.COLLAB_PROJECT_ID || 'global-launch',
    COLLAB_ROOT: process.env.COLLAB_ROOT || process.cwd(),
    COLLAB_WORKSPACE_ROOTS: process.env.COLLAB_WORKSPACE_ROOTS || process.cwd(),
    COLLAB_CHAT_API: process.env.COLLAB_CHAT_API || 'http://localhost:3001',
    COLLAB_WEB_URL: process.env.COLLAB_WEB_URL || 'http://localhost:5173',
  };
}

function eventsFrom(payload) {
  const events = payload?.data?.events;
  return Array.isArray(events) ? events : [];
}

function eventCount(payload, kind) {
  const summaryCount = payload?.data?.eventSummary?.[kind];
  if (typeof summaryCount === 'number') return summaryCount;
  return eventsFrom(payload).filter(event => event?.kind === kind).length;
}

function manifestsFrom(payload) {
  return eventsFrom(payload)
    .filter(event => event?.kind === 'runtime_manifest_snapshot')
    .map(event => event.payload?.manifest ?? event.payload)
    .filter(Boolean);
}

function traceEventsFrom(payload) {
  return eventsFrom(payload)
    .filter(event => event?.kind === 'run_trace_event')
    .map(event => event.payload?.event ?? event.payload)
    .filter(Boolean);
}

function textOf(...values) {
  return JSON.stringify(values.filter(value => value !== undefined));
}

function firstApproval(payload) {
  const approvals = payload?.data?.approvals;
  if (!Array.isArray(approvals)) return undefined;
  return approvals.find(item => item?.action === 'workspace_edit') ?? approvals[0];
}

function coordinationsFrom(payload) {
  const direct = payload?.data?.coordinations;
  if (Array.isArray(direct)) return direct;
  const nested = payload?.data?.prompt?.coordinations;
  if (Array.isArray(nested)) return nested;
  return [];
}

function firstCoordination(payload, predicate = () => true) {
  return coordinationsFrom(payload).find(predicate);
}

function assertRuntimeManifest(payload) {
  assert(
    eventCount(payload, 'runtime_manifest_snapshot') > 0,
    'expected runtime_manifest_snapshot event.',
  );
}

function assertRunTrace(payload) {
  assert(eventCount(payload, 'run_trace_event') > 0, 'expected run_trace_event events.');
}

function assertContextEngineeringManifest(payload) {
  const manifestText = textOf(manifestsFrom(payload));
  assert(
    /context|handoff|skill|mcp|hook|approval|policy|sandbox|mount/i.test(manifestText),
    'runtime manifest must expose context engineering governance signals.',
  );
}

function assertRuntimeToolsProjected(payload) {
  const tracesText = textOf(traceEventsFrom(payload), manifestsFrom(payload));
  assert(
    /runtime_tools_projected|mcp|skill|nativeTool|approvalDescriptor|tool/i.test(tracesText),
    'expected runtime tool projection signal.',
  );
}

function assertHandoffSignal(payload) {
  const signalText = textOf(
    traceEventsFrom(payload),
    manifestsFrom(payload),
    payload?.data?.finalContent,
  );
  assert(
    /handoff|continuation|reload|context.*load|이전|이어/i.test(signalText),
    'expected handoff or continuation reload signal.',
  );
}

function assertApprovalRequired(payload) {
  assert(
    payload?.data?.status === 'waiting_approval',
    'expected chat.prompt to stop in waiting_approval status.',
  );
  assert(
    Array.isArray(payload?.data?.approvals) && payload.data.approvals.length > 0,
    'expected pending approval payload.',
  );
  assert(eventCount(payload, 'approval_requested') > 0, 'expected approval_requested event.');
}

function assertApprovalDetail(payload) {
  const approval = firstApproval(payload);
  assert(
    approval?.detail && typeof approval.detail === 'object',
    'approval.detail must be present.',
  );
  assert(Array.isArray(approval.detail.decisions), 'approval.detail.decisions must be an array.');
  assert(
    (approval.detail.requiredApprovals ?? []).includes('workspace.edit'),
    'approval.detail.requiredApprovals must include workspace.edit.',
  );
}

function assertSandboxMount(payload) {
  const projectionText = textOf(traceEventsFrom(payload), manifestsFrom(payload));
  assert(
    /sandbox|mount|readRoots|writeRoots|artifactRoot|sessionRoot|COLLAB_RUNTIME/i.test(
      projectionText,
    ),
    'expected runtime filesystem mount or sandbox signal.',
  );
}

function assertQualitySnapshot(inspectPayload) {
  const quality = inspectPayload?.data?.status?.quality ?? inspectPayload?.data?.quality;
  assert(quality && typeof quality === 'object', 'runtime inspection must include status.quality.');
  assert(typeof quality.profileCount === 'number', 'status.quality.profileCount must be a number.');
  assert(
    typeof quality.pendingProposalCount === 'number',
    'status.quality.pendingProposalCount must be a number.',
  );
}

function assertAgentWorkflowSignal(payload) {
  const workflowText = textOf(
    traceEventsFrom(payload),
    manifestsFrom(payload),
    payload?.data?.events,
    payload?.data?.finalContent,
  );
  assert(
    /agent|workflow|orchestrator|sub_agent|companion|handoff/i.test(workflowText),
    'expected agent workflow signal.',
  );
}

function assertCoordinationRequested(payload) {
  const coordinations = coordinationsFrom(payload);
  assert(coordinations.length > 0, 'expected coordination requests.');
  assert(
    eventCount(payload, 'coordination_requested') > 0,
    'expected coordination_requested event.',
  );
  const coordination = coordinations[0];
  assert(
    typeof coordination?.id === 'string' && coordination.id.length > 0,
    'coordination must include id.',
  );
  assert(Array.isArray(coordination.proposals), 'coordination must include proposals array.');
  assert(Array.isArray(coordination.responses), 'coordination must include responses array.');
  assert(
    typeof coordination.recommendedAction === 'string',
    'coordination must include recommendedAction.',
  );
}

function assertPermissionGate(payload) {
  const coordination = firstCoordination(
    payload,
    item => item?.kind === 'permission_gate' || item?.controlSurface?.kind === 'permission_gate',
  );
  assert(coordination, 'expected permission_gate coordination.');
  assert(coordination.status === 'open', 'permission_gate coordination must be open.');
  assert(
    coordination.controlSurface?.kind === 'permission_gate',
    'permission_gate coordination must expose controlSurface.',
  );
  assert(
    typeof coordination.controlSurface.permission === 'string' &&
      coordination.controlSurface.permission.length > 0,
    'permission_gate controlSurface must include permission.',
  );
  assert(
    [
      'promote_to_approval',
      'reject_and_cancel',
      'request_context',
      'resume_without_approval',
    ].includes(coordination.recommendedAction),
    'permission_gate must include actionable recommendedAction.',
  );
}

function assertDesignAlternativeGallery(payload) {
  const coordination = firstCoordination(
    payload,
    item => item?.controlSurface?.kind === 'design_alternative_gallery',
  );
  assert(coordination, 'expected design_alternative_gallery coordination.');
  const surface = coordination.controlSurface;
  assert(
    surface.presentation === 'image_gallery',
    'design_alternative_gallery must use image_gallery presentation.',
  );
  assert(
    surface.alternativeCount >= 3,
    'design_alternative_gallery must request at least three alternatives.',
  );
  assert(
    Array.isArray(surface.artifactExpectationIds) && surface.artifactExpectationIds.length > 0,
    'design_alternative_gallery must reference artifact expectations.',
  );
  assert(
    Array.isArray(coordination.artifactExpectations) &&
      coordination.artifactExpectations.some(item => item?.kind === 'image' && item?.count >= 3),
    'design_alternative_gallery must include image artifact expectation count >= 3.',
  );
}

function assertClarificationRequest(payload) {
  const coordination = firstCoordination(
    payload,
    item =>
      item?.kind === 'context_request' || item?.controlSurface?.kind === 'clarification_request',
  );
  assert(coordination, 'expected clarification or context_request coordination.');
  assert(coordination.status === 'open', 'clarification coordination must be open.');
  assert(
    coordination.adjustment || coordination.controlSurface,
    'clarification coordination must expose an adjustment template or control surface.',
  );
  if (coordination.controlSurface?.kind === 'clarification_request') {
    assert(
      Array.isArray(coordination.controlSurface.fields),
      'clarification_request controlSurface must include fields.',
    );
  }
}

function assertCoordinationResponseAvailable(payload) {
  const coordination = firstCoordination(payload);
  assert(coordination, 'expected coordination request for response availability.');
  assert(
    typeof coordination.id === 'string' && coordination.id.length > 0,
    'coordination response target id must be present.',
  );
  assert(
    ['open', 'resolved', 'rejected', 'expired'].includes(coordination.status),
    'coordination must include known status.',
  );
  assert(
    typeof coordination.recommendedAction === 'string',
    'coordination response target must include recommendedAction.',
  );
}

const assertionHandlers = {
  runtime_manifest_snapshot: ({ promptPayload }) => assertRuntimeManifest(promptPayload),
  run_trace_event: ({ promptPayload }) => assertRunTrace(promptPayload),
  context_engineering_manifest: ({ promptPayload }) =>
    assertContextEngineeringManifest(promptPayload),
  runtime_tools_projected: ({ promptPayload }) => assertRuntimeToolsProjected(promptPayload),
  handoff_signal: ({ promptPayload }) => assertHandoffSignal(promptPayload),
  approval_required: ({ promptPayload }) => assertApprovalRequired(promptPayload),
  approval_detail: ({ promptPayload }) => assertApprovalDetail(promptPayload),
  sandbox_mount: ({ promptPayload }) => assertSandboxMount(promptPayload),
  quality_snapshot: ({ inspectPayload }) => assertQualitySnapshot(inspectPayload),
  agent_workflow_signal: ({ promptPayload }) => assertAgentWorkflowSignal(promptPayload),
  coordination_requested: ({ promptPayload }) => assertCoordinationRequested(promptPayload),
  permission_gate: ({ promptPayload }) => assertPermissionGate(promptPayload),
  design_alternative_gallery: ({ promptPayload }) => assertDesignAlternativeGallery(promptPayload),
  clarification_request: ({ promptPayload }) => assertClarificationRequest(promptPayload),
  coordination_response_available: ({ promptPayload }) =>
    assertCoordinationResponseAvailable(promptPayload),
};

function scenarioInput(defaults, scenario, args) {
  const input = {
    content: scenario.content,
    providerId: args.providerId ?? scenario.providerId ?? defaults.providerId,
    model: args.model ?? scenario.model ?? defaults.model,
    reasoningEffort: args.reasoningEffort ?? scenario.reasoningEffort ?? defaults.reasoningEffort,
    workspacePath: args.workspacePath ?? scenario.workspacePath ?? defaults.workspacePath,
    connection: args.connection ?? scenario.connection ?? defaults.connection,
    timeoutMs: args.timeoutMs ?? scenario.timeoutMs ?? defaults.timeoutMs,
    stopOnApproval: scenario.stopOnApproval ?? defaults.stopOnApproval ?? true,
  };
  if (scenario.history) input.history = scenario.history;
  if (scenario.attachments) input.attachments = scenario.attachments;
  if (scenario.contextRefs) input.contextRefs = scenario.contextRefs;
  for (const key of Object.keys(input)) {
    if (input[key] === undefined) delete input[key];
  }
  if (scenario.teamId) input.teamId = scenario.teamId;
  if (scenario.userId) input.userId = scenario.userId;
  if (scenario.projectId) input.projectId = scenario.projectId;
  return input;
}

async function callTool(client, name, args, timeoutMs) {
  const result = await client.callTool({ name, arguments: args }, undefined, {
    timeout: timeoutMs + 5_000,
  });
  return toolPayloadFrom(result);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function isRetryablePromptFailure(payload) {
  const text = `${payload?.summary ?? ''} ${payload?.data?.error ?? ''}`;
  return /xhr poll error|websocket error|connection timed out|socket connection/i.test(text);
}

async function callPromptWithRetries(client, input, retries) {
  let lastPayload;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    lastPayload = await callTool(client, 'chat.prompt', input, input.timeoutMs);
    if (lastPayload.ok || !isRetryablePromptFailure(lastPayload) || attempt === retries) {
      return lastPayload;
    }
    await sleep(500 * (attempt + 1));
  }
  return lastPayload;
}

async function runScenario(client, scenario, defaults, args) {
  const input = scenarioInput(defaults, scenario, args);
  if (args.debugInput) {
    console.error(`[debug-input] ${scenario.id}: ${JSON.stringify(input)}`);
  }
  const promptPayload = await callPromptWithRetries(client, input, args.retries);
  const status = promptPayload?.data?.status;
  const allowedStatuses = scenario.allowedStatuses ??
    defaults.allowedStatuses ?? ['completed', 'waiting_approval'];
  assert(
    promptPayload.ok,
    `chat.prompt failed: ${promptPayload.summary ?? promptPayload?.data?.error ?? 'unknown error'}`,
  );
  assert(
    allowedStatuses.includes(status),
    `unexpected status ${status}; expected one of ${allowedStatuses.join(', ')}`,
  );

  let inspectPayload;
  const needsInspection =
    scenario.inspectAfter ??
    defaults.inspectAfter ??
    (scenario.assertions ?? []).includes('quality_snapshot');
  if (needsInspection) {
    inspectPayload = await callTool(
      client,
      'chat.inspectRuntime',
      {
        connection: input.connection,
        timeoutMs: Math.min(input.timeoutMs, 120_000),
      },
      Math.min(input.timeoutMs, 120_000),
    );
    assert(
      inspectPayload.ok,
      `chat.inspectRuntime failed: ${inspectPayload.summary ?? inspectPayload?.data?.error ?? 'unknown error'}`,
    );
  }

  for (const assertion of scenario.assertions ?? []) {
    const handler = assertionHandlers[assertion];
    assert(handler, `unknown assertion: ${assertion}`);
    try {
      handler({ promptPayload, inspectPayload });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const enriched = new Error(
        [
          `${assertion}: ${message}`,
          `status=${status ?? 'unknown'}`,
          `eventSummary=${JSON.stringify(promptPayload?.data?.eventSummary ?? {})}`,
        ].join(' | '),
      );
      enriched.result = {
        id: scenario.id,
        title: scenario.title,
        ok: false,
        status,
        failedAssertion: assertion,
        eventSummary: promptPayload?.data?.eventSummary ?? {},
        prompt: promptPayload,
        inspection: inspectPayload,
      };
      throw enriched;
    }
  }

  return {
    id: scenario.id,
    title: scenario.title,
    ok: true,
    status,
    eventSummary: promptPayload?.data?.eventSummary ?? {},
    prompt: promptPayload,
    inspection: inspectPayload,
  };
}

async function saveResult(saveDir, scenarioId, result) {
  await mkdir(saveDir, { recursive: true });
  await writeFile(
    join(saveDir, `${scenarioId}.json`),
    `${JSON.stringify(result, null, 2)}\n`,
    'utf8',
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const document = await loadScenarios(args.scenarioPath);
  const selected =
    args.scenarioIds.length > 0
      ? document.scenarios.filter(scenario => args.scenarioIds.includes(scenario.id))
      : document.scenarios;

  if (args.list) {
    for (const scenario of selected) {
      console.log(`${scenario.id}\t${scenario.title}`);
    }
    return;
  }

  assert(selected.length > 0, 'No scenarios selected.');

  const transport = new StdioClientTransport({
    command: 'node',
    args: [mcpServerEntry],
    env: envForMcp(),
  });
  const client = new Client({ name: 'collab-chat-runtime-e2e', version: '0.1.0' });
  await client.connect(transport);

  const summary = {
    ok: true,
    scenarioPath: args.scenarioPath,
    executedAt: new Date().toISOString(),
    results: [],
  };

  try {
    for (const scenario of selected) {
      try {
        const result = await runScenario(client, scenario, document.defaults ?? {}, args);
        summary.results.push({
          id: result.id,
          ok: true,
          status: result.status,
          eventSummary: result.eventSummary,
        });
        if (args.save) await saveResult(args.saveDir, scenario.id, result);
        console.log(`[ok] ${scenario.id}: ${result.status}`);
      } catch (error) {
        summary.ok = false;
        const message = error instanceof Error ? error.message : String(error);
        summary.results.push({ id: scenario.id, ok: false, error: message });
        if (args.save && error?.result) await saveResult(args.saveDir, scenario.id, error.result);
        console.error(`[fail] ${scenario.id}: ${message}`);
        if (args.failFast) break;
      }
    }
  } finally {
    await client.close();
  }

  if (args.save) await saveResult(args.saveDir, 'summary', summary);
  if (!summary.ok) process.exit(1);
}

main().catch(error => {
  console.error(error instanceof Error ? error.stack : error);
  process.exit(1);
});
