# Active Work Change Impact Phase 1 Delivery

## Status

`candidate_corrected`

The report-only Phase 1 slice is implemented in the isolated
`judangs/issue42-active-work-change-impact` branch. It is a candidate for
independent read-only validation and does not authorize Phase 2 integration or
live Orca lifecycle changes.

## Baseline And Isolation

- Exact base: `418ff0dda6cb16708e0d782da8874fb805fee25b`
- Parent: `judangs/implement-issue-42`
- Parent condition at entry: dirty with active Codex sessions
- Delivery worktree: `issue42-active-work-change-impact`
- Source-writing model: one local owner in an isolated child
- Push: not authorized and not performed

The latest pre-delivery Orca inventory still showed active work in the
session-handoff and model-cost lineages and two active sessions in the parent.
This slice did not message, pause, rebind or claim those workers.

## Delivered Artifacts

- a reusable active-work change-impact and HITL replan contract;
- an operational review hook;
- a package-local governance structure and loop manifest;
- a JSON Schema for request, baseline, assignment, owner report, safety and
  human-decision evidence;
- a standard-library-only deterministic report-only checker;
- a local operating skill and bounded Orca coordination protocol;
- twenty-one tests covering allow, hold, ownership, acknowledgement,
  assignment-set canonicalization and mutation, freshness, scoped HITL,
  Schema/Python parity, safety, path validation and CLI exit-status behavior;
- the active plan and guarded readiness decision.

## Decision Semantics

The checker emits exactly one primary decision:

- `allow_successor`
- `allow_approved_replan`
- `hold_current_plan`
- `require_impact_acknowledgement`
- `require_ownership_resolution`
- `require_hitl_replan`
- `require_revalidation`
- `block_safety`

Its canonical digest binds the review packet. A separately derived canonical
digest binds every active assignment, including owner claims, paths and
conflict domains. A material decision must also bind the request, observed
target head, assignment set and governing contract. `approve_as_successor`
cannot authorize a material active-slice delta. Safety blockers take precedence
over ordinary approval.

## Independent Validation Corrections

The bounded correction resolves exactly these normalized findings from the
first independent review:

- `ASSIGNMENT_SET_DIGEST_NOT_BOUND_TO_ACTIVE_ASSIGNMENTS`: the checker now
  derives and verifies the canonical assignment-set digest, with adversarial
  claim, path and conflict-domain mutation fixtures;
- `HITL_DECISION_SCOPE_NOT_ENFORCED`: material deltas paired with
  `approve_as_successor` now return `require_hitl_replan` with the stable
  `human_decision_scope_exceeded_approve_as_successor` reason, while pause and
  owner-transfer approvals remain explicit;
- `SCHEMA_PYTHON_VALIDATION_PARITY_DRIFT`: Python validation now rejects a
  boolean `schemaVersion` and a `required: true` incomplete human decision, as
  strict JSON Schema validation does.

## Validation Evidence

The candidate passed:

- 21 Python contract and CLI tests;
- in-memory compilation of both Python files;
- strict AJV 8.17.1 fixtures covering a valid packet plus boolean-version and
  incomplete-decision rejection;
- strict loop-package shape validation with zero issues and warnings;
- skill-shape validation with zero issues and warnings;
- package-local link validation with zero issues and warnings;
- repository loop-architecture validation with zero issues and warnings;
- strict package loop fitness with zero issues and warnings;
- plan-readiness analysis with complete contract coverage and no advisory
  findings;
- JSON parsing, changed-file Prettier checks and `git diff --check`.

Repository-wide fitness is intentionally deferred until Phase 2 registers the
package in the shared indexes and reacquires ownership of those currently dirty
paths.

## Deferred Phase 2 Work

Phase 2 must start from the then-current accepted integration target and rerun
active-work impact review. Its owner must explicitly acquire the shared paths
before changing:

- `AGENTS.md` and `docs/operations/agent-workflow.md`;
- loop architecture and hook README files;
- session-checkpoint and lifecycle connections;
- agent responsibility and human-gate catalogs;
- loop registry and artifact indexes.

Phase 2 must not replay this candidate blindly if the target head, active
assignment set or governing contracts have changed.

## Acceptance Boundary

An independent validator should review the immutable candidate commit against
the plan, rerun the listed checks and confirm the deferred path set. Acceptance
permits only creation of a Phase 2 work order. It does not permit worker pause,
ownership transfer, Task DAG mutation, gate resolution, Git integration or
promotion beyond report-only.
