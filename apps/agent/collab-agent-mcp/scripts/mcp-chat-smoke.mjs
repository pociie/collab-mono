#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const mcpServerEntry = fileURLToPath(new URL('../dist/server.js', import.meta.url));

function parseArgs(argv) {
  const args = {
    mode: 'prompt',
    content: 'docs/ 안에 간단한 예제 프로그램과 설명 문서를 작성해줘.',
    providerId: process.env.COLLAB_CHAT_PROVIDER,
    model: process.env.COLLAB_CHAT_MODEL,
    reasoningEffort: process.env.COLLAB_CHAT_REASONING || 'medium',
    timeoutMs: 60_000,
    stopOnApproval: true,
    workspacePath: process.env.COLLAB_ROOT || process.cwd(),
    assertApprovalDetail: false,
    assertDynamicApprovalDetail: false,
    assertContextEngineering: false,
    assertRuntimeManifest: false,
    assertQualitySnapshot: false,
    assertCoordination: false,
    connection: 'chat_gateway',
    autoApproval: undefined,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!key.startsWith('--')) continue;
    if (key === '--prompt') {
      args.mode = 'prompt';
      continue;
    }
    if (key === '--inspect') {
      args.mode = 'inspect';
      continue;
    }
    if (key === '--via-react-app') {
      args.connection = 'react_app';
      continue;
    }
    if (key === '--reject') {
      args.mode = 'reject';
      args.approved = false;
      continue;
    }
    if (key === '--approve') {
      args.mode = 'approve';
      args.approved = true;
      continue;
    }
    if (key === '--auto-approve') {
      args.autoApproval = true;
      continue;
    }
    if (key === '--auto-reject') {
      args.autoApproval = false;
      continue;
    }
    if (key === '--resolve-negotiation') {
      args.mode = 'resolve-negotiation';
      continue;
    }
    if (key === '--approve-negotiation') {
      args.mode = 'resolve-negotiation';
      args.approved = true;
      continue;
    }
    if (key === '--reject-negotiation') {
      args.mode = 'resolve-negotiation';
      args.approved = false;
      continue;
    }
    if (key === '--submit-coordination-response') {
      args.mode = 'submit-coordination-response';
      continue;
    }
    if (key === '--assert-approval-detail') {
      args.assertApprovalDetail = true;
      continue;
    }
    if (key === '--assert-dynamic-approval-detail') {
      args.assertApprovalDetail = true;
      args.assertDynamicApprovalDetail = true;
      args.assertContextEngineering = true;
      args.assertRuntimeManifest = true;
      continue;
    }
    if (key === '--assert-context-engineering') {
      args.assertContextEngineering = true;
      continue;
    }
    if (key === '--assert-runtime-manifest') {
      args.assertRuntimeManifest = true;
      continue;
    }
    if (key === '--assert-quality-snapshot') {
      args.assertQualitySnapshot = true;
      continue;
    }
    if (key === '--assert-coordination') {
      args.assertCoordination = true;
      continue;
    }
    if (value === undefined || value.startsWith('--')) continue;
    if (key === '--content') args.content = value;
    if (key === '--provider') args.providerId = value;
    if (key === '--model') args.model = value;
    if (key === '--reasoning') args.reasoningEffort = value;
    if (key === '--timeout') args.timeoutMs = Number(value);
    if (key === '--workspace') args.workspacePath = value;
    if (key === '--connection') args.connection = value;
    if (key === '--approved') args.approved = value === 'true';
    if (key === '--approval-id') args.approvalId = value;
    if (key === '--session-id') args.sessionId = value;
    if (key === '--responder-id') args.responderId = value;
    if (key === '--response') args.response = value;
    if (key === '--save-fixture') args.saveFixture = value;
    index += 1;
  }

  return args;
}

function toolPayloadFrom(result) {
  const text = result.content?.[0]?.text;
  if (!text) throw new Error('MCP tool result did not include text content.');
  return JSON.parse(text);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertApprovalDetailPayload(payload, { requireDynamic }) {
  const approvals = payload?.data?.approvals;
  assert(Array.isArray(approvals), 'chat.prompt result must include data.approvals array.');
  const approval = approvals.find(item => item?.action === 'workspace_edit') ?? approvals[0];
  assert(approval, 'chat.prompt result must include a workspace edit approval.');
  assert(
    approval.status === 'pending' ||
      approval.status === 'approved' ||
      approval.status === 'rejected',
    'approval must include a known status.',
  );
  assert(
    approval.detail && typeof approval.detail === 'object',
    'approval.detail must be present.',
  );
  assert(
    approval.detail.route === 'workspace_edit_plan',
    'approval.detail.route must be workspace_edit_plan.',
  );
  assert(Array.isArray(approval.detail.decisions), 'approval.detail.decisions must be an array.');
  assert(
    approval.detail.decisions.some(
      decision =>
        decision?.kind === 'tool' &&
        decision?.name === 'workspace.edit' &&
        decision?.status === 'requires_approval',
    ),
    'approval.detail.decisions must include workspace.edit requires_approval.',
  );
  assert(
    (approval.detail.requiredApprovals ?? []).includes('workspace.edit'),
    'approval.detail.requiredApprovals must include workspace.edit.',
  );

  if (!requireDynamic) return;
  assert(
    Array.isArray(approval.detail.handoffPackageIds) &&
      approval.detail.handoffPackageIds.length > 0,
    'dynamic approval detail must include handoffPackageIds.',
  );
  assert(
    approval.detail.consensus && typeof approval.detail.consensus === 'object',
    'dynamic approval detail must include consensus.',
  );
  assert(
    approval.detail.decisions.some(decision => decision?.kind === 'consensus'),
    'dynamic approval detail must include a consensus decision.',
  );
  assert(
    approval.detail.decisions.some(decision => decision?.kind === 'runtime_policy_hook'),
    'dynamic approval detail must include runtime policy hook decisions.',
  );
}

function firstApprovalId(payload) {
  const approvals = payload?.data?.approvals;
  if (!Array.isArray(approvals)) return undefined;
  const approval = approvals.find(item => item?.action === 'workspace_edit') ?? approvals[0];
  return typeof approval?.id === 'string' ? approval.id : undefined;
}

function assertCoordinationPayload(payload) {
  const prompt = payload?.data?.prompt ?? payload?.data;
  const coordinations = prompt?.coordinations;
  const events = prompt?.events;
  assert(
    Array.isArray(coordinations) && coordinations.length > 0,
    'chat.prompt result must include coordination requests.',
  );
  assert(
    Array.isArray(events) && events.some(event => event?.kind === 'coordination_requested'),
    'chat.prompt events must include coordination_requested.',
  );
  const coordination = coordinations[0];
  assert(coordination?.id && typeof coordination.id === 'string', 'coordination must include id.');
  assert(Array.isArray(coordination.proposals), 'coordination must include proposals array.');
  assert(Array.isArray(coordination.responses), 'coordination must include responses array.');
  assert(
    typeof coordination.recommendedAction === 'string',
    'coordination must include recommendedAction.',
  );
}

function responsePayloadFromArg(value) {
  if (value === undefined) return {};
  try {
    return JSON.parse(value);
  } catch {
    return { note: String(value) };
  }
}

function eventsFromPayload(payload) {
  const events = payload?.data?.events;
  return Array.isArray(events) ? events : [];
}

function eventCount(payload, kind) {
  const summaryCount = payload?.data?.eventSummary?.[kind];
  if (typeof summaryCount === 'number') return summaryCount;
  return eventsFromPayload(payload).filter(event => event?.kind === kind).length;
}

function assertRuntimeManifestPayload(payload) {
  assert(
    eventCount(payload, 'runtime_manifest_snapshot') > 0,
    'chat.prompt result must include runtime_manifest_snapshot event.',
  );
}

function assertContextEngineeringPayload(payload) {
  assert(
    eventCount(payload, 'run_trace_event') > 0,
    'chat.prompt result must include run_trace_event events.',
  );
  const events = eventsFromPayload(payload);
  const manifests = events
    .filter(event => event?.kind === 'runtime_manifest_snapshot')
    .map(event => event.payload?.manifest ?? event.payload)
    .filter(Boolean);
  assert(
    manifests.length > 0,
    'context engineering assertion requires at least one runtime manifest.',
  );
  const manifestText = JSON.stringify(manifests);
  assert(
    /context|handoff|skill|mcp|hook|approval|policy|sandbox|mount/i.test(manifestText),
    'runtime manifest must expose context, tool governance, or sandbox signals.',
  );
}

function assertQualitySnapshotPayload(payload) {
  const quality = payload?.data?.status?.quality ?? payload?.data?.quality;
  assert(quality && typeof quality === 'object', 'runtime inspection must include status.quality.');
  assert(typeof quality.profileCount === 'number', 'status.quality.profileCount must be a number.');
  assert(
    typeof quality.pendingProposalCount === 'number',
    'status.quality.pendingProposalCount must be a number.',
  );
}

async function saveFixture(path, payload) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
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

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const transport = new StdioClientTransport({
    command: 'node',
    args: [mcpServerEntry],
    env: envForMcp(),
  });
  const client = new Client({ name: 'collab-chat-smoke', version: '0.1.0' });
  await client.connect(transport);

  try {
    const common = {
      content: args.content,
      providerId: args.providerId,
      model: args.model,
      reasoningEffort: args.reasoningEffort,
      workspacePath: args.workspacePath,
      connection: args.connection,
      timeoutMs: args.timeoutMs,
    };
    let result;
    if (args.mode === 'inspect') {
      result = await client.callTool(
        {
          name: 'chat.inspectRuntime',
          arguments: { connection: args.connection, timeoutMs: args.timeoutMs },
        },
        undefined,
        { timeout: args.timeoutMs + 5_000 },
      );
    } else if (args.mode === 'prompt') {
      result = await client.callTool(
        { name: 'chat.prompt', arguments: { ...common, stopOnApproval: args.stopOnApproval } },
        undefined,
        { timeout: args.timeoutMs + 5_000 },
      );
    } else if (args.mode === 'resolve-negotiation') {
      if (!args.sessionId) {
        throw new Error('--session-id is required for --resolve-negotiation.');
      }
      result = await client.callTool(
        {
          name: 'chat.resolveNegotiation',
          arguments: {
            sessionId: args.sessionId,
            approved: args.approved !== false,
            connection: args.connection,
            timeoutMs: args.timeoutMs,
          },
        },
        undefined,
        { timeout: args.timeoutMs + 5_000 },
      );
    } else if (args.mode === 'submit-coordination-response') {
      if (!args.sessionId) {
        throw new Error('--session-id is required for --submit-coordination-response.');
      }
      result = await client.callTool(
        {
          name: 'chat.submitCoordinationResponse',
          arguments: {
            sessionId: args.sessionId,
            responderId: args.responderId,
            response: responsePayloadFromArg(args.response),
            connection: args.connection,
            timeoutMs: args.timeoutMs,
          },
        },
        undefined,
        { timeout: args.timeoutMs + 5_000 },
      );
    } else {
      if (!args.approvalId) {
        throw new Error('--approval-id is required for --approve or --reject.');
      }
      result = await client.callTool(
        {
          name: 'chat.resolveApproval',
          arguments: {
            approvalId: args.approvalId,
            approved: Boolean(args.approved),
            connection: args.connection,
            timeoutMs: args.timeoutMs,
          },
        },
        undefined,
        { timeout: args.timeoutMs + 5_000 },
      );
    }
    const payload = toolPayloadFrom(result);
    if (args.assertApprovalDetail) {
      assertApprovalDetailPayload(payload, { requireDynamic: args.assertDynamicApprovalDetail });
    }
    if (args.assertRuntimeManifest) assertRuntimeManifestPayload(payload);
    if (args.assertContextEngineering) assertContextEngineeringPayload(payload);
    if (args.assertQualitySnapshot) assertQualitySnapshotPayload(payload);
    if (args.assertCoordination) assertCoordinationPayload(payload);
    let outputPayload = payload;
    if (args.mode === 'prompt' && args.autoApproval !== undefined) {
      const approvalId = firstApprovalId(payload);
      if (!approvalId)
        throw new Error(
          '--auto-approve/--auto-reject requires chat.prompt to return an approval id.',
        );
      const resolution = await client.callTool(
        {
          name: 'chat.resolveApproval',
          arguments: {
            approvalId,
            approved: Boolean(args.autoApproval),
            connection: args.connection,
            timeoutMs: args.timeoutMs,
          },
        },
        undefined,
        { timeout: args.timeoutMs + 5_000 },
      );
      const resolutionPayload = toolPayloadFrom(resolution);
      outputPayload = {
        ok: Boolean(payload.ok) && Boolean(resolutionPayload.ok),
        summary: `${payload.summary ?? 'Prompt completed.'} ${resolutionPayload.summary ?? 'Approval resolved.'}`,
        data: {
          prompt: payload.data,
          approvalResolution: resolutionPayload.data,
        },
        nextActions: resolutionPayload.nextActions ?? payload.nextActions,
      };
      if (args.assertCoordination) assertCoordinationPayload(outputPayload);
    }
    if (args.saveFixture) await saveFixture(args.saveFixture, outputPayload);
    console.log(JSON.stringify(outputPayload, null, 2));
  } finally {
    await client.close();
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.stack : error);
  process.exit(1);
});
