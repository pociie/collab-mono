# Phase 1: Phase Contract And Report-only Checker

- Phase ID: `phase-1-phase-contract-and-checker`
- Plan status: `selected`
- Plan ref: `docs/plan/harness/phase-transition-stabilization/phase-transition-stabilization-roadmap.md`
- Phase revision: `1`
- Owner: `phase-transition-governance-owner`
- Predecessor phase: `phase-0-current-state-reconciliation`
- Successor phase: `phase-2-workflow-publication`
- Canonical state ref: `.collab/memory/phase-transition-stabilization/phase-1/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Define a reusable individual-phase document contract, canonical snapshot and
transition-record schemas, and a deterministic report-only decision checker.

## Entry Gate

Phase 0 is complete, the isolated child is clean at the selected base, and no
other writer owns the Phase 1 paths or semantic contract.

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

## Execution Contract

Extend the existing package rather than create a competing operation. Keep the
checker deterministic and standard-library-only. Separate operational and phase
decisions, return an explicit allowed-task-kind set, and bind all results to the
input snapshot digest.

## Completion Contract

All phase plan files pass the document checker; snapshot and transition
fixtures pass schema tests; decision tests cover safety stop, settlement,
duplicate attempt prevention, retry exhaustion, unchanged/changed blockers,
validation, integration, completion, and successor activation; documentation
states the report-only boundary.

## Validation

Run:

```sh
python3 artifacts/loop-architecture/package/harness-phase-contract/scripts/test_phase_operation_decision.py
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

## Blocked External Policy

If independent acceptance, predecessor integration, or shared-path ownership is
pending, record owner, decision ref, blocker digest, and wake condition. An
unchanged digest permits no new Task. A changed digest permits one reassessment.

## Transition And Successor

After the candidate is committed, an independent reviewer validates the exact
commit and tree. Accepted validation plus settled worktree and predecessor
decisions permits Phase 2 to become ready through a transition record. A worker
summary or passing local command alone does not advance the phase.

## Rollback

Preserve the candidate commit and supersede this revision if its base or
governing contract drifts. Rework from the accepted integration target in a new
child; do not reset or overwrite the candidate.

## Evidence

Store command results, exact candidate commit/tree, independent validation ref,
and any transition record outside source docs. This file records the contract,
not changing live status.
