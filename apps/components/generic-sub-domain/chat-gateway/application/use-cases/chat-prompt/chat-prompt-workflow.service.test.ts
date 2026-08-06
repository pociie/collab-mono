import { describe, expect, it, vi } from 'vitest';
import type { ContextEvidenceContinuationCommand } from '../../../domain/coordination/index.js';
import { PromptRunContextEvidenceContinuation } from '../../../domain/prompt-run/index.js';
import type { ChatPromptClientConnectionPort } from '../../ports/client/chat-client-port.js';
import type { SubmitPromptRequest } from '../../ports/inbound/prompt-submission-use-case-ports.js';
import type { ReplyErrorPublisher } from '../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import { ChatPromptWorkflowService } from './chat-prompt-workflow.service.js';
import type { ContinuablePromptRequests } from './prompt-run/context/context-evidence-continuation.js';
import type { PromptRunSubmissionWorkflows } from './prompt-run/submission/prompt-run-submission-workflows.service.js';

const request: SubmitPromptRequest = {
  teamId: 'team-1',
  userId: 'user-1',
  content: 'Write docs',
  workspacePath: '/workspace',
  requestRef: { id: 'req-1', label: 'Original request', excerpt: 'Write docs' },
  history: [{ role: 'user', content: 'Write docs' }],
  taskRef: { id: 'task-1', label: 'Task', status: 'queued' },
};

const command: ContextEvidenceContinuationCommand = {
  kind: 'resume_with_context_evidence',
  status: 'ready',
  requestRefId: 'req-1',
  orchestratorRunId: 'orch-1',
  subAgentRunId: 'sub-1',
  coordinationId: 'coord-1',
  evidenceKind: 'coordination_response',
  loadedContext: [
    {
      kind: 'coordination_response',
      label: 'User response',
      excerpt: 'Use the supplied evidence',
      sourceRef: 'coord-1',
    },
  ],
};

const client = { id: 'socket-1', emit: vi.fn() } as ChatPromptClientConnectionPort;

function setup() {
  let requests: ContinuablePromptRequests | undefined;
  const send = vi.fn(async () => undefined);
  const create = vi.fn((value: ContinuablePromptRequests) => {
    requests = value;
    return { send };
  });
  const replyError = vi.fn();
  const service = new ChatPromptWorkflowService(
    { replyError } as ReplyErrorPublisher,
    { create } as unknown as PromptRunSubmissionWorkflows,
  );
  return {
    service,
    send,
    create,
    replyError,
    requests: () => {
      if (!requests) throw new Error('continuable requests unavailable');
      return requests;
    },
  };
}

describe('ChatPromptWorkflowService report-only compatibility', () => {
  it('preserves the ordinary public submission path', async () => {
    const context = setup();

    await context.service.send(client, request);

    expect(context.create).toHaveBeenCalledOnce();
    expect(context.send).toHaveBeenCalledWith(client, request);
    expect(context.replyError).not.toHaveBeenCalled();
  });

  it('resubmits a ready continuation through the ordinary path', async () => {
    const context = setup();
    await context.service.send(client, request);
    context.requests().remember({
      requestRef: request.requestRef!,
      request,
      workspacePath: '/workspace',
    });
    context.create.mockClear();
    context.send.mockClear();

    await expect(context.service.resumeWithContextEvidence(client, command)).resolves.toBe(true);

    expect(context.create).toHaveBeenCalledOnce();
    expect(context.send).toHaveBeenCalledOnce();
    expect(context.replyError).not.toHaveBeenCalled();
  });

  it('preserves the missing-original rejection', async () => {
    const context = setup();

    await expect(context.service.resumeWithContextEvidence(client, command)).resolves.toBe(false);

    expect(context.create).not.toHaveBeenCalled();
    expect(context.replyError).toHaveBeenCalledWith(client, {
      message: PromptRunContextEvidenceContinuation.missingOriginalRequestMessage(),
      requestRef: { id: 'req-1', label: 'Continuation', excerpt: 'coord-1' },
    });
  });
});
