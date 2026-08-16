# Phase 30: Runtime Pilot And Control Promotion

- Phase ID: `phase-30-runtime-pilot-and-control-promotion`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/workflow-loop-agent-responsibility-architecture/00-roadmap.md`
- Phase revision: `1`
- Owner: `loop-lifecycle-and-governance-fitness-owners`
- Predecessor phase: `phase-20-profile-contract-and-conformance`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/workflow-loop-agent-responsibility-architecture/phase-30/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Prove document/runtime parity through representative report-only pilots and
produce an authorized decision to retain, revise, reject, or promote a bounded
control revision.

## Entry Gate

- Phase 20 is independently accepted and integrated at exact commit/tree and
  transition digests;
- no mapped profile has an unexplained core-contract gap;
- representative deterministic, bounded dynamic, validation, and integration
  loops are selected with current runtime capability evidence;
- pilot, privacy, rollback, grandfathering, validation, acceptance, and
  promotion owners are named.

## Inputs And Evidence

- accepted Phase 20 catalog, contract, checker, profiles, and transition;
- exact loop manifests and runtime materialization revisions;
- provider-neutral capability and receipt evidence;
- runtime observation, phase projection, convergence, settlement, privacy, and
  cost schemas;
- approved pilot population, limits, invalidation rules, and rollback baseline.

## Owned Scope

- run report-only pilots that bind Workflow, Loop, profile, assignment,
  validator, acceptance, integration, and settlement separately;
- compare document candidates with runtime materialization;
- test retry suppression, convergence, rollback, worker settlement, authority,
  privacy, and operator recovery;
- review false positives, false negatives, and operating cost;
- propose, but never assume, a versioned control-strength transition.

## Non-Scope

- broad production rollout, implicit profile or loop promotion, or provider
  lock-in;
- changing product direction, public contracts, or protected owner decisions;
- using synthetic fixtures as a substitute for representative runtime parity;
- retaining prompt bodies, transcripts, credentials, private reasoning, or
  unsanitized runtime evidence in tracked source.

## Allowed Task Kinds

- `pilot_observation`: capture one approved runtime handshake without widening
  authority;
- `independent_validation`: validate exact pilot and candidate evidence;
- `bounded_correction`: repair one changed parity or checker fingerprint within
  the accepted compatibility boundary;
- `blocker_reassessment`: run once after an external-blocker digest changes;
- `transition_only`: record retain/revise/reject/promote and final settlement.

## Execution Contract

Every pilot Task binds this phase id/revision, exact loop/profile/assignment
revisions, candidate commit/tree, runtime capability evidence, validator,
acceptance owner, cost/privacy bounds, and stable failure fingerprint. Capture
exact Tasks and per-resource terminal/release state; never infer phase state
from aggregate Run totals or agent agreement.

## Observation

Observe selected revisions, prompt-contract digest without prompt body,
assignment authority intersection, tool/write claims, attempt fingerprint,
checkpoint, convergence, candidate identity, independent validation,
acceptance, integration, settlement, privacy classification, cost envelope,
operator intervention, terminal presence, release state, and projection drift.

## Completion Contract

- representative pilots produce complete responsibility handshakes;
- runtime and document revisions agree for every exercised field;
- no profile, persona, knowledge source, prompt, or model widens authority;
- failure cases demonstrate retry suppression, rollback, convergence, and
  settlement;
- false-positive/negative, privacy, cost, and operator reviews are complete;
- an authorized owner accepts a digest-bound retain, revise, reject, or promote
  transition with tested rollback.

## Stop Conditions

Stop on authority or privacy drift, unbound runtime materialization, unsupported
capability, missing independent owner, unknown candidate, projection mismatch,
unsettled worker/integration state, unchanged external blocker, closed retry
fingerprint, or exhausted phase rejection limit.

## HITL Conditions

Require HITL for every strict-control promotion, residual-risk acceptance,
provider-specific exception, privacy retention exception, unsafe rollback,
changed protected threshold, or supersession after `replan_required`.

## Worker Settlement

No transition occurs while a pilot attempt is active, a current-phase worker or
terminal is live/unknown, release is pending/unknown, lifecycle events are
unresolved, an integration-sensitive checkout is dirty, or runtime and plan
projections disagree. Explicit retention and external/other-phase resources
must be proven and classified separately.

## Validation

Bind validation to every exact pilot/candidate digest and run:

```sh
node artifacts/loop-architecture/scripts/check_agent_composition.cjs --json
python3 artifacts/loop-architecture/scripts/check_runtime_operation_convergence.py <snapshot.json>
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/phase_runtime_projection.py <observation.json> --pretty
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/phase_operation_decision.py <snapshot.json> --pretty
npm run fitness
```

Each pilot also runs package-local checks. The independent reviewer cannot be
the builder or integration owner and cannot mutate the reviewed candidate.

## Retry And Replan

Allow at most two attempts for one changing failure fingerprint. Two identical
rejections close that fingerprint; three total rejections require replan and
HITL. A changed semantic boundary creates a new phase revision rather than an
equivalent pilot.

## Blocked External Policy

Record unavailable capability, provider receipt, runtime, or owner with exact
owner, blocker digest, wake condition, and expiry. An unchanged digest permits
no Task. A changed digest permits one blocker reassessment, never automatic
pilot restart or promotion.

## Transition And Successor

The transition owner records one v2 terminal decision: retain report-only,
revise/supersede, reject, or promote a named control at a named revision. The
record binds plan/phase/snapshot/candidate/validation/integration/settlement and
HITL evidence. There is no successor phase; an accepted terminal transition
completes the roadmap only after all resources settle.

## Rollback

Disable any promoted activation, restore the last accepted report-only
revision, preserve truthful pilot and decision evidence, supersede invalid
materializations, and reconcile all affected assignments before new dispatch.
Do not destructively remove unsettled worktrees or evidence.

## Evidence

Durable evidence includes immutable pilot manifests and handshakes, runtime
projection and convergence reports, validation/acceptance/integration receipts,
privacy/cost/operator review, false-positive/negative analysis, rollback result,
settlement, and the authorized terminal transition.

## Outputs

- representative runtime parity evidence;
- responsibility handshake, retry, convergence, and settlement receipts;
- false-positive/negative, privacy, cost, and operator review;
- versioned retain/revise/reject/promote decision with rollback evidence;
- final worktree/resource settlement and roadmap completion transition.
