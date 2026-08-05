# EM4-P2-A Dormant Binding Kernel Independent Remediation Review

## Verdict

`PASS-DORMANT-KERNEL`

The exact current working-tree delta against `ad8ced6` resolves every F1-F6 blocker from
`20-independent-implementation-review.md`. The remediated kernel remains private, bounded,
process-local, and dormant: no production opening, submission, continuation, cancellation,
approval, coordination, terminal, transport, or React consumer invokes the registry or the
new Runtime transition authorizer.

This verdict accepts only the P2-A dormant kernel checkpoint. It does not activate or
accept P2-B integration. A future P2-B consumer must still prove that its fresh context,
capability, budget, cancellation, and workspace facts come from the named owners immediately
before authorization and consume; caller-authored successful check flags are not sufficient.

This independent review changed no product source and created no commit. It added only this
review report.

## Reviewed Boundary

- comparison base: `ad8ced6`
- controlling evidence: `05-independent-acceptance-checklist.md`,
  `20-independent-implementation-review.md`,
  `21-independent-blocker-adjudication.md`, `25-remediation-api-design.md`, and
  `30-remediation-report.md`
- reviewed all modified and untracked files under
  `apps/components/generic-sub-domain/chat-gateway` shown by `git status --short`
- current security-sensitive source hashes:
  - port: `93ff9b729c004bd99caf673a6621ad0450af365a6c2fb3f82d2eeddcd8edd2ba`
  - adapter: `95b8d7ebfc113ac18e0f8fa7803a05c65df683e372038ab434344d4235f33c86`
  - authorizer: `23edbfd5f98d9e7acd0df62eebcff01b3858be3e319933b7a60fd4ec2b595189`
  - adapter test: `5558c80d2ba7f8e62b4d4036daad7fe1d275a474de4159cd9b36370d76795683`

The last two hashes supersede the earlier `35-security-race-audit.md` snapshot after the
governance-only dependency-direction cleanup. The fresh gates below were run against these
current files.

## F1-F6 Disposition

### F1 — PASS: P1 observation parity and trusted evidence

`PromptRunShadowModeReadiness.observe()` completes derivation and attempts the existing
normal observation first (`prompt-run-shadow-mode-readiness.ts:60-135`). Optional seed
construction and issuance then run in a separate nested fail-closed branch (`:136-157`). A
seed-only shape failure returns `undefined` and cannot replace the already attempted normal
observation with `unavailable`; only the original derivation/owner-safety path reaches the
outer unavailable branch (`:158-161`). Recorder failure remains contained by `safeRecord`
and does not suppress a valid seed.

The trusted candidate is retained through selection, and its evidence is included only
when the trusted selection was accepted (`:70-74`, `:146-151`). Focused tests prove normal
observation parity for decision surplus/overlap, budget surplus, and duplicate aggregate
evidence, prove accepted trusted evidence retention, and prove recorder failure containment.
The disabled observer still returns `undefined`; the opening caller continues to ignore the
private return.

### F2 — PASS: required continuation correlation

`subAgentRunId` is required by both reserve and consume contracts
(`prompt-run-shadow-mode-binding-registry.ts:134-155`), stored unconditionally in the
reservation, exact-validated as a stable non-blank reference, and compared together with
the original request, optional task, claimed principal, original orchestrator,
coordination, reservation, revision, and expiry (`in-memory-...registry.ts:224-273`,
`:310-373`). Missing, blank, drifted, stale, foreign, and replayed material fails closed.

### F3 — PASS: complete Runtime result, opaque receipt, and atomic successor install

The outbound port accepts the Runtime decision only as `unknown`; it imports Gateway domain
types and does not import a Gateway inbound port or Agent Runtime feature path. The dormant
application authorizer is the only production caller of the private transition-receipt
issuer. It claims the one-shot successor seed, constructs the evaluator input from that
seed plus fresh lifecycle/workspace evidence, calls the existing
`EvaluateRuntimeModeTransition`, rejects block/inactive/stopped results, and forwards the
direct result (`prompt-run-shadow-mode-transition-authorizer.ts:31-99`). No production
consumer invokes the authorizer.

The adapter exact-validates and copies the complete result as unknown, including all modes,
allow decision, value-free reason, policy, active session, complete capability decision,
budget, every transition check, evidence, and safety tuple; any own `stopReason`, including
`undefined`, is rejected (`in-memory-...registry.ts:708-788`). Reason values are not
redeclared as a Gateway Runtime-reason enum, and no Runtime policy catalog or mode-specific
transition table is copied. The remaining closed vocabulary checks are structural Gateway
shadow-schema validation, not a second semantic policy evaluator.

The kernel cross-checks current/prior mode, requested/effective/successor mode, policy,
capability decision, budget, and evidence (`:791-807`) before minting an empty frozen
WeakMap-backed receipt bound to the current binding/revision/reservation (`:275-307`). The
public registry facade does not expose `issue()`. Consume accepts only that current receipt
and, after every correlation/expiry check, synchronously deletes it, replaces the stored
seed and successor request/orchestrator/expiry, clears the reservation, advances revision
and attempt epoch, and returns the successor attempt capability (`:310-388`). Failed
validation leaves the reservation and receipt usable by the rightful owner.

### F4 — PASS: distinct candidate and epoch-scoped attempt ownership

Candidate creation returns an opaque lease whose `discard()` closes only a live candidate;
a late discard after attach is a deterministic no-op (`in-memory-...registry.ts:147-195`,
`:466-474`). Attach establishes an attempt epoch and returns a separate non-enumerable
cancellation capability. `releaseAttempt()` only settles that local capability, while
`cancelAttempt()` closes attached, retained, or reserved state if binding, epoch, and
orchestrator still match (`:197-208`, `:476-518`). A clock failure leaves cancellation
retryable.

Successful consume increments the epoch and returns a successor capability. The
predecessor capability is thereafter stale and cannot close the successor. Tests cover
late candidate discard, release without close, cancellation in every live attempt phase,
clock-failure retry, and predecessor/successor behavior.

### F5 — PASS: issued seed provenance and catalog-free structural invariants

The composition-owned seed authority exact-validates/copies the seed at issuance, stores it
behind an empty frozen identity receipt, deletes it before invoking a claimant callback to
block reentrant/double claim, and restores it only when the callback throws
(`in-memory-...registry.ts:80-109`). Candidate registration independently exact-validates
and copies claimed seed material before insertion (`:147-195`, `:578-655`), so a malicious
injected claimant cannot bypass registry validation. A raw or foreign receipt cannot claim
provenance, and an invalid receipt cannot evict a valid record at capacity.

Capability results must be disjoint and exactly partition requested capability IDs
(`:619-631`, `:657-705`). Budgets must contain exactly the six bounded safe integers and
preserve the generic `parallelismBudget <= max(1, workerBudget)` invariant (`:810-823`).
Evidence is dense, duplicate-free, and value-free. No workspace root, model/provider,
reasoning, route session, authority, prompt, credential, or mutable Runtime envelope is
retained. Semantic mode-to-capability/budget/workspace policy remains Runtime-owned.

### F6 — PASS: race matrix, replay behavior, and failed-operation expiry sweep

The focused registry suite executes both synchronous orderings for reserve/cancel,
cancel/consume, and expiry/consume, plus reservation-preserving terminal/consume,
terminal/reserve, stale terminal after consume, duplicate reserve, exact consume replay,
receipt replacement, wrong-binding consume, and predecessor cancellation after transfer.
Each ordering has one deterministic winner, and stale capabilities cannot revive or close
successor state.

Every public registry operation calls `sweep()` before validating the requested input.
Tests prove an unrelated expired record is finalized even when the requested operation is
malformed, and prove injected-clock failure leaves candidate/attempt cleanup retryable.
Storage is capacity-bounded with deterministic immutable insertion-order eviction; final,
expired, replaced, consumed, and evicted records revoke retained transition receipts.

## Dormancy, Public Parity, And Layering

- The package manifest, inbound adapters, domain, React, optional client/RSC paths, and
  module boundary map have no diff from `ad8ced6`.
- Binding vocabulary has no match in inbound adapters, domain, or React.
- The binding port is absent from package, domain, outbound-barrel, and boundary-map
  exports.
- The public registry composition facade exposes only candidate/state operations; receipt
  minting is a separate private facade injected only into the dormant authorizer.
- Production search finds no call to the registry or authorizer. Existing opening code
  calls only the observer and ignores its opaque return.
- The singleton constructors perform no timer, filesystem, network, workspace resolver,
  tool, provider/model, or authority action. `Date.now` is injected as a clock function and
  is called only by a future registry operation.
- No Runtime session is retained or lengthened, and no binding/seed/receipt/lease value is
  added to a public payload, event, trace, fixture, inspection model, or React prop.
- The outbound port and adapter have no Agent Runtime feature/deep import. Repository scans
  report only the pre-existing Agent Runtime composition imports; the current delta adds no
  `RuntimeModePolicyCatalog` or feature-layer dependency.

Therefore P1 effective behavior and public serialization remain unchanged, while the
private return and dormant providers create no execution authority.

## Independent Commands And Results

All commands were run from the repository root against the final current tree.

```text
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- <4 focused files>
PASS — 4 files / 61 tests

npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
PASS

npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
PASS

npm --prefix apps/components/generic-sub-domain/chat-gateway run test
PASS — 278 files / 891 tests

npm --prefix apps/components/generic-sub-domain/chat-gateway run build
PASS

PYTHONPYCACHEPREFIX=/tmp/orca-harness-em4-p2a-independent-remediation-pycache \
  node governance/governance-fitness.mjs
PASS — [governance fitness] ok

npx prettier --check <12 touched Gateway source/test files>
PASS

git diff --check
PASS
```

Source-negative command results:

- public/transport/domain/React/boundary diff: exit `0`, no diff;
- binding vocabulary in inbound adapters/domain/React: exit `1`, no matches;
- forbidden retained values in the new port/adapter: exit `1`, no matches;
- package/domain/outbound-barrel/boundary export scan: exit `1`, no matches;
- Agent Runtime deep-import/catalog scan: only pre-existing composition imports; no added
  deep import or policy catalog;
- production mutation/authorization call scan: no new registry or authorizer call site.

## Checkpoint Boundary

P2-A is eligible for its checkpoint commit. P2-B must remain a separate change and receive
its own owner-ordering, integration, failure, public-parity, and independent acceptance
evidence before any dormant registry or authorizer method is invoked by a production flow.
