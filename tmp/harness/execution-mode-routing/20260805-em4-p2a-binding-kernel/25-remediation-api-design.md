# EM4-P2-A Remediation API Design

## Decision

Keep the repair Gateway-private and split two concerns that the current single `close()`
lease and reduced `transitionApproval` conflate:

1. consume requires a complete Runtime transition receipt and successor seed in one CAS;
2. cleanup capabilities are phase/epoch scoped, so discard, normal attempt release,
   cancellation, and successor transfer have different effects.

No public DTO/export, Runtime route-session retention, Runtime policy catalog, or
mode-specific rule table is added to Gateway.

## Complete Transition Receipt

Use Agent Runtime's public inbound `EvaluatedRuntimeModeTransition` type as the owner
shape. The private receipt contains the complete decision, not a Gateway-authored allow
summary:

```ts
interface PromptRunShadowModeTransitionReceipt {
  readonly schemaVersion: 1;
  readonly decision: {
    readonly priorMode: HarnessExecutionMode;
    readonly requestedMode: HarnessExecutionMode;
    readonly effectiveMode: HarnessExecutionMode;
    readonly decision: 'allow' | 'block';
    readonly reason: RuntimeModeTransitionReason;
    readonly policyVersion: RuntimeModePolicyVersion;
    readonly sessionState: RuntimeModeSessionState;
    readonly capabilityDecision: RuntimeCapabilityDecisionSnapshot;
    readonly budget: RuntimeModeBudgetSnapshot;
    readonly checks: RuntimeModeTransitionChecksSnapshot;
    readonly evidenceRefs: readonly string[];
    readonly stopReason?: RuntimeModeTransitionStopReason;
    readonly zeroGrant: true;
    readonly hardSafety: 'preserved';
    readonly finalEdgeEnforcement: 'required';
  };
  readonly successorSeed: PromptRunShadowModeBindingSeed;
}
```

The spelling above documents the required fields; implementation should alias/import the
Runtime-owned types through the existing Agent Runtime `inbound`/Gateway inbound port,
not redeclare their enums. In P2-B, a private authorizer should invoke
`EvaluateRuntimeModeTransition`, copy/freeze its direct output and the fresh derived seed,
and mint an opaque process-local receipt. A plain object or the old reduced approval is
not a receipt. P2-A may define and validate the dormant receipt contract, but must not call
Runtime or activate a consumer.

Before any record mutation, consume performs these cross-equality checks:

- receipt is an exact, minted, unconsumed plain-data snapshot;
- `decision === 'allow'`, `sessionState === 'active'`, and `stopReason` is absent;
- `decision.priorMode === currentRecord.seed.mode`;
- `decision.requestedMode === decision.effectiveMode === successorSeed.mode`;
- decision, current seed, and successor seed have the same `policyVersion`;
- decision `capabilityDecision` deeply equals the successor seed decision;
- decision `budget` deeply equals the successor seed budget;
- decision and successor seed both contain the complete zero-grant safety tuple;
- transition evidence refs are value-free and retained in the successor seed evidence
  set; reason and checks are copied intact but are not reinterpreted by Gateway;
- successor request/task/principal/orchestrator correlation and the required sub-agent,
  coordination, reservation, expiry, revision, phase, and epoch all exact-match.

The Runtime authorizer must evaluate the exact fresh capability requests, workspace
status/material, capability decision, and budget used to create `successorSeed`. This is a
by-construction invariant of that one use case, rather than a second policy evaluator in
the registry. The registry only checks equality and one-shot identity. It must not encode
reason-to-mode rules, required check combinations, supported capabilities, per-mode
budgets, or workspace policy.

Successful consume atomically marks the receipt consumed, removes the reservation,
replaces the stored seed and successor correlations, increments record revision and owner
epoch, and returns the successor attempt lease. Any validation failure leaves reservation,
seed, revision, epoch, and receipt availability unchanged.

## Phase/Epoch Lease API

Use separate opaque capabilities instead of one ambiguous lease:

```ts
interface PromptRunShadowBindingCandidateLease {
  discardCandidate(): void;
}

interface PromptRunShadowBindingAttemptLease {
  releaseAttempt(): void;
  cancelAttempt(): void;
}

interface PromptRunShadowBindingRef {
  readonly handle: PromptRunShadowModeBindingHandle;
  readonly revision: number;
}

interface AttachResult extends PromptRunShadowBindingRef {
  readonly attemptLease: PromptRunShadowBindingAttemptLease;
}

interface ConsumeResult extends PromptRunShadowBindingRef {
  readonly attemptLease: PromptRunShadowBindingAttemptLease;
}
```

The candidate lease captures `{handle, phase: 'candidate', epoch: 0}`.
`discardCandidate()` closes only an exact live candidate. Attach consumes that candidate
phase, establishes `{phase: 'attempt', epoch: 1, orchestratorRunId}`, and returns a new
attempt lease. A late candidate discard is therefore a deterministic no-op.

An attempt lease captures `{handle, epoch, orchestratorRunId}` privately:

- `releaseAttempt()` only revokes that lease's local cancellation capability. It does not
  close, retain, reserve, or otherwise mutate the logical binding.
- `cancelAttempt()` atomically closes attached/retained/reserved state only when
  handle, epoch, and orchestrator still match. It is retryable after a thrown cleanup and
  idempotent/no-op after a winner.
- retain and reserve change record revision but preserve the current owner epoch, so the
  active attempt can still lose or win the cancellation-versus-reservation race.
- successful consume increments the owner epoch and returns a new successor attempt lease.
  Every predecessor lease is then stale: its later release is harmless and its later
  cancel cannot close the successor.
- terminal, explicit cancel, expiry, eviction, or successful transfer wins before external
  cleanup; callbacks cannot revive the record or re-enable a lease.

The lease's handle/epoch/phase/methods remain non-enumerable, non-serializable, and expose
no record getter. Epoch is a positive safe integer internal to the adapter; it is not a
public execution-mode or authority value.

## Cancellation Registry Use

The active Runtime cancellation record may hold one attempt lease:

```text
settle winner:
  claim/remove cancellation record
  -> abort + close Runtime attempt exactly as today
  -> finally releaseAttempt()          # binding remains open

cancel winner:
  claim/remove cancellation record
  -> abort
  -> try close Runtime attempt
  -> finally cancelAttempt()           # still attempted if Runtime close throws
```

Only one cancellation-registry claim selects release versus cancel. A later semantic
terminal transition remains the second idempotent binding-close path. On successor
transfer, epoch advancement prevents a delayed predecessor cancellation from closing the
new attempt even if an old lease escaped normal release.

## Minimal P2-A Proofs Before Re-review

- reduced/malformed/blocked/inactive/stopped or cross-incoherent receipts do not consume;
- successful consume replaces the seed and advances epoch atomically;
- candidate discard after attach, release after transfer, and predecessor cancel after
  transfer are no-ops;
- active cancel closes attached, retained, and reserved state once;
- reserve-versus-cancel and consume-versus-predecessor-cancel have one winner;
- normal release never closes the binding, including Runtime-close throw ordering;
- no receipt, seed, lease, phase, epoch, or binding value reaches public payloads.
