# Phase Operation Protocol

## Status

Report-only candidate. It produces review evidence and does not mutate Tasks,
Runs, worktrees, Git refs, cards, terminals, or integration state.

## Why This Exists

A worker finishing, a validator starting, a card changing state, and a phase
advancing are different events. Treating them as one event makes a coordinator
repeat discovery or validation Tasks while the real transition prerequisite is
still pending. This protocol separates the artifacts that answer four different
questions.

| Artifact          | Question                                                | Mutability                  |
| ----------------- | ------------------------------------------------------- | --------------------------- |
| roadmap           | Which phases exist and how are they ordered?            | selected-plan revision      |
| phase plan        | What exactly must this phase do and prove?              | immutable during an attempt |
| phase snapshot    | What is operationally true now?                         | refreshed observation       |
| transition record | Who accepted which state change against which evidence? | append-only decision        |

## Canonicality

The selected roadmap and phase documents live under `docs/plan/**`. They are
contracts, not a live task database. Canonical mutable snapshots and transition
records belong in the owning run's `.collab/memory` namespace. Card, terminal,
worktree, comment, and summary status are projections. A projection mismatch
requires checkpoint and reconciliation; it does not authorize a new Task.

Every snapshot must bind the selected plan ref and digest, phase document ref
and digest, phase revision, attempt set, worker settlement, integration state,
predecessor decisions, and external blocker identity. Every transition record
must compare against the exact snapshot digest and declare invalidation
conditions. New records use `phase-transition-record/v2` and must also declare
whether HITL was unnecessary, pending, approved, or rejected. Any non-default
HITL disposition binds a decision or gate reference; superseding a
`replan_required` revision requires an approved HITL decision. Immutable v1
records remain valid historical evidence but must not be reused for a changed
plan revision or snapshot.

Build the attempt set and worker settlement through the
[Phase Runtime Projection](./phase-runtime-projection.md). Run-wide Task totals
and `worker-list` aggregate counts are not phase state. Every attempt must bind
an exact Task, phase id, phase revision, and fingerprint. Every worker resource
must be classified from ownership, terminal presence, release state, and Task
binding before it can block or satisfy settlement.

## State Model

The operational phase states are:

`planned -> ready -> executing -> candidate -> validating -> accepted -> integrated -> completed`

The side states are `blocked_external`, `replan_required`, and `superseded`.
`accepted -> completed` is allowed when integration is explicitly not required.
Returning from `blocked_external` requires a changed observed blocker digest
and a new transition decision. Returning from `replan_required` requires a new
phase revision. `superseded` is terminal for that revision.

Only one phase per selected plan may be in `ready`, `executing`, `candidate`,
`validating`, `accepted`, `integrated`, `blocked_external`, or
`replan_required`. A successor becomes `ready` only through the predecessor's
completion transition record. An active roadmap has exactly one selected phase
contract. After the final completion transition, the roadmap becomes
`completed`, every phase is `completed` or `superseded`, and no phase remains
selected.

## Decision Axes

The checker deliberately returns two decisions:

- `operationalDecision`: whether work may continue safely (`allow`, `warn`,
  `checkpoint`, `hold_integration`, `require_hitl`, `stop_safety`);
- `phaseDecision`: whether the selected phase must `stay`, `advance`,
  `complete`, `block_external`, or `replan`.

It also returns `allowedTaskKinds`. An empty list means the coordinator must not
manufacture another audit or implementation Task. Typical allowed kinds are
`implementation`, `independent_validation`, `bounded_correction`,
`blocker_reassessment`, and `transition_only`.

## No-progress Circuit Breakers

- Two rejected attempts with the same non-empty fingerprint close that
  fingerprint and require replan/HITL.
- Three rejected or failed attempts in one phase revision exhaust the phase
  rejection budget and require replan/HITL.
- An unchanged external-blocker digest keeps the phase in `blocked_external`
  and permits no new Task.
- A changed blocker digest permits one `blocker_reassessment`; it does not
  directly reopen implementation.
- Accepted validation permits transition work only. Pending integration is a
  hold, not a reason to revalidate the same candidate.

Phase documents may choose smaller limits, but never larger limits without an
explicitly reviewed protocol revision.

## Settlement Before Advance

Do not advance while any of these are true:

- more than one active attempt exists;
- a current-phase completed worker is proven present and releasable;
- a current-phase release is pending or unknown;
- a live or uncertain worker has no phase binding;
- a runtime worker still reports working after the phase is complete;
- lifecycle events are unresolved;
- integration paths are dirty for an integration-sensitive transition;
- a read-only reviewer mutated state;
- canonical consumer count is not exactly one;
- plan/card/terminal/worktree projections disagree with the snapshot.

Resolve settlement first. The report-only checker recommends a response but
does not perform it.

Explicitly retained resources, external terminals, other-phase resources, and
proven stale retention metadata remain visible but do not count as current-phase
unreleased workers. `stop_unknown`, terminal-presence unknown, and release
unknown remain blocking.

## Usage

Validate a selected plan packet:

```sh
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/check_phase_plan_documents.py \
  docs/plan/harness/phase-transition-stabilization
```

Classify an operational snapshot:

```sh
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/phase_operation_decision.py \
  path/to/phase-operation-snapshot.json --pretty
```

Project phase-bound Tasks and worker resources before building that snapshot:

```sh
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/phase_runtime_projection.py \
  path/to/phase-runtime-observation.json --pretty
```

Validate the semantic consistency of a proposed transition record:

```sh
python3 artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/scripts/phase_transition_record_report.py \
  path/to/phase-transition-record.json --pretty
```

Use `-` as the snapshot path to read from stdin. Generated live reports belong
under a run artifact or temporary evidence directory, never in this package or
an architecture document.

## Promotion Boundary

Promotion from report-only evidence to a hard gate requires independent model
review, accepted ownership and compatibility decisions, integration against the
current governing-contract digest, regression fixtures, and a rollback plan.
Until then, coordinators may adopt the recommendations explicitly but must not
claim that the checker enforced them.
