# Phase Acceptance Gate Hook

## Purpose

Use this hook after phase validation reports and before enabling, dispatching,
or resolving readiness for the declared successor.

## Checkpoint

1. Resolve the predecessor phase ref and current candidate revision or digest.
2. Verify the validator task and dispatch actually ran against that candidate.
3. Record the validator execution outcome separately from its verdict.
4. Require one explicit verdict: `accepted`, `rejected`, `narrowed`, or
   `unavailable`.
5. Verify validation evidence refs, finding fingerprints, and residual risks.
6. Record `phase_acceptance/v1` in the canonical ledger.
7. On `accepted`, read the canonical decision back through the public ledger
   API and verify its decision ref, revision, digest, and declared successor.
8. Resolve only the declared direct-successor gate with the exact acceptance
   decision ref, revision, digest, resolution owner, and resolution time.
9. On `rejected` or `narrowed`, keep the successor closed and route one bounded
   correction back through this same gate.
10. On `unavailable`, keep the successor closed and record the concrete condition
    that must change.
11. Classify any prematurely completed future-readiness report as historical,
    non-authorizing evidence.

## Orchestration Check

When Orca orchestration is the execution surface:

- `worker_done` and task `completed` prove execution completion only;
- inspect the exact dispatch, candidate revision, and verdict before gate
  resolution;
- use an explicit decision gate when task dependencies cannot express verdicts;
- require resolved gate evidence to reference the canonical acceptance decision
  and exact direct successor;
- never release a successor because its dependency task completed with a
  rejected report;
- keep later phase gates unresolved even when their task definitions already
  exist.
- keep the direct successor closed while a current-execution Dispatch,
  terminal, claim, release, or resource disposition is pending, unknown,
  rejected without reconciliation, or incompatible with canonical state;
- allow output acceptance to remain recorded while routing unresolved runtime
  settlement to `blocked_external` or `replan_required` rather than rewriting
  the validator verdict.

## Report

Record:

- phase and candidate revision or digest;
- validator task, dispatch, worker outcome, and verdict;
- validation evidence and finding fingerprints;
- acceptance decision ref;
- resolved or unresolved successor gate and its revision-bound evidence;
- reused evidence and its revision proof;
- correction, blocker, or direct next action.
