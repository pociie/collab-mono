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
  runChatPromptPairedEvidenceCli,
} from './chat-prompt-paired-evidence-runner.js';
import type {
  SocketEvidencePromptGateway,
} from './chat-prompt-socket-evidence-runner.js';

describe('chat prompt paired evidence runner', () => {
  it('captures CLI and socket evidence with paired same-execution proof, then compares them', async () => {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'chat-paired-evidence-'));
    const cliEvidencePath = path.join(tempDir, 'cli-evidence.json');
    const socketEvidencePath = path.join(tempDir, 'socket-evidence.json');
    const comparisonPath = path.join(tempDir, 'comparison.json');
    const intakePath = path.join(tempDir, 'promotion-intake.json');
    const receivedRequests: SubmitPromptRequest[] = [];
    const gateway: SocketEvidencePromptGateway = {
      handleSendChatPrompt: vi.fn(async (client, request) => {
        receivedRequests.push(request);
        emitComparableEvents(client);
      }),
    };

    const exitCode = await runChatPromptPairedEvidenceCli({
      argv: [
        '--stdin',
        '--provider', 'codex',
        '--model', 'gpt-5.5',
        '--workspace', '.',
        '--patch-run-id', 'paired-run-1',
        '--scenario', 'p3_plan_doc_route_runtime_trace',
        '--plan', 'resources/plan/harness/downstream-websocket-parity-production-evidence-task.md',
        '--cli-evidence-json', cliEvidencePath,
        '--socket-evidence-json', socketEvidencePath,
        '--comparison-json', comparisonPath,
        '--intake-output', intakePath,
        '--capture-id', 'capture-1',
      ],
      io: {
        cwd: '/repo',
        env: {},
        stdin: Readable.from(['compare this plan document']),
        stdout: writable(),
        stderr: writable(),
      },
      gateway,
    });

    expect(exitCode).toBe(0);
    expect(receivedRequests).toHaveLength(1);
    expect(receivedRequests[0]).toMatchObject({
      content: 'compare this plan document',
      providerId: 'codex',
      model: 'gpt-5.5',
      workspacePath: '/repo',
    });
    expect(receivedRequests[0]).not.toHaveProperty('captureId');

    const cliEvidence = JSON.parse(await readFile(cliEvidencePath, 'utf8')) as Record<string, unknown>;
    const socketEvidence = JSON.parse(await readFile(socketEvidencePath, 'utf8')) as Record<string, unknown>;
    const comparison = JSON.parse(await readFile(comparisonPath, 'utf8')) as Record<string, unknown>;
    const intake = JSON.parse(await readFile(intakePath, 'utf8')) as Record<string, unknown>;
    const expectedProof = {
      kind: 'paired_cli_socket_same_execution',
      captureId: 'capture-1',
    };

    expect(cliEvidence).toMatchObject({
      runId: 'paired-run-1',
      scenarioId: 'p3_plan_doc_route_runtime_trace',
      capturedEvidence: {
        directDownstreamParityEvidence: expectedProof,
      },
    });
    expect(socketEvidence).toMatchObject({
      runId: 'paired-run-1',
      scenarioId: 'p3_plan_doc_route_runtime_trace',
      capturedEvidence: {
        directDownstreamParityEvidence: expectedProof,
      },
    });
    expect(comparison).toMatchObject({
      status: 'match',
      classification: 'no_drift',
      decisionClassification: 'no_drift',
      directDownstreamParityEvidenceSignal: 'directDownstreamParityEvidence: direct same-run CLI/socket capture; same scenario identity; runId=paired-run-1',
    });
    expect(intake).toMatchObject({
      selectedCandidate: 'downstream_websocket_parity',
      promotionDecision: 'reject_or_defer',
      decisionClassification: 'no_drift',
    });
  });

  it('requires both paired evidence output paths', async () => {
    const stderr = writable();
    const exitCode = await runChatPromptPairedEvidenceCli({
      argv: [
        '--content', 'hello',
        '--socket-evidence-json', 'socket.json',
      ],
      io: {
        cwd: '/repo',
        env: {},
        stdin: Readable.from([]),
        stdout: writable(),
        stderr,
      },
      gateway: { handleSendChatPrompt: vi.fn() },
    });

    expect(exitCode).toBe(2);
    expect(stderr.output()).toContain('--cli-evidence-json is required for paired evidence capture.');
  });
});

function emitComparableEvents(
  client: ChatPromptClientConnectionPort,
): void {
  client.emit('chat_trace_event', {
    event: {
      type: 'route_workflow_expectation',
      routeKind: 'model_response',
    },
  });
  client.emit('chat_reply_delta', { delta: 'answer text' });
  client.emit('chat_reply', { content: 'final answer' });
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
