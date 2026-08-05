# EM4-P2-A Dormant Binding Kernel Remediation Report

## Status

`PASS-DORMANT-KERNEL`

This remediation resolves F1-F6 from the independent `RETURN-P2A` review while keeping
the kernel dormant. No production opening, submission, continuation, approval,
coordination, cancellation, terminal, transport, Runtime-session, or React flow calls the
registry. The fresh security/race audit is `PASS-BOUNDED` and the final independent
implementation verdict is `PASS-DORMANT-KERNEL`. P2-B remains stopped pending its
separately proven activation owners.

## Corrected P1 Compatibility

`PromptRunShadowModeReadiness` now completes and records the existing normal P1
observation before attempting optional binding-seed issuance. Seed-only validation runs
in a nested fail-closed branch: it returns `undefined` without replacing the valid normal
observation with `unavailable`. Only the original derivation or owner-safety path can
produce the existing unavailable observation.

The P1 reader retains the accepted trusted candidate long enough to include its
value-free evidence refs in the issued seed when that candidate actually wins selection.
Rejected trusted evidence is not retained. Regression tests prove normal observation
parity for seed-only decision/budget/overlap/duplicate failures and trusted evidence
preservation.

## Seed Provenance And Structural Integrity

P1 receives only an issuer facade backed by a composition-owned authority. The authority
exact-validates, copies, freezes, and stores material behind an opaque process-local
receipt. The registry receives only a claimant facade and independently exact-validates,
copies, and freezes the claimed material again. Claim is one-shot, rejects re-entry, and
restores availability if its synchronous acceptor throws. A foreign, replayed, raw, or
structurally similar object cannot form a candidate or evict an existing record.

Catalog-free integrity now requires:

- the allowed/degraded/denied capability sets to be disjoint and to exactly partition
  requested capability IDs;
- dense, duplicate-free, value-free evidence and closed capability/action material;
- the generic budget invariant
  `parallelismBudget <= max(1, workerBudget)` in addition to bounded safe integers; and
- the existing zero-grant safety tuple and workspace status-only projection.

No mode-specific budget ceiling, capability matrix, workstream mapping, or transition
rule is copied into Gateway. Those semantics remain Agent Runtime-owned.

## Required Correlation

`subAgentRunId` is now required in reservation input, stored reservation state, and
consume input, matching the actual `ContextEvidenceContinuationCommand`. Consume also
requires the original server request ref explicitly. Reserve and consume exact-match
request, optional task, claimed principal, orchestrator, sub-agent, coordination,
reservation, revision, expiry, and process-local handle material. Missing, blank,
drifted, replayed, expired, or stale material fails closed.

## Complete Runtime Transition Receipt

The reduced caller-authored `transitionApproval` and public registry minting method were
removed. Composition exposes a frozen registry facade without `issue`. A separate private
issuer facade is injected only into a dormant application authorizer. That authorizer
claims the successor seed, constructs the Runtime input from seed-owned mode, policy,
capability requests/decision, budget, and exact workspace-status material, calls the
existing `EvaluateRuntimeModeTransition`, and forwards only its direct result to the
private issuer. No production consumer calls the authorizer in P2-A.

The kernel accepts that direct result as `unknown`, then exact-validates and copies the
complete result without importing a Gateway inbound port or replicating Runtime policy
catalogs.

The accepted result must contain the full Runtime decision keys and prove:

- `decision=allow`, `sessionState=active`, no `stopReason`, and the full safety tuple;
- current seed mode equals `priorMode`;
- `requestedMode=effectiveMode=successorSeed.mode`;
- policy versions match current seed, decision, and successor seed;
- decision capability decision and budget exactly equal the successor seed;
- all transition checks are present booleans; and
- value-free transition evidence is retained by the successor seed.

Only then does the private kernel mint a non-serializable WeakMap-backed receipt bound to
the binding, current revision, and reservation. Each record retains at most one receipt;
replacement, consume, terminal, cancel, expiry, and eviction revoke the old entry.
Consume accepts only the current receipt. Its single CAS deletes the receipt, installs
the copied successor seed, moves successor request and orchestrator correlation, removes
the reservation, increments revision/attempt epoch, and returns the successor attempt
capability. Invalid receipt or correlation leaves the old reservation and receipt
unchanged.

This design consumes the public Agent Runtime result semantically without importing the
feature package from an outbound port. Governance rejected that dependency direction on
the first remediation run; accepting `unknown` and validating the complete runtime shape
preserves both the hexagonal boundary and the no-second-catalog rule.

## Candidate And Attempt Ownership

The ambiguous candidate-only `close()` was replaced by two phases:

- the candidate lease exposes an opaque, retryable `discard()` that closes only an exact
  live candidate and becomes a no-op after attach;
- attach returns a non-enumerable epoch-bound attempt capability with
  `releaseAttempt()` and `cancelAttempt()`.

Normal attempt settlement calls release in P2-B and leaves the logical binding open.
Cancellation closes attached, retained, or reserved state regardless of intervening
revision changes while the same attempt epoch/orchestrator owns it. Successful successor
consume increments the epoch and returns a new capability, so a delayed predecessor
cancel is a deterministic no-op. Candidate, attempt, and transition receipt objects all
serialize as `{}` and expose no record getter or serializable identity.

## Expanded Evidence

The focused suite now covers 61 tests across the registry, P1 readiness, dormant
authorizer, and shadow composition. New coverage includes:

- opaque one-shot seed receipt provenance, reentrant-claim rejection, throw restoration,
  foreign-receipt no-eviction, and independent registry validation/copy;
- seed-only P1 observation parity and accepted trusted evidence;
- required/blank/drifted sub-agent and all other continuation correlations;
- actual dormant-authorizer Runtime invocation, seed-owned transition-input construction,
  workspace/carrier drift rejection, and no mint on blocked/inactive/throwing Runtime;
- malformed, reduced, blocked, inactive, stopped, extra-keyed, mode-incoherent, and fake
  transition receipt rejection at the kernel boundary;
- atomic successor seed replacement, proved by a subsequent transition whose prior mode
  is the installed successor mode;
- `reserve -> terminal`, `terminal -> reserve`, `terminal -> consume`,
  `consume -> terminal`, duplicate reserve, and exact consume replay;
- cancel/reserve, cancel/consume, expiry/consume, wrong-binding, replacement, and replay
  orderings;
- attached, retained, and reserved attempt cancellation; normal release; stale predecessor
  cancellation; successor cancellation; and late candidate discard;
- lazy expiry before malformed failed operation, deterministic eviction, and retryable
  clock-failure cleanup.

## Validation

```text
focused tests: PASS — 4 files / 61 tests
Gateway typecheck: PASS
Gateway lint: PASS
Gateway full tests: PASS — 278 files / 891 tests
Gateway build: PASS
governance fitness: PASS
git diff --check: PASS
touched-file Prettier: PASS
```

The full test/build result was rerun after the behavioral remediation. Governance was
rerun after moving the authorizer dependency out of the adapter test and using a named
Gateway inbound application concept; it passed without a boundary exception.

## Re-entry Boundary

The independent security/race audit is recorded in `35-security-race-audit.md` as
`PASS-BOUNDED`, and `40-independent-remediation-review.md` issues the final
`PASS-DORMANT-KERNEL` verdict. P2-A is eligible for its checkpoint commit. P2-B must
additionally derive lifecycle/check booleans from named real owners rather than
hand-authoring them.
