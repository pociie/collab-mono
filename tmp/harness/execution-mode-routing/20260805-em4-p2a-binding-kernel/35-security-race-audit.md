# EM4-P2-A Remediated Kernel Security/Race Audit

## Verdict

`PASS-BOUNDED` — no security, replay, lifetime, or atomicity blocker remains in the latest
dormant P2-A diff. Seed and transition material now crosses composition through separate
opaque, one-shot capabilities; the registry facade cannot mint a Runtime receipt; record
mutation follows validation; and epoch-scoped cancellation cannot close a transferred
successor.

This pass accepts only the dormant private kernel. It does not accept P2-B production
integration or allow a future caller to claim reevaluation merely by supplying `true`
flags.

Reviewed base: `ad8ced6`. Reviewed source hashes:

- port: `93ff9b729c004bd99caf673a6621ad0450af365a6c2fb3f82d2eeddcd8edd2ba`
- adapter: `95b8d7ebfc113ac18e0f8fa7803a05c65df683e372038ab434344d4235f33c86`
- authorizer: `23edbfd5f98d9e7acd0df62eebcff01b3858be3e319933b7a60fd4ec2b595189`
- adapter test: `5558c80d2ba7f8e62b4d4036daad7fe1d275a474de4159cd9b36370d76795683`

## Findings

### S1 — PASS: seed provenance is opaque, instance-scoped, and one-shot

P1 receives only the seed-issuer facade and the registry/authorizer receive only the
claimant facade. The concrete authority exact-validates, copies, and freezes material
before storing it behind an empty frozen receipt; candidate registration independently
copies and validates the claimed seed again.

`claim()` deletes the WeakMap entry before invoking its synchronous acceptor, preventing
reentrant double claim, and restores it when the acceptor throws. Replay and a receipt from
another authority instance fail closed. Candidate correlation and expiry are validated
before claim, while capacity eviction occurs only inside a successful claim, so an invalid
or replayed receipt cannot evict a valid record.

The authority's WeakMap does not retain a dropped key. The current opening caller ignores
the returned private receipt, and no singleton, public payload, log, error, event, trace,
inspection value, or React surface retains it. If P2-B introduces a long-lived pre-claim
holder, it must add an explicit bounded/expiry owner rather than rely on eventual GC.

### S2 — PASS: Runtime receipt minting is not exposed by the registry facade

The public/private application registry contract contains `consume()` but no receipt
issuer. Composition owns the concrete kernel and exposes two frozen facades:

- the registry facade forwards only create/attach/retain/reserve/consume/terminal/cancel/
  expire;
- the transition-issuer facade is injected only into the dormant
  `PromptRunShadowModeTransitionAuthorizer`.

The authorizer itself claims the fresh successor seed, constructs the Runtime transition
input from that seed's mode, policy version, capability requests/decision, budget, and
workspace-status match, invokes the existing `EvaluateRuntimeModeTransition`, and forwards
only its direct allow/active/no-stop result. A caller cannot supply a precomputed decision.
The adapter then exact-validates and copies the complete result, rejects an own
`stopReason` key including `undefined`, and cross-checks prior/current mode,
requested/effective/successor mode, policy, capability decision, budget, evidence, and the
complete safety tuple.

The concrete kernel/authority tokens and issuer/claimant facades have no package, domain,
outbound-barrel, inbound, transport, or React export/consumer. The only composed
authorizer has no production consumer, so it remains dormant.

### S3 — PASS: transition receipt state is bounded and replay-safe

Each reserved record retains at most one current receipt identity. A successful reissue
deletes the former WeakMap entry before installing the replacement. Consume requires the
same kernel instance, binding, record revision, reservation ID, and record-held receipt
identity. A foreign/wrong-binding consume does not burn the owner's receipt; successful
consume deletes it and advances revision.

Cancel, expiry, final close, and capacity eviction delete the record's receipt entry.
Consequently an externally retained stale empty key does not retain decision/seed payload
after replacement or record cleanup, and receipt storage remains bounded by registry
capacity. A used/replaced/final/expired/evicted receipt cannot revive state.

### S4 — PASS: every caller-controlled value is validated before record mutation

Candidate request/task/principal/expiry and claimed seed are validated before insertion.
Attach validates the orchestrator ID before state/epoch change. Reserve validates request,
task, principal, orchestrator, expiry, required sub-agent, and coordination before state,
expiry, reservation, revision, or sequence-visible reservation installation. Tests prove
that invalid attach/reserve inputs leave the original revision reusable.

Consume validates exact shape, original request ID, reservation, coordination, original
orchestrator, required sub-agent, principal, task, receipt identity/coherence, successor
expiry/request/orchestrator, and copied successor material before receipt deletion or
record mutation. The commit is synchronous and contains no external callback. Lazy expiry
before an operation is the intentional exception: the contract requires expiry sweep even
when the requested operation is malformed.

### S5 — PASS: epoch cancellation and transfer races have one winner

Attach creates the first attempt epoch. Retain and reserve preserve it, allowing the active
attempt cancellation capability to cancel attached, retained, or reserved predecessor
state. Successful consume atomically installs the successor seed/correlation, clears the
reservation, advances revision and epoch, and returns a new attempt capability. The old
capability then fails binding-epoch-orchestrator equality and cannot cancel the successor.

`releaseAttempt()` revokes only its local cancellation capability and leaves the logical
binding open. `cancelAttempt()` sets its local settled bit only after registry cleanup
returns, so clock failure remains retryable. Focused tests cover cancel-before-reserve,
reserve-before-cancel, cancel-before-consume, consume-before-cancel, expiry-before-consume,
consume-before-expiry, and stale terminal after consume.

### S6 — PASS: correlation, opacity, layering, and policy ownership remain closed

- reservation and consume require the exact original request, claimed principal, task,
  original orchestrator, sub-agent, coordination, reservation, revision, and expiry;
- lease, attempt capability, seed receipt, and transition receipt serialize as empty
  objects or remain non-enumerable; no record getter exists;
- source scans find no seed/receipt/binding carrier in inbound adapters, domain, package
  exports, public read models, or `apps/web/react`;
- the outbound port imports only Gateway domain prompt-run types; the adapter imports only
  that private port; the authorizer alone uses the existing Gateway Runtime inbound port;
- the adapter validates closed schema/vocabulary but does not encode mode-to-capability
  mappings, per-mode budget ceilings, reason-to-mode rules, Runtime check policy,
  workspace policy, or legacy route aliases.

This is structural validation, not a second Runtime policy catalog.

## P2-B Activation Condition

The dormant authorizer still accepts lifecycle reason/session/check/evidence facts from its
future P2-B caller. Runtime validates their shape and transition semantics, while the fresh
seed and active reserved record prove the owner material and consume state. They do not,
by themselves, prove that context/capability/budget/cancellation work actually occurred.

P2-B must therefore derive those facts from its named fresh-derivation and cancellation
owners and prove the calls/order in integration tests. It must not hand-author
`contextReevaluated`, `capabilityReevaluated`, `budgetReevaluated`,
`cancellationChecked`, or `freshWorkerCostBudget` as `true`. If P2-B cannot name and test
those owners, it must RETURN before activating the authorizer. This is not a dormant P2-A
blocker and must not be solved by duplicating Runtime rules in Gateway.

## Validation

- focused readiness/authorizer/registry/composition suite: `4` files / `61` tests PASS;
- Gateway typecheck: PASS;
- `git diff --check`: PASS;
- source-negative public-carrier and forbidden-import scans: PASS.

No product source or commit was changed by this audit.
