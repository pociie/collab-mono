import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { ContextEvidenceContinuationCommand } from '../../../../../domain/coordination/index.js';
import type { OrchestratorRun } from '../../../../../domain/prompt-run/index.js';
import type { SubmittedPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type {
  PromptRunShadowModeClaimedPrincipal,
  PromptRunShadowModeContinuationCorrelation,
  PromptRunShadowModeFreshDerivationReceipt,
  PromptRunShadowModePreparedSuccessorGeneration,
  PromptRunShadowModePreparedSuccessorReceipt,
  PromptRunShadowModeReservationChallenge,
  PromptRunShadowModeRunCancellationChallenge,
  PromptRunShadowModeRunCancellationChallengeIssuer,
  PromptRunShadowModeTransitionReceipt,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import type {
  PromptRunShadowModeReservedContinuationClaim,
  PromptRunShadowModeReservedContinuationClaimFacts,
  PromptRunShadowModeReservedContinuationClaimResult,
} from '../lifetime/prompt-run-shadow-mode-binding-lifetime-owner.js';
import type { PromptRunShadowModeTransitionAuthorizer } from '../readiness/prompt-run-shadow-mode-transition-authorizer.js';
import {
  PromptRunShadowModeContinuationTransferCoordinator,
  type PromptRunShadowModeReservedSubmissionCarrier,
} from './prompt-run-shadow-mode-continuation-transfer-coordinator.js';
import type { PromptRunShadowModePreparedSuccessorProof } from './prompt-run-shadow-mode-prepared-successor.js';

const principal = Object.freeze({
  connectionId: 'connection-one',
  claimedTeamId: 'team-one',
  claimedUserId: 'user-one',
}) satisfies PromptRunShadowModeClaimedPrincipal;

interface LifetimeClaimInput<T> {
  readonly command: ContextEvidenceContinuationCommand;
  readonly connectionId: string;
  readonly accept: (facts: PromptRunShadowModeReservedContinuationClaimFacts) => T;
}

interface LifetimeConsumeInput {
  readonly claim: PromptRunShadowModeReservedContinuationClaim;
  readonly correlation: PromptRunShadowModeContinuationCorrelation;
  readonly successorOrchestratorRunId: string;
  readonly authorize: (
    challenge: PromptRunShadowModeReservationChallenge,
  ) => PromptRunShadowModeTransitionReceipt;
}

class FakeLifetimeOwner {
  calls = 0;
  reserveCalls: Array<{
    readonly command: ContextEvidenceContinuationCommand;
    readonly connectionId: string;
  }> = [];
  mode: 'ordinary' | 'denied' | 'claimed' = 'claimed';
  consumeCalls: unknown[] = [];
  abandonCalls: unknown[] = [];
  attemptCancellation = Object.freeze({
    cancelAttempt: () => undefined,
    releaseAttempt: () => undefined,
  });

  constructor(public expiresAt = 1_100) {}

  reserveForContinuation(input: {
    readonly command: ContextEvidenceContinuationCommand;
    readonly connectionId: string;
  }): unknown {
    this.reserveCalls.push(input);
    return Object.freeze({ status: 'completed' as const, value: undefined });
  }

  claimReservedContinuation<T>(
    input: LifetimeClaimInput<T>,
  ): PromptRunShadowModeReservedContinuationClaimResult<T> {
    this.calls += 1;
    if (this.mode === 'ordinary') return Object.freeze({ status: 'ordinary_unreserved' });
    if (this.mode === 'denied') {
      return Object.freeze({
        status: 'reserved_denied',
        disposition: 'suppress_ordinary_candidate',
      });
    }
    const facts = Object.freeze({
      claim: Object.freeze({}) as PromptRunShadowModeReservedContinuationClaim,
      claimedPrincipal: principal,
      requestRefId: input.command.requestRefId,
      taskRefId: 'task-one',
      expiresAt: this.expiresAt,
    });
    return Object.freeze({
      status: 'reserved_claimed',
      disposition: 'suppress_ordinary_candidate',
      value: input.accept(facts),
    });
  }

  consumeReservedContinuation(input: LifetimeConsumeInput): unknown {
    this.consumeCalls.push(input);
    input.authorize(Object.freeze({}) as PromptRunShadowModeReservationChallenge);
    return Object.freeze({
      status: 'completed' as const,
      value: Object.freeze({ attemptCancellation: this.attemptCancellation }),
    });
  }

  abandonReservedContinuation(input: unknown): unknown {
    this.abandonCalls.push(input);
    return Object.freeze({ status: 'completed' as const, value: undefined });
  }
}

class FakePreparedOwner {
  calls = 0;
  fail = false;
  lastRequest?: SubmittedPromptRequest;

  issueFromReady(input: {
    readonly command: ContextEvidenceContinuationCommand;
    readonly request: SubmittedPromptRequest;
    readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
  }): PromptRunShadowModePreparedSuccessorProof | undefined {
    this.calls += 1;
    this.lastRequest = input.request;
    if (this.fail) return undefined;
    const correlation: PromptRunShadowModeContinuationCorrelation = Object.freeze({
      originalRequestRefId: input.command.requestRefId,
      successorRequestRefId: input.request.requestRef.id,
      ...(input.request.taskRef === undefined
        ? {}
        : { successorTaskRefId: input.request.taskRef.id }),
      claimedPrincipal: Object.freeze({ ...input.claimedPrincipal }),
      coordinationId: input.command.coordinationId,
      originalOrchestratorRunId: input.command.orchestratorRunId,
      subAgentRunId: input.command.subAgentRunId,
    });
    return Object.freeze({
      receipt: Object.freeze({}) as PromptRunShadowModePreparedSuccessorReceipt,
      correlation,
    });
  }
}

function transferDependencies(): readonly [
  PromptRunShadowModeRunCancellationChallengeIssuer,
  PromptRunShadowModeTransitionAuthorizer,
] {
  const cancellation = Object.freeze({}) as PromptRunShadowModeRunCancellationChallenge;
  const receipt = Object.freeze({}) as PromptRunShadowModeTransitionReceipt;
  return [
    Object.freeze({ issue: () => cancellation }),
    Object.freeze({
      authorize: () => receipt,
    }) as unknown as PromptRunShadowModeTransitionAuthorizer,
  ];
}

function command(requestRefId = 'req-one'): ContextEvidenceContinuationCommand {
  return {
    kind: 'resume_with_context_evidence',
    status: 'ready',
    requestRefId,
    orchestratorRunId: `orchestrator-${requestRefId}`,
    subAgentRunId: `sub-agent-${requestRefId}`,
    coordinationId: `coordination-${requestRefId}`,
    evidenceKind: 'coordination_response',
    loadedContext: [
      {
        kind: 'coordination_response',
        label: 'Reviewed result',
        excerpt: 'Continue with the accepted scope.',
        sourceRef: `coordination-${requestRefId}`,
      },
    ],
  };
}

function request(requestRefId = 'req-one'): SubmittedPromptRequest {
  return {
    teamId: 'team-one',
    userId: 'user-one',
    content: 'Continue the implementation',
    providerId: 'codex',
    model: 'gpt-test',
    reasoningEffort: 'high',
    attachments: [{ name: 'plan.md', path: '/private/plan.md', mimeType: 'text/markdown' }],
    contextRefs: [
      {
        kind: 'coordination_response',
        label: 'Reviewed result',
        excerpt: 'Continue with the accepted scope.',
        sourceRef: `coordination-${requestRefId}`,
      },
    ],
    workspacePath: '/private/workspace',
    requestRef: {
      id: requestRefId,
      label: 'Continuation',
      excerpt: 'Continue the implementation',
    },
    history: [{ role: 'user', content: 'Implement the plan' }],
    taskRef: { id: 'task-one', label: 'Implementation', status: 'running' },
  };
}

function transferMaterial() {
  const correlation = Object.freeze({
    originalRequestRefId: 'req-original',
    successorRequestRefId: 'req-successor',
    successorTaskRefId: 'task-one',
    claimedPrincipal: principal,
    coordinationId: 'coordination-one',
    originalOrchestratorRunId: 'orchestrator-original',
    subAgentRunId: 'sub-agent-one',
  }) satisfies PromptRunShadowModeContinuationCorrelation;
  const facts = Object.freeze({
    reservationClaim: Object.freeze({}) as PromptRunShadowModeReservedContinuationClaim,
    preparedReceipt: Object.freeze({}) as PromptRunShadowModePreparedSuccessorReceipt,
    correlation,
    expiresAt: 1_100,
  });
  const freshDerivation = Object.freeze({
    receipt: Object.freeze({}) as PromptRunShadowModeFreshDerivationReceipt,
    generation: Object.freeze({}) as PromptRunShadowModePreparedSuccessorGeneration,
  });
  const persistedSuccessor = { id: 'orchestrator-successor' } as OrchestratorRun;
  return { facts, freshDerivation, persistedSuccessor };
}

function reservedCarrier(
  result: ReturnType<PromptRunShadowModeContinuationTransferCoordinator['prepareReady']>,
): PromptRunShadowModeReservedSubmissionCarrier {
  if (result.lane !== 'reserved') throw new Error('expected reserved lane');
  return result.carrier;
}

describe('PromptRunShadowModeContinuationTransferCoordinator', () => {
  it('orders exact cancellation issue before synchronous authorization and lifetime consume', () => {
    const order: string[] = [];
    const lifetime = new FakeLifetimeOwner();
    const material = transferMaterial();
    const cancellation = Object.freeze({}) as PromptRunShadowModeRunCancellationChallenge;
    const reservation = Object.freeze({}) as PromptRunShadowModeReservationChallenge;
    const transition = Object.freeze({}) as PromptRunShadowModeTransitionReceipt;
    const issue = vi.fn(input => {
      order.push('cancellation');
      expect(input).toEqual({
        generation: material.freshDerivation.generation,
        correlation: material.facts.correlation,
        persistedSuccessor: material.persistedSuccessor,
      });
      expect(input.generation).toBe(material.freshDerivation.generation);
      expect(input.correlation).toBe(material.facts.correlation);
      expect(input.persistedSuccessor).toBe(material.persistedSuccessor);
      return cancellation;
    });
    lifetime.consumeReservedContinuation = vi.fn((input: LifetimeConsumeInput) => {
      order.push('consume');
      expect(input.claim).toBe(material.facts.reservationClaim);
      expect(input.correlation).toBe(material.facts.correlation);
      expect(input.successorOrchestratorRunId).toBe(material.persistedSuccessor.id);
      expect(input.authorize(reservation)).toBe(transition);
      return Object.freeze({
        status: 'completed' as const,
        value: Object.freeze({ attemptCancellation: lifetime.attemptCancellation }),
      });
    });
    const authorize = vi.fn(input => {
      order.push('authorize');
      expect(input).toEqual({
        derivation: material.freshDerivation.receipt,
        reservation,
        cancellation,
      });
      expect(input.derivation).toBe(material.freshDerivation.receipt);
      expect(input.reservation).toBe(reservation);
      expect(input.cancellation).toBe(cancellation);
      return transition;
    });
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      new FakePreparedOwner(),
      Object.freeze({ issue }),
      Object.freeze({ authorize }) as unknown as PromptRunShadowModeTransitionAuthorizer,
    );

    expect(coordinator.transferAfterPersistence(material)).toBe(lifetime.attemptCancellation);
    expect(order).toEqual(['cancellation', 'consume', 'authorize']);
    expect(issue).toHaveBeenCalledOnce();
    expect(authorize).toHaveBeenCalledOnce();
    expect(lifetime.consumeReservedContinuation).toHaveBeenCalledOnce();
    expect(lifetime.abandonCalls).toEqual([]);
  });

  it('contains every private transfer failure and abandons exact custody without authority', () => {
    const lifetime = new FakeLifetimeOwner();
    const material = transferMaterial();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      new FakePreparedOwner(),
      Object.freeze({
        issue: () => {
          throw new Error('private cancellation failure');
        },
      }),
      Object.freeze({ authorize: vi.fn() }) as unknown as PromptRunShadowModeTransitionAuthorizer,
    );

    expect(coordinator.transferAfterPersistence(material)).toBeUndefined();
    expect(lifetime.consumeCalls).toEqual([]);
    expect(lifetime.abandonCalls).toEqual([{ claim: material.facts.reservationClaim }]);

    const throwingLifetime = new FakeLifetimeOwner();
    throwingLifetime.abandonReservedContinuation = vi.fn(() => {
      throw new Error('private cleanup failure');
    });
    const [, authorizer] = transferDependencies();
    const cleanupCoordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      throwingLifetime,
      new FakePreparedOwner(),
      Object.freeze({ issue: () => Object.freeze({}) as never }),
      authorizer,
    );
    expect(() => cleanupCoordinator.abandonReservedContinuation(material.facts)).not.toThrow();
  });

  it('keeps proof-to-consume and abandon methods synchronous and source-negative', () => {
    const source = readFileSync(
      new URL('./prompt-run-shadow-mode-continuation-transfer-coordinator.ts', import.meta.url),
      'utf8',
    );
    const transfer = source.slice(
      source.indexOf('  transferAfterPersistence('),
      source.indexOf(
        '  abandonReservedContinuation(',
        source.indexOf('  transferAfterPersistence('),
      ),
    );
    const abandon = source.slice(
      source.indexOf('  abandonReservedContinuation('),
      source.indexOf(
        '  private prepareClaimValue(',
        source.indexOf('  abandonReservedContinuation('),
      ),
    );
    for (const method of [transfer, abandon]) {
      expect(method).not.toMatch(
        /\basync\b|\bawait\b|\.then\b|\bPromise\b|queueMicrotask|setTimeout/,
      );
    }
    expect(transfer).toContain('this.runCancellationChallengeIssuer.issue');
    expect(transfer).toContain('this.lifetimeOwner.consumeReservedContinuation');
    expect(transfer).toContain('this.transitionAuthorizer.authorize');
    expect(transfer.indexOf('runCancellationChallengeIssuer.issue')).toBeLessThan(
      transfer.indexOf('lifetimeOwner.consumeReservedContinuation'),
    );
  });

  it('delegates negotiation reservation through the same coordinator owner', () => {
    const lifetime = new FakeLifetimeOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      new FakePreparedOwner(),
      ...transferDependencies(),
    );
    const exactCommand = command();

    expect(coordinator.reserve({ command: exactCommand, connectionId: 'connection-one' })).toEqual({
      status: 'completed',
      value: undefined,
    });
    expect(lifetime.reserveCalls).toEqual([
      { command: exactCommand, connectionId: 'connection-one' },
    ]);
    expect(lifetime.reserveCalls[0]?.command).toBe(exactCommand);
  });

  it('preserves the ordinary lane when no reservation exists', () => {
    const lifetime = new FakeLifetimeOwner();
    lifetime.mode = 'ordinary';
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      256,
      60,
      () => 1_000,
    );

    const result = coordinator.prepareReady({
      command: command(),
      request: request(),
      connectionId: 'connection-one',
    });

    expect(result).toEqual({ lane: 'ordinary' });
    expect(Object.isFrozen(result)).toBe(true);
    expect(lifetime.calls).toBe(1);
    expect(prepared.calls).toBe(0);
  });

  it('binds the exact request to one opaque carrier and returns only private canonical facts', () => {
    const lifetime = new FakeLifetimeOwner();
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      256,
      60,
      () => 1_000,
    );
    const actualCommand = command();
    const actualRequest = request();
    const ready = coordinator.prepareReady({
      command: actualCommand,
      request: actualRequest,
      connectionId: 'connection-one',
    });
    const carrier = reservedCarrier(ready);

    expect(prepared.lastRequest).toBe(actualRequest);
    expect(Object.isFrozen(ready)).toBe(true);
    expect(Object.isFrozen(carrier)).toBe(true);
    expect(JSON.stringify(carrier)).toBe('{}');

    let received: unknown;
    const claimed = coordinator.claimForSubmission({
      carrier,
      request: actualRequest,
      connectionId: 'connection-one',
      accept: facts => {
        received = facts;
        expect(Object.isFrozen(facts)).toBe(true);
        expect(JSON.stringify(facts.reservationClaim)).toBe('{}');
        expect(JSON.stringify(facts.preparedReceipt)).toBe('{}');
        expect(facts.correlation).toMatchObject({
          originalRequestRefId: 'req-one',
          successorRequestRefId: 'req-one',
          successorTaskRefId: 'task-one',
        });
        expect(facts.expiresAt).toBe(1_060);
        return 'accepted';
      },
    });

    expect(received).toBeDefined();
    expect(claimed).toEqual({ status: 'claimed', value: 'accepted' });
    expect(Object.isFrozen(claimed)).toBe(true);
    expect(
      coordinator.claimForSubmission({
        carrier,
        request: actualRequest,
        connectionId: 'connection-one',
        accept: () => 'replayed',
      }),
    ).toEqual({ status: 'denied' });
  });

  it('turns reservation denial, prepared-proof failure, and exact-request replay into suppression-only carriers', () => {
    const lifetime = new FakeLifetimeOwner();
    lifetime.mode = 'denied';
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      256,
      60,
      () => 1_000,
    );
    const actualRequest = request();
    const first = reservedCarrier(
      coordinator.prepareReady({
        command: command(),
        request: actualRequest,
        connectionId: 'connection-one',
      }),
    );
    expect(
      coordinator.claimForSubmission({
        carrier: first,
        request: actualRequest,
        connectionId: 'connection-one',
        accept: () => 'forbidden',
      }),
    ).toEqual({ status: 'denied' });

    lifetime.mode = 'ordinary';
    const replay = coordinator.prepareReady({
      command: command(),
      request: actualRequest,
      connectionId: 'connection-one',
    });
    expect(replay.lane).toBe('reserved');
    expect(lifetime.calls).toBe(1);

    const failedRequest = request('req-failed');
    lifetime.mode = 'claimed';
    prepared.fail = true;
    const failed = reservedCarrier(
      coordinator.prepareReady({
        command: command('req-failed'),
        request: failedRequest,
        connectionId: 'connection-one',
      }),
    );
    expect(
      coordinator.claimForSubmission({
        carrier: failed,
        request: failedRequest,
        connectionId: 'connection-one',
        accept: () => 'forbidden',
      }),
    ).toEqual({ status: 'denied' });
  });

  it('rejects a value-equal foreign request without burning the rightful exact request', () => {
    const lifetime = new FakeLifetimeOwner();
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      256,
      60,
      () => 1_000,
    );
    const actualRequest = request();
    const carrier = reservedCarrier(
      coordinator.prepareReady({
        command: command(),
        request: actualRequest,
        connectionId: 'connection-one',
      }),
    );
    const clone = structuredClone(actualRequest);

    expect(
      coordinator.claimForSubmission({
        carrier,
        request: clone,
        connectionId: 'connection-one',
        accept: () => 'foreign',
      }),
    ).toEqual({ status: 'denied' });
    expect(
      coordinator.claimForSubmission({
        carrier,
        request: actualRequest,
        connectionId: 'connection-one',
        accept: () => 'rightful',
      }),
    ).toEqual({ status: 'claimed', value: 'rightful' });
  });

  it('burns an exact request on reconnect or mutation and never restores ordinary fallback', () => {
    const lifetime = new FakeLifetimeOwner();
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      256,
      60,
      () => 1_000,
    );
    const reconnectRequest = request('req-reconnect');
    const reconnectCarrier = reservedCarrier(
      coordinator.prepareReady({
        command: command('req-reconnect'),
        request: reconnectRequest,
        connectionId: 'connection-one',
      }),
    );
    expect(
      coordinator.claimForSubmission({
        carrier: reconnectCarrier,
        request: reconnectRequest,
        connectionId: 'connection-two',
        accept: () => 'forbidden',
      }),
    ).toEqual({ status: 'denied' });
    expect(
      coordinator.claimForSubmission({
        carrier: reconnectCarrier,
        request: reconnectRequest,
        connectionId: 'connection-one',
        accept: () => 'retry',
      }),
    ).toEqual({ status: 'denied' });

    const mutatedRequest = request('req-mutated');
    const mutationCarrier = reservedCarrier(
      coordinator.prepareReady({
        command: command('req-mutated'),
        request: mutatedRequest,
        connectionId: 'connection-one',
      }),
    );
    (mutatedRequest as { content: string }).content = 'mutated';
    expect(
      coordinator.claimForSubmission({
        carrier: mutationCarrier,
        request: mutatedRequest,
        connectionId: 'connection-one',
        accept: () => 'forbidden',
      }),
    ).toEqual({ status: 'denied' });
    (mutatedRequest as { content: string }).content = 'Continue the implementation';
    expect(
      coordinator.claimForSubmission({
        carrier: mutationCarrier,
        request: mutatedRequest,
        connectionId: 'connection-one',
        accept: () => 'retry',
      }),
    ).toEqual({ status: 'denied' });

    lifetime.mode = 'ordinary';
    expect(
      coordinator.prepareReady({
        command: command('req-mutated'),
        request: mutatedRequest,
        connectionId: 'connection-one',
      }).lane,
    ).toBe('reserved');
  });

  it('lazily expires carriers at the owner bound and evicts the oldest at capacity', () => {
    let now = 1_000;
    const lifetime = new FakeLifetimeOwner(1_005);
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      1,
      10,
      () => now,
    );
    const firstRequest = request('req-first');
    const first = reservedCarrier(
      coordinator.prepareReady({
        command: command('req-first'),
        request: firstRequest,
        connectionId: 'connection-one',
      }),
    );
    const secondRequest = request('req-second');
    const second = reservedCarrier(
      coordinator.prepareReady({
        command: command('req-second'),
        request: secondRequest,
        connectionId: 'connection-one',
      }),
    );

    expect(
      coordinator.claimForSubmission({
        carrier: first,
        request: firstRequest,
        connectionId: 'connection-one',
        accept: () => 'evicted',
      }),
    ).toEqual({ status: 'denied' });
    now = 1_005;
    expect(
      coordinator.claimForSubmission({
        carrier: second,
        request: secondRequest,
        connectionId: 'connection-one',
        accept: () => 'expired',
      }),
    ).toEqual({ status: 'denied' });
  });

  it('keeps replay and denial-only churn outside the live authority capacity', () => {
    const lifetime = new FakeLifetimeOwner();
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      1,
      60,
      () => 1_000,
    );
    const rightfulRequest = request('req-rightful');
    const rightful = reservedCarrier(
      coordinator.prepareReady({
        command: command('req-rightful'),
        request: rightfulRequest,
        connectionId: 'connection-one',
      }),
    );

    const replay = reservedCarrier(
      coordinator.prepareReady({
        command: command('req-rightful'),
        request: rightfulRequest,
        connectionId: 'connection-one',
      }),
    );
    expect(
      coordinator.claimForSubmission({
        carrier: replay,
        request: rightfulRequest,
        connectionId: 'connection-one',
        accept: () => 'forbidden',
      }),
    ).toEqual({ status: 'denied' });

    lifetime.mode = 'denied';
    for (let index = 0; index < 20; index += 1) {
      const deniedRequest = request(`req-denied-${index}`);
      const denied = reservedCarrier(
        coordinator.prepareReady({
          command: command(`req-denied-${index}`),
          request: deniedRequest,
          connectionId: 'connection-one',
        }),
      );
      expect(
        coordinator.claimForSubmission({
          carrier: denied,
          request: deniedRequest,
          connectionId: 'connection-one',
          accept: () => 'forbidden',
        }),
      ).toEqual({ status: 'denied' });
    }

    expect(
      coordinator.claimForSubmission({
        carrier: rightful,
        request: rightfulRequest,
        connectionId: 'connection-one',
        accept: () => 'rightful',
      }),
    ).toEqual({ status: 'claimed', value: 'rightful' });
  });

  it('contains ttl arithmetic overflow as an untracked reserved suppression carrier', () => {
    const now = Number.MAX_SAFE_INTEGER - 10;
    const lifetime = new FakeLifetimeOwner(Number.MAX_SAFE_INTEGER);
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      1,
      60,
      () => now,
    );
    const actualRequest = request();

    const carrier = reservedCarrier(
      coordinator.prepareReady({
        command: command(),
        request: actualRequest,
        connectionId: 'connection-one',
      }),
    );
    expect(
      coordinator.claimForSubmission({
        carrier,
        request: actualRequest,
        connectionId: 'connection-one',
        accept: () => 'forbidden',
      }),
    ).toEqual({ status: 'denied' });
  });

  it('bounds retained snapshot text and keeps oversize suppression outside authority capacity', () => {
    const lifetime = new FakeLifetimeOwner();
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      1,
      60,
      () => 1_000,
    );
    const rightfulRequest = request('req-rightful');
    const rightful = reservedCarrier(
      coordinator.prepareReady({
        command: command('req-rightful'),
        request: rightfulRequest,
        connectionId: 'connection-one',
      }),
    );
    const oversizedRequest: SubmittedPromptRequest = {
      ...request('req-oversized'),
      content: 'x'.repeat(300_000),
    };
    const oversized = reservedCarrier(
      coordinator.prepareReady({
        command: command('req-oversized'),
        request: oversizedRequest,
        connectionId: 'connection-one',
      }),
    );

    expect(
      coordinator.claimForSubmission({
        carrier: oversized,
        request: oversizedRequest,
        connectionId: 'connection-one',
        accept: () => 'forbidden',
      }),
    ).toEqual({ status: 'denied' });
    const replay = reservedCarrier(
      coordinator.prepareReady({
        command: command('req-oversized'),
        request: oversizedRequest,
        connectionId: 'connection-one',
      }),
    );
    expect(
      coordinator.claimForSubmission({
        carrier: replay,
        request: oversizedRequest,
        connectionId: 'connection-one',
        accept: () => 'forbidden replay',
      }),
    ).toEqual({ status: 'denied' });
    expect(
      coordinator.claimForSubmission({
        carrier: rightful,
        request: rightfulRequest,
        connectionId: 'connection-one',
        accept: () => 'rightful',
      }),
    ).toEqual({ status: 'claimed', value: 'rightful' });
  });

  it('accepts a snapshot exactly at the cumulative text boundary', () => {
    const lifetime = new FakeLifetimeOwner();
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      1,
      60,
      () => 1_000,
    );
    // The remaining exact request keys and string values consume 110 code units.
    const boundaryRequest: SubmittedPromptRequest = {
      teamId: 'team-one',
      userId: 'user-one',
      content: 'x'.repeat(262_034),
      requestRef: { id: 'req-limit', label: '', excerpt: '' },
      history: [],
      taskRef: { id: 'task-one', label: '', status: 'running' },
    };
    const carrier = reservedCarrier(
      coordinator.prepareReady({
        command: command('req-limit'),
        request: boundaryRequest,
        connectionId: 'connection-one',
      }),
    );

    expect(
      coordinator.claimForSubmission({
        carrier,
        request: boundaryRequest,
        connectionId: 'connection-one',
        accept: () => 'at-limit',
      }),
    ).toEqual({ status: 'claimed', value: 'at-limit' });
  });

  it('contains cumulative many-string overflow before installing authority', () => {
    const lifetime = new FakeLifetimeOwner();
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      1,
      60,
      () => 1_000,
    );
    const manyStringsRequest: SubmittedPromptRequest = {
      ...request('req-many'),
      history: Array.from({ length: 200 }, () => ({
        role: 'user' as const,
        content: 'x'.repeat(2_000),
      })),
    };
    const carrier = reservedCarrier(
      coordinator.prepareReady({
        command: command('req-many'),
        request: manyStringsRequest,
        connectionId: 'connection-one',
      }),
    );

    expect(
      coordinator.claimForSubmission({
        carrier,
        request: manyStringsRequest,
        connectionId: 'connection-one',
        accept: () => 'forbidden',
      }),
    ).toEqual({ status: 'denied' });
  });

  it('rejects an oversized sparse array before enumerating or allocating its index range', () => {
    const lifetime = new FakeLifetimeOwner();
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      1,
      60,
      () => 1_000,
    );
    const sparseHistory: Array<{ readonly role: 'user'; readonly content: string }> = [];
    sparseHistory.length = 1_000_000;
    const sparseRequest: SubmittedPromptRequest = {
      ...request('req-sparse'),
      history: sparseHistory,
    };
    const carrier = reservedCarrier(
      coordinator.prepareReady({
        command: command('req-sparse'),
        request: sparseRequest,
        connectionId: 'connection-one',
      }),
    );

    expect(
      coordinator.claimForSubmission({
        carrier,
        request: sparseRequest,
        connectionId: 'connection-one',
        accept: () => 'forbidden',
      }),
    ).toEqual({ status: 'denied' });
  });

  it.each([
    [
      'throw',
      () => {
        throw new Error('accept failed');
      },
    ],
    ['thenable', () => ({ then: () => undefined })],
  ])('burns and contains a %s acceptor', (_label, accept) => {
    const lifetime = new FakeLifetimeOwner();
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      256,
      60,
      () => 1_000,
    );
    const actualRequest = request();
    const carrier = reservedCarrier(
      coordinator.prepareReady({
        command: command(),
        request: actualRequest,
        connectionId: 'connection-one',
      }),
    );

    expect(
      coordinator.claimForSubmission({
        carrier,
        request: actualRequest,
        connectionId: 'connection-one',
        accept,
      }),
    ).toEqual({ status: 'denied' });
    expect(
      coordinator.claimForSubmission({
        carrier,
        request: actualRequest,
        connectionId: 'connection-one',
        accept: () => 'retry',
      }),
    ).toEqual({ status: 'denied' });
  });

  it('contains synchronous claim re-entry and invalidates the outer claim', () => {
    const lifetime = new FakeLifetimeOwner();
    const prepared = new FakePreparedOwner();
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetime,
      prepared,
      ...transferDependencies(),
      256,
      60,
      () => 1_000,
    );
    const actualRequest = request();
    const carrier = reservedCarrier(
      coordinator.prepareReady({
        command: command(),
        request: actualRequest,
        connectionId: 'connection-one',
      }),
    );

    expect(
      coordinator.claimForSubmission({
        carrier,
        request: actualRequest,
        connectionId: 'connection-one',
        accept: () => {
          expect(
            coordinator.claimForSubmission({
              carrier,
              request: actualRequest,
              connectionId: 'connection-one',
              accept: () => 'nested',
            }),
          ).toEqual({ status: 'denied' });
          return 'outer';
        },
      }),
    ).toEqual({ status: 'denied' });
  });

  it('validates bounded construction settings', () => {
    const lifetime = new FakeLifetimeOwner();
    const prepared = new FakePreparedOwner();
    const dependencies = transferDependencies();
    expect(
      () =>
        new PromptRunShadowModeContinuationTransferCoordinator(
          lifetime,
          prepared,
          ...dependencies,
          0,
        ),
    ).toThrow('capacity invalid');
    expect(
      () =>
        new PromptRunShadowModeContinuationTransferCoordinator(
          lifetime,
          prepared,
          ...dependencies,
          4_097,
        ),
    ).toThrow('capacity invalid');
    expect(
      () =>
        new PromptRunShadowModeContinuationTransferCoordinator(
          lifetime,
          prepared,
          ...dependencies,
          1,
          0,
        ),
    ).toThrow('ttl invalid');
    expect(
      () =>
        new PromptRunShadowModeContinuationTransferCoordinator(
          lifetime,
          prepared,
          ...dependencies,
          1,
          60_001,
        ),
    ).toThrow('ttl invalid');
  });
});
