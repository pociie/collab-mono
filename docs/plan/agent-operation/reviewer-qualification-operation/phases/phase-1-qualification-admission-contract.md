# Phase 1 — Qualification Admission Contract

Document role: `phase_execution_contract`.

## Entry Gate

- Phase 0 has one bounded evidence and responsibility model;
- the existing reviewer-competence and assurance-authority contracts retain
  their current meanings;
- implementation remains provider-neutral and report-only.

## Owned Scope

- add `reviewer-baseline-competence/v1` for reusable, lens-scoped calibration
  and competence evidence;
- add `reviewer-assignment-observation/v1` for actual runtime, Task, Dispatch,
  instruction, candidate, method/scenario, relationship, and output evidence;
- add `reviewer-pair-admission/v1` for two-lens binding, pair correlations, and
  external issuer policy/delegation evidence;
- implement JSON schemas, pure evaluators, CLI entry points, positive and
  fail-closed fixtures, and focused tests;
- update assurance profiles, operation guidance, and Phase 5 inputs without
  duplicating eligibility or review-decision authority.

## Completion Contract

- baseline evidence cannot name itself eligible and is invalidated by catalog,
  method, source, calibration, runtime-class, or validity drift;
- assignment observation requires actual Task/Dispatch/runtime refs, matching
  acknowledgement, exact candidate, performed method/scenario evidence,
  relationship evidence, and correlation inputs;
- pair admission requires exactly one safety and one architecture observation,
  distinct runtime/Task/Dispatch identities, complete pair-correlation
  comparisons, and an externally owned policy/delegation;
- decision order returns the first actionable missing boundary and every
  result has no authority, eligibility, review, risk, integration, or
  activation effect;
- synthetic ready fixtures prove mechanics only.

## Validation

Run schema fixtures, package unit tests, CLI examples, formatting, loop
registry checks, and repository fitness.

## Retry And Successor

One correction follows a changed failure fingerprint. Repeated schema/evaluator
disagreement routes to replan. Passing local mechanics selects Phase 2 but does
not create live reviewer evidence.
