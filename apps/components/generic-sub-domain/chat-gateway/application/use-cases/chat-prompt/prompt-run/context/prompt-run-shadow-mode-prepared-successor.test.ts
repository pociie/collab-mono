import { describe, expect, it } from 'vitest';
import { InMemoryPromptRunShadowModePreparedSuccessorAuthority } from '../../../../../adapters/outbound/memory/in-memory-prompt-run-shadow-mode-prepared-successor-authority.js';
import type { ContextEvidenceContinuationCommand } from '../../../../../domain/coordination/index.js';
import type { PromptRunShadowModePreparedSuccessorReceipt } from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import { ContinuablePromptRequests } from './context-evidence-continuation.js';
import { PromptRunShadowModePreparedSuccessorOwner } from './prompt-run-shadow-mode-prepared-successor.js';

const command: ContextEvidenceContinuationCommand = {
  kind: 'resume_with_context_evidence',
  status: 'ready',
  requestRefId: 'req-one',
  orchestratorRunId: 'orchestrator-one',
  subAgentRunId: 'sub-agent-one',
  coordinationId: 'coordination-one',
  evidenceKind: 'coordination_response',
  loadedContext: [
    {
      kind: 'coordination_response',
      label: 'Answer',
      excerpt: 'Continue with this evidence',
      sourceRef: 'coordination-one',
    },
  ],
};

const principal = {
  connectionId: 'connection-one',
  claimedTeamId: 'team-one',
  claimedUserId: 'user-one',
} as const;

describe('PromptRunShadowModePreparedSuccessorOwner', () => {
  it('mints only from the actual ready continuation and preserves a one-shot generation', () => {
    const requests = new ContinuablePromptRequests();
    const authority = new InMemoryPromptRunShadowModePreparedSuccessorAuthority();
    const owner = new PromptRunShadowModePreparedSuccessorOwner(requests, authority);

    expect(owner.prepare(command, principal)).toBeUndefined();
    requests.remember({
      requestRef: { id: 'req-one', label: 'Original', excerpt: 'Implement the plan' },
      request: {
        teamId: 'team-one',
        userId: 'user-one',
        content: 'Implement the plan',
        workspacePath: '/private/workspace',
        history: [],
        taskRef: { id: 'task-one', label: 'Task', status: 'running' },
      },
      workspacePath: '/private/workspace',
    });

    const receipt = owner.prepare(command, principal);
    expect(receipt).toBeDefined();
    expect(JSON.stringify(receipt)).toBe('{}');
    const material = authority.claim(receipt!, value => value);
    expect(JSON.stringify(material.generation)).toBe('{}');
    expect(material.request).toMatchObject({
      requestRefId: 'req-one',
      taskRefId: 'task-one',
      teamId: 'team-one',
      userId: 'user-one',
      candidateWorkspacePath: '/private/workspace',
    });
    expect(material.request.content).toContain('[Continuation]');
    expect(material.correlation).toEqual({
      originalRequestRefId: 'req-one',
      successorRequestRefId: 'req-one',
      successorTaskRefId: 'task-one',
      claimedPrincipal: principal,
      coordinationId: 'coordination-one',
      originalOrchestratorRunId: 'orchestrator-one',
      subAgentRunId: 'sub-agent-one',
    });
    expect(() => authority.claim(receipt!, value => value)).toThrow('receipt invalid');
  });

  it('rejects a claimed principal that does not own the prepared request', () => {
    const requests = new ContinuablePromptRequests();
    const authority = new InMemoryPromptRunShadowModePreparedSuccessorAuthority();
    requests.remember({
      requestRef: { id: 'req-one', label: 'Original', excerpt: 'Implement' },
      request: {
        teamId: 'team-one',
        userId: 'user-one',
        content: 'Implement',
        history: [],
      },
    });
    const owner = new PromptRunShadowModePreparedSuccessorOwner(requests, authority);
    expect(() => owner.prepare(command, { ...principal, claimedUserId: 'user-two' })).toThrow(
      'request mismatch',
    );
  });

  it('keeps prepared proofs bounded, foreign-safe, one-shot, and reentry-safe', () => {
    const requests = new ContinuablePromptRequests();
    const authority = new InMemoryPromptRunShadowModePreparedSuccessorAuthority(1);
    requests.remember({
      requestRef: { id: 'req-one', label: 'Original', excerpt: 'Implement' },
      request: {
        teamId: 'team-one',
        userId: 'user-one',
        content: 'Implement',
        history: [],
      },
    });
    const owner = new PromptRunShadowModePreparedSuccessorOwner(requests, authority);
    const evicted = owner.prepare(command, principal)!;
    const receipt = owner.prepare(command, principal)!;
    expect(() => authority.claim(evicted, value => value)).toThrow('receipt invalid');
    expect(() =>
      authority.claim(
        Object.freeze({}) as PromptRunShadowModePreparedSuccessorReceipt,
        value => value,
      ),
    ).toThrow('receipt invalid');
    expect(() => authority.claim(receipt, () => authority.claim(receipt, value => value))).toThrow(
      'receipt invalid',
    );
    expect(() => authority.claim(receipt, value => value)).toThrow('receipt invalid');
  });
});
