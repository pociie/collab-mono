# Phase 10 — Plan Admission And Mode Invariants

## Ownership Boundary

- Native owner: Loop Architecture execution-plan admission, composed immediately
  after six-mode routing.
- Subject: the serialized objective-owning integration Agent.
- Outcome: a report-only, digest-bound decision that makes plan readiness
  explicit before work-pattern or topology selection.
- Non-goals: creating plans, advancing phases, assigning workers, accepting
  output, or changing application/runtime logic.

## Inputs

- exact route decision and request revision;
- selected plan and active phase refs/digests;
- native plan-readiness and minimal-phase-entry decisions from
  `artifacts/agent-loop/document/plan-execution-readiness/`;
- declared execution mode.

## Requirements

1. `loop` and `orchestration` require a selected plan and active phase whose
   route, revision, plan digest, phase digest, and readiness evidence agree.
2. Missing, stale, blocked, rescope, or cross-mode evidence returns `hold` with
   deterministic blockers.
3. Other modes return `not_required` without fabricating plan evidence.
4. `orchestration` declares downstream obligations for Architecture selection,
   Swarm selection, expert coverage, operation receipt, artifact ledger,
   aggregation, validation, and settlement.
5. The mode-operation policy must not offer `coordinator_only` as successful
   orchestration fallback or use `baselinePattern` as a forced default.

## Validation

- ready loop and orchestration fixtures pass;
- absent plan, missing phase, stale digest, incompatible mode, blocked readiness,
  and coordinator-only orchestration fixtures hold;
- schema validation and deterministic output digest checks pass.

## Material-Change Signals

Route, request revision, plan/phase ref or digest, readiness decision, active
slice, or mode obligation change invalidates the decision.

## Stop Conditions

Stop if the native plan-readiness projection cannot be read or a requested
field would duplicate mutable phase state in reusable source.
