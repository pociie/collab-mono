import type {
  PromptRunRequestRef,
} from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it } from 'vitest';
import type {
  ContextEvidenceContinuationCommand,
} from '../../../../../domain/coordination/index.js';
import type {
  PromptRunContextRef,
} from '../../../../../domain/prompt-run/index.js';
import {
  ContinuablePromptRequests,
} from './context-evidence-continuation.js';
import type {
  SubmitPromptRequest,
} from '../../../../ports/inbound/prompt-submission-use-case-ports.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Original request',
  excerpt: 'Write docs',
};

const existingContextRef: PromptRunContextRef = {
  kind: 'chat_message',
  id: 'ctx-1',
  label: 'Existing context',
  excerpt: 'Existing excerpt',
  content: 'Existing context content',
};

const originalContextRefs: PromptRunContextRef[] = [existingContextRef];

const originalRequest: SubmitPromptRequest = {
  teamId: 'team-1',
  userId: 'user-1',
  content: 'Write docs',
  attachments: [{ path: 'docs/a.md', name: 'a.md', content: 'A' }],
  contextRefs: originalContextRefs,
  workspacePath: '/workspace',
  requestRef,
  history: [{ role: 'user', content: 'hello' }],
  taskRef: { id: 'task-1', label: 'Task', status: 'queued' },
};

function continuationCommand(excerpt: string): ContextEvidenceContinuationCommand {
  return {
    kind: 'resume_with_context_evidence',
    status: 'ready',
    requestRefId: 'req-1',
    orchestratorRunId: 'orch-1',
    subAgentRunId: 'sub-1',
    coordinationId: 'coord-1',
    evidenceKind: 'coordination_response',
    loadedContext: [{
      kind: 'coordination_response',
      label: 'User response',
      excerpt,
      sourceRef: 'coord-1',
    }],
  };
}

describe('ContinuablePromptRequests', () => {
  it('prepares a continuation request with coordination evidence and running task state', () => {
    const records = new ContinuablePromptRequests();
    const longExcerpt = 'x'.repeat(260);

    records.remember({
      requestRef,
      request: originalRequest,
      workspacePath: '/workspace',
    });
    originalContextRefs.push({
      kind: 'chat_message',
      id: 'late-mutation',
      label: 'Late mutation',
      excerpt: 'mutated',
      content: 'mutated',
    });

    const decision = records.prepareContinuation(continuationCommand(longExcerpt));
    const request = decision.match({
      ready: continuationRequest => continuationRequest,
      missingOriginalRequest: () => undefined,
    });

    expect(request?.requestRef).toEqual(requestRef);
    expect(request?.content).toContain('[Continuation]');
    expect(request?.content).toContain('coordinationId: coord-1');
    expect(request?.taskRef).toEqual({
      id: 'task-1',
      label: 'Task',
      status: 'running',
    });
    expect(request?.contextRefs).toHaveLength(2);
    expect(request?.contextRefs?.[0]).toEqual(existingContextRef);
    expect(request?.contextRefs?.[1]).toEqual({
      kind: 'chat_message',
      id: 'coordination:coord-1:0',
      label: 'User response',
      excerpt: longExcerpt.slice(0, 220),
      content: [
        '[Coordination Evidence: coord-1]',
        longExcerpt,
      ].join('\n'),
    });
  });

  it('keeps request and task refs available for adapter follow-up actions', () => {
    const records = new ContinuablePromptRequests();

    records.remember({
      requestRef,
      request: originalRequest,
      workspacePath: '/workspace',
    });

    expect(records.requestRefById('req-1')).toEqual(requestRef);
    expect(records.taskRefByRequestId('req-1')).toEqual({
      id: 'task-1',
      label: 'Task',
      status: 'queued',
    });
  });

  it('returns a missing original request decision when no snapshot is recorded', () => {
    const records = new ContinuablePromptRequests();

    const decision = records.prepareContinuation(continuationCommand('Use this evidence'));

    expect(decision.match({
      ready: () => undefined,
      missingOriginalRequest: missingRequestRef => missingRequestRef,
    })).toEqual({
        id: 'req-1',
        label: 'Continuation',
        excerpt: 'coord-1',
    });
  });
});
