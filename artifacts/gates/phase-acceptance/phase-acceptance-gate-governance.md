# Phase Acceptance Gate Governance

## Purpose

This document defines the reusable gate that separates worker lifecycle
completion from acceptance of a phase output. It prevents a completed validator
assignment, readiness review, or correction attempt from enabling a successor
before the validated revision is explicitly accepted.

## Core Rule

Execution status and acceptance status are independent facts.

- A task or dispatch status such as `completed` proves only that the assigned
  work stopped with a report.
- A worker outcome such as `succeeded` proves only that the worker completed its
  assigned procedure.
- Only an explicit `phase_acceptance/v1` decision with verdict `accepted` may
  enable a declared successor.
- Readiness, investigation, formatting, commit creation, and test execution are
  evidence inputs. None of them is an acceptance decision by itself.

## Acceptance Decision

The canonical ledger records one decision per phase revision:

```text
phase_acceptance/v1
  phaseRef
  candidateRevision
  candidateDigest
  validatorAssignmentRef
  validatorExecutionOutcome
  verdict: accepted | rejected | narrowed | unavailable
  validationEvidenceRefs[]
  findingFingerprints[]
  decidedBy
  decidedAt
  successorRef
```

`candidateRevision` and `candidateDigest` bind the verdict to the exact material
that was reviewed. A later amend, merge, migration, generated artifact refresh,
or overlapping source change invalidates the decision until the changed scope
is revalidated.

## Successor Gate

A successor can become dispatchable only when all of these conditions hold:

1. the predecessor has a `phase_acceptance/v1` decision;
2. the verdict is `accepted`;
3. the accepted revision and digest still match the current candidate;
4. required delivery and canonical-ledger evidence exists;
5. no material-invalidation ref remains unresolved;
6. the successor is the one declared by the accepted plan.

Task systems may represent worker completion and decision gates separately. If
task dependencies are immutable, add an unresolved decision gate to the
successor or replace the stale successor task with one that depends on the
acceptance decision. Do not rely on a manual hold or reinterpret `completed` as
`accepted`.

Gate resolution evidence contains:

```text
gateRef
acceptanceDecisionRef
candidateRevision
candidateDigest
successorRef
resolvedBy
resolvedAt
```

Before resolution, retrieve `acceptanceDecisionRef` through the public
canonical-ledger read API and verify that it is an accepted
`phase_acceptance/v1` decision for the same revision, digest, and declared
direct successor. A gate reason string, validator prose, task status, or
projection is insufficient authority.

Acceptance append and gate resolution may be separate runtime transactions.
Expose one idempotent coordinator operation that verifies the canonical
decision before resolving the direct successor, and a reconciliation operation
for partial failure. Reconciliation preserves both histories; it does not
delete decisions, overwrite projections, or open later gates.

## Rejection And Correction

`rejected` and `narrowed` keep the successor gate closed.

- Create one bounded correction against the rejected candidate.
- Revalidate the corrected revision through the same logical acceptance gate.
- Preserve the rejected attempt, findings, test cost, and revision refs.
- Reuse unchanged validation evidence only when its revision, command, inputs,
  environment, and impacted-path proof remain valid.
- When the same finding fingerprint recurs, route to the reusable governance,
  profile, or deterministic checker owner instead of generating another
  readiness or audit layer.
- Ask the human only when the correction changes user-owned behavior, scope,
  compatibility, authority, acceptance criteria, budget, or successor choice.

## Readiness And Parallelism Boundary

Readiness belongs to the phase that is about to become active.

- Do not dispatch readiness, discovery, or validation work for a future phase
  whose predecessor acceptance gate is closed.
- A future task definition may exist for DAG visibility, but it remains
  undispatched and carries no readiness authority.
- After `execute_now`, the next action must produce the active phase output or
  its focused test.
- Parallelize independent lanes inside the active phase after ownership,
  inputs, and fan-in are frozen.
- Do not parallelize sequential phase-entry reviews to make the run appear
  active; predecessor output is required context for the successor decision.

## Orchestration Mapping

For an orchestration runtime:

```text
worker_done(outcome=succeeded)
  -> validator execution recorded
  -> verdict interpreted and revision-bound
  -> phase_acceptance/v1 recorded
       -> accepted: resolve successor gate
       -> rejected or narrowed: bounded correction, gate remains closed
       -> unavailable: record blocker, gate remains closed
```

The coordinator owns acceptance synthesis unless the plan binds that authority
to another role. Worker prose must not silently open the gate. The coordinator
must verify the task, dispatch, revision, verdict, and evidence refs before
resolving it.

Candidate acceptance and successor activation remain separate. A valid output
may receive a revision-bound acceptance decision while runtime settlement is
pending, but the successor gate stays closed until every current-execution
Dispatch, terminal, claim, and resource has a compatible terminal disposition
or the phase records a typed `blocked_external`/`replan_required` transition.
`worker-stop`, terminal absence, or a rejected release never satisfies this
settlement boundary.

## Recovery From A Stale DAG

When a DAG already treats a rejected validator as completed:

1. stop successor dispatch without deleting prior task history;
2. add an explicit unresolved acceptance gate to every immediately affected
   successor implementation lane;
3. finish the bounded correction and revision-bound revalidation;
4. record the acceptance decision in the canonical ledger;
5. resolve only the gate for the accepted direct successor;
6. leave later successor gates unresolved until their own predecessor is
   accepted.

Previously completed future-readiness reports remain historical observations.
They are not activation evidence and must be refreshed only if the active phase
later reaches their boundary and a material change invalidates the source facts.

## Stop Conditions

Stop successor activation when:

- a validator task is complete but no explicit verdict exists;
- the verdict does not bind the current revision or digest;
- a rejected or narrowed verdict is represented as a satisfied dependency;
- a future phase is about to run readiness before predecessor acceptance;
- a correction branch is disconnected from the successor dependency graph;
- repeated preparation is producing no phase output or focused test;
- an existing evidence receipt cannot prove its revision or impacted scope.
- a resolved gate has no exact acceptance decision ref, revision, digest, and
  direct-successor evidence.

## Related Documents

- [Plan Execution Efficiency Governance](../../agent-loop/document/plan-execution-readiness/plan-execution-efficiency-governance.md)
- [Slice Delivery And Observability Governance](../../agent-loop/work/session-slice-delivery/slice-delivery-observability-governance.md)
- [Reusable Loop Package Lifecycle](../../agent-loop/improvement/reusable-artifact-capability-lifecycle/lifecycle/loop-package-lifecycle.md)
- [Phase Acceptance Gate Hook](phase-acceptance-gate-governance.md)
- [Slice Delivery Checkpoint](../../gates/hooks/slice-delivery-checkpoint/hook.json)
