import { describe, expect, it, vi } from 'vitest';
import { InMemoryPromptRunShadowModePreparedSuccessorAuthority } from '../../../../../adapters/outbound/memory/in-memory-prompt-run-shadow-mode-prepared-successor-authority.js';
import type { ContextEvidenceContinuationCommand } from '../../../../../domain/coordination/index.js';
import type { SubmittedPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type {
  PromptRunShadowModePreparedSuccessorIssueMaterial,
  PromptRunShadowModePreparedSuccessorReceipt,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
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

function readyRequest(): SubmittedPromptRequest {
  return {
    teamId: 'team-one',
    userId: 'user-one',
    content: '[Continuation]\nImplement the plan',
    workspacePath: '/private/workspace',
    history: [],
    requestRef: { id: 'req-one', label: 'Continuation', excerpt: 'Implement the plan' },
    taskRef: { id: 'task-one', label: 'Task', status: 'running' },
  };
}

describe('PromptRunShadowModePreparedSuccessorOwner', () => {
  it('issues from the actual ready request and returns a frozen private proof', () => {
    const authority = new InMemoryPromptRunShadowModePreparedSuccessorAuthority();
    const owner = new PromptRunShadowModePreparedSuccessorOwner(authority);

    const proof = owner.issueFromReady({
      command,
      request: readyRequest(),
      claimedPrincipal: principal,
    });

    expect(proof).toBeDefined();
    expect(Object.isFrozen(proof)).toBe(true);
    expect(Object.isFrozen(proof?.correlation)).toBe(true);
    expect(Object.isFrozen(proof?.correlation.claimedPrincipal)).toBe(true);
    expect(JSON.stringify(proof?.receipt)).toBe('{}');
    const material = authority.claim(proof!.receipt, value => value);
    expect(JSON.stringify(material.generation)).toBe('{}');
    expect(material.request).toEqual({
      requestRefId: 'req-one',
      taskRefId: 'task-one',
      teamId: 'team-one',
      userId: 'user-one',
      content: '[Continuation]\nImplement the plan',
      candidateWorkspacePath: '/private/workspace',
    });
    expect(material.correlation).toEqual(proof?.correlation);
    expect(() => authority.claim(proof!.receipt, value => value)).toThrow('receipt invalid');
  });

  it('passes the exact same frozen correlation object to the issuer and the proof', () => {
    const receipt = Object.freeze({}) as PromptRunShadowModePreparedSuccessorReceipt;
    const issuer = {
      issue: vi.fn((_material: PromptRunShadowModePreparedSuccessorIssueMaterial) => receipt),
    };
    const owner = new PromptRunShadowModePreparedSuccessorOwner(issuer);

    const proof = owner.issueFromReady({
      command,
      request: readyRequest(),
      claimedPrincipal: principal,
    });

    const issued = issuer.issue.mock.calls[0]?.[0];
    expect(proof?.receipt).toBe(receipt);
    expect(issued?.correlation).toBe(proof?.correlation);
    expect(Object.isFrozen(issued?.correlation)).toBe(true);
    expect(Object.isFrozen(issued?.correlation.claimedPrincipal)).toBe(true);
  });

  it('preserves absence of optional task and workspace keys', () => {
    const authority = new InMemoryPromptRunShadowModePreparedSuccessorAuthority();
    const owner = new PromptRunShadowModePreparedSuccessorOwner(authority);
    const request: SubmittedPromptRequest = {
      teamId: 'team-one',
      userId: 'user-one',
      content: 'Continue',
      history: [],
      requestRef: { id: 'req-one', label: 'Continuation', excerpt: 'Continue' },
    };

    const proof = owner.issueFromReady({ command, request, claimedPrincipal: principal });
    const material = authority.claim(proof!.receipt, value => value);

    expect(material.request).not.toHaveProperty('taskRefId');
    expect(material.request).not.toHaveProperty('candidateWorkspacePath');
    expect(proof?.correlation).not.toHaveProperty('successorTaskRefId');
  });

  it.each([
    {
      label: 'request reference mismatch',
      input: () => ({
        command,
        request: { ...readyRequest(), requestRef: { id: 'req-two', label: 'Other', excerpt: '' } },
        claimedPrincipal: principal,
      }),
    },
    {
      label: 'claimed team mismatch',
      input: () => ({
        command,
        request: { ...readyRequest(), teamId: 'team-two' },
        claimedPrincipal: principal,
      }),
    },
    {
      label: 'claimed user mismatch',
      input: () => ({
        command,
        request: { ...readyRequest(), userId: 'user-two' },
        claimedPrincipal: principal,
      }),
    },
    {
      label: 'blank workspace',
      input: () => ({
        command,
        request: { ...readyRequest(), workspacePath: ' ' },
        claimedPrincipal: principal,
      }),
    },
    {
      label: 'surplus request field',
      input: () => ({
        command,
        request: { ...readyRequest(), routeKind: 'forged' },
        claimedPrincipal: principal,
      }),
    },
    {
      label: 'surplus request reference field',
      input: () => ({
        command,
        request: {
          ...readyRequest(),
          requestRef: { ...readyRequest().requestRef, workspace: '/forged' },
        },
        claimedPrincipal: principal,
      }),
    },
    {
      label: 'surplus task field',
      input: () => ({
        command,
        request: {
          ...readyRequest(),
          taskRef: { id: 'task-one', label: 'Task', status: 'running' as const, mode: 'forged' },
        },
        claimedPrincipal: principal,
      }),
    },
    {
      label: 'surplus command field',
      input: () => ({
        command: { ...command, authority: 'forged' },
        request: readyRequest(),
        claimedPrincipal: principal,
      }),
    },
    {
      label: 'surplus principal field',
      input: () => ({
        command,
        request: readyRequest(),
        claimedPrincipal: { ...principal, role: 'forged' },
      }),
    },
  ])('returns undefined without issuing for a $label', ({ input }) => {
    const receipt = Object.freeze({}) as PromptRunShadowModePreparedSuccessorReceipt;
    const issuer = {
      issue: vi.fn((_material: PromptRunShadowModePreparedSuccessorIssueMaterial) => receipt),
    };
    const owner = new PromptRunShadowModePreparedSuccessorOwner(issuer);

    expect(
      owner.issueFromReady(
        input() as unknown as Parameters<
          PromptRunShadowModePreparedSuccessorOwner['issueFromReady']
        >[0],
      ),
    ).toBeUndefined();
    expect(issuer.issue).not.toHaveBeenCalled();
  });

  it('returns undefined when the issuer rejects the material', () => {
    const owner = new PromptRunShadowModePreparedSuccessorOwner({
      issue: () => {
        throw new Error('unavailable');
      },
    });

    expect(
      owner.issueFromReady({ command, request: readyRequest(), claimedPrincipal: principal }),
    ).toBeUndefined();
  });

  it('keeps authority receipts bounded, foreign-safe, one-shot, and reentry-safe', () => {
    const authority = new InMemoryPromptRunShadowModePreparedSuccessorAuthority(1);
    const owner = new PromptRunShadowModePreparedSuccessorOwner(authority);
    const evicted = owner.issueFromReady({
      command,
      request: readyRequest(),
      claimedPrincipal: principal,
    })!;
    const current = owner.issueFromReady({
      command,
      request: readyRequest(),
      claimedPrincipal: principal,
    })!;

    expect(() => authority.claim(evicted.receipt, value => value)).toThrow('receipt invalid');
    expect(() =>
      authority.claim(
        Object.freeze({}) as PromptRunShadowModePreparedSuccessorReceipt,
        value => value,
      ),
    ).toThrow('receipt invalid');
    expect(() =>
      authority.claim(current.receipt, () => authority.claim(current.receipt, value => value)),
    ).toThrow('receipt invalid');
    expect(() => authority.claim(current.receipt, value => value)).toThrow('receipt invalid');
  });
});
