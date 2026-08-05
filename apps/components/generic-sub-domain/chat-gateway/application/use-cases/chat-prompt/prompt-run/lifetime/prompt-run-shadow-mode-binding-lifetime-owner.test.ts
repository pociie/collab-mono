import { describe, expect, it, vi } from 'vitest';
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
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import { PromptRunShadowModeBindingLifetimeOwner } from './prompt-run-shadow-mode-binding-lifetime-owner.js';

const principal = {
  connectionId: 'connection-one',
  claimedTeamId: 'team-one',
  claimedUserId: 'user-one',
} as const;

function seed(): PromptRunShadowModeBindingSeed {
  return {
    schemaVersion: 1,
    mode: 'single_task',
    policyVersion: 'mode-routing-v1',
    workstreams: ['implementation'],
    capabilityRequests: [
      {
        capabilityId: 'workspace.read',
        requirement: 'optional',
        evidenceRefs: ['capability:workspace_read'],
      },
    ],
    capabilityDecision: {
      decision: 'require_context',
      allowedCapabilityIds: [],
      degradedCapabilityIds: [],
      deniedCapabilityIds: ['workspace.read'],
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
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );

    expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' })).toEqual({
      status: 'completed',
      value: { disposition: 'reservation_preserved' },
    });
    expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' }).status).toBe('completed');
    expect(reserved.registry.reserve).not.toHaveBeenCalled();
    expect(reserved.registry.consume).not.toHaveBeenCalled();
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

  it('never exposes or invokes B2 reserve, consume, or transition authority', () => {
    const { registry } = fakeRegistry();
    const owner = new PromptRunShadowModeBindingLifetimeOwner(registry, 256, () => 100);
    expect(Object.keys(Object.getPrototypeOf(owner))).not.toContain('reserve');
    expect('consume' in owner).toBe(false);
    expect(stage(owner, Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt).status).toBe(
      'completed',
    );
    const candidate = create(owner);
    expect(owner.attach({ candidate, persistedOrchestratorRunId: 'orchestrator-one' }).status).toBe(
      'completed',
    );
    expect(owner.terminal({ orchestratorRunId: 'orchestrator-one' }).status).toBe('completed');
    expect(registry.reserve).not.toHaveBeenCalled();
    expect(registry.consume).not.toHaveBeenCalled();
  });
});
