# Loop Lifecycle

## Purpose

This document defines how loop packages are created, reused, improved, merged, or retired.

## 1. Candidate

A loop package is a candidate when repeated work needs:

- stable governance;
- local guardrails;
- recurring skill selection;
- consistent validation;
- reusable reporting;
- protection from repeated mistakes.

Do not create a loop package for a one-off task.

## 2. Draft

Create a draft loop package when the context has enough repeated evidence.

A draft should include:

- package entry document;
- purpose and boundary;
- report-only framework, team, or personal scope binding with an exact owner
  and parent, or a typed unresolved registry entry;
- guaranteed local references;
- initial governance and guardrails;
- initial skill list.

Keep draft checks report-only.

## 3. Operating

A loop package is operating when workers use it for same-purpose work.

During operation:

- use current source evidence;
- resolve parent-to-child scope and freeze authority, tool-effect, budget,
  privacy, and retention ceilings before runtime selection;
- keep task state outside the artifact package;
- record repeated failures as improvement candidates;
- update local skills when reusable behavior changes;
- update governance when artifact roles change.

## 4. Improving

Improve a loop package when evidence shows:

- repeated user corrections;
- repeated skipped validation;
- stale links;
- duplicate package or plan creation;
- missing local skill guidance;
- unclear governance/guardrail separation.

Also review scope when the durable owner, parent, component set, capability
trust, privacy boundary, or upward aggregation policy changes. A scope change
does not move runtime state into source or grant a lifecycle transition.

Use the loop skill improvement skill when available.

## 5. Hardening

Promote checks from report-only to hard gates only after:

- the rule is stable;
- current violations are understood;
- the loop owner accepts the rule;
- a migration path exists for old violations.

## 6. Merging

Merge loop packages when:

- they support the same purpose;
- they use the same governance and skills;
- their differences are only historical or naming-related;
- one package can express the other without losing useful guardrails.

## 7. Retiring

Retire a loop package when:

- the work context no longer exists;
- the package is superseded by a broader package;
- the package contains only historical status;
- the package cannot be used without missing external context.

Retired packages should be removed or marked in the loop artifact index.

## Generated Plan Execution Readiness

The lifecycle above describes reusable loop packages. Generated plan artifacts
use a separate execution-readiness lifecycle before implementation begins:

```text
draft_written
  -> document_validated
  -> minimal_phase_entry
       -> execute_now
       -> ask_human -> resume_same_phase
       -> guarded_readiness
            -> ready
            -> ready_with_warnings
            -> one_bounded_correction -> guarded_readiness
            -> ask_human
            -> blocked -> stop
  -> active_slice_enabled
  -> execution
  -> phase_validation
  -> phase_atomic_commit_or_candidate_digest
  -> phase_acceptance_gate
       -> accepted -> declared_successor
       -> rejected | narrowed -> one_bounded_correction -> phase_validation
       -> unavailable -> blocked
```

The plan-generation owner must hand off the materialized plan path, document
role, source evidence refs, and plan-validation refs. The readiness reviewer
must return a review artifact ref and one readiness decision.

- `ready` enables the accepted active slice.
- `ready_with_warnings` enables it only with warning owners and containment.
- `rescope` returns the plan to generation or revision and requires another
  readiness review.
- `blocked` stops execution until the missing authority, contract, baseline,
  environment, or tool capability changes.

Do not treat plan creation, formatting success, or analyzer output alone as
execution readiness. Ordinary bounded phases may reference a canonical
`minimal-phase-entry/v1` decision instead of a tracked readiness document.
Guarded phases reference the accepted full readiness review.

A completed phase selects its declared successor directly. Reopening the phase
or rediscovering its successor requires a user-reopen or material-invalidation
ref. Missing user intent enters `ask_human`; it does not create a recursive
audit or plan-generation cycle.

Task or dispatch completion is not phase acceptance. After validation, apply
[Phase Acceptance Gate Governance](../core/phase-acceptance-gate-governance.md)
and record a revision-bound `phase_acceptance/v1` decision. Only an `accepted`
verdict enables the declared successor. `rejected`, `narrowed`, and
`unavailable` keep it closed even if the validator task is technically
`completed`.

Do not run phase-entry readiness for a future successor while its predecessor
acceptance gate is closed. Future task definitions may remain visible in the
DAG, but readiness and implementation dispatch begin only at the direct
successor boundary.

## Runtime Work Session Lifecycle

After readiness acceptance, bind the active slice to a newly created or
explicitly resumed work session under `.collab/memory`.

```text
ready or ready_with_warnings
  -> session initializing
  -> assignment and workspace ownership audit
  -> active
       -> paused -> recovery review -> active
       -> blocked -> condition changed -> readiness-sensitive review -> active
       -> rescope -> plan revision -> readiness review -> new or revised slice
       -> completed -> claims released -> archived
```

Several sessions may be active in one workspace. Their histories and
projections are isolated by session id, while write and mutable-resource
conflicts are checked across the workspace. Use
[Runtime Work Session Governance](../core/runtime-work-session-governance.md)
and the [Session Checkpoint Hook](../hooks/session-checkpoint.md) for activation,
handoff, recovery, and close rules.

Before a completed slice advances this lifecycle, apply the
[Slice Delivery Checkpoint](../hooks/slice-delivery-checkpoint.md). A worker,
branch, revision, subtree, or quorum result becomes session completion evidence
only after its architecture adapter accepts it, validation and ownership pass,
and the commit set or `no_commit` decision is recorded.

Phase acceptance may enter a publication or integration delivery stage before
session completion:

```text
phase accepted
  -> publication or integration pending -> session remains active
  -> delivery settled
  -> worker disposition and claim release
  -> canonical/projection convergence
  -> final report and close checkpoint
  -> session completed
  -> worktree completed
```

Starting post-acceptance delivery after a worktree completion claim requires an
explicit transition back to an operating or review state. Use the
[Runtime Operation Convergence Contract](../package/runtime-operation-convergence-contract.md)
to report inconsistent views before close; the report does not perform the
transition itself.

## Task-Specific Composition Lifecycle

Reusable packages follow the source lifecycle above. A dynamic loop or agent
uses a shorter run-scoped lifecycle:

```text
reuse inventory
  -> coverage gap
  -> candidate blueprint
  -> independent validation
  -> validated blueprint
  -> runtime assignment in .collab/memory
  -> sanitized bundle materialization in .collab/artifacts
  -> output validation
  -> resource settlement
  -> composition improvement review
  -> expired | revised | quarantined | report-only promotion candidate
```

The blueprint never becomes reusable by remaining on disk. Promotion requires
the extraction evidence threshold, owner and independent acceptance, versioned
source placement, migration and rollback. A task-specific bundle remains
evidence even when its candidate is rejected or retained without promotion.
