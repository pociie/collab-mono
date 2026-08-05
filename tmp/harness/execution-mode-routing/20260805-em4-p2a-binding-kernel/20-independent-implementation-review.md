# EM4-P2-A Dormant Binding Kernel Independent Implementation Review

## Verdict

`RETURN-P2A`

The submitted kernel is dormant, private, bounded, and mechanically healthy, but it does
not satisfy the accepted lifetime/correlation contract or the complete `05` acceptance
checklist. P2-B must remain stopped. In particular, the current API permits a continuation
without the command's required sub-agent correlation, accepts a caller-constructed partial
transition approval instead of the complete Runtime-owned transition result, cannot
atomically replace the binding seed when successor mode/material changes, and does not
provide the attached cancellation lease semantics accepted by the owner decision.

There is also a concrete P1 observation compatibility regression: seed-only validation now
runs before the existing normal observation is recorded, so material irrelevant to the P1
observation can replace that normal observation with `unavailable`.

This review changed no product source and created no commit. It reviewed the complete
working-tree delta against `ad8ced6`, including every modified/new source and test file plus
`05-independent-acceptance-checklist.md` and `10-implementation-report.md`.

## Blocking Findings

### F1 — P1 normal observation can be suppressed by a seed-only failure

`PromptRunShadowModeReadiness.observe()` constructs `bindingSeed` at
`prompt-run-shadow-mode-readiness.ts:104-118`, before it calls the pre-existing normal
`safeRecord` at lines 119-142. Any seed-only rejection therefore enters the outer catch at
lines 144-146 and records `unavailable` instead.

This is not hypothetical. The new parameterized test at
`prompt-run-shadow-mode-readiness.test.ts:220-245` explicitly expects decision surplus,
budget surplus, decision overlap, or duplicate seed evidence to produce an unavailable P1
record. Before P2-A, decision and budget fields that are absent from the observation did not
replace an otherwise valid normal observation. Aggregate evidence can also duplicate a ref
across purpose/workstream/capability sources even when each P1 source is individually valid.

Minimum remediation:

1. Finish the existing P1 derivation and record its byte-for-byte normal observation first.
2. Build the optional seed in a separate fail-closed block after `safeRecord`.
3. A seed-only validation failure returns `undefined` and must not call
   `recordUnavailable`; only the original P1 derivation/owner-contract failure may do so.
4. Add a regression test proving a seed-only failure preserves the exact normal observation
   and effective path.

### F2 — required sub-agent correlation is optional

The owner contract requires exact original request, orchestrator, sub-agent, coordination,
policy, state, expiry, and optional task correlation
(`20-lifetime-owner-decision.md:46-52`; independent owner review lines 115-120). The actual
`ContextEvidenceContinuationCommand.subAgentRunId` is required
(`domain/coordination/outcome/coordination-outcome.ts:8-15`).

The new port instead declares `subAgentRunId?: string` in both reserve and consume
(`prompt-run-shadow-mode-binding-registry.ts:104-123`). The adapter lists it as optional at
reserve lines 137-149 and consume lines 187-202, stores an absent value at lines 170-177,
and treats `undefined === undefined` as a valid consume correlation at lines 209-215. The
race helper in the new test deliberately reserves and consumes without a sub-agent
(`in-memory-...test.ts:330-369`). This admits a weaker correlation than the accepted
materialized command.

Minimum remediation: make the sub-agent ID required in reserve input, reservation state,
and consume input; exact-validate it as a non-blank stable ref; require equality at consume;
and add missing/blank/mismatch/replay tests. Do not add a no-sub-agent continuation variant
unless a new owner decision first defines one.

### F3 — consume does not prove the Runtime transition or atomically install successor material

`ConsumePromptRunShadowModeBindingInput.transitionApproval` contains only `decision`,
policy/evidence, and safety markers (`prompt-run-shadow-mode-binding-registry.ts:124-131`).
The adapter merely checks those literal fields (`in-memory-...registry.ts:470-490`). A caller
can construct the accepted object directly, as the tests do at lines 244-251 and 362-369.
It contains none of the Runtime result's `priorMode`, `requestedMode`, `effectiveMode`,
reason, active session state, capability decision, budget, reevaluation checks, or stop
reason. Consequently the registry cannot establish that the existing
`EvaluateRuntimeModeTransition` port produced this approval for this binding and this
successor.

The record's `seed` is also readonly (`in-memory-...registry.ts:22`) and consume changes only
request/orchestrator/expiry/state (`:225-235`). If Runtime allows a successor mode change or
fresh capability/budget material, the same logical binding remains associated with stale
prior material.

Minimum remediation contract:

- P2-B must call the existing Agent Runtime inbound derivation/transition ports immediately
  before consume; reserve-time evidence cannot substitute for this call.
- Consume must receive the complete, copied Runtime transition decision (preferably an
  opaque process-local receipt minted by a private Gateway application adapter after that
  call), not a caller-authored approval subset.
- The receipt/consume boundary must prove `decision=allow`, `sessionState=active`, current
  seed mode equals `priorMode`, `requestedMode=effectiveMode`, exact policy/correlation, and
  that the fresh successor seed is the material evaluated by Runtime.
- In the same CAS mutation that consumes the reservation, replace the stored seed with the
  deeply frozen successor seed and move ownership to the successor request/orchestrator.
  If mode changes are intentionally forbidden for this transfer, encode and test the
  stricter `prior=requested=effective=current` invariant instead; do not silently retain a
  stale seed.
- Runtime remains the semantic owner. Gateway may validate exact shape and cross-object
  equality, but must not copy `RuntimeModePolicyCatalog` or reimplement mode-specific budget
  and capability policy.

### F4 — the cleanup lease cannot implement the accepted attached cancellation owner

The accepted design permits an active attempt's cancellation owner to clean both the
Runtime session and shadow binding, with semantic cancellation as a second idempotent close
path (`20-lifetime-owner-decision.md:28-31`). The current lease's `close()` calls
`closeLease`, but `closeLease` closes only `candidate`; it silently returns for attached,
retained, and reserved state (`in-memory-...registry.ts:294-301`). Worse, the lease-local
`closed` flag is set after that no-op (`:91-101`), so that lease cannot later retry cleanup.
The test at lines 330-343 calls `lease.close()` after reservation and treats this no-op as
expected behavior.

The separate public `cancel` transition requires a caller-supplied current revision. A
cancellation lease captured at attachment becomes stale after retain/reserve and therefore
cannot by itself provide idempotent cleanup of the current owned state.

Minimum remediation: separate the two ownership capabilities explicitly.

- An unattached-candidate discard lease closes only `candidate` and is used by opening
  failure/finally paths.
- Successful attach atomically invalidates that candidate ownership and returns or installs
  an opaque active-attempt cancellation capability tied to the current ownership epoch.
- That capability can cancel the attached/retained/reserved state exactly once without the
  caller tracking mutable revisions. Reserve/consume/cancel races still use an internal
  epoch/CAS so the old attempt cannot close an already transferred successor.
- Consume atomically invalidates the old attempt capability and establishes the successor's
  capability. Semantic terminal cancellation remains an idempotent second path.

Using one object is acceptable only if these phase/epoch semantics are encoded and proved;
the current candidate-only `close()` is not that lease.

### F5 — owner provenance/evidence and semantic seed coherence are incomplete

The readiness call reads trusted mode material inline at lines 63-66, then discards the
material. Seed evidence at lines 112-116 includes purpose, workstream, and capability refs,
but not the accepted trusted selection's evidence. A binding whose mode was selected from a
trusted candidate therefore omits the evidence that selected it.

Separately, the registry accepts any structurally plausible raw seed. Budget validation is
only six integers in the range 0..1,000,000 (`in-memory-...registry.ts:388-395`), and it does
not prove that the capability decision corresponds to the requests/workspace/mode. Adding a
Gateway copy of mode-specific limits would violate the no-second-catalog rule.

Minimum remediation: retain and include accepted trusted-selection refs, and make seed
provenance an owner boundary rather than duplicating policy. A private Runtime-owned seed
validator/issuer (or an opaque receipt minted only from the existing derived Runtime
profile) should return the exact frozen seed accepted by the registry. The registry still
performs defensive exact-plain-data/value-free validation, while semantic
mode/budget/capability coherence remains in Agent Runtime. Add tests that a raw forged seed
cannot claim owner provenance and that accepted trusted selection evidence is retained.

### F6 — mandatory race and failed-operation expiry evidence is incomplete

The focused test suite does not execute all required synchronous orderings from the `05`
checklist. Missing direct proofs include `terminal -> reserve`, `consume -> terminal`,
`consume -> cancel`, `consume -> expire`, two reserves from the same revision, and two exact
consumes of one reservation. The existing cancellation/expiry test proves only the
cancel/expiry-first direction. Its reservation helper also omits the required sub-agent.

The checklist requires lazy expiry on every operation including failed mutations. Most
methods sweep before exact input validation, but `expire()` validates the input first
(`in-memory-...registry.ts:259-267`), so a malformed failed expire performs no sweep. There
is no repeated-invalid-input sweep test.

Minimum remediation: define every ordering's expected winner, execute both orders on fresh
records with the exact same correlation material, and prove stale old terminal/cancellation
capabilities cannot close a transferred successor. Sweep unrelated expired records before
validation on every operation without reading unvalidated input/getters, and add the
failed-operation expiry test.

## Accepted Evidence

The following parts passed independent inspection and should be preserved in the return:

- the port is not exported from package/domain/outbound barrels or the boundary map;
- no binding vocabulary appears in inbound adapters, domain, or React;
- no production path calls the registry; only its singleton provider and tests reference it;
- the provider constructor has no timer, I/O, provider/tool/workspace, or authority action;
- handles are process-local object identities and the lease serializes as `{}`;
- accepted seed material is defensively copied/deep-frozen and the adapter rejects many
  surplus/accessor/custom-prototype/sparse/value-bearing inputs;
- common state transitions use synchronous revision/CAS checks, lazy expiry uses the
  injected clock, storage is capacity-bounded, and eviction is deterministic insertion
  order;
- public/transport/React/config paths have no diff from `ad8ced6`;
- no new Agent Runtime deep import or policy catalog was added.

These strengths do not waive the blockers above. In particular, `10-implementation-report`
describes sub-agent correlation as optional and claims expiry runs on every operation;
those claims conflict respectively with the accepted command contract and the actual
`expire()` ordering.

## Independent Commands And Results

All commands were run from the repository root unless the command itself used `--prefix`.

```text
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- <3 focused files>
PASS — 3 files, 44 tests

npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
PASS

npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
PASS

npm --prefix apps/components/generic-sub-domain/chat-gateway run test
PASS — 277 files, 874 tests

npm --prefix apps/components/generic-sub-domain/chat-gateway run build
PASS

PYTHONPYCACHEPREFIX=/tmp/orca-harness-em4-p2a-independent-pycache \
  node governance/governance-fitness.mjs
PASS — [governance fitness] ok

git diff --check
PASS
```

Source-negative results:

- `git diff --exit-code ad8ced6 --` package, inbound, domain, React, client/RSC, and boundary
  paths: exit 0, no diff. The optional Gateway `client`/`rsc` paths are absent.
- binding vocabulary scan across inbound/domain/React: exit 1, no matches.
- forbidden stored-value scan across the new port/adapter: exit 1, no matches.
- package/domain/outbound-barrel/boundary export scan: exit 1, no matches.
- repository Agent Runtime scan found only the pre-existing composition imports; a scan of
  added diff lines found no new deep/composition import and no `RuntimeModePolicyCatalog`.
- registry mutation call scan found calls only in the new adapter test; production contains
  only token declaration and singleton construction.

## Re-entry Gate

P2-A may be resubmitted after F1-F6 are fixed and the focused suite proves the revised
contracts. The independent reviewer must then rerun the full gate and issue
`PASS-DORMANT-KERNEL` before a checkpoint commit or any P2-B production consumer is added.
