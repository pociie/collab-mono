# Execution Supervision Contract

## Purpose

This contract governs report-only supervision of active multi-agent repository
work. It composes existing Git, work-session, assignment, validation, gate and
HITL evidence into one digest-bound snapshot and recommends one bounded next
action.

It complements Active Work Change Impact, Shared Worktree Coordination,
Runtime Work Session Governance and Slice Delivery Observability. It does not
replace their ledgers, ownership, isolation, validation, delivery or authority
contracts.

## Operating Invariants

1. Capture one immutable snapshot; do not repeatedly mix observations from a
   changing workspace into one decision.
2. Keep facts, projections and decisions distinct. Status text and terminal
   activity are not ownership or acceptance.
3. Derive the assignment-set digest from normalized assignments and compare it
   with the captured baseline.
4. Compare path and semantic-domain claims across every active writer sharing
   the repository and integration target.
5. A read-only validator must have no write claims and no observed source
   mutation.
6. A resolved material gate must reference a fresh HITL decision packet bound
   to the snapshot, target HEAD, assignment set and governing contracts.
7. Hard safety findings take precedence over HITL, checkpoint, integration,
   warning and continue recommendations.
8. The initial evaluator is report-only. It never controls workers, Git,
   orchestration state, claims, gates or production systems.

## Normalized Decisions

| Decision                  | Meaning                                                            | Capability owner action                                               |
| ------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------- |
| `allow_continue`          | No blocking condition was found                                    | Existing owner may continue inside current assignment                 |
| `continue_with_warning`   | Work may continue but observability or reproducibility is degraded | Record warning and correct at next checkpoint                         |
| `hold_integration`        | Contribution is not yet accepted or predecessors are unsettled     | Preserve candidate and wait for delivery gates                        |
| `require_safe_checkpoint` | Ownership, liveness, lifecycle or capacity is uncertain            | Named coordinator requests a checkpoint through existing capabilities |
| `require_hitl`            | A material decision is missing, stale or scope-incomplete          | Human/capability owner resolves a fresh gate packet                   |
| `stop_safety`             | A stable safety invariant is violated                              | Existing safety owner stops or fences the affected lane               |

The evaluator result is not the action. The named owner separately records and
performs any checkpoint, pause, stop, replan, transfer or integration.

## Decision Precedence

```text
stop_safety
  > require_hitl
  > require_safe_checkpoint
  > hold_integration
  > continue_with_warning
  > allow_continue
```

Preserve every finding even when a stronger decision wins.

## Stable Safety Findings

The report-only evaluator classifies these as `stop_safety`:

- active writer path overlap;
- active writer semantic conflict-domain overlap;
- read-only source mutation;
- assignment expected-base drift;
- candidate content-digest drift;
- explicitly observed unapproved authority expansion;
- sensitive data observed in the supervision packet.

An implementation may add a hard-stop reason only after fixtures, real
report-only evidence, false-positive review, rollback guidance and explicit
governance approval.

## Safe-Checkpoint Findings

The evaluator recommends `require_safe_checkpoint` for:

- unknown active access or owner;
- stale or unknown liveness without stronger evidence;
- canonical/projection lifecycle divergence;
- unresolved lifecycle events;
- input transport accepted without worker-side Task acknowledgement;
- terminal Dispatch without accepted completion delivery;
- terminal absence with rejected or unresolved resource release;
- review or integration backpressure;
- Dispatch capability failure repeated without an environment change.

These conditions do not fabricate a worker failure and do not authorize lease
stealing, terminal interruption or replacement.

## HITL Decision Packet

A material HITL packet records:

- gate, decision and decision-owner refs;
- decision scope and selected action;
- reviewed snapshot, target HEAD, assignment-set and governing-contract
  digests;
- allowed and forbidden writes;
- resolved and deferred fields;
- authority and activation effects;
- capability-owner decision refs when granting declared authority or
  activation;
- evidence refs, decision time, optional expiry and invalidation conditions.

Required invalidation conditions are:

- `snapshot_digest_changed`;
- `target_head_changed`;
- `assignment_set_changed`;
- `governing_contract_changed`.

A packet is stale when any reviewed digest no longer matches, its gate or
decision ref differs, its scope does not match the gate, it expired, or an
allowed write falls outside current writer claims. A mailbox reply can be an
evidence ref but is not the durable decision packet.

## Evidence Boundaries

The snapshot may contain refs, normalized paths, conflict domains, state,
liveness classifications, counts, digests and boolean safety observations. It
must not contain:

- credentials, tokens or secrets;
- prompt or reasoning bodies;
- complete environment dumps;
- raw tool output;
- provider request or response bodies;
- private source contents that are unnecessary for classification.

Run-specific snapshots and reports belong under generated artifact/evidence
locations. Reusable contract documents contain no live ids or current status.

## Relationship To Existing Operations

```text
new or changed requirement
  -> Active Work Change Impact
  -> accepted or deferred plan effect
  -> Execution Supervision snapshot
  -> report-only recommendation
  -> existing capability owner decision/action
  -> Shared Worktree Preflight or Session Checkpoint
  -> Slice Delivery and lifecycle reconciliation
```

Execution Supervision consumes owner acknowledgements and replan decisions; it
does not recreate them. It recommends isolation or integration hold; it does
not acquire claims or integrate commits.

## Promotion Boundary

The first implementation remains report-only. Promotion to runtime effects
requires:

- independent acceptance of the schema and evaluator;
- at least two real shadow runs;
- no known ownership false negative;
- measured false-positive and false-negative review;
- capability smoke and rollback guidance;
- explicit capability-owner and human approval;
- a separate effective runtime binding that cannot widen this contract.
