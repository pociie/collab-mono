# Phase 1: Phase Contract And Report-only Checker

- Phase ID: `phase-1-phase-contract-and-checker`
- Plan status: `completed`
- Plan ref: `docs/plan/harness/phase-transition-stabilization/phase-transition-stabilization-roadmap.md`
- Phase revision: `2`
- Owner: `phase-transition-governance-owner`
- Predecessor phase: `phase-0-current-state-reconciliation`
- Successor phase: `phase-2-workflow-publication`
- Canonical state ref: `.collab/memory/phase-transition-stabilization/phase-1/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Define a reusable individual-phase document contract, canonical snapshot and
transition-record schemas, a phase-bound runtime projection, and deterministic
report-only decision checkers.

## Entry Gate

Phase 0 is complete, the isolated child is clean at the selected base, and no
other writer owns the Phase 1 paths or semantic contract.

## Inputs And Evidence

Use the Phase 0 completion decision, selected base digest, clean-worktree
preflight, and exact package/plan contents. Runtime records belong under the
canonical state ref rather than this contract.

## Owned Scope

- `AGENTS.md` routing rules.
- `docs/operations/agent-workflow.md` detailed operating protocol.
- `artifacts/loop-architecture/package/harness-phase-contract/**` additions.
- This selected plan directory.

## Non-Scope

- Product runtime or persistence changes.
- Orca Task/Run mutation from checker code.
- Shared registry or central fitness enforcement.
- Parent worktree session-supervision files.
- Automatic worker stop, release, retry, or phase transition.

## Allowed Task Kinds

Allow `implementation`, `independent_validation`, one `bounded_correction` per
distinct rejection fingerprint, and `transition_only` after acceptance.

## Execution Contract

Extend the existing package rather than create a competing operation. Keep the
checker deterministic and standard-library-only. Separate operational and phase
decisions, return an explicit allowed-task-kind set, and bind all results to the
input snapshot digest. Project attempts only from Tasks bound to this phase id
and revision with a stable fingerprint. Classify each observed worker by phase
binding, ownership, terminal presence, release state, and explicit retention
before producing settlement counts.

## Observation

Observe exact phase/revision Task bindings, attempt fingerprints, validation
state, blocker digests, canonical consumer count, and per-resource terminal,
ownership, retention, and release evidence.

## Completion Contract

All phase plan files pass the document checker; snapshot and transition
fixtures pass schema tests; decision tests cover safety stop, settlement,
duplicate attempt prevention, retry exhaustion, unchanged/changed blockers,
validation, integration, completion, and successor activation; documentation
states the report-only boundary. Runtime-projection tests must also prove that
stale retention metadata, external terminals, and intentional retention do not
create false checkpoints, while unknown release and live unbound resources do.

## Stop Conditions

Stop on contract drift, overlapping ownership, read-only mutation, multiple
active attempts, unresolved lifecycle state, or exhausted fingerprint and
phase-rejection limits.

## HITL Conditions

Require HITL for incompatible requirements, unsafe or irreversible work,
unresolved ownership, conflicting completion evidence, or exhausted retry and
rejection budgets. Bind any approval to the current plan, phase revision, and
snapshot digest.

## Worker Settlement

Current-phase live, releasable, pending, unknown, or unbound resources must be
settled or explicitly blocking. External terminals, explicit retention, other
phases, and proven stale metadata remain visible but nonblocking.

## Validation

Run:

```sh
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/test_phase_operation_decision.py
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/test_phase_runtime_projection.py
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/test_phase_transition_record_report.py
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/test_phase_plan_documents.py
node artifacts/loop-architecture/package/harness-phase-contract/scripts/test_phase_operation_schemas.cjs
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/check_phase_plan_documents.py docs/plan/harness/phase-transition-stabilization
```

Then run repository formatting and `npm run fitness` because this phase changes
shared governance guidance.

## Retry And Replan

Each correction records its failing assertion or schema path as the fingerprint.
Two occurrences of one fingerprint or three rejected corrections total move
the phase to `replan_required`; a new generic audit is not allowed.

Revision 2 closes the distinct shadow-evidence fingerprints
`phase.raw_retained_count_false_checkpoint` and
`phase.run_task_total_cross_phase_contamination`. Further correction of either
unchanged fingerprint consumes the same-fingerprint budget rather than creating
another unrestricted audit.

## Blocked External Policy

If independent acceptance, predecessor integration, or shared-path ownership is
pending, record owner, decision ref, blocker digest, and wake condition. An
unchanged digest permits no new Task. A changed digest permits one reassessment.

## Transition And Successor

After the candidate is committed, an independent reviewer validates the exact
revision 2 commit and tree. Accepted validation plus settled worktree and
predecessor decisions permits Phase 2 to become ready through a transition
record. A worker summary or passing local command alone does not advance the
phase.

## Rollback

Preserve the candidate commit and supersede this revision if its base or
governing contract drifts. Rework from the accepted integration target in a new
child; do not reset or overwrite the candidate.

## Evidence

Store command results, exact candidate commit/tree, independent validation ref,
and any transition record outside source docs. This file records the contract,
not changing live status.

Sanitized regression observations in the harness package retain the reusable
shape of three live findings: disconnected stale-retention rows, mixed-phase
workers, and a `stop_unknown`/unknown-release resource. They intentionally omit
current Run ids and do not claim canonical runtime status.

## Outputs

Produce the report-only protocol, schemas, template, examples, checkers,
regression tests, exact candidate commit/tree, acceptance decision, worker
projection, and completion transition.
