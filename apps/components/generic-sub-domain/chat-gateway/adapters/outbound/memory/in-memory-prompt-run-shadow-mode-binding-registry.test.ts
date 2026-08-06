import { describe, expect, it } from 'vitest';
import type {
  PromptRunShadowModeBindingHandle,
  PromptRunShadowModeBindingSeed,
  PromptRunShadowModeBindingSeedReceipt,
  PromptRunShadowModeFreshDerivationReceipt,
  PromptRunShadowModePreparedSuccessorGeneration,
  PromptRunShadowModeTransitionReceipt,
} from '../../../application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import type { EvaluatedRuntimeModeTransition } from '@collab/feature-agent-runtime/inbound';
import {
  InMemoryPromptRunShadowModeBindingRegistry,
  InMemoryPromptRunShadowModeBindingSeedAuthority,
  InMemoryPromptRunShadowModeFreshDerivationAuthority,
  type InMemoryPromptRunShadowModeBindingRegistryOptions,
} from './in-memory-prompt-run-shadow-mode-binding-registry.js';

const authorities = new WeakMap<
  InMemoryPromptRunShadowModeBindingRegistry,
  InMemoryPromptRunShadowModeBindingSeedAuthority
>();
const issuedMaterials = new WeakMap<
  PromptRunShadowModeBindingSeedReceipt,
  PromptRunShadowModeBindingSeed
>();

function createRegistry(
  options: Omit<InMemoryPromptRunShadowModeBindingRegistryOptions, 'seedClaimant'>,
): InMemoryPromptRunShadowModeBindingRegistry {
  const authority = new InMemoryPromptRunShadowModeBindingSeedAuthority();
  const registry = new InMemoryPromptRunShadowModeBindingRegistry({
    ...options,
    seedClaimant: authority,
  });
  authorities.set(registry, authority);
  return registry;
}

function authorityFor(
  registry: InMemoryPromptRunShadowModeBindingRegistry,
): InMemoryPromptRunShadowModeBindingSeedAuthority {
  const authority = authorities.get(registry);
  if (authority === undefined) throw new Error('test authority missing');
  return authority;
}

const principal = () => ({
  connectionId: 'connection-private',
  claimedTeamId: 'team-private',
  claimedUserId: 'user-private',
});

function seedMaterial(
  mode: PromptRunShadowModeBindingSeed['mode'] = 'loop',
  transitionEvidence = false,
): PromptRunShadowModeBindingSeed {
  const budget =
    mode === 'single_task'
      ? {
          contextTokenBudget: 24_000,
          costBudget: 3,
          workerBudget: 0,
          retryBudget: 1,
          loopBudget: 0,
          parallelismBudget: 1,
        }
      : {
          contextTokenBudget: 48_000,
          costBudget: 8,
          workerBudget: 1,
          retryBudget: 2,
          loopBudget: 4,
          parallelismBudget: 1,
        };
  return {
    schemaVersion: 1,
    mode,
    policyVersion: 'ai-execution-mode-catalog-v1',
    workstreams: ['implementation'],
    capabilityRequests: [
      {
        capabilityId: 'workspace_read',
        requirement: 'required',
        evidenceRefs: ['task:workspace-read'],
      },
    ],
    capabilityDecision: {
      decision: 'allow_degraded',
      allowedCapabilityIds: [],
      degradedCapabilityIds: ['workspace_read'],
      deniedCapabilityIds: [],
      requiredActions: ['workspace_read_authority_required'],
      stopCondition: 'before_workspace_read',
      zeroGrant: true,
    },
    workspaceStatus: 'present_untrusted',
    budget,
    evidenceRefs: [
      'purpose:loop',
      'task:workspace-read',
      ...(transitionEvidence ? ['transition:allow'] : []),
    ],
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  };
}

function issuedSeed(
  registry: InMemoryPromptRunShadowModeBindingRegistry,
  mode: PromptRunShadowModeBindingSeed['mode'] = 'loop',
  transitionEvidence = false,
): PromptRunShadowModeBindingSeedReceipt {
  const material = seedMaterial(mode, transitionEvidence);
  const receipt = authorityFor(registry).issue(material);
  issuedMaterials.set(receipt, material);
  return receipt;
}

function transitionDecision(
  priorMode: PromptRunShadowModeBindingSeed['mode'],
  successorSeedReceipt: PromptRunShadowModeBindingSeedReceipt,
): EvaluatedRuntimeModeTransition {
  const successorSeed = issuedMaterials.get(successorSeedReceipt);
  if (successorSeed === undefined) throw new Error('test seed material missing');
  return {
    priorMode,
    requestedMode: successorSeed.mode,
    effectiveMode: successorSeed.mode,
    decision: 'allow',
    reason: 'explicit_user_request',
    policyVersion: successorSeed.policyVersion,
    sessionState: 'active',
    capabilityDecision: successorSeed.capabilityDecision,
    budget: successorSeed.budget,
    checks: {
      contextReevaluated: true,
      capabilityReevaluated: true,
      budgetReevaluated: true,
      cancellationChecked: true,
      freshWorkerCostBudget: true,
    },
    evidenceRefs: ['transition:allow'],
    zeroGrant: true,
    hardSafety: 'preserved',
    finalEdgeEnforcement: 'required',
  };
}

function candidate(
  registry: InMemoryPromptRunShadowModeBindingRegistry,
  input: { readonly requestRefId?: string; readonly expiresAt?: number } = {},
) {
  return registry.createCandidate({
    requestRefId: input.requestRefId ?? 'req-one',
    taskRefId: 'task-one',
    claimedPrincipal: principal(),
    seedReceipt: issuedSeed(registry),
    expiresAt: input.expiresAt ?? 200,
  });
}

function reservedBinding(
  registry: InMemoryPromptRunShadowModeBindingRegistry,
  input: { readonly requestRefId?: string; readonly expiresAt?: number } = {},
) {
  const requestRefId = input.requestRefId ?? 'req-one';
  const lease = candidate(registry, { requestRefId });
  const attached = registry.attach({
    handle: lease.handle,
    expectedRevision: lease.revision,
    orchestratorRunId: 'orchestrator-one',
  });
  const reserved = registry.reserve({
    handle: lease.handle,
    expectedRevision: attached.revision,
    requestRefId,
    taskRefId: 'task-one',
    claimedPrincipal: principal(),
    coordinationId: 'coordination-one',
    orchestratorRunId: 'orchestrator-one',
    subAgentRunId: 'sub-agent-one',
    expiresAt: input.expiresAt ?? 180,
  });
  return { requestRefId, lease, attached, reserved };
}

function issueTestTransition(
  registry: InMemoryPromptRunShadowModeBindingRegistry,
  binding: ReturnType<typeof reservedBinding>,
  successorSeedReceipt: PromptRunShadowModeBindingSeedReceipt,
  decision: EvaluatedRuntimeModeTransition,
): PromptRunShadowModeTransitionReceipt {
  const current = binding as typeof binding & {
    readonly coordinationId?: string;
    readonly originalOrchestratorRunId?: string;
    readonly subAgentRunId?: string;
  };
  const coordinationId = current.coordinationId ?? 'coordination-one';
  const originalOrchestratorRunId = current.originalOrchestratorRunId ?? 'orchestrator-one';
  const subAgentRunId = current.subAgentRunId ?? 'sub-agent-one';
  const challenge = registry.challenge({
    handle: binding.lease.handle,
    expectedRevision: binding.reserved.revision,
    reservationId: binding.reserved.reservation!.reservationId,
    originalRequestRefId: binding.requestRefId,
    coordinationId,
    originalOrchestratorRunId,
    subAgentRunId,
    claimedPrincipal: principal(),
  });
  return authorityFor(registry).claim(successorSeedReceipt, successorSeed =>
    registry.issue({
      challenge,
      correlation: {
        originalRequestRefId: binding.requestRefId,
        successorRequestRefId: 'req-two',
        successorTaskRefId: 'task-one',
        claimedPrincipal: principal(),
        coordinationId,
        originalOrchestratorRunId,
        subAgentRunId,
      },
      evaluate: () => ({
        decision,
        successorSeed,
        successorOrchestratorRunId: 'orchestrator-two',
      }),
    }),
  );
}

function receiptFor(
  registry: InMemoryPromptRunShadowModeBindingRegistry,
  binding: ReturnType<typeof reservedBinding>,
  successorSeed = issuedSeed(registry, 'single_task', true),
) {
  return {
    successorSeed,
    receipt: issueTestTransition(
      registry,
      binding,
      successorSeed,
      transitionDecision('loop', successorSeed),
    ),
  };
}

function consumeInput(
  binding: ReturnType<typeof reservedBinding>,
  transitionReceipt: PromptRunShadowModeTransitionReceipt,
) {
  return {
    handle: binding.lease.handle,
    expectedRevision: binding.reserved.revision,
    originalRequestRefId: binding.requestRefId,
    reservationId: binding.reserved.reservation!.reservationId,
    coordinationId: 'coordination-one',
    originalOrchestratorRunId: 'orchestrator-one',
    subAgentRunId: 'sub-agent-one',
    successorRequestRefId: 'req-two',
    successorTaskRefId: 'task-one',
    successorOrchestratorRunId: 'orchestrator-two',
    successorExpiresAt: 240,
    claimedPrincipal: principal(),
    transitionReceipt,
  } as const;
}

describe('InMemoryPromptRunShadowModeBindingRegistry', () => {
  it('keeps fresh derivation proofs bounded, opaque, one-shot, foreign-safe, and reentry-safe', () => {
    const authority = new InMemoryPromptRunShadowModeFreshDerivationAuthority(1);
    const freshMaterial = {
      generation: Object.freeze({}) as PromptRunShadowModePreparedSuccessorGeneration,
      successorSeed: seedMaterial('single_task', true),
      workspace: { status: 'present_untrusted' as const, root: '/private/fresh-root' },
      reason: 'automatic_unprivileged' as const,
      correlation: {
        originalRequestRefId: 'req-one',
        successorRequestRefId: 'req-two',
        successorTaskRefId: 'task-one',
        claimedPrincipal: principal(),
        coordinationId: 'coordination-one',
        originalOrchestratorRunId: 'orchestrator-one',
        subAgentRunId: 'sub-agent-one',
      },
      evidenceRefs: ['transition:allow'],
    };
    const evicted = authority.issue(freshMaterial);
    const receipt = authority.issue(freshMaterial);
    expect(JSON.stringify(receipt)).toBe('{}');
    expect(() => authority.claim(evicted, material => material)).toThrow('receipt invalid');
    expect(() =>
      authority.claim(
        Object.freeze({}) as PromptRunShadowModeFreshDerivationReceipt,
        value => value,
      ),
    ).toThrow('receipt invalid');
    expect(() => authority.claim(receipt, () => authority.claim(receipt, value => value))).toThrow(
      'receipt invalid',
    );
    expect(() => authority.claim(receipt, value => value)).toThrow('receipt invalid');
  });

  it('makes seed receipts one-shot, rejects reentrant claims, and restores after a failed acceptor', () => {
    const authority = new InMemoryPromptRunShadowModeBindingSeedAuthority();
    const receipt = authority.issue(seedMaterial());

    expect(() => authority.claim(receipt, () => authority.claim(receipt, seed => seed))).toThrow(
      'seed receipt invalid',
    );
    expect(authority.claim(receipt, seed => seed.mode)).toBe('loop');
    expect(() => authority.claim(receipt, seed => seed)).toThrow('seed receipt invalid');
  });

  it('does not evict a valid binding when a full registry receives a foreign seed receipt', () => {
    const registry = createRegistry({ capacity: 1, now: () => 100 });
    const oldest = candidate(registry, { requestRefId: 'req-oldest' });

    expect(() =>
      registry.createCandidate({
        requestRefId: 'req-foreign',
        claimedPrincipal: principal(),
        seedReceipt: Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt,
        expiresAt: 200,
      }),
    ).toThrow('seed receipt invalid');
    expect(() =>
      registry.attach({
        handle: oldest.handle,
        expectedRevision: 0,
        orchestratorRunId: 'orchestrator-one',
      }),
    ).not.toThrow();
  });

  it('independently exact-validates seed material returned by an injected claimant', () => {
    const receipt = Object.freeze({}) as PromptRunShadowModeBindingSeedReceipt;
    const registry = new InMemoryPromptRunShadowModeBindingRegistry({
      now: () => 100,
      seedClaimant: {
        claim: (_receipt, accept) =>
          accept({ ...seedMaterial(), prompt: 'forbidden' } as PromptRunShadowModeBindingSeed),
      },
    });

    expect(() =>
      registry.createCandidate({
        requestRefId: 'req-forged',
        claimedPrincipal: principal(),
        seedReceipt: receipt,
        expiresAt: 200,
      }),
    ).toThrow('material invalid');
  });

  it('requires issued provenance and keeps leases, attempts, and receipts opaque', () => {
    const registry = createRegistry({ now: () => 100 });
    expect(() =>
      registry.createCandidate({
        requestRefId: 'req-raw',
        claimedPrincipal: principal(),
        seedReceipt: seedMaterial() as unknown as PromptRunShadowModeBindingSeedReceipt,
        expiresAt: 200,
      }),
    ).toThrow('seed receipt invalid');

    const lease = candidate(registry);
    const attached = registry.attach({
      handle: lease.handle,
      expectedRevision: lease.revision,
      orchestratorRunId: 'orchestrator-one',
    });
    const retained = registry.retain({
      handle: lease.handle,
      expectedRevision: attached.revision,
      reason: 'approval',
    });
    const reserved = registry.reserve({
      handle: lease.handle,
      expectedRevision: retained.revision,
      requestRefId: 'req-one',
      taskRefId: 'task-one',
      claimedPrincipal: principal(),
      coordinationId: 'coordination-one',
      orchestratorRunId: 'orchestrator-one',
      subAgentRunId: 'sub-agent-one',
      expiresAt: 180,
    });
    const binding = { requestRefId: 'req-one', lease, attached, reserved };
    const successorSeed = issuedSeed(registry, 'single_task', true);
    const receipt = issueTestTransition(
      registry,
      binding,
      successorSeed,
      transitionDecision('loop', successorSeed),
    );

    expect(JSON.stringify(lease)).toBe('{}');
    expect(JSON.stringify(attached.attemptCancellation)).toBe('{}');
    expect(JSON.stringify(receipt)).toBe('{}');
    expect(Object.keys(lease)).toEqual([]);
    expect(Object.keys(attached)).toEqual(['state', 'revision']);
  });

  it('copies issued seed and transition material before later caller mutation', () => {
    const registry = createRegistry({ now: () => 100 });
    const sourceSeed = seedMaterial();
    const sourceReceipt = authorityFor(registry).issue(sourceSeed);
    const lease = registry.createCandidate({
      requestRefId: 'req-one',
      taskRefId: 'task-one',
      claimedPrincipal: principal(),
      seedReceipt: sourceReceipt,
      expiresAt: 200,
    });
    const attached = registry.attach({
      handle: lease.handle,
      expectedRevision: lease.revision,
      orchestratorRunId: 'orchestrator-one',
    });
    const reserved = registry.reserve({
      handle: lease.handle,
      expectedRevision: attached.revision,
      requestRefId: 'req-one',
      taskRefId: 'task-one',
      claimedPrincipal: principal(),
      coordinationId: 'coordination-one',
      orchestratorRunId: 'orchestrator-one',
      subAgentRunId: 'sub-agent-one',
      expiresAt: 180,
    });
    const binding = { requestRefId: 'req-one', lease, attached, reserved };
    const successorSeed = issuedSeed(registry, 'single_task', true);
    const decision = transitionDecision('loop', successorSeed);
    const receipt = issueTestTransition(registry, binding, successorSeed, decision);

    (sourceSeed as { mode: string }).mode = 'communication';
    (issuedMaterials.get(successorSeed) as { mode: string }).mode = 'communication';
    (decision as { priorMode: string }).priorMode = 'communication';

    expect(() => registry.consume(consumeInput(binding, receipt))).not.toThrow();
  });

  it.each([
    ['prompt', 'secret prompt'],
    ['workspaceRoot', '/private/workspace'],
    ['authorityRef', 'authority-secret'],
    ['provider', 'provider-secret'],
    ['model', 'model-secret'],
    ['toolPayload', { secret: true }],
    ['runtimeRouteSession', { close: () => undefined }],
  ])('rejects forbidden or surplus %s material at the exact seed boundary', (key, value) => {
    expect(() =>
      new InMemoryPromptRunShadowModeBindingSeedAuthority().issue({
        ...seedMaterial(),
        [key]: value,
      } as PromptRunShadowModeBindingSeed),
    ).toThrow('material invalid');
  });

  it('rejects malformed principal, arrays, capability partitions, and generic budget widening', () => {
    const registry = createRegistry({ now: () => 100 });
    expect(() =>
      registry.createCandidate({
        requestRefId: 'req-one',
        claimedPrincipal: { ...principal(), claimedUserId: ' ' },
        seedReceipt: issuedSeed(registry),
        expiresAt: 200,
      }),
    ).toThrow('claimed user invalid');

    const sparse = Array(2) as string[];
    sparse[1] = 'purpose:loop';
    expect(() =>
      authorityFor(registry).issue({
        ...seedMaterial(),
        evidenceRefs: sparse,
      }),
    ).toThrow('material invalid');

    const missingPartition = seedMaterial();
    expect(() =>
      authorityFor(registry).issue({
        ...missingPartition,
        capabilityDecision: {
          ...missingPartition.capabilityDecision,
          degradedCapabilityIds: [],
        },
      }),
    ).toThrow('seed invalid');

    const invalidBudget = seedMaterial();
    expect(() =>
      authorityFor(registry).issue({
        ...invalidBudget,
        budget: { ...invalidBudget.budget, parallelismBudget: 2 },
      }),
    ).toThrow('seed invalid');
  });

  it.each([0, 4_097, Number.MAX_SAFE_INTEGER + 1, 1.5])(
    'rejects an unsafe or unbounded capacity: %s',
    capacity => {
      expect(() => createRegistry({ capacity, now: () => 100 })).toThrow('capacity invalid');
    },
  );

  it('requires complete coherent Runtime transition material and installs the successor seed', () => {
    const registry = createRegistry({ now: () => 100 });
    const binding = reservedBinding(registry);
    const successorSeed = issuedSeed(registry, 'single_task', true);
    const decision = transitionDecision('loop', successorSeed);

    for (const invalid of [
      { ...decision, decision: 'block', stopReason: 'capability_decision_blocks_transition' },
      { ...decision, sessionState: 'cancelled' },
      { ...decision, requestedMode: 'communication' },
      { ...decision, extra: 'forbidden' },
    ]) {
      expect(() =>
        issueTestTransition(
          registry,
          binding,
          successorSeed,
          invalid as EvaluatedRuntimeModeTransition,
        ),
      ).toThrow();
    }

    const issued = receiptFor(registry, binding, successorSeed);
    expect(() =>
      registry.consume(
        consumeInput(binding, Object.freeze({}) as PromptRunShadowModeTransitionReceipt),
      ),
    ).toThrow('receipt invalid');
    const consumed = registry.consume(consumeInput(binding, issued.receipt));
    expect(consumed).toMatchObject({ state: 'attached', revision: binding.reserved.revision + 1 });

    const secondReservation = registry.reserve({
      handle: binding.lease.handle,
      expectedRevision: consumed.revision,
      requestRefId: 'req-two',
      taskRefId: 'task-one',
      claimedPrincipal: principal(),
      coordinationId: 'coordination-two',
      orchestratorRunId: 'orchestrator-two',
      subAgentRunId: 'sub-agent-two',
      expiresAt: 220,
    });
    const nextSeed = issuedSeed(registry, 'single_task', true);
    expect(() =>
      issueTestTransition(
        registry,
        {
          ...binding,
          requestRefId: 'req-two',
          reserved: secondReservation,
          coordinationId: 'coordination-two',
          originalOrchestratorRunId: 'orchestrator-two',
          subAgentRunId: 'sub-agent-two',
        },
        nextSeed,
        transitionDecision('single_task', nextSeed),
      ),
    ).not.toThrow();
  });

  it('requires exact request, principal, task, sub-agent, orchestration, and coordination correlation', () => {
    const registry = createRegistry({ now: () => 100 });
    const lease = candidate(registry);
    const attached = registry.attach({
      handle: lease.handle,
      expectedRevision: 0,
      orchestratorRunId: 'orchestrator-one',
    });
    expect(() =>
      registry.reserve({
        handle: lease.handle,
        expectedRevision: attached.revision,
        requestRefId: 'req-one',
        taskRefId: 'task-one',
        claimedPrincipal: principal(),
        coordinationId: 'coordination-one',
        orchestratorRunId: 'orchestrator-one',
        subAgentRunId: ' ',
        expiresAt: 180,
      }),
    ).toThrow('sub-agent run invalid');

    const binding = reservedBinding(registry, { requestRefId: 'req-other' });
    const issued = receiptFor(registry, binding);
    const valid = consumeInput(binding, issued.receipt);
    for (const mismatch of [
      { ...valid, coordinationId: 'coordination-drifted' },
      { ...valid, originalRequestRefId: 'req-drifted' },
      { ...valid, originalOrchestratorRunId: 'orchestrator-drifted' },
      { ...valid, subAgentRunId: 'sub-agent-drifted' },
      { ...valid, successorTaskRefId: 'task-drifted' },
      { ...valid, claimedPrincipal: { ...principal(), connectionId: 'connection-drifted' } },
    ]) {
      expect(() => registry.consume(mismatch)).toThrow();
    }
    expect(() => registry.consume(valid)).not.toThrow();
  });

  it('seals the exact continuation correlation into a transition receipt until valid consume', () => {
    const registry = createRegistry({ now: () => 100 });
    const binding = reservedBinding(registry);
    const issued = receiptFor(registry, binding);
    const valid = consumeInput(binding, issued.receipt);

    for (const mismatch of [
      { ...valid, successorRequestRefId: 'req-three' },
      { ...valid, successorTaskRefId: 'task-drifted' },
      { ...valid, claimedPrincipal: { ...principal(), claimedUserId: 'user-drifted' } },
      { ...valid, coordinationId: 'coordination-drifted' },
    ]) {
      expect(() => registry.consume(mismatch)).toThrow();
    }

    expect(() => registry.consume(valid)).not.toThrow();
  });

  it('leaves attach and reserve retryable when late field validation fails', () => {
    const registry = createRegistry({ now: () => 100 });
    const lease = candidate(registry);
    expect(() =>
      registry.attach({
        handle: lease.handle,
        expectedRevision: 0,
        orchestratorRunId: ' ',
      }),
    ).toThrow('orchestrator run invalid');
    const attached = registry.attach({
      handle: lease.handle,
      expectedRevision: 0,
      orchestratorRunId: 'orchestrator-one',
    });
    const input = {
      handle: lease.handle,
      expectedRevision: attached.revision,
      requestRefId: 'req-one',
      taskRefId: 'task-one',
      claimedPrincipal: principal(),
      coordinationId: ' ',
      orchestratorRunId: 'orchestrator-one',
      subAgentRunId: 'sub-agent-one',
      expiresAt: 180,
    } as const;
    expect(() => registry.reserve(input)).toThrow('coordination invalid');
    expect(() => registry.reserve({ ...input, coordinationId: 'coordination-one' })).not.toThrow();
  });

  it('makes attempt cancel and reserve races single-winner in both orders and retries clock failure', () => {
    let clockThrows = false;
    const registry = createRegistry({
      now: () => {
        if (clockThrows) throw new Error('clock unavailable');
        return 100;
      },
    });
    const cancelFirstLease = candidate(registry, { requestRefId: 'req-cancel-first' });
    const cancelFirstAttached = registry.attach({
      handle: cancelFirstLease.handle,
      expectedRevision: 0,
      orchestratorRunId: 'orchestrator-one',
    });
    clockThrows = true;
    expect(() => cancelFirstAttached.attemptCancellation!.cancelAttempt()).toThrow(
      'clock unavailable',
    );
    clockThrows = false;
    cancelFirstAttached.attemptCancellation!.cancelAttempt();
    expect(() =>
      registry.reserve({
        handle: cancelFirstLease.handle,
        expectedRevision: cancelFirstAttached.revision + 1,
        requestRefId: 'req-cancel-first',
        taskRefId: 'task-one',
        claimedPrincipal: principal(),
        coordinationId: 'coordination-one',
        orchestratorRunId: 'orchestrator-one',
        subAgentRunId: 'sub-agent-one',
        expiresAt: 180,
      }),
    ).toThrow('already final');

    const reserveFirst = reservedBinding(registry, { requestRefId: 'req-reserve-first' });
    reserveFirst.attached.attemptCancellation!.cancelAttempt();
    expect(
      registry.cancel({
        handle: reserveFirst.lease.handle,
        expectedRevision: reserveFirst.reserved.revision,
      }),
    ).toMatchObject({ state: 'cancelled' });
  });

  it('revokes a replaced transition receipt and keeps the replacement consumable', () => {
    const registry = createRegistry({ now: () => 100 });
    const binding = reservedBinding(registry);
    const first = receiptFor(registry, binding);
    const second = receiptFor(registry, binding);

    expect(() => registry.consume(consumeInput(binding, first.receipt))).toThrow('receipt invalid');
    expect(() => registry.consume(consumeInput(binding, second.receipt))).not.toThrow();
  });

  it('does not burn a transition receipt on a wrong-binding consume attempt', () => {
    const registry = createRegistry({ now: () => 100 });
    const owner = reservedBinding(registry, { requestRefId: 'req-owner' });
    const foreign = reservedBinding(registry, { requestRefId: 'req-foreign' });
    const issued = receiptFor(registry, owner);

    expect(() => registry.consume(consumeInput(foreign, issued.receipt))).toThrow(
      'receipt invalid',
    );
    expect(() => registry.consume(consumeInput(owner, issued.receipt))).not.toThrow();
  });

  it('preserves reservation for terminal-before-consume and rejects reserve-after-terminal', () => {
    const registry = createRegistry({ now: () => 100 });
    const reserved = reservedBinding(registry);
    expect(
      registry.terminal({
        handle: reserved.lease.handle,
        expectedRevision: reserved.reserved.revision,
      }),
    ).toMatchObject({ state: 'reserved_for_continuation' });
    const issued = receiptFor(registry, reserved);
    const consumed = registry.consume(consumeInput(reserved, issued.receipt));
    expect(() =>
      registry.terminal({
        handle: reserved.lease.handle,
        expectedRevision: reserved.reserved.revision,
      }),
    ).toThrow('revision stale');
    expect(() =>
      registry.retain({
        handle: reserved.lease.handle,
        expectedRevision: consumed.revision,
        reason: 'approval',
      }),
    ).not.toThrow();

    const lease = candidate(registry, { requestRefId: 'req-terminal-first' });
    const attached = registry.attach({
      handle: lease.handle,
      expectedRevision: 0,
      orchestratorRunId: 'orchestrator-one',
    });
    registry.terminal({ handle: lease.handle, expectedRevision: attached.revision });
    expect(() =>
      registry.reserve({
        handle: lease.handle,
        expectedRevision: attached.revision + 1,
        requestRefId: 'req-terminal-first',
        taskRefId: 'task-one',
        claimedPrincipal: principal(),
        coordinationId: 'coordination-one',
        orchestratorRunId: 'orchestrator-one',
        subAgentRunId: 'sub-agent-one',
        expiresAt: 180,
      }),
    ).toThrow('already final');
  });

  it('gives one winner to duplicate reserve and exact replayed consume attempts', () => {
    const registry = createRegistry({ now: () => 100 });
    const lease = candidate(registry);
    const attached = registry.attach({
      handle: lease.handle,
      expectedRevision: 0,
      orchestratorRunId: 'orchestrator-one',
    });
    const reserveInput = {
      handle: lease.handle,
      expectedRevision: attached.revision,
      requestRefId: 'req-one',
      taskRefId: 'task-one',
      claimedPrincipal: principal(),
      coordinationId: 'coordination-one',
      orchestratorRunId: 'orchestrator-one',
      subAgentRunId: 'sub-agent-one',
      expiresAt: 180,
    } as const;
    const reserved = registry.reserve(reserveInput);
    expect(() => registry.reserve(reserveInput)).toThrow('revision stale');
    const binding = { requestRefId: 'req-one', lease, attached, reserved };
    const issued = receiptFor(registry, binding);
    const input = consumeInput(binding, issued.receipt);
    registry.consume(input);
    expect(() => registry.consume(input)).toThrow();
  });

  it('keeps normal release open and closes attached, retained, or reserved bindings on attempt cancel', () => {
    for (const state of ['attached', 'retained', 'reserved'] as const) {
      const registry = createRegistry({ now: () => 100 });
      const lease = candidate(registry);
      const attached = registry.attach({
        handle: lease.handle,
        expectedRevision: 0,
        orchestratorRunId: 'orchestrator-one',
      });
      let currentRevision = attached.revision;
      if (state === 'retained') {
        currentRevision = registry.retain({
          handle: lease.handle,
          expectedRevision: currentRevision,
          reason: 'approval',
        }).revision;
      }
      if (state === 'reserved') {
        currentRevision = registry.reserve({
          handle: lease.handle,
          expectedRevision: currentRevision,
          requestRefId: 'req-one',
          taskRefId: 'task-one',
          claimedPrincipal: principal(),
          coordinationId: 'coordination-one',
          orchestratorRunId: 'orchestrator-one',
          subAgentRunId: 'sub-agent-one',
          expiresAt: 180,
        }).revision;
      }
      attached.attemptCancellation!.cancelAttempt();
      attached.attemptCancellation!.cancelAttempt();
      expect(
        registry.cancel({ handle: lease.handle, expectedRevision: currentRevision }),
      ).toMatchObject({ state: 'cancelled' });
    }

    const registry = createRegistry({ now: () => 100 });
    const lease = candidate(registry);
    const attached = registry.attach({
      handle: lease.handle,
      expectedRevision: 0,
      orchestratorRunId: 'orchestrator-one',
    });
    attached.attemptCancellation!.releaseAttempt();
    attached.attemptCancellation!.cancelAttempt();
    expect(() =>
      registry.retain({
        handle: lease.handle,
        expectedRevision: attached.revision,
        reason: 'handoff_review',
      }),
    ).not.toThrow();
  });

  it('makes predecessor cancellation stale after successor consume and leaves successor cancellable', () => {
    const registry = createRegistry({ now: () => 100 });
    const binding = reservedBinding(registry);
    const issued = receiptFor(registry, binding);
    const successor = registry.consume(consumeInput(binding, issued.receipt));

    binding.attached.attemptCancellation!.cancelAttempt();
    const retained = registry.retain({
      handle: binding.lease.handle,
      expectedRevision: successor.revision,
      reason: 'approval',
    });
    successor.attemptCancellation!.cancelAttempt();
    expect(
      registry.cancel({ handle: binding.lease.handle, expectedRevision: retained.revision }),
    ).toMatchObject({ state: 'cancelled' });
  });

  it('gives cancel/expiry and consume races one winner in both orders', () => {
    let now = 100;
    const registry = createRegistry({ now: () => now });

    const cancelFirst = reservedBinding(registry, { requestRefId: 'req-cancel-first' });
    const cancelFirstReceipt = receiptFor(registry, cancelFirst);
    cancelFirst.attached.attemptCancellation!.cancelAttempt();
    expect(() => registry.consume(consumeInput(cancelFirst, cancelFirstReceipt.receipt))).toThrow();

    const consumeFirst = reservedBinding(registry, { requestRefId: 'req-consume-first' });
    const consumeFirstReceipt = receiptFor(registry, consumeFirst);
    const successor = registry.consume(consumeInput(consumeFirst, consumeFirstReceipt.receipt));
    consumeFirst.attached.attemptCancellation!.cancelAttempt();
    expect(() =>
      registry.retain({
        handle: consumeFirst.lease.handle,
        expectedRevision: successor.revision,
        reason: 'approval',
      }),
    ).not.toThrow();

    const expireFirst = reservedBinding(registry, {
      requestRefId: 'req-expire-first',
      expiresAt: 120,
    });
    const expireFirstReceipt = receiptFor(registry, expireFirst);
    now = 120;
    expect(() => registry.consume(consumeInput(expireFirst, expireFirstReceipt.receipt))).toThrow();

    now = 100;
    const consumeBeforeExpire = reservedBinding(registry, {
      requestRefId: 'req-consume-before-expire',
      expiresAt: 180,
    });
    const consumeBeforeExpireReceipt = receiptFor(registry, consumeBeforeExpire);
    const transferred = registry.consume(
      consumeInput(consumeBeforeExpire, consumeBeforeExpireReceipt.receipt),
    );
    expect(() =>
      registry.expire({
        handle: consumeBeforeExpire.lease.handle,
        expectedRevision: consumeBeforeExpire.reserved.revision,
      }),
    ).toThrow('revision stale');
    expect(() =>
      registry.retain({
        handle: consumeBeforeExpire.lease.handle,
        expectedRevision: transferred.revision,
        reason: 'approval',
      }),
    ).not.toThrow();
  });

  it('sweeps unrelated expiry before rejecting malformed operations', () => {
    let now = 100;
    const registry = createRegistry({ now: () => now });
    const expiring = candidate(registry, { requestRefId: 'req-expiring', expiresAt: 110 });
    now = 110;
    expect(() => registry.expire({} as never)).toThrow('material invalid');
    expect(() =>
      registry.attach({
        handle: expiring.handle,
        expectedRevision: 1,
        orchestratorRunId: 'orchestrator-one',
      }),
    ).toThrow('already final');
  });

  it('uses deterministic oldest eviction and retryable cleanup when the clock throws', () => {
    let clockThrows = false;
    const registry = createRegistry({
      capacity: 1,
      now: () => {
        if (clockThrows) throw new Error('clock unavailable');
        return 100;
      },
    });
    const oldest = candidate(registry, { requestRefId: 'req-oldest' });
    const newest = candidate(registry, { requestRefId: 'req-newest' });
    expect(() =>
      registry.attach({
        handle: oldest.handle,
        expectedRevision: 0,
        orchestratorRunId: 'orchestrator-one',
      }),
    ).toThrow('missing');

    clockThrows = true;
    expect(() => newest.discard()).toThrow('clock unavailable');
    clockThrows = false;
    expect(() => newest.discard()).not.toThrow();
    expect(() => newest.discard()).not.toThrow();
  });

  it('rejects a foreign handle and a late candidate discard cannot close an attached binding', () => {
    const registry = createRegistry({ now: () => 100 });
    expect(() =>
      registry.attach({
        handle: Object.freeze({}) as PromptRunShadowModeBindingHandle,
        expectedRevision: 0,
        orchestratorRunId: 'orchestrator-one',
      }),
    ).toThrow('missing');

    const lease = candidate(registry);
    const attached = registry.attach({
      handle: lease.handle,
      expectedRevision: 0,
      orchestratorRunId: 'orchestrator-one',
    });
    lease.discard();
    expect(() =>
      registry.retain({
        handle: lease.handle,
        expectedRevision: attached.revision,
        reason: 'approval',
      }),
    ).not.toThrow();
  });

  it('mints only after the same reservation survives cancellation and expiry postchecks', () => {
    let now = 100;
    const registry = createRegistry({ now: () => now });
    const binding = reservedBinding(registry);
    const successorReceipt = issuedSeed(registry, 'single_task', true);
    const successorSeed = issuedMaterials.get(successorReceipt)!;
    const evaluated = transitionDecision('loop', successorReceipt);
    const challengeInput = {
      handle: binding.lease.handle,
      expectedRevision: binding.reserved.revision,
      reservationId: binding.reserved.reservation!.reservationId,
      originalRequestRefId: binding.requestRefId,
      coordinationId: 'coordination-one',
      originalOrchestratorRunId: 'orchestrator-one',
      subAgentRunId: 'sub-agent-one',
      claimedPrincipal: principal(),
    } as const;
    const correlation = {
      originalRequestRefId: binding.requestRefId,
      successorRequestRefId: 'req-two',
      successorTaskRefId: 'task-one',
      claimedPrincipal: principal(),
      coordinationId: 'coordination-one',
      originalOrchestratorRunId: 'orchestrator-one',
      subAgentRunId: 'sub-agent-one',
    } as const;
    const cancelledChallenge = registry.challenge(challengeInput);
    expect(() =>
      registry.issue({
        challenge: cancelledChallenge,
        correlation,
        evaluate: () => {
          registry.cancel({
            handle: binding.lease.handle,
            expectedRevision: binding.reserved.revision,
          });
          return {
            decision: evaluated,
            successorSeed,
            successorOrchestratorRunId: 'orchestrator-two',
          };
        },
      }),
    ).toThrow('changed during evaluation');
    expect(() =>
      registry.issue({
        challenge: cancelledChallenge,
        correlation,
        evaluate: () => ({
          decision: evaluated,
          successorSeed,
          successorOrchestratorRunId: 'orchestrator-two',
        }),
      }),
    ).toThrow('challenge invalid');

    const expiring = reservedBinding(registry, { requestRefId: 'req-expiring', expiresAt: 180 });
    const expiringChallenge = registry.challenge({
      ...challengeInput,
      handle: expiring.lease.handle,
      expectedRevision: expiring.reserved.revision,
      reservationId: expiring.reserved.reservation!.reservationId,
      originalRequestRefId: expiring.requestRefId,
    });
    expect(() =>
      registry.issue({
        challenge: expiringChallenge,
        correlation: { ...correlation, originalRequestRefId: expiring.requestRefId },
        evaluate: () => {
          now = 180;
          return {
            decision: evaluated,
            successorSeed,
            successorOrchestratorRunId: 'orchestrator-two',
          };
        },
      }),
    ).toThrow('changed during evaluation');
  });

  it('rejects reentrant and asynchronous reservation evaluations', () => {
    const registry = createRegistry({ now: () => 100 });
    const binding = reservedBinding(registry);
    const successorReceipt = issuedSeed(registry, 'single_task', true);
    const successorSeed = issuedMaterials.get(successorReceipt)!;
    const evaluated = transitionDecision('loop', successorReceipt);
    const challengeInput = {
      handle: binding.lease.handle,
      expectedRevision: binding.reserved.revision,
      reservationId: binding.reserved.reservation!.reservationId,
      originalRequestRefId: binding.requestRefId,
      coordinationId: 'coordination-one',
      originalOrchestratorRunId: 'orchestrator-one',
      subAgentRunId: 'sub-agent-one',
      claimedPrincipal: principal(),
    } as const;
    const correlation = {
      originalRequestRefId: binding.requestRefId,
      successorRequestRefId: 'req-two',
      successorTaskRefId: 'task-one',
      claimedPrincipal: principal(),
      coordinationId: 'coordination-one',
      originalOrchestratorRunId: 'orchestrator-one',
      subAgentRunId: 'sub-agent-one',
    } as const;
    const outer = registry.challenge(challengeInput);
    const inner = registry.challenge(challengeInput);
    expect(
      registry.issue({
        challenge: outer,
        correlation,
        evaluate: () => {
          expect(() =>
            registry.issue({
              challenge: inner,
              correlation,
              evaluate: () => ({
                decision: evaluated,
                successorSeed,
                successorOrchestratorRunId: 'orchestrator-two',
              }),
            }),
          ).toThrow('challenge stale');
          return {
            decision: evaluated,
            successorSeed,
            successorOrchestratorRunId: 'orchestrator-two',
          };
        },
      }),
    ).toBeDefined();
    const asynchronous = registry.challenge(challengeInput);
    expect(() =>
      registry.issue({
        challenge: asynchronous,
        correlation,
        evaluate: (() =>
          Promise.resolve({
            decision: evaluated,
            successorSeed,
            successorOrchestratorRunId: 'orchestrator-two',
          })) as never,
      }),
    ).toThrow('must be synchronous');
  });
});
