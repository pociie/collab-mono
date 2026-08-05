# EM4-P2-A Independent Blocker Adjudication

## Verdict

`RETURN` — the dormant boundary is preserved and the focused suite passes, but all four
candidate blockers are present in the actual P2-A contract/adapter. These are port and
lifetime defects that P2-B cannot safely repair only at its consumers. No product source
was changed by this review.

Reviewed base: `ad8ced6`. Focused validation: `3` files / `44` tests passed.

## Finding Disposition

### B1 — CONFIRMED: sub-agent correlation is incorrectly optional

`ContextEvidenceContinuationCommand.subAgentRunId` is required, and the accepted lifetime
contract requires request/orchestrator/**sub-agent**/coordination correlation. The P2-A
reserve input, consume input, stored reservation, exact-key validation, and comparison all
make `subAgentRunId` optional. Consequently a reservation created without that server-owned
correlation can also be consumed without it.

Minimal remediation: make `subAgentRunId` required and non-blank in reserve and consume,
store it unconditionally, compare it exactly, and add missing/blank/drift tests. `taskRefId`
remains the only optional correlation member.

### B2 — CONFIRMED: consume accepts a reduced, forgeable approval and keeps the old seed

`consume()` validates only `decision`, policy version, evidence refs, and the safety tuple.
It does not receive or validate the Runtime decision's prior/requested/effective modes,
reason, active session state, capability decision, budget, reevaluation checks, or optional
stop reason. Any Gateway caller can construct this reduced object without having completed
the accepted fresh Runtime evaluation. Moreover `MutableBindingRecord.seed` is `readonly`
and consume updates request/orchestrator/expiry only, so successor ownership retains the
old seed rather than atomically installing the freshly evaluated successor snapshot.

This is weaker than the accepted ordering: fresh Runtime re-derivation/evaluation succeeds,
then the same CAS operation consumes the reservation and moves the logical binding to the
successor. A reserve-time or hand-built allow marker cannot replace that proof.

Minimal remediation: replace `transitionApproval` with the complete, exact Runtime-owned
transition decision plus a sanitized successor seed (or an equivalently complete private
projection produced directly from that result). Before mutation, validate `allow`, active
session, prior mode/policy against the current record, effective/requested mode and owner
material against the successor seed, complete checks/evidence/safety, and no stop reason.
On the same successful CAS, replace the stored seed and successor correlations. Add tests
showing reduced/extra/incoherent decisions fail without consuming the reservation and that
a later transfer observes the successor seed.

### B3 — CONFIRMED: seed validation can replace a valid P1 observation with unavailable

Readiness currently builds `bindingSeed(...)` before `safeRecord(normalObservation)`, with
both operations inside one outer `try`. A seed-only validation failure therefore skips the
normal P1 observation and records `shadow_profile_derivation_unavailable`. The new forged
nested-material tests encode this changed behavior. Recorder failure is correctly
contained and still returns a seed, but the inverse ordering guarantee is not met: adding
the dormant seed must not change an observation P1 could previously record.

Minimal remediation: preserve the existing P1 derivation/observation decision first and
attempt seed materialization in an isolated fail-closed branch. Seed-copy validation
failure returns `undefined` without replacing the already attempted normal observation;
actual pre-observation derivation/owner-safety failure continues to record unavailable.
Update the nested-material tests to assert normal P1 observation parity plus no seed.

### B4 — CONFIRMED: the opaque lease cannot perform shared cancellation cleanup

The accepted design permits the active cancellation record to hold the same opaque binding
lease so cancellation attempts both Runtime and binding cleanup. The only lease operation
is `close()`, but `closeLease()` is a no-op for every state except `candidate`. After attach,
retain, or reservation, the shared lease cannot cancel/close the binding. The existing race
test calls `lease.close()` while reserved and explicitly demonstrates that no state change
occurs; a separate registry `cancel()` then does the real cleanup. That separate handle/CAS
path is not available to the cancellation registry through the opaque lease contract.

Minimal remediation: give the opaque lease an idempotent shared-cancellation operation
(or define `close()` to finalize every live state) while retaining candidate-discard
semantics. It must close candidate/attached/retained/reserved state once, remain retryable
when cleanup throws, and be a no-op after any winner. Test every live state and both
cancel-versus-consume orderings. Normal submission `settle()` must still leave an attached
binding open; only its cancellation path invokes this operation.

## Budget, Mode, And Capability Coherence Boundary

The Gateway must **not** duplicate Agent Runtime's mode policy table, per-mode budget
ceilings, supported-capability matrix, or transition rules. Their absence from the dormant
registry is not a separate RETURN condition: P2-B's fresh Runtime derivation and complete
transition decision remain the semantic authority.

P2-A must nevertheless reject coherence defects that are intrinsic to the copied snapshot
and require no policy catalog. At minimum, the allowed/degraded/denied sets must be a
disjoint exact partition of the requested capability IDs, and the generic budget invariant
`parallelismBudget <= max(1, workerBudget)` should be preserved. Current code checks overlap
but accepts missing/extra decision IDs and checks only independent numeric bounds. These
structural checks should be included in the B2/seed-integrity remediation; they must not be
expanded into a second Runtime policy implementation. Mode-specific workstream,
capability, and budget semantics are validated only by Runtime and rechecked immediately
before consume.

## Acceptance Boundary

After B1-B4 and the catalog-free structural checks are corrected, rerun the focused P1,
registry, and composition tests and the existing typecheck/fitness evidence. P2-A must
remain dormant and receive a fresh independent diff review before any P2-B production
consumer is added.
