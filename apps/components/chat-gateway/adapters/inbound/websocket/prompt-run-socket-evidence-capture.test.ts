import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { comparePromptRunEventEnvelopes } from '../cli/prompt-run-event-envelope-parity.js';
import { ChatGateway } from './chat.gateway.js';
import {
  createPromptRunSocketEvidenceCapture,
  writePromptRunSocketEvidence,
} from './prompt-run-socket-evidence-capture.js';

const conversationCapability = <TResult>(result: TResult) => ({
  conduct: vi.fn(() => result),
});

function gatewayWithPromptSubmission(
  promptSubmission: { send: (client: { emit(event: string, payload: unknown): void }, request: unknown) => Promise<void> },
) {
  return new ChatGateway(
    conversationCapability({ sessionId: 'session-1' }) as never,
    conversationCapability({ messageId: 'message-1' }) as never,
    conversationCapability({ instructionId: 'instruction-1' }) as never,
    conversationCapability({ halted: true }) as never,
    conversationCapability({ confirmed: true }) as never,
    conversationCapability(undefined) as never,
    conversationCapability({ closed: true }) as never,
    { resolveNegotiation: vi.fn() } as never,
    { resolveCoordination: vi.fn() } as never,
    { submitResponse: vi.fn() } as never,
    { register: vi.fn(), unregister: vi.fn() } as never,
    { resolve: vi.fn(async () => undefined) } as never,
    { publishStatus: vi.fn(), publishInspection: vi.fn() } as never,
    { cancel: vi.fn() } as never,
    { settle: vi.fn() } as never,
    { publishResults: vi.fn(async () => undefined) } as never,
    promptSubmission as never,
    { proposeForClient: vi.fn(async () => undefined) } as never,
  );
}

describe('prompt run socket evidence capture', () => {
  it('captures websocket prompt-run events as side-channel evidence through the existing gateway flow', async () => {
    const promptSubmission = {
      send: vi.fn(async (client: { emit(event: string, payload: unknown): void }, request: unknown) => {
        expect(request).toEqual({
          content: 'work in this directory',
          providerId: 'openai',
          model: 'gpt-test',
          workspacePath: '/repo',
        });
        client.emit('chat_trace_event', {
          event: {
            type: 'route_workflow_expectation',
            routeKind: 'workspace_edit_plan',
            routeWorkflowExpectation: { routeKind: 'workspace_edit_plan' },
          },
          requestRef: { id: 'request-1' },
          taskRef: { id: 'task-1', status: 'running' },
        });
        client.emit('chat_reply_delta', {
          delta: 'socket text',
          requestRef: { id: 'request-1' },
          taskRef: { id: 'task-1', status: 'running' },
        });
        client.emit('chat_reply', {
          content: 'socket final',
          requestRef: { id: 'request-1' },
          taskRef: { id: 'task-1', status: 'completed' },
        });
      }),
    };
    const gateway = gatewayWithPromptSubmission(promptSubmission);
    const capture = createPromptRunSocketEvidenceCapture({
      runId: 'run-socket',
      scenarioId: 'socket_work_directory_edit_smoke',
      providerId: 'openai',
      model: 'gpt-test',
      workspacePath: '/repo',
      plan: 'prompt://socket_work_directory_edit_smoke',
    });

    await gateway.handleSendChatPrompt(capture.client as never, {
      content: 'work in this directory',
      providerId: 'openai',
      model: 'gpt-test',
      workspacePath: '/repo',
    } as never);

    const evidence = capture.evidence();
    expect(promptSubmission.send).toHaveBeenCalledWith(capture.client, {
      content: 'work in this directory',
      providerId: 'openai',
      model: 'gpt-test',
      workspacePath: '/repo',
    });
    expect(evidence).toMatchObject({
      runId: 'run-socket',
      scenarioId: 'socket_work_directory_edit_smoke',
      plan: 'prompt://socket_work_directory_edit_smoke',
      status: 'captured_by_chat_gateway_socket',
      execution: {
        executionSurface: 'websocket',
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/repo',
        finalEventKind: 'chat_reply',
      },
      capturedEvidence: {
        chatTraceEventLabels: ['chat_trace_event', 'chat_reply_delta', 'chat_reply'],
        runTraceEventCounts: {
          chat_trace_event: 1,
          chat_reply_delta: 1,
          chat_reply: 1,
        },
        eventEnvelopeSummary: [
          expect.objectContaining({
            surface: 'socket',
            label: 'chat_trace_event',
            payloadKeys: ['event', 'requestRef', 'taskRef'],
            nestedEventType: 'route_workflow_expectation',
          }),
          expect.objectContaining({
            surface: 'socket',
            label: 'chat_reply_delta',
            payloadKeys: ['delta', 'requestRef', 'taskRef'],
          }),
          expect.objectContaining({
            surface: 'socket',
            label: 'chat_reply',
            payloadKeys: ['content', 'requestRef', 'taskRef'],
          }),
        ],
      },
    });
    expect(evidence.capturedEvidence.missingOrMalformedEvidence).toBeUndefined();
    expect(JSON.stringify(evidence.capturedEvidence.eventEnvelopeSummary)).not.toContain('socket final');
  });

  it('can compare captured socket events with CLI evidence through the event-envelope rule', () => {
    const capture = createPromptRunSocketEvidenceCapture({
      runId: 'run-socket',
      scenarioId: 'workspace-parity',
      providerId: 'openai',
      model: 'gpt-test',
      workspacePath: '/repo',
    });
    capture.client.emit('chat_trace_event', {
      event: {
        type: 'route_workflow_expectation',
        routeKind: 'model_response',
      },
      requestRef: { id: 'request-1' },
    });
    capture.client.emit('chat_reply', {
      content: 'socket final text',
      requestRef: { id: 'request-1' },
    });

    const comparison = comparePromptRunEventEnvelopes({
      cliEvents: [
        {
          event: 'chat_trace_event',
          payload: {
            event: {
              type: 'route_workflow_expectation',
              routeKind: 'model_response',
            },
            requestRef: { id: 'request-1' },
          },
        },
        {
          event: 'chat_reply',
          payload: {
            content: 'cli final text',
            requestRef: { id: 'request-1' },
          },
        },
      ],
      socketEvents: capture.events(),
      cliScenario: {
        scenarioId: 'workspace-parity',
        providerId: 'openai',
        model: 'gpt-test',
        workspacePath: '/repo',
      },
      socketScenario: {
        scenarioId: 'workspace-parity',
        providerId: 'openai',
        model: 'gpt-test',
        workspacePath: '/repo',
      },
    });

    expect(comparison.status).toBe('match');
    expect(comparison.classification).toBe('no_drift');
    expect(comparison.comparedEventCount).toBe(2);
  });

  it('records missing socket diagnostic trace evidence without changing prompt behavior', () => {
    const capture = createPromptRunSocketEvidenceCapture({ runId: 'run-empty' });

    capture.client.emit('chat_reply', { content: 'done' });

    expect(capture.evidence().capturedEvidence.missingOrMalformedEvidence).toBe('diagnostic_trace_not_emitted');
  });

  it('writes socket evidence JSON for downstream comparison without raw payload values', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'prompt-run-socket-evidence-'));
    const capture = createPromptRunSocketEvidenceCapture({
      runId: 'run-socket',
      scenarioId: 'workspace-parity',
      providerId: 'openai',
      model: 'gpt-test',
      workspacePath: '/repo',
    });
    capture.client.emit('chat_trace_event', {
      event: {
        type: 'route_workflow_expectation',
        routeKind: 'model_response',
      },
      requestRef: { id: 'request-1' },
    });
    capture.client.emit('chat_reply', {
      content: 'socket final text must not be copied',
      requestRef: { id: 'request-1' },
    });
    const outputPath = join(tempDir, 'nested', 'socket-evidence.json');

    const writtenPath = await writePromptRunSocketEvidence({
      outputPath,
      evidence: capture.evidence(),
    });

    const written = JSON.parse(await readFile(writtenPath, 'utf8')) as ReturnType<typeof capture.evidence>;
    expect(written).toMatchObject({
      runId: 'run-socket',
      scenarioId: 'workspace-parity',
      status: 'captured_by_chat_gateway_socket',
      execution: {
        executionSurface: 'websocket',
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/repo',
        finalEventKind: 'chat_reply',
      },
    });
    expect(written.capturedEvidence.eventEnvelopeSummary).toEqual([
      expect.objectContaining({
        surface: 'socket',
        label: 'chat_trace_event',
        payloadKeys: ['event', 'requestRef'],
        nestedEventType: 'route_workflow_expectation',
      }),
      expect.objectContaining({
        surface: 'socket',
        label: 'chat_reply',
        payloadKeys: ['content', 'requestRef'],
      }),
    ]);
    expect(JSON.stringify(written)).not.toContain('socket final text must not be copied');
  });
});
