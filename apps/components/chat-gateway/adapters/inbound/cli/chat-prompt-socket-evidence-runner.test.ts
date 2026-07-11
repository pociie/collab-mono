import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Readable, Writable } from 'node:stream';
import { describe, expect, it, vi } from 'vitest';
import type {
  ChatPromptClientConnectionPort,
} from '../../../application/ports/client/chat-client-port.js';
import type {
  SubmitPromptRequest,
} from '../../../application/ports/inbound/prompt-submission-use-case-ports.js';
import {
  runChatPromptSocketEvidenceCli,
  type SocketEvidencePromptGateway,
} from './chat-prompt-socket-evidence-runner.js';

describe('chat prompt socket evidence runner', () => {
  it('captures socket evidence through the existing gateway prompt submission path', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'chat-socket-evidence-'));
    const evidencePath = path.join(tempDir, 'socket-evidence.json');
    const requests: SubmitPromptRequest[] = [];
    const gateway: SocketEvidencePromptGateway = {
      async handleSendChatPrompt(client: ChatPromptClientConnectionPort, request: SubmitPromptRequest) {
        requests.push(request);
        client.emit('chat_trace_event', {
          event: {
            type: 'route_workflow_expectation',
            routeKind: 'model_response',
            routeWorkflowExpectation: { routeKind: 'model_response' },
          },
          requestRef: request.requestRef,
        });
        client.emit('chat_reply', {
          requestRef: request.requestRef,
          answer: 'done',
        });
      },
    };

    const exitCode = await runChatPromptSocketEvidenceCli({
      argv: [
        '--content', 'status please',
        '--provider', 'openai',
        '--model', 'gpt-test',
        '--workspace', '.',
        '--evidence-json', evidencePath,
        '--patch-run-id', 'run-socket',
        '--scenario', 'socket_status_smoke',
        '--plan', 'resources/plan/harness/downstream-websocket-parity-production-evidence-task.md',
        '--json',
      ],
      io: io(),
      gateway,
    });

    expect(exitCode).toBe(0);
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      content: 'status please',
      providerId: 'openai',
      model: 'gpt-test',
    });
    expect(requests[0]).not.toHaveProperty('scenarioId');
    expect(requests[0]).not.toHaveProperty('patchRunId');
    expect(requests[0]).not.toHaveProperty('plan');

    const evidence = JSON.parse(await readFile(evidencePath, 'utf8')) as Record<string, unknown>;
    expect(evidence).toMatchObject({
      runId: 'run-socket',
      scenarioId: 'socket_status_smoke',
      plan: 'resources/plan/harness/downstream-websocket-parity-production-evidence-task.md',
      status: 'captured_by_chat_gateway_socket',
      execution: {
        executionSurface: 'websocket',
        provider: 'openai',
        model: 'gpt-test',
        finalEventKind: 'chat_reply',
      },
      capturedEvidence: {
        chatTraceEventLabels: ['chat_trace_event', 'chat_reply'],
        runTraceEventCounts: {
          chat_trace_event: 1,
          chat_reply: 1,
        },
      },
    });
  });

  it('requires an evidence output path for socket capture', async () => {
    const stderr = writable();
    const exitCode = await runChatPromptSocketEvidenceCli({
      argv: ['--content', 'hello'],
      io: io({ stderr }),
      gateway: { handleSendChatPrompt: vi.fn() },
    });

    expect(exitCode).toBe(2);
    expect(stderr.output()).toContain('--evidence-json is required for socket evidence capture.');
  });
});

function io(overrides: Partial<ReturnType<typeof ioBase>> = {}) {
  return {
    ...ioBase(),
    ...overrides,
  };
}

function ioBase() {
  return {
    cwd: process.cwd(),
    env: {},
    stdin: Readable.from([]),
    stdout: writable(),
    stderr: writable(),
  };
}

function writable() {
  let text = '';
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      text += chunk.toString();
      callback();
    },
  }) as Writable & { output(): string };
  stream.output = () => text;
  return stream;
}
