# EM4 P2-B1 independent architecture and regression review

## Decision

`PASS-LIFETIME-HOOKS`

Both findings from this review are remediated. Attached storage is bounded and
expiry-aware, transient registry rejection preserves retry ownership, and the new
allocation ledger mirrors the authoritative registry's candidate-creation order without
being reordered by asynchronous attachment completion. The actual capacity-two reversed
attachment test proves the exact evicted and surviving logical bindings. The central
terminal seam, effective failure parity, explicit wait ownership, production singleton
wiring, privacy boundary, neighboring-module stability, and B2 stop all pass.

## Remediation review of B1-65-01

The following parts now pass:

- `attachedByOrchestrator` shares the `lifetimeCapacity` bound;
- attached entries retain their exact candidate expiry and are lazily swept without a
  timer before attach, retain, and terminal operations;
- exact allocation-ledger eviction removes the matching local object identity, while
  transient retain/terminal rejection preserves retry ownership;
- tests cover the local capacity bound, lazy expiry, exact eviction, and transient retry;
- the former permanent local conflict and unbounded strong-map growth are removed.

## Remediation review of B1-65-R1

The owner now records every successful registry candidate allocation in
`allocationsByHandle`, keyed by the exact opaque registry handle. The ledger is bounded to
the same production default as the registry and retains final tombstones, matching the
registry's decision to retain final records until capacity eviction. Attachment updates
the existing handle entry with its orchestrator id and does not delete/reinsert it, so
completion order cannot change allocation order.

On the next successful candidate allocation, `recordAllocation()` removes the
creation-oldest ledger handle and deletes `attachedByOrchestrator` only when that exact
handle still owns the recorded orchestrator. Terminal, successful cancel, discard, and
lazy expiry mark the corresponding allocation final without changing insertion order.
Transient retain/terminal registry rejection now preserves the exact mapping for retry.

The new test uses the actual seed authority and capacity-two binding registry:

1. create A, then B;
2. attach B, then A;
3. create C;
4. prove A is absent after exact registry/ledger eviction;
5. prove live B remains addressable and is closed by semantic terminal;
6. discard C successfully.

This discharges the creation-order/attachment-order race. A live
`reserved_for_continuation` mapping is retained by terminal and remains subject only to the
same authoritative bounded allocation eviction as its registry record.

## Reviewed invariants that pass

### Central terminal-after-save and failure parity

`PromptRunTransitionRecording.updateOrchestrator()` derives and saves the next run before
entering the existing persistence/assistant/quality/publisher chain. Its `finally` invokes
the private notifier only after save (`prompt-run-transition-recording.ts:70-108`). Thus a
save failure produces no notification, while persistence, assistant-message, quality, or
publisher failure still attempts notification. The notifier failure is locally swallowed,
so the original return or throw remains authoritative. Nonterminal statuses return before
notification. Focused tests cover all three terminal statuses, nonterminal state, save
failure, each downstream failure, and simultaneous downstream/notifier failure.

The current diff does not change the Gateway domain or domain barrel. Terminal
classification stays application-private. This also avoids a public domain-surface change.

### Attachment and Runtime settlement parity

Submission creates the private candidate before route collaboration, attaches only after
route execution preparation returns the persisted orchestrator, transfers the opaque
attempt capability into the existing cancellation-session registration, and starts only
after registration (`prompt-run-submission-workflow.ts:55-160`). The outer `finally`
discards an unclaimed candidate (`:181-188`). Registration failure attempts attached
capability cancellation and preserves the existing failure path.

The cancellation-session adapter still claims once, aborts, and closes the exact Runtime
session. It releases the private attempt after normal close and cancels it after active
cancellation; private cleanup errors do not replace a Runtime close result/error. No
second Runtime session is opened.

### Approval and handoff retain ordering

Workspace approval calls the explicit `approval` retain immediately before the first
waiting sub-agent patch. Handoff review calls the explicit `handoff_review` retain after a
successful negotiation open and before either waiting run patch. Both owners contain a
private retain failure and continue the existing wait/publication flow. The reasons are
literal owner decisions, not inferred from prompt, route, trace text, or generic status.

### Composition singleton ownership

Composition registers `PromptRunShadowModeBindingLifetimeOwner` exactly once from the
singleton binding-registry facade (`prompt-run-shadow.providers.ts:196-220`). Both the
submission provider and `RunRegistryService` inject that same class token
(`prompt-run-submission.providers.ts:143-158,260-266` and
`prompt-run-registry.providers.ts:20-37`). There is no second construction site in
production source.

`composition/prompt-run-terminal-lifetime.integration.test.ts` now connects a real seed
authority, binding registry, lifetime owner, submission workflow, cancellation-session
registry, and `RunRegistryService` terminal seam. It proves the same supplied owner carries
a normal request from stage through attach, attempt release, and terminal close. The Nest
provider arrays still use one class token, so production singleton ownership passes.

### Privacy and unchanged neighboring modules

Negative source scans find no binding seed, receipt, candidate, handle, revision, attempt
capability, retain, or terminal notifier material in Gateway socket/public event adapters,
public DTO/read-model/React values, or `apps/web/react`. The opaque carrier remains in
application-private collaborators and in-memory state. `PromptRunOpeningSnapshot`, request
snapshots, traces, errors, and package exports are unchanged.

The working diff contains no file under `apps/components/core-domain/conversation`,
`apps/components/core-domain/agent-runtime`, or `apps/web/react`. Provider/model/tool/MCP,
workspace authority, legacy routing, and public UI behavior are unchanged by P2-B1.

### B2 remains stopped

No added production line calls `reserve`, `consume`, or `authorize`, and no transition
authorizer is composed. The B1 lifetime owner exposes only stage, candidate, discard,
attach, retain, and terminal operations. Its terminal path merely preserves a reservation
already owned by the registry. Prepared-successor and transition-receipt providers remain
the dormant B0 foundation and gain no B1 consumer.

## Independent verification

- current B1 focused gate: `9` files, `72` tests PASS;
- Chat Gateway full suite: `281` files, `954` tests PASS;
- Chat Gateway typecheck: PASS;
- Chat Gateway lint: PASS;
- Chat Gateway build: PASS;
- `git diff --check`: PASS;
- earlier implementation evidence records governance/fitness PASS; the remediation does
  not touch governance, package, boundary-map, domain, Conversation, Agent Runtime, or
  React files.

The P2-B1 scope reviewed here therefore receives `PASS-LIFETIME-HOOKS`. This decision does
not activate any B2 operation by itself; reservation/consume/authorizer production work
must still begin only through the separately authorized P2-B2 checkpoint and after every
required P2-B1 independent gate is green.
