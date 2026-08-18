# Work Coordination Recovery Runbook

## Purpose And Authority

Recover a failed or uncertain canonical snapshot, graph analysis, propagation or
candidate lifecycle without fabricating completion or erasing contributions.
This runbook names evidence and owner actions; the report-only checkers execute
none of them.

The incident owner freezes new dispatch/effects. Canonical plan, worktree,
session, candidate, provider and governance owners retain their existing
authority. Destructive Git or provider recovery requires its ordinary contract
and explicit approval.

## Required Scenario Catalog

| Scenario ID                 | Trigger                                                         | Initial containment                                         | Recovery evidence                                               |
| --------------------------- | --------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------- |
| `source_collection_failure` | required collector is partial, unknown, stale or unavailable    | emit no graph snapshot; stop positive concurrency decisions | fresh collector receipts or explicit continued unknown          |
| `target_or_contract_drift`  | observed HEAD/contract differs from expected                    | fence graph/candidate admission                             | current target, contract and rebuilt snapshot digests           |
| `contradictory_observation` | two current observations disagree on target or semantic binding | quarantine the affected fact kind                           | owner resolution plus one current consistent observation set    |
| `projection_overflow`       | a configured node/edge/group/pairwise limit is exceeded         | emit no wave; retain causes and counts                      | approved bounded split/serialization or reviewed limit revision |
| `stale_assignment`          | replaced/withdrawn intent continues executing                   | stop successor promotion; preserve candidate                | withdrawal acknowledgement and current assignment projection    |
| `external_outcome_unknown`  | timeout/disconnect hides effect result                          | do not retry                                                | provider reread and reconciled settled/failed/unknown receipt   |
| `state_divergence`          | intended and operational state digests differ                   | block completion                                            | effect settlement and matching current state digests            |

## Common Recovery Sequence

1. Freeze new mutation, dispatch, candidate promotion and completion declaration.
2. Capture current Git HEAD/tree/dirty digest, worktree settlement, selected
   plan/objective, session/assignment set, event cursor and provider observations.
3. Preserve canonical records, commits and candidates. Mark only derived
   snapshots/reports invalid.
4. Classify the incident by the scenario catalog and bind one incident fingerprint.
5. For uncertain external effects, reread the owning provider before any retry.
6. Resolve ownership and lifecycle divergence through their owner contracts.
7. Recollect every required source fact; do not reuse a successful sibling
   collection across a changed target, contract or cursor.
8. Rebuild the canonical source bundle and rerun completeness/overflow gates.
9. Rerun graph, tool-boundary, shadow and ordinary admission checks as applicable.
10. Resume only after required acknowledgements, effects and intended/
    operational state settle. Publish a bounded recovery receipt.

## Scenario Procedures

### Source Collection Failure

- Owner: adapter/collection composition owner.
- Retry: one retry only after a changed capability, target or provider-state
  fingerprint; otherwise escalate the unknown.
- Success: every required collection is `complete` with exact coverage and no
  missing node ids.
- Stop: an unavailable fact is required for a positive concurrency decision.

### Target Or Contract Drift

- Owner: plan/integration owner.
- Preserve: existing candidate and source bundle as stale evidence.
- Action: refresh target and governing contract, determine whether intended delta
  remains equivalent, then rebuild rather than editing old digests.
- Success: expected/observed bindings match and ordinary admission passes.

### Contradictory Observation

- Owner: canonical fact owner plus adapter owner.
- Action: retain both evidence refs, compare exact targets/revisions and identify
  stale, duplicate or incorrect mapping.
- Success: one non-contradictory current set or an explicit unknown decision.
- Stop: never choose a provider by priority merely to obtain a pass.

### Projection Overflow

- Owner: graph contract and integration-capacity owner.
- Options: serialize the whole cause group, isolate bounded components, reduce
  selected scope, or propose a separately reviewed policy revision.
- Success: a new bounded snapshot passes the unchanged policy, or governance
  accepts a measured policy revision.
- Stop: UI truncation or dropped edges cannot justify a wave.

### Stale Assignment

- Owner: assignment/propagation owner.
- Action: issue withdrawal/replacement through the canonical channel, preserve
  partial contributions and collect acknowledgement.
- Success: obsolete assignment is terminal/withdrawn and current assignment set
  is fresh.

### External Outcome Unknown

- Owner: effect owner and provider adapter owner.
- Action: reread exact provider target, deduplicate by idempotency/evidence key
  when supported and classify settled, failed or still unknown.
- Success: a normalized post-effect receipt exists.
- Stop: no blind retry or alternate-tool fallback.

### State Divergence

- Owner: convergence/reconciliation owner.
- Action: enumerate unfinished work, missing acknowledgements, unwithdrawn
  assignments and unsettled effects; resolve each through its owner.
- Success: intended and observed state digests match with no lifecycle blockers.

## Drill And Receipt Contract

A recovery drill records candidate/revision, scenario id, injected condition,
expected containment, observed containment, owner, evidence refs, result, residual
risk and digest. A document review alone is not a passed drill.

The package drill runner supplies deterministic component-level receipts for all
seven scenarios. These receipts are useful before independent review but carry
`productionIncidentRecoveryProven: false`. A production/provider drill must add
the real operator, provider revision, elapsed recovery, external-effect reread,
settlement and residual-risk evidence; never relabel the component receipt.

Every promotion packet lists the complete required scenario set, passed and
failed scenario ids and one drill digest. Missing or failed scenarios block
independent review readiness.

## Retry And Escalation

- one retry per changed failure fingerprint;
- no equivalent retry after two identical rejections or three total rejections;
- unknown authority, destructive recovery, privacy exposure or repeated external
  blocker routes to HITL/replan;
- a changed external state permits reassessment, not automatic mutation.

## Settlement

Before resumption or closure, rerun worktree settlement and verify no unresolved
writer, generated effect, descendant, terminal/resource or provider outcome. A
worker exit, clean status, passing test or empty queue alone does not settle the
incident.
