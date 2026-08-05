# EM4 P2-B1 lifetime security remediation review

## Decision

`PASS-LIFETIME-HOOKS`

The current shared-worktree implementation satisfies the P2-B1 private authority and
lifetime contract. The original integration/parity blockers, the attached-state bound and
eviction-order defect, and the transient registry-rejection ownership defect are all
remediated. No remaining security, authority-lifetime, effective-parity, or scope blocker
was found for P2-B1.

This decision authorizes completion of P2-B1 only. P2-B2 reservation/continuation
activation remains subject to its own preflight and acceptance gates.

## Remediation history

### 60-01 — actual lifetime integration: resolved

`composition/prompt-run-terminal-lifetime.integration.test.ts` now connects one real
process-local lifetime through:

```text
seed authority
  -> binding registry
  -> lifetime owner stage/create
  -> submission attach to the returned persisted orchestrator
  -> cancellation-session registration and normal release
  -> RunRegistry central completed transition
  -> owner terminal close
```

The test observes the exact orchestrator correlation, opaque attempt transfer, one Runtime
close, an empty cancellation-session registry, one underlying terminal call, and
idempotent owner terminal afterward. The same owner instance is supplied to submission
and `RunRegistryService`; production providers inject that same singleton class token.

### 60-02 — submission failure/parity matrix: resolved

The submission suite now covers:

- live-candidate discard on route absence;
- route-collaboration rejection with the original rejection preserved;
- trace failure with the baseline failure response and Runtime close;
- preparation failure with no attach and exact failure publication;
- registration failure with one cancel attempt, discard, and Runtime close;
- no seed and private create/attach/discard failure while effective execution still
  starts, completes, closes once, and emits no failure response.

Candidate cleanup remains in an outer `finally`, without moving the existing boundary
between propagated collaboration-readiness failure and the established post-session
failure-response path. Private outcomes do not enter replies, events, traces, or errors.

### 60-R2-01 — transient registry rejection: resolved

`retain` and `terminal` no longer remove attached ownership merely because the registry
throws. A transient rejection returns the contained private result while retaining the
exact handle/revision mapping for retry.

Focused tests prove:

- retain rejection followed by successful retain retry;
- terminal rejection followed by `reserved_for_continuation`;
- another terminal delivery after that result still reaches the owned reservation.

The owner therefore does not infer `missing`, `expired`, `evicted`, or `not reserved` from
an untyped exception. Removal now follows an authoritative local expiry/capacity decision,
a successful ordinary terminal/cancellation result, or the exact registry allocation
sequence.

### B1-65 capacity/eviction findings: resolved in the reviewed implementation

The owner now maintains a bounded handle-allocation ledger in registry candidate-creation
order. Final entries remain as bounded tombstones because the registry also retains final
records until capacity eviction. Every successful registry candidate creation is followed
synchronously by the matching ledger insertion and oldest-handle eviction.

This fixes the former mismatch between registry creation order and owner attachment order.
The real-registry capacity-two test creates A then B, attaches B then A, creates C, and
proves:

- evicted A becomes locally absent;
- live B remains terminal-addressable and closes through the registry;
- C remains locally disposable;
- reversed asynchronous attachment completion cannot redirect eviction to B.

The ledger, staged receipt map, and attached orchestrator map are all bounded. Attached
entries retain exact expiry and are lazily swept without a timer. Registry rejection does
not create an unbounded stale-drop workaround; bounded allocation eviction and expiry
remain the cleanup owners.

## Accepted authority and lifecycle invariants

### Exact, opaque ordinary binding

- Opening stages a one-shot opaque seed receipt by exact request/task.
- Exact-key candidate creation burns the stage before principal, expiry, or registry
  failure, so an attempted opening cannot leave reusable material.
- Claimed principal is an exact immutable copy of connection/team/user.
- Candidate identity is frozen, empty, process-local, nonserializable, and discardable
  after attach rejection.
- Attachment accepts only the exact orchestrator returned after production run creation,
  store save, and persistence attachment have completed.
- Attached state remains correlated by exact orchestrator, handle, and registry revision.

### Runtime attempt ownership and close-once

- The existing cancellation-session owner receives only the opaque attempt capability.
- Registration occurs after attachment and before execution start.
- Settle/cancel claims and deletes the active cancellation record before effects, giving
  duplicate and competing operations one winner.
- Order remains abort -> Runtime close -> private release/cancel.
- Private cleanup failure cannot replace the Runtime close result or exception.
- Registration failure cancels the attached attempt before the existing failure-response
  and direct-close path continues.
- Normal attempt release does not close the logical binding; central semantic terminal
  remains its owner.

### Explicit holds and central terminal

- Workspace approval issues exact retain reason `approval` before its first waiting patch.
- A successfully opened handoff review issues exact reason `handoff_review` before its
  first waiting patch.
- Retain absence/failure cannot suppress the wait, persistence, reply, trace, or Runtime
  settlement path.
- `PromptRunTransitionRecording.updateOrchestrator()` is the only production terminal
  delivery seam.
- Store save succeeds before notification. Later persistence, assistant-message, quality,
  or publisher failure still reaches private notification through `finally`.
- Save failure does not notify, nonterminal state does not notify, and notifier failure
  cannot replace the established return or thrown error.
- Successful registry `reserved_for_continuation` remains mapped and terminal-addressable.

## Privacy, scope, and B2 stop

- The final reviewed diff contains no Agent Runtime, Conversation, Gateway domain, React,
  public DTO/package-export, root-workspace, or boundary-map edit.
- Seed, receipt, candidate, lease, handle, revision, allocation ledger, and attempt
  capability remain absent from opening/request snapshots, domain objects, public events,
  traces, replies, errors, logs, and React contracts.
- Production scans find no `.reserve(...)` or `.consume(...)` call.
- No production provider composes or injects
  `PromptRunShadowModeTransitionAuthorizer` or a run-set cancellation claimant.
- The active lifetime owner exposes stage/create/discard/attach/retain/terminal only.
- Existing prepared-successor, challenge, and transition-receipt authorities remain the
  dormant P2-A/B0 foundation and gain no P2-B1 consumer.

## Independent verification

Re-run on the final remediation snapshot:

- focused owner/submission/composition suite: `3` files, `38` tests PASS;
- Chat Gateway typecheck: PASS;
- changed-file ESLint: PASS;
- `git diff --check`: PASS;
- production B2 call/provider scan: no active reserve, consume, authorizer, or
  cancellation claimant;
- scope scan: no excluded module or public-surface path in the final diff.

The implementation report separately records the full Gateway suite, build, lint, and
governance gates as passing. The focused independent re-run confirms the behavior affected
by the final remediation.

## Final gate

P2-B1 may be recorded as `PASS-LIFETIME-HOOKS` when the companion independent review also
accepts its remediated snapshot. P2-B2 must still begin from a separate approved preflight;
this decision does not activate reserve, consume, successor transfer, transition
authorization, or run-set cancellation proof composition.

One non-blocking integration constraint should remain explicit for later work: the
lifetime owner and in-memory registry production capacities currently match by their
shared default (`256`). If either becomes configurable, composition must provide one
shared capacity value so their allocation ledgers cannot diverge.
