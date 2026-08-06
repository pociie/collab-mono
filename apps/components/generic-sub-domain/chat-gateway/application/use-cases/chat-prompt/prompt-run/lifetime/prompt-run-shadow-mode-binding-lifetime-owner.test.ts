import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import type { ContextEvidenceContinuationCommand } from '../../../../../domain/coordination/index.js';
import {
  InMemoryPromptRunShadowModeBindingRegistry,
  InMemoryPromptRunShadowModeBindingSeedAuthority,
} from '../../../../../adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.js';
import type {
  PromptRunShadowModeAttemptCancellation,
  PromptRunShadowModeBindingHandle,
  PromptRunShadowModeBindingRegistry,
  PromptRunShadowModeBindingSeed,
  PromptRunShadowModeBindingSeedReceipt,
  PromptRunShadowModeContinuationCorrelation,
  PromptRunShadowModeReservationChallenge,
  PromptRunShadowModeReservationChallengeIssuer,
  PromptRunShadowModeTransitionReceipt,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import {
  PromptRunShadowModeBindingLifetimeOwner,
  type PromptRunShadowModeReservedContinuationClaimFacts,
} from './prompt-run-shadow-mode-binding-lifetime-owner.js';

const principal = {
  connectionId: 'connection-one',
  claimedTeamId: 'team-one',
  claimedUserId: 'user-one',
} as const;

function continuationCommand(
  overrides: Partial<ContextEvidenceContinuationCommand> = {},
): ContextEvidenceContinuationCommand {
  return {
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
        label: 'Coordination response',
        excerpt: 'Continue with the reviewed scope.',
        sourceRef: 'coordination-one',
      },
    ],
    ...overrides,
  };
}

function seed(): PromptRunShadowModeBindingSeed {
  return {
    schemaVersion: 1,
    mode: 'single_task',
    policyVersion: 'mode-routing-v1',
    workstreams: ['implementation'],
    capabilityRequests: [
      {
        capabilityId: 'workspace_read',
        requirement: 'optional',
        evidenceRefs: ['capability:workspace_read'],
      },
    ],
    capabilityDecision: {
      decision: 'require_context',
      allowedCapabilityIds: [],
      degradedCapabilityIds: [],
      deniedCapabilityIds: ['workspace_read'],
      requiredActions: ['workspace_read_authority_required'],
      stopCondition: 'before_workspace_read',
      zeroGrant: true,
    },
    workspaceStatus: 'unavailable',
    budget: {
      contextTokenBudget: 1,
      costBudget: 1,
      workerBudget: 1,
      retryBudget: 0,
      loopBudget: 0,
      parallelismBudget: 1,
    },
    evidenceRefs: ['purpose:single_task'],
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  };
}

function realOwner(capacity = 256) {
  const authority = new InMemoryPromptRunShadowModeBindingSeedAuthority();
  const registry = new InMemoryPromptRunShadowModeBindingRegistry({
    now: () => 100,
    seedClaimant: authority,
  });
  return {
    authority,
    registry,
    owner: new PromptRunShadowModeBindingLifetimeOwner(registry, capacity, () => 100),
  };
}

function stage(
  owner: PromptRunShadowModeBindingLifetimeOwner,
  receipt: PromptRunShadowModeBindingSeedReceipt,
  requestRefId = 'req-one',
  taskRefId: string | null = 'task-one',
) {
  return owner.stageOpeningSeed({
    requestRefId,
    ...(taskRefId === null ? {} : { taskRefId }),
    seedReceipt: receipt,
  });
}

function create(
  owner: PromptRunShadowModeBindingLifetimeOwner,
  requestRefId = 'req-one',
  taskRefId: string | null = 'task-one',
) {
  const result = owner.createCandidate({
    requestRefId,
    ...(taskRefId === null ? {} : { taskRefId }),
    claimedPrincipal: principal,
    expiresAt: 200,
  });
  if (result.status !== 'completed') throw new Error(`candidate ${result.status}`);
  return result.value;
}

function stagedCandidate(
  owner: PromptRunShadowModeBindingLifetimeOwner,
  authority: InMemoryPromptRunShadowModeBindingSeedAuthority,
  requestRefId = 'req-one',
  taskRefId: string | null = 'task-one',
) {
  expect(stage(owner, authority.issue(seed()), requestRefId, taskRefId).status).toBe('completed');
  return create(owner, requestRefId, taskRefId);
}

function fakeRegistry(overrides: Partial<PromptRunShadowModeBindingRegistry> = {}) {
  const cancellation = Object.freeze({
    cancelAttempt: vi.fn(),
    releaseAttempt: vi.fn(),
  }) as PromptRunShadowModeAttemptCancellation;
  const registry: PromptRunShadowModeBindingRegistry = {
    createCandidate: vi.fn(() => {
      const handle = Object.freeze({}) as PromptRunShadowModeBindingHandle;
      return Object.freeze({
        handle,
        revision: 0 as const,
        discard: vi.fn(),
      });
    }),
    attach: vi.fn(() => ({ state: 'attached', revision: 1, attemptCancellation: cancellation })),
    retain: vi.fn(() => ({ state: 'retained', revision: 2 })),
    reserve: vi.fn(() => {
      throw new Error('outside B1');
    }),
    consume: vi.fn(() => {
      throw new Error('outside B1');
    }),
    terminal: vi.fn(() => ({ state: 'closed', revision: 2 })),
    cancel: vi.fn(() => ({ state: 'cancelled', revision: 2 })),
    expire: vi.fn(() => ({ state: 'expired', revision: 2 })),
    ...overrides,
  };
  return { registry, cancellation };
}

function reservedOwner(input: { readonly now?: () => number } = {}) {
  const command = continuationCommand();
  const now = input.now ?? (() => 100);
  const reserved = fakeRegistry({
    reserve: vi.fn(() => ({
      state: 'reserved_for_continuation',
      revision: 2,
      reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
    })),
  });
  const owner = new PromptRunShadowModeBindingLifetimeOwner(reserved.registry, 256, now);
  expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
    'completed',
  );
  const candidate = create(owner);
  expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
    'completed',
  );
  expect(owner.reserveForContinuation({ command, connectionId: 'connection-one' }).status).toBe(
    'completed',
  );
  return { command, owner, registry: reserved.registry };
}

function continuationCorrelation(
  overrides: Partial<PromptRunShadowModeContinuationCorrelation> = {},
): PromptRunShadowModeContinuationCorrelation {
  return {
    originalRequestRefId: 'req-one',
    successorRequestRefId: 'req-successor',
    successorTaskRefId: 'task-one',
    claimedPrincipal: principal,
    coordinationId: 'coordination-one',
    originalOrchestratorRunId: 'orchestrator-one',
    subAgentRunId: 'sub-agent-one',
    ...overrides,
  };
}

function consumedResult(attemptCancellation: PromptRunShadowModeAttemptCancellation, revision = 3) {
  return Object.freeze({ state: 'attached' as const, revision, attemptCancellation });
}

function opaqueAttemptCancellation(): PromptRunShadowModeAttemptCancellation {
  const capability = {} as PromptRunShadowModeAttemptCancellation;
  Object.defineProperties(capability, {
    cancelAttempt: { value: vi.fn(), enumerable: false },
    releaseAttempt: { value: vi.fn(), enumerable: false },
  });
  return Object.freeze(capability);
}

function transferableOwner(
  input: {
    readonly consume?: PromptRunShadowModeBindingRegistry['consume'];
    readonly cancel?: PromptRunShadowModeBindingRegistry['cancel'];
    readonly challenge?: PromptRunShadowModeReservationChallengeIssuer['challenge'];
    readonly now?: () => number;
  } = {},
) {
  const order: string[] = [];
  const challenge = Object.freeze({}) as PromptRunShadowModeReservationChallenge;
  const receipt = Object.freeze({}) as PromptRunShadowModeTransitionReceipt;
  const successorCancellation = opaqueAttemptCancellation();
  const reserved = fakeRegistry({
    reserve: vi.fn(() => ({
      state: 'reserved_for_continuation',
      revision: 2,
      reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
    })),
    consume:
      input.consume ??
      vi.fn(() => {
        order.push('consume');
        return consumedResult(successorCancellation);
      }),
    cancel:
      input.cancel ??
      vi.fn(transition => ({
        state: 'cancelled',
        revision: transition.expectedRevision + 1,
      })),
  });
  const challenges: PromptRunShadowModeReservationChallengeIssuer = {
    challenge:
      input.challenge ??
      vi.fn(() => {
        order.push('challenge');
        return challenge;
      }),
  };
  const owner = new PromptRunShadowModeBindingLifetimeOwner(
    reserved.registry,
    256,
    input.now ?? (() => 100),
    challenges,
  );
  expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
    'completed',
  );
  const attached = owner.attach({
    candidate: create(owner),
    persistedOrchestratorRunId: 'orchestrator-one',
  });
  if (attached.status !== 'completed') throw new Error('expected attached binding');
  const command = continuationCommand();
  expect(owner.reserveForContinuation({ command, connectionId: 'connection-one' }).status).toBe(
    'completed',
  );
  const claimed = owner.claimReservedContinuation({
    command,
    connectionId: 'connection-one',
    accept: facts => facts,
  });
  if (claimed.status !== 'reserved_claimed') throw new Error('expected reserved claim');
  return {
    owner,
    registry: reserved.registry,
    challenges,
    order,
    challenge,
    receipt,
    facts: claimed.value as PromptRunShadowModeReservedContinuationClaimFacts,
    predecessorCancellation: attached.value.attemptCancellation,
    successorCancellation,
  };
}

describe('PromptRunShadowModeBindingLifetimeOwner', () => {
  it('bounds staged seeds and claims them once by exact request and optional task', () => {
    const { authority, owner } = realOwner(1);
    const evicted = authority.issue(seed());
    expect(stage(owner, evicted, 'req-old', 'task-one').status).toBe('completed');
    expect(stage(owner, authority.issue(seed()), 'req-new', null).status).toBe('completed');
    expect(stage(owner, evicted, 'req-replayed', 'task-one')).toEqual({
      status: 'contained',
      operation: 'stage',
      failure: 'invalid_input',
    });

    expect(
      owner.createCandidate({
        requestRefId: 'req-old',
        taskRefId: 'task-one',
        claimedPrincipal: principal,
        expiresAt: 200,
      }),
    ).toEqual({ status: 'unavailable', reason: 'opening_seed_missing' });
    expect(
      owner.createCandidate({
        requestRefId: 'req-new',
        taskRefId: 'task-one',
        claimedPrincipal: principal,
        expiresAt: 200,
      }),
    ).toEqual({ status: 'unavailable', reason: 'opening_seed_missing' });

    expect(create(owner, 'req-new', null)).toBeDefined();
    expect(
      owner.createCandidate({
        requestRefId: 'req-new',
        claimedPrincipal: principal,
        expiresAt: 200,
      }),
    ).toEqual({ status: 'unavailable', reason: 'opening_seed_missing' });
  });

  it('burns the exact staged seed when principal or expiry validation fails', () => {
    const { registry } = fakeRegistry();
    const owner = new PromptRunShadowModeBindingLifetimeOwner(registry, 256, () => 100);
    const receipt = () => Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt;
    expect(stage(owner, receipt()).status).toBe('completed');

    expect(
      owner.createCandidate({
        requestRefId: 'req-one',
        taskRefId: 'task-one',
        claimedPrincipal: { ...principal, claimedUserId: ' ' },
        expiresAt: 200,
      }),
    ).toEqual({
      status: 'contained',
      operation: 'create_candidate',
      failure: 'invalid_input',
    });
    expect(
      owner.createCandidate({
        requestRefId: 'req-one',
        taskRefId: 'task-one',
        claimedPrincipal: principal,
        expiresAt: 200,
      }),
    ).toEqual({ status: 'unavailable', reason: 'opening_seed_missing' });

    expect(stage(owner, receipt()).status).toBe('completed');
    expect(
      owner.createCandidate({
        requestRefId: 'req-one',
        taskRefId: 'task-one',
        claimedPrincipal: principal,
        expiresAt: -1,
      }),
    ).toMatchObject({ status: 'contained', failure: 'invalid_input' });
    expect(
      owner.createCandidate({
        requestRefId: 'req-one',
        taskRefId: 'task-one',
        claimedPrincipal: principal,
        expiresAt: 200,
      }),
    ).toEqual({ status: 'unavailable', reason: 'opening_seed_missing' });

    const validReceipt = receipt();
    expect(stage(owner, validReceipt).status).toBe('completed');
    const result = owner.createCandidate({
      requestRefId: 'req-one',
      taskRefId: 'task-one',
      claimedPrincipal: principal,
      expiresAt: 200,
    });
    expect(result.status).toBe('completed');
    expect(registry.createCandidate).toHaveBeenCalledWith({
      requestRefId: 'req-one',
      taskRefId: 'task-one',
      claimedPrincipal: principal,
      seedReceipt: validReceipt,
      expiresAt: 200,
    });
    const passedPrincipal = vi.mocked(registry.createCandidate).mock.calls[0]?.[0].claimedPrincipal;
    expect(passedPrincipal).not.toBe(principal);
    expect(Object.isFrozen(passedPrincipal)).toBe(true);
  });

  it('rejects surplus/accessor input without invoking or consuming private registry state', () => {
    const { registry } = fakeRegistry();
    const owner = new PromptRunShadowModeBindingLifetimeOwner(registry, 256, () => 100);
    const receipt = Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt;
    expect(stage(owner, receipt).status).toBe('completed');

    expect(
      owner.createCandidate({
        requestRefId: 'req-one',
        taskRefId: 'task-one',
        claimedPrincipal: principal,
        expiresAt: 200,
        privatePayload: 'forbidden',
      } as never),
    ).toMatchObject({ status: 'contained', failure: 'invalid_input' });
    const accessor = {} as Record<string, unknown>;
    Object.defineProperties(accessor, {
      requestRefId: { get: () => 'req-one', enumerable: true },
      taskRefId: { value: 'task-one', enumerable: true },
      claimedPrincipal: { value: principal, enumerable: true },
      expiresAt: { value: 200, enumerable: true },
    });
    expect(owner.createCandidate(accessor as never)).toMatchObject({
      status: 'contained',
      failure: 'invalid_input',
    });
    expect(registry.createCandidate).not.toHaveBeenCalled();
    expect(
      owner.createCandidate({
        requestRefId: 'req-one',
        taskRefId: 'task-one',
        claimedPrincipal: principal,
        expiresAt: 200,
      }).status,
    ).toBe('completed');
  });

  it('keeps candidate identity opaque and local, with retryable idempotent discard', () => {
    const first = realOwner();
    const second = realOwner();
    const candidate = stagedCandidate(first.owner, first.authority);
    expect(JSON.stringify(candidate)).toBe('{}');
    expect(
      second.owner.attach({
        candidate,
        persistedOrchestratorRunId: 'orchestrator-one',
      }),
    ).toEqual({ status: 'unavailable', reason: 'candidate_missing' });
    expect(first.owner.discard(candidate)).toEqual({ status: 'completed', value: undefined });
    expect(first.owner.discard(candidate)).toEqual({
      status: 'unavailable',
      reason: 'candidate_missing',
    });
  });

  it('attaches only to a supplied persisted orchestrator and keeps conflicts discardable', () => {
    const { authority, owner } = realOwner();
    const first = stagedCandidate(owner, authority, 'req-one');
    const second = stagedCandidate(owner, authority, 'req-two');

    expect(owner.attach({ candidate: first, persistedOrchestratorRunId: ' ' })).toMatchObject({
      status: 'contained',
      operation: 'attach',
      failure: 'invalid_input',
    });
    const attached = owner.attach({
      candidate: first,
      persistedOrchestratorRunId: 'orchestrator-one',
    });
    expect(attached.status).toBe('completed');
    if (attached.status !== 'completed') throw new Error('expected attachment');
    expect(JSON.stringify(attached.value.attemptCancellation)).toBe('{}');
    expect(
      owner.attach({ candidate: first, persistedOrchestratorRunId: 'orchestrator-one' }),
    ).toEqual({ status: 'unavailable', reason: 'candidate_missing' });
    expect(
      owner.attach({ candidate: second, persistedOrchestratorRunId: 'orchestrator-one' }),
    ).toEqual({ status: 'contained', operation: 'attach', failure: 'orchestrator_conflict' });
    expect(owner.discard(second).status).toBe('completed');
  });

  it.each(['approval', 'handoff_review'] as const)(
    'retains an attached binding only for the explicit %s owner reason',
    reason => {
      const { authority, owner } = realOwner();
      const candidate = stagedCandidate(owner, authority);
      expect(
        owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status,
      ).toBe('completed');
      expect(owner.retain({ orchestratorRunId: 'orchestrator-one', reason })).toEqual({
        status: 'completed',
        value: undefined,
      });
      expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
        status: 'completed',
        value: { disposition: 'closed' },
      });
      expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
        status: 'completed',
        value: { disposition: 'already_absent' },
      });
    },
  );

  it('contains attempt cleanup failures and removes ownership only after effective cancel', () => {
    let cancellationThrows = true;
    const cancellation = Object.freeze({
      cancelAttempt: vi.fn(() => {
        if (cancellationThrows) throw new Error('private cleanup failed');
      }),
      releaseAttempt: vi.fn(),
    }) as PromptRunShadowModeAttemptCancellation;
    const { registry } = fakeRegistry({
      attach: vi.fn(() => ({ state: 'attached', revision: 1, attemptCancellation: cancellation })),
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(registry, 256, () => 100);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidate = create(owner);
    const attached = owner.attach({
      candidate,
      persistedOrchestratorRunId: 'orchestrator-one',
    });
    if (attached.status !== 'completed') throw new Error('expected attachment');

    expect(() => attached.value.attemptCancellation.cancelAttempt()).not.toThrow();
    expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' }).status).toBe('completed');
    cancellationThrows = false;
    attached.value.attemptCancellation.cancelAttempt();
    expect(cancellation.cancelAttempt).toHaveBeenCalledTimes(2);
    expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
      status: 'completed',
      value: { disposition: 'already_absent' },
    });
  });

  it('contains registry rejection, burns a rejected staged seed, and leaves failed attach discardable', () => {
    const createRegistryFailure = fakeRegistry({
      createCandidate: vi.fn(() => {
        throw new Error('private create failure');
      }),
    });
    const createOwner = new PromptRunShadowModeBindingLifetimeOwner(
      createRegistryFailure.registry,
      256,
      () => 100,
    );
    expect(
      stage(createOwner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status,
    ).toBe('completed');
    expect(
      createOwner.createCandidate({
        requestRefId: 'req-one',
        taskRefId: 'task-one',
        claimedPrincipal: principal,
        expiresAt: 200,
      }),
    ).toEqual({
      status: 'contained',
      operation: 'create_candidate',
      failure: 'registry_rejected',
    });
    expect(
      createOwner.createCandidate({
        requestRefId: 'req-one',
        taskRefId: 'task-one',
        claimedPrincipal: principal,
        expiresAt: 200,
      }),
    ).toEqual({ status: 'unavailable', reason: 'opening_seed_missing' });

    const attachRegistryFailure = fakeRegistry({
      attach: vi.fn(() => {
        throw new Error('private attach failure');
      }),
    });
    const attachOwner = new PromptRunShadowModeBindingLifetimeOwner(
      attachRegistryFailure.registry,
      256,
      () => 100,
    );
    expect(
      stage(attachOwner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status,
    ).toBe('completed');
    const candidate = create(attachOwner);
    expect(
      attachOwner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }),
    ).toMatchObject({ status: 'contained', operation: 'attach', failure: 'registry_rejected' });
    expect(attachOwner.discard(candidate).status).toBe('completed');
  });

  it('contains a malformed successful attachment and attempts immediate private cleanup', () => {
    const malformed = fakeRegistry({
      attach: vi.fn(() => ({ state: 'attached', revision: 1 })),
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(malformed.registry, 256, () => 100);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidate = create(owner);

    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' })).toEqual({
      status: 'contained',
      operation: 'attach',
      failure: 'attempt_capability_missing',
    });
    expect(malformed.registry.cancel).toHaveBeenCalledWith({
      handle: expect.any(Object),
      expectedRevision: 1,
    });
    expect(owner.discard(candidate)).toEqual({
      status: 'unavailable',
      reason: 'candidate_missing',
    });
  });

  it('preserves a registry-owned continuation reservation at the central terminal seam', () => {
    const reserved = fakeRegistry({
      terminal: vi.fn(() => ({ state: 'reserved_for_continuation', revision: 2 })),
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(reserved.registry, 256, () => 100);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidate = create(owner);
    expect(
      owner.attach({
        candidate,
        persistedOrchestratorRunId: 'orchestrator-one',
      }).status,
    ).toBe('completed');

    expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
      status: 'completed',
      value: { disposition: 'reservation_preserved' },
    });
    expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' }).status).toBe('completed');
    expect(reserved.registry.reserve).not.toHaveBeenCalled();
    expect(reserved.registry.consume).not.toHaveBeenCalled();
  });

  it('reserves from canonical candidate correlation and preserves exact command identity', () => {
    const mutablePrincipal = {
      connectionId: 'connection-one',
      claimedTeamId: 'team-one',
      claimedUserId: 'user-one',
    };
    const reserved = fakeRegistry({
      reserve: vi.fn(() => ({
        state: 'reserved_for_continuation',
        revision: 2,
        reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
      })),
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(reserved.registry, 256, () => 100);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidateResult = owner.createCandidate({
      requestRefId: 'req-one',
      taskRefId: 'task-one',
      claimedPrincipal: mutablePrincipal,
      expiresAt: 200,
    });
    if (candidateResult.status !== 'completed') throw new Error('expected candidate');
    mutablePrincipal.connectionId = 'connection-mutated';
    mutablePrincipal.claimedTeamId = 'team-mutated';
    mutablePrincipal.claimedUserId = 'user-mutated';
    expect(
      owner.attach({
        candidate: candidateResult.value,
        persistedOrchestratorRunId: 'orchestrator-one',
      }).status,
    ).toBe('completed');
    const command = continuationCommand();

    expect(owner.reserveForContinuation({ command, connectionId: 'connection-one' })).toEqual({
      status: 'completed',
      value: undefined,
    });
    expect(reserved.registry.reserve).toHaveBeenCalledWith({
      handle: expect.any(Object),
      expectedRevision: 1,
      requestRefId: 'req-one',
      taskRefId: 'task-one',
      claimedPrincipal: principal,
      coordinationId: 'coordination-one',
      orchestratorRunId: 'orchestrator-one',
      subAgentRunId: 'sub-agent-one',
      expiresAt: 300_100,
    });
    const attached = (
      Reflect.get(owner, 'attachedByOrchestrator') as Map<
        string,
        {
          reservation?: { command: ContextEvidenceContinuationCommand };
          revision: number;
          expiresAt: number;
        }
      >
    ).get('orchestrator-one');
    expect(attached).toMatchObject({ revision: 2, expiresAt: 300_100 });
    expect(attached?.reservation?.command).toBe(command);
    expect(attached?.reservation?.command).not.toBe({ ...command });
  });

  it('preserves optional task absence when reserving', () => {
    const reserved = fakeRegistry({
      reserve: vi.fn(() => ({
        state: 'reserved_for_continuation',
        revision: 2,
        reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
      })),
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(reserved.registry, 256, () => 100);
    expect(
      stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt, 'req-one', null)
        .status,
    ).toBe('completed');
    const candidate = create(owner, 'req-one', null);
    expect(
      owner.attach({
        candidate,
        persistedOrchestratorRunId: 'orchestrator-one',
      }).status,
    ).toBe('completed');

    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }).status,
    ).toBe('completed');
    const input = vi.mocked(reserved.registry.reserve).mock.calls[0]?.[0];
    expect(input).not.toHaveProperty('taskRefId');
  });

  it('claims the exact live reservation once with only frozen canonical facts', () => {
    const { command, owner } = reservedOwner();
    let received: unknown;

    expect(
      owner.claimReservedContinuation({
        command,
        connectionId: 'connection-one',
        accept: facts => {
          received = facts;
          expect(Object.isFrozen(facts)).toBe(true);
          expect(Object.isFrozen(facts.claim)).toBe(true);
          expect(Object.isFrozen(facts.claimedPrincipal)).toBe(true);
          expect(JSON.stringify(facts.claim)).toBe('{}');
          expect(Reflect.ownKeys(facts)).toEqual([
            'claim',
            'claimedPrincipal',
            'requestRefId',
            'taskRefId',
            'expiresAt',
          ]);
          expect(facts).toEqual({
            claim: expect.any(Object),
            claimedPrincipal: principal,
            requestRefId: 'req-one',
            taskRefId: 'task-one',
            expiresAt: 300_100,
          });
          return 'carrier-ready';
        },
      }),
    ).toEqual({
      status: 'reserved_claimed',
      disposition: 'suppress_ordinary_candidate',
      value: 'carrier-ready',
    });
    expect(received).not.toHaveProperty('handle');
    expect(received).not.toHaveProperty('revision');
    expect(received).not.toHaveProperty('reservationId');
    expect(received).not.toHaveProperty('seed');
    expect(
      owner.claimReservedContinuation({
        command,
        connectionId: 'connection-one',
        accept: () => 'replay',
      }),
    ).toEqual({
      status: 'reserved_denied',
      disposition: 'suppress_ordinary_candidate',
    });
  });

  it('classifies no reservation as ordinary and an equal foreign clone as denied without burning the exact command', () => {
    const ordinary = new PromptRunShadowModeBindingLifetimeOwner(
      fakeRegistry().registry,
      256,
      () => 100,
    );
    expect(
      ordinary.claimReservedContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
        accept: () => 'unused',
      }),
    ).toEqual({ status: 'ordinary_unreserved' });

    const { command, owner } = reservedOwner();
    const clone = {
      ...command,
      loadedContext: command.loadedContext.map(context => ({ ...context })),
    };
    const cloneAcceptor = vi.fn();
    expect(
      owner.claimReservedContinuation({
        command: clone,
        connectionId: 'connection-one',
        accept: cloneAcceptor,
      }),
    ).toEqual({
      status: 'reserved_denied',
      disposition: 'suppress_ordinary_candidate',
    });
    expect(cloneAcceptor).not.toHaveBeenCalled();
    expect(
      owner.claimReservedContinuation({
        command,
        connectionId: 'connection-one',
        accept: () => 'exact',
      }),
    ).toEqual({
      status: 'reserved_claimed',
      disposition: 'suppress_ordinary_candidate',
      value: 'exact',
    });
  });

  it.each(['connection', 'mutation', 'busy'] as const)(
    'burns an exact command when %s validation fails',
    failure => {
      const { command, owner } = reservedOwner();
      const attached = (
        Reflect.get(owner, 'attachedByOrchestrator') as Map<string, { busy: boolean }>
      ).get('orchestrator-one');
      if (failure === 'mutation') {
        (command.loadedContext[0] as { excerpt: string }).excerpt = 'mutated after reserve';
      }
      if (failure === 'busy' && attached !== undefined) attached.busy = true;

      const accept = vi.fn();
      expect(
        owner.claimReservedContinuation({
          command,
          connectionId: failure === 'connection' ? 'connection-reconnected' : 'connection-one',
          accept,
        }),
      ).toEqual({
        status: 'reserved_denied',
        disposition: 'suppress_ordinary_candidate',
      });
      expect(accept).not.toHaveBeenCalled();

      if (failure === 'mutation') {
        (command.loadedContext[0] as { excerpt: string }).excerpt =
          'Continue with the reviewed scope.';
      }
      if (failure === 'busy' && attached !== undefined) attached.busy = false;
      expect(
        owner.claimReservedContinuation({
          command,
          connectionId: 'connection-one',
          accept: () => 'retry',
        }),
      ).toEqual({
        status: 'reserved_denied',
        disposition: 'suppress_ordinary_candidate',
      });
    },
  );

  it('contains callback throw, thenable return, and re-entry as burned reserved denial', () => {
    const thrown = reservedOwner();
    expect(
      thrown.owner.claimReservedContinuation({
        command: thrown.command,
        connectionId: 'connection-one',
        accept: () => {
          throw new Error('private callback failed');
        },
      }),
    ).toEqual({
      status: 'reserved_denied',
      disposition: 'suppress_ordinary_candidate',
    });

    const thenable = reservedOwner();
    expect(
      thenable.owner.claimReservedContinuation({
        command: thenable.command,
        connectionId: 'connection-one',
        accept: () => Promise.resolve('async forbidden'),
      }),
    ).toEqual({
      status: 'reserved_denied',
      disposition: 'suppress_ordinary_candidate',
    });

    const reentrant = reservedOwner();
    let nested: unknown;
    expect(
      reentrant.owner.claimReservedContinuation({
        command: reentrant.command,
        connectionId: 'connection-one',
        accept: () => {
          nested = reentrant.owner.claimReservedContinuation({
            command: reentrant.command,
            connectionId: 'connection-one',
            accept: () => 'nested',
          });
          return 'outer';
        },
      }),
    ).toEqual({
      status: 'reserved_denied',
      disposition: 'suppress_ordinary_candidate',
    });
    expect(nested).toEqual({
      status: 'reserved_denied',
      disposition: 'suppress_ordinary_candidate',
    });
  });

  it('denies and removes an exact reservation that expires before claim', () => {
    let now = 100;
    const reserved = reservedOwner({ now: () => now });
    now = 300_101;

    expect(
      reserved.owner.claimReservedContinuation({
        command: reserved.command,
        connectionId: 'connection-one',
        accept: () => 'expired',
      }),
    ).toEqual({
      status: 'reserved_denied',
      disposition: 'suppress_ordinary_candidate',
    });
    expect(reserved.owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
      status: 'completed',
      value: { disposition: 'already_absent' },
    });
  });

  it('uses the retained revision and installs the reservation revision before terminal', () => {
    const calls: string[] = [];
    const reserved = fakeRegistry({
      retain: vi.fn(() => ({ state: 'retained', revision: 2 })),
      reserve: vi.fn(input => {
        calls.push(`reserve:${input.expectedRevision}`);
        return {
          state: 'reserved_for_continuation',
          revision: 3,
          reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
        };
      }),
      terminal: vi.fn(input => {
        calls.push(`terminal:${input.expectedRevision}`);
        return { state: 'reserved_for_continuation', revision: 3 };
      }),
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(reserved.registry, 256, () => 100);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidate = create(owner);
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );
    expect(owner.retain({ orchestratorRunId: 'orchestrator-one', reason: 'approval' }).status).toBe(
      'completed',
    );

    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }).status,
    ).toBe('completed');
    expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
      status: 'completed',
      value: { disposition: 'reservation_preserved' },
    });
    expect(calls).toEqual(['reserve:2', 'terminal:3']);
  });

  it('replaces candidate expiry with the exact reservation expiry before lazy terminal sweep', () => {
    let now = 100;
    const authority = new InMemoryPromptRunShadowModeBindingSeedAuthority();
    const registry = new InMemoryPromptRunShadowModeBindingRegistry({
      now: () => now,
      seedClaimant: authority,
    });
    const terminal = vi.spyOn(registry, 'terminal');
    const owner = new PromptRunShadowModeBindingLifetimeOwner(registry, 256, () => now);
    const candidate = stagedCandidate(owner, authority);
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );
    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }).status,
    ).toBe('completed');

    now = 201;
    expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
      status: 'completed',
      value: { disposition: 'reservation_preserved' },
    });
    expect(terminal).toHaveBeenCalledWith({
      handle: expect.any(Object),
      expectedRevision: 2,
    });
  });

  it('does not burn the rightful attempt on invalid command or reconnect mismatch', () => {
    const reserved = fakeRegistry({
      reserve: vi.fn(() => ({
        state: 'reserved_for_continuation',
        revision: 2,
        reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
      })),
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(reserved.registry, 256, () => 100);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidate = create(owner);
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );

    expect(
      owner.reserveForContinuation({
        command: { ...continuationCommand(), requestRefId: 'req-other' },
        connectionId: 'connection-one',
      }),
    ).toMatchObject({ status: 'contained', failure: 'correlation_mismatch' });
    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-reconnected',
      }),
    ).toMatchObject({ status: 'contained', failure: 'correlation_mismatch' });
    expect(reserved.registry.reserve).not.toHaveBeenCalled();
    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }).status,
    ).toBe('completed');
    expect(reserved.registry.reserve).toHaveBeenCalledOnce();
  });

  it('does not burn the rightful attempt on strict command-shape or orchestrator mismatch', () => {
    const reserved = fakeRegistry({
      reserve: vi.fn(() => ({
        state: 'reserved_for_continuation',
        revision: 2,
        reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
      })),
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(reserved.registry, 256, () => 100);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidate = create(owner);
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );

    expect(
      owner.reserveForContinuation({
        command: { ...continuationCommand(), extra: true } as never,
        connectionId: 'connection-one',
      }),
    ).toMatchObject({ status: 'contained', failure: 'invalid_input' });
    expect(
      owner.reserveForContinuation({
        command: continuationCommand({ orchestratorRunId: 'orchestrator-other' }),
        connectionId: 'connection-one',
      }),
    ).toMatchObject({ status: 'unavailable', reason: 'binding_missing' });
    expect(reserved.registry.reserve).not.toHaveBeenCalled();
    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }).status,
    ).toBe('completed');
  });

  it('contains an overflowing owner clock without burning the rightful attempt', () => {
    let now = Number.MAX_SAFE_INTEGER - 100_000;
    const reserved = fakeRegistry({
      reserve: vi.fn(() => ({
        state: 'reserved_for_continuation',
        revision: 2,
        reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
      })),
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(reserved.registry, 256, () => now);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidateResult = owner.createCandidate({
      requestRefId: 'req-one',
      taskRefId: 'task-one',
      claimedPrincipal: principal,
      expiresAt: Number.MAX_SAFE_INTEGER,
    });
    if (candidateResult.status !== 'completed') throw new Error('expected candidate');
    expect(
      owner.attach({
        candidate: candidateResult.value,
        persistedOrchestratorRunId: 'orchestrator-one',
      }).status,
    ).toBe('completed');

    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }),
    ).toMatchObject({ status: 'contained', failure: 'invalid_input' });
    expect(reserved.registry.reserve).not.toHaveBeenCalled();
    now = 100;
    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }).status,
    ).toBe('completed');
    expect(reserved.registry.reserve).toHaveBeenCalledWith(
      expect.objectContaining({ expiresAt: 300_100 }),
    );
  });

  it('makes an expired attached binding unavailable before reserve', () => {
    let now = 100;
    const authority = new InMemoryPromptRunShadowModeBindingSeedAuthority();
    const registry = new InMemoryPromptRunShadowModeBindingRegistry({
      now: () => now,
      seedClaimant: authority,
    });
    const reserve = vi.spyOn(registry, 'reserve');
    const owner = new PromptRunShadowModeBindingLifetimeOwner(registry, 256, () => now);
    const candidate = stagedCandidate(owner, authority);
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );

    now = 201;
    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }),
    ).toEqual({ status: 'unavailable', reason: 'binding_missing' });
    expect(reserve).not.toHaveBeenCalled();
  });

  it('removes local reservation ownership after its exact expiry before terminal', () => {
    let now = 100;
    const authority = new InMemoryPromptRunShadowModeBindingSeedAuthority();
    const registry = new InMemoryPromptRunShadowModeBindingRegistry({
      now: () => now,
      seedClaimant: authority,
    });
    const terminal = vi.spyOn(registry, 'terminal');
    const owner = new PromptRunShadowModeBindingLifetimeOwner(registry, 256, () => now);
    const candidate = stagedCandidate(owner, authority);
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );
    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }).status,
    ).toBe('completed');

    now = 300_101;
    expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
      status: 'completed',
      value: { disposition: 'already_absent' },
    });
    expect(terminal).not.toHaveBeenCalled();
  });

  it('invalidates the exact attached mapping when capacity eviction removes its handle', () => {
    const authority = new InMemoryPromptRunShadowModeBindingSeedAuthority();
    const registry = new InMemoryPromptRunShadowModeBindingRegistry({
      now: () => 100,
      seedClaimant: authority,
      capacity: 1,
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(registry, 1, () => 100);
    const first = stagedCandidate(owner, authority, 'req-one');
    expect(
      owner.attach({ candidate: first, persistedOrchestratorRunId: 'orchestrator-one' }).status,
    ).toBe('completed');

    stagedCandidate(owner, authority, 'req-two');
    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }),
    ).toEqual({ status: 'unavailable', reason: 'binding_missing' });
  });

  it('uses one immutable correlation snapshot when the command mutates during reserve', () => {
    const command = continuationCommand();
    const reserved = fakeRegistry({
      reserve: vi.fn(() => {
        (command as { coordinationId: string }).coordinationId = 'coordination-mutated';
        (command as { subAgentRunId: string }).subAgentRunId = 'sub-agent-mutated';
        return {
          state: 'reserved_for_continuation',
          revision: 2,
          reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
        };
      }),
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(reserved.registry, 256, () => 100);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidate = create(owner);
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );

    expect(owner.reserveForContinuation({ command, connectionId: 'connection-one' }).status).toBe(
      'completed',
    );
    expect(reserved.registry.reserve).toHaveBeenCalledWith(
      expect.objectContaining({
        coordinationId: 'coordination-one',
        subAgentRunId: 'sub-agent-one',
      }),
    );
    const attached = (
      Reflect.get(owner, 'attachedByOrchestrator') as Map<
        string,
        {
          reservation?: {
            command: ContextEvidenceContinuationCommand;
            coordinationId: string;
            subAgentRunId: string;
          };
        }
      >
    ).get('orchestrator-one');
    expect(attached?.reservation).toMatchObject({
      coordinationId: 'coordination-one',
      subAgentRunId: 'sub-agent-one',
    });
    expect(attached?.reservation?.command).toBe(command);
    expect(command).toMatchObject({
      coordinationId: 'coordination-mutated',
      subAgentRunId: 'sub-agent-mutated',
    });
  });

  it('installs no local reservation when the adapter mutates the command and throws', () => {
    const command = continuationCommand();
    const rejected = fakeRegistry({
      reserve: vi.fn(() => {
        (command as { coordinationId: string }).coordinationId = 'coordination-mutated';
        throw new Error('mutated then failed');
      }),
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(rejected.registry, 256, () => 100);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidate = create(owner);
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );

    expect(owner.reserveForContinuation({ command, connectionId: 'connection-one' })).toMatchObject(
      { status: 'contained', failure: 'registry_rejected' },
    );
    const attached = (
      Reflect.get(owner, 'attachedByOrchestrator') as Map<
        string,
        { reservation?: unknown; reservationAttempted: boolean }
      >
    ).get('orchestrator-one');
    expect(attached).toMatchObject({ reservationAttempted: true });
    expect(attached?.reservation).toBeUndefined();
  });

  it('makes registry rejection a one-shot reserve failure while preserving terminal ownership', () => {
    const rejected = fakeRegistry({
      reserve: vi.fn(() => {
        throw new Error('private reserve failed');
      }),
      terminal: vi.fn(() => ({ state: 'closed', revision: 2 })),
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(rejected.registry, 256, () => 100);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidate = create(owner);
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );
    const command = continuationCommand();

    expect(owner.reserveForContinuation({ command, connectionId: 'connection-one' })).toEqual({
      status: 'contained',
      operation: 'reserve_continuation',
      failure: 'registry_rejected',
    });
    expect(
      owner.reserveForContinuation({
        command: { ...command },
        connectionId: 'connection-one',
      }),
    ).toMatchObject({ status: 'contained', failure: 'reservation_already_attempted' });
    expect(rejected.registry.reserve).toHaveBeenCalledOnce();
    expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toMatchObject({
      status: 'completed',
      value: { disposition: 'closed' },
    });
    expect(rejected.registry.terminal).toHaveBeenCalledWith({
      handle: expect.any(Object),
      expectedRevision: 1,
    });
  });

  it.each([
    [
      'wrong state',
      {
        state: 'attached',
        revision: 2,
        reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
      },
    ],
    [
      'wrong revision',
      {
        state: 'reserved_for_continuation',
        revision: 4,
        reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
      },
    ],
    ['missing reservation', { state: 'reserved_for_continuation', revision: 2 }],
    [
      'wrong expiry',
      {
        state: 'reserved_for_continuation',
        revision: 2,
        reservation: { reservationId: 'reservation-one', expiresAt: 300_101 },
      },
    ],
    [
      'blank reservation id',
      {
        state: 'reserved_for_continuation',
        revision: 2,
        reservation: { reservationId: ' ', expiresAt: 300_100 },
      },
    ],
    [
      'unsafe revision',
      {
        state: 'reserved_for_continuation',
        revision: Number.MAX_SAFE_INTEGER + 1,
        reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
      },
    ],
    [
      'unsafe expiry',
      {
        state: 'reserved_for_continuation',
        revision: 2,
        reservation: {
          reservationId: 'reservation-one',
          expiresAt: Number.MAX_SAFE_INTEGER + 1,
        },
      },
    ],
    [
      'extra result key',
      {
        state: 'reserved_for_continuation',
        revision: 2,
        reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
        extra: true,
      },
    ],
  ])('rejects a strict malformed reservation result: %s', (_label, result) => {
    const malformed = fakeRegistry({ reserve: vi.fn(() => result as never) });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(malformed.registry, 256, () => 100);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidate = create(owner);
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );

    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }),
    ).toEqual({
      status: 'contained',
      operation: 'reserve_continuation',
      failure: 'reservation_result_invalid',
    });
    expect(malformed.registry.reserve).toHaveBeenCalledOnce();
    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }),
    ).toMatchObject({ status: 'contained', failure: 'reservation_already_attempted' });
  });

  it('rejects accessor-backed reservation output and keeps the attempt one-shot', () => {
    const accessorResult = {
      state: 'reserved_for_continuation',
      revision: 2,
      get reservation() {
        return { reservationId: 'reservation-one', expiresAt: 300_100 };
      },
    };
    const malformed = fakeRegistry({ reserve: vi.fn(() => accessorResult as never) });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(malformed.registry, 256, () => 100);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidate = create(owner);
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );

    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }),
    ).toMatchObject({ status: 'contained', failure: 'reservation_result_invalid' });
    expect(
      owner.reserveForContinuation({
        command: continuationCommand(),
        connectionId: 'connection-one',
      }),
    ).toMatchObject({ status: 'contained', failure: 'reservation_already_attempted' });
  });

  it('contains reentrant reserve behind the attached binding busy guard', () => {
    const ownerHolder: { current?: PromptRunShadowModeBindingLifetimeOwner } = {};
    const command = continuationCommand();
    const reentrantResults: unknown[] = [];
    const reserved = fakeRegistry({
      reserve: vi.fn(() => {
        reentrantResults.push(
          ownerHolder.current?.reserveForContinuation({
            command,
            connectionId: 'connection-one',
          }),
        );
        return {
          state: 'reserved_for_continuation',
          revision: 2,
          reservation: { reservationId: 'reservation-one', expiresAt: 300_100 },
        };
      }),
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(reserved.registry, 256, () => 100);
    ownerHolder.current = owner;
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidate = create(owner);
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );

    expect(owner.reserveForContinuation({ command, connectionId: 'connection-one' }).status).toBe(
      'completed',
    );
    expect(reentrantResults).toEqual([
      {
        status: 'contained',
        operation: 'reserve_continuation',
        failure: 'binding_busy',
      },
    ]);
    expect(reserved.registry.reserve).toHaveBeenCalledOnce();
  });

  it('bounds attached ownership and removes the oldest local entry at capacity', () => {
    const { registry } = fakeRegistry();
    const owner = new PromptRunShadowModeBindingLifetimeOwner(registry, 1, () => 100);
    const receipt = () => Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt;

    expect(stage(owner, receipt(), 'req-one').status).toBe('completed');
    expect(
      owner.attach({
        candidate: create(owner, 'req-one'),
        persistedOrchestratorRunId: 'orchestrator-one',
      }).status,
    ).toBe('completed');
    expect(stage(owner, receipt(), 'req-two').status).toBe('completed');
    const secondCandidate = create(owner, 'req-two');
    expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
      status: 'completed',
      value: { disposition: 'already_absent' },
    });
    expect(
      owner.attach({
        candidate: secondCandidate,
        persistedOrchestratorRunId: 'orchestrator-two',
      }).status,
    ).toBe('completed');

    expect(owner.terminal({ orchestratorRunId: 'orchestrator-two' }).status).toBe('completed');
  });

  it('mirrors candidate creation order when reverse attachment completion races eviction', () => {
    const authority = new InMemoryPromptRunShadowModeBindingSeedAuthority();
    const registry = new InMemoryPromptRunShadowModeBindingRegistry({
      now: () => 100,
      seedClaimant: authority,
      capacity: 2,
    });
    const owner = new PromptRunShadowModeBindingLifetimeOwner(registry, 2, () => 100);
    const candidate = (requestRefId: string) => {
      expect(stage(owner, authority.issue(seed()), requestRefId).status).toBe('completed');
      return create(owner, requestRefId);
    };
    const first = candidate('req-first');
    const second = candidate('req-second');

    expect(
      owner.attach({
        candidate: second,
        persistedOrchestratorRunId: 'orchestrator-second',
      }).status,
    ).toBe('completed');
    expect(
      owner.attach({
        candidate: first,
        persistedOrchestratorRunId: 'orchestrator-first',
      }).status,
    ).toBe('completed');

    const third = candidate('req-third');
    expect(owner.terminal({ orchestratorRunId: 'orchestrator-first' })).toEqual({
      status: 'completed',
      value: { disposition: 'already_absent' },
    });
    expect(owner.terminal({ orchestratorRunId: 'orchestrator-second' })).toEqual({
      status: 'completed',
      value: { disposition: 'closed' },
    });
    expect(owner.discard(third).status).toBe('completed');
  });

  it('sweeps expired attached ownership without requiring a timer', () => {
    let now = 100;
    const { registry } = fakeRegistry();
    const owner = new PromptRunShadowModeBindingLifetimeOwner(registry, 256, () => now);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    expect(
      owner.attach({
        candidate: create(owner),
        persistedOrchestratorRunId: 'orchestrator-one',
      }).status,
    ).toBe('completed');

    now = 200;
    expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
      status: 'completed',
      value: { disposition: 'already_absent' },
    });
    expect(registry.terminal).not.toHaveBeenCalled();
  });

  it.each(['retain', 'terminal'] as const)(
    'preserves retry ownership when registry %s transiently rejects the binding',
    operation => {
      let rejects = true;
      const rejected = fakeRegistry({
        [operation]: vi.fn(() => {
          if (rejects) throw new Error('transient adapter failure');
          return operation === 'retain'
            ? { state: 'retained' as const, revision: 2 }
            : { state: 'reserved_for_continuation' as const, revision: 2 };
        }),
      });
      const owner = new PromptRunShadowModeBindingLifetimeOwner(rejected.registry, 256, () => 100);
      expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
        'completed',
      );
      expect(
        owner.attach({
          candidate: create(owner),
          persistedOrchestratorRunId: 'orchestrator-one',
        }).status,
      ).toBe('completed');

      const result =
        operation === 'retain'
          ? owner.retain({ orchestratorRunId: 'orchestrator-one', reason: 'approval' })
          : owner.terminal({ orchestratorRunId: 'orchestrator-one' });
      expect(result).toMatchObject({ status: 'contained', failure: 'registry_rejected' });
      rejects = false;
      if (operation === 'retain') {
        expect(
          owner.retain({ orchestratorRunId: 'orchestrator-one', reason: 'approval' }).status,
        ).toBe('completed');
      } else {
        expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
          status: 'completed',
          value: { disposition: 'reservation_preserved' },
        });
        expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' }).status).toBe('completed');
      }
    },
  );

  it('keeps exact opaque claim custody and moves the same record and allocation synchronously', () => {
    const context = transferableOwner();
    expect(Object.isFrozen(context.facts.claim)).toBe(true);
    expect(Reflect.ownKeys(context.facts.claim)).toEqual([]);
    const attachedBefore = (
      Reflect.get(context.owner, 'attachedByOrchestrator') as Map<string, object>
    ).get('orchestrator-one');
    const allocationBefore = (
      Reflect.get(context.owner, 'allocationsByHandle') as Map<object, object>
    )
      .values()
      .next().value;
    const authorize = vi.fn((challenge: PromptRunShadowModeReservationChallenge) => {
      context.order.push('authorize');
      expect(challenge).toBe(context.challenge);
      return context.receipt;
    });

    const consumed = context.owner.consumeReservedContinuation({
      claim: context.facts.claim,
      correlation: continuationCorrelation(),
      successorOrchestratorRunId: 'orchestrator-successor',
      authorize,
    });

    expect(context.order).toEqual(['challenge', 'authorize', 'consume']);
    expect(context.challenges.challenge).toHaveBeenCalledWith({
      handle: expect.any(Object),
      expectedRevision: 2,
      reservationId: 'reservation-one',
      originalRequestRefId: 'req-one',
      coordinationId: 'coordination-one',
      originalOrchestratorRunId: 'orchestrator-one',
      subAgentRunId: 'sub-agent-one',
      claimedPrincipal: principal,
    });
    expect(context.registry.consume).toHaveBeenCalledWith({
      handle: expect.any(Object),
      expectedRevision: 2,
      originalRequestRefId: 'req-one',
      reservationId: 'reservation-one',
      coordinationId: 'coordination-one',
      originalOrchestratorRunId: 'orchestrator-one',
      subAgentRunId: 'sub-agent-one',
      successorRequestRefId: 'req-successor',
      successorTaskRefId: 'task-one',
      successorOrchestratorRunId: 'orchestrator-successor',
      successorExpiresAt: 300_100,
      claimedPrincipal: principal,
      transitionReceipt: context.receipt,
    });
    expect(consumed.status).toBe('completed');
    const attachedByOrchestrator = Reflect.get(context.owner, 'attachedByOrchestrator') as Map<
      string,
      object
    >;
    expect(attachedByOrchestrator.has('orchestrator-one')).toBe(false);
    expect(attachedByOrchestrator.get('orchestrator-successor')).toBe(attachedBefore);
    expect(
      (Reflect.get(context.owner, 'allocationsByHandle') as Map<object, object>).values().next()
        .value,
    ).toBe(allocationBefore);
    expect(allocationBefore).toMatchObject({ orchestratorRunId: 'orchestrator-successor' });
    expect(attachedBefore).toMatchObject({
      revision: 3,
      expiresAt: 300_100,
      reservationAttempted: false,
      continuationClaimAttempted: false,
      correlation: {
        requestRefId: 'req-successor',
        taskRefId: 'task-one',
        claimedPrincipal: principal,
      },
    });
    context.predecessorCancellation.cancelAttempt();
    expect(allocationBefore).toMatchObject({ final: false });
    expect(attachedByOrchestrator.get('orchestrator-successor')).toBe(attachedBefore);
    if (consumed.status !== 'completed') throw new Error('expected consumed attempt');
    consumed.value.attemptCancellation.cancelAttempt();
    expect(context.successorCancellation.cancelAttempt).toHaveBeenCalledOnce();
    expect(allocationBefore).toMatchObject({ final: true });
    expect(attachedByOrchestrator.has('orchestrator-successor')).toBe(false);
    expect(context.owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
      status: 'completed',
      value: { disposition: 'already_absent' },
    });
  });

  it('does not let a foreign claim or mismatched owner facts burn the rightful custody', () => {
    const context = transferableOwner();
    const foreign = Object.freeze({}) as typeof context.facts.claim;
    expect(
      context.owner.consumeReservedContinuation({
        claim: foreign,
        correlation: continuationCorrelation(),
        successorOrchestratorRunId: 'orchestrator-successor',
        authorize: () => context.receipt,
      }),
    ).toEqual({ status: 'unavailable', reason: 'binding_missing' });
    expect(
      context.owner.consumeReservedContinuation({
        claim: context.facts.claim,
        correlation: continuationCorrelation({ successorTaskRefId: undefined }),
        successorOrchestratorRunId: 'orchestrator-successor',
        authorize: () => context.receipt,
      }),
    ).toMatchObject({ status: 'contained', failure: 'invalid_input' });
    expect(
      context.owner.consumeReservedContinuation({
        claim: context.facts.claim,
        correlation: continuationCorrelation({ coordinationId: 'coordination-foreign' }),
        successorOrchestratorRunId: 'orchestrator-successor',
        authorize: () => context.receipt,
      }),
    ).toMatchObject({ status: 'contained', failure: 'correlation_mismatch' });

    expect(
      context.owner.consumeReservedContinuation({
        claim: context.facts.claim,
        correlation: continuationCorrelation(),
        successorOrchestratorRunId: 'orchestrator-successor',
        authorize: () => context.receipt,
      }).status,
    ).toBe('completed');
    expect(context.registry.consume).toHaveBeenCalledOnce();
  });

  it('abandons exact custody once and contains a transient cleanup failure for terminal retry', () => {
    let rejects = true;
    const cancel = vi.fn(input => {
      if (rejects) throw new Error('transient cancel failure');
      return { state: 'cancelled' as const, revision: input.expectedRevision + 1 };
    });
    const context = transferableOwner({ cancel });

    expect(context.owner.abandonReservedContinuation({ claim: context.facts.claim })).toEqual({
      status: 'completed',
      value: undefined,
    });
    expect(cancel).toHaveBeenCalledOnce();
    expect(context.owner.abandonReservedContinuation({ claim: context.facts.claim })).toEqual({
      status: 'unavailable',
      reason: 'binding_missing',
    });
    rejects = false;
    expect(context.owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
      status: 'completed',
      value: { disposition: 'closed' },
    });
    expect(cancel).toHaveBeenCalledTimes(2);
    expect(context.registry.terminal).not.toHaveBeenCalled();
  });

  it.each(['successor_conflict', 'expired'] as const)(
    'burns the exact claim and abandons before challenge on %s',
    failure => {
      let now = 100;
      const context = transferableOwner({ now: () => now });
      if (failure === 'successor_conflict') {
        (Reflect.get(context.owner, 'attachedByOrchestrator') as Map<string, object>).set(
          'orchestrator-successor',
          Object.freeze({}),
        );
      } else {
        now = 300_100;
      }

      expect(
        context.owner.consumeReservedContinuation({
          claim: context.facts.claim,
          correlation: continuationCorrelation(),
          successorOrchestratorRunId: 'orchestrator-successor',
          authorize: () => context.receipt,
        }),
      ).toMatchObject({ status: 'contained', failure: 'orchestrator_conflict' });
      expect(context.challenges.challenge).not.toHaveBeenCalled();
      expect(context.registry.consume).not.toHaveBeenCalled();
      expect(context.registry.cancel).toHaveBeenCalledWith({
        handle: expect.any(Object),
        expectedRevision: 2,
      });
      expect(
        context.owner.consumeReservedContinuation({
          claim: context.facts.claim,
          correlation: continuationCorrelation(),
          successorOrchestratorRunId: 'orchestrator-successor',
          authorize: () => context.receipt,
        }),
      ).toEqual({ status: 'unavailable', reason: 'binding_missing' });
    },
  );

  it.each(['challenge', 'authorize', 'thenable', 'consume'] as const)(
    'burns and best-effort abandons the predecessor when %s fails before consume success',
    failure => {
      const consume = vi.fn(() => {
        if (failure === 'consume') throw new Error('consume failed');
        return consumedResult(opaqueAttemptCancellation());
      });
      const context = transferableOwner({
        consume,
        challenge:
          failure === 'challenge'
            ? vi.fn(() => {
                throw new Error('challenge failed');
              })
            : undefined,
      });
      const result = context.owner.consumeReservedContinuation({
        claim: context.facts.claim,
        correlation: continuationCorrelation(),
        successorOrchestratorRunId: 'orchestrator-successor',
        authorize: () => {
          if (failure === 'authorize') throw new Error('authorization failed');
          if (failure === 'thenable') return Promise.resolve(context.receipt) as never;
          return context.receipt;
        },
      });

      expect(result).toMatchObject({ status: 'contained' });
      expect(context.registry.cancel).toHaveBeenCalledWith({
        handle: expect.any(Object),
        expectedRevision: 2,
      });
      expect(
        context.owner.consumeReservedContinuation({
          claim: context.facts.claim,
          correlation: continuationCorrelation(),
          successorOrchestratorRunId: 'orchestrator-successor',
          authorize: () => context.receipt,
        }),
      ).toEqual({ status: 'unavailable', reason: 'binding_missing' });
      expect(consume).toHaveBeenCalledTimes(failure === 'consume' ? 1 : 0);
    },
  );

  it('rejects synchronous consume re-entry before registry consume and abandons once', () => {
    const context = transferableOwner();
    const input = {
      claim: context.facts.claim,
      correlation: continuationCorrelation(),
      successorOrchestratorRunId: 'orchestrator-successor',
      authorize: (_challenge: PromptRunShadowModeReservationChallenge) => {
        expect(context.owner.consumeReservedContinuation(input)).toEqual({
          status: 'unavailable',
          reason: 'binding_missing',
        });
        return context.receipt;
      },
    };

    expect(context.owner.consumeReservedContinuation(input)).toMatchObject({
      status: 'contained',
    });
    expect(context.registry.consume).not.toHaveBeenCalled();
    expect(context.registry.cancel).toHaveBeenCalledOnce();
  });

  it('never revives the predecessor when a malformed post-consume result needs compensation', () => {
    let cancelRejects = true;
    const cancel = vi.fn(input => {
      if (cancelRejects) throw new Error('cleanup failed');
      return { state: 'cancelled' as const, revision: input.expectedRevision + 1 };
    });
    const context = transferableOwner({
      consume: vi.fn(() => ({ state: 'attached', revision: 3 })),
      cancel,
    });
    expect(
      context.owner.consumeReservedContinuation({
        claim: context.facts.claim,
        correlation: continuationCorrelation(),
        successorOrchestratorRunId: 'orchestrator-successor',
        authorize: () => context.receipt,
      }),
    ).toMatchObject({ status: 'contained' });
    const attached = Reflect.get(context.owner, 'attachedByOrchestrator') as Map<string, object>;
    expect(attached.has('orchestrator-one')).toBe(false);
    expect(attached.has('orchestrator-successor')).toBe(true);
    expect(cancel).toHaveBeenCalledWith({ handle: expect.any(Object), expectedRevision: 3 });
    cancelRejects = false;
    expect(context.owner.terminal({ orchestratorRunId: 'orchestrator-successor' })).toMatchObject({
      status: 'completed',
      value: { disposition: 'closed' },
    });
    expect(attached.has('orchestrator-successor')).toBe(false);
  });

  it('keeps the consume critical section structurally synchronous and authorization-adjacent', () => {
    const source = readFileSync(
      new URL('./prompt-run-shadow-mode-binding-lifetime-owner.ts', import.meta.url),
      'utf8',
    );
    const start = source.indexOf('  consumeReservedContinuation(');
    const end = source.indexOf('\n  terminal(', start);
    const method = source.slice(start, end);
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    expect(method).not.toMatch(/\basync\b|\bawait\b|\.then\s*\(/);
    expect(method).toMatch(
      /const receipt = authorize\(challenge\);[\s\S]*?const consumed = this\.registry\.consume\(/,
    );
    const between = method.slice(
      method.indexOf('const receipt = authorize(challenge);'),
      method.indexOf('const consumed = this.registry.consume('),
    );
    expect(between).not.toMatch(
      /publish|trace|emit|persist|register|start|setTimeout|queueMicrotask/,
    );
  });
});
