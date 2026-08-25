# Phase 40: Validation, Migration, Promotion, And Rollout

- Phase ID: `reusable-artifact-improvement-program-40`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/reusable-artifact-improvement-program/00-roadmap.md`
- Phase revision: `1`
- Owner: `reusable-artifact-validation-migration-and-lifecycle-owners`
- Predecessor phase: `reusable-artifact-improvement-program-30`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/reusable-artifact-improvement-program/phase-40/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Independently validate the complete program, migrate accepted source units,
decide each control promotion and component lifecycle separately, and complete
a bounded rollout with rollback and retirement evidence.

## Entry Gate

- Phase 30 pilot aggregation, candidate commit/tree, integration, and
  settlement are accepted at exact digests;
- current inventory, contracts, generated views, external revisions, and
  accepted integration target are re-read;
- false-positive, false-negative, privacy, security, compatibility, and runtime
  parity evidence is available;
- each proposed promotion, migration, supersession, or retirement has a
  durable owner and exact subject;
- no report-only result is treated as acceptance.

## Inputs And Evidence

- accepted outputs and transitions from Phases 00 through 30;
- current source inventory and responsibility cards;
- representative pilot and counterevidence sets;
- checker, fixture, mutation, generated-parity, privacy, security,
  compatibility, and performance evidence;
- migration, grandfathering, rollback, supersession, and retirement candidates;
- external capability versions, provenance, fallback, and residual risk.

## Owned Scope

- independent final validation and residual-risk report;
- additive migration of accepted cards, bindings, registries, and checks;
- per-component lifecycle decisions;
- report-only-to-strict control transition candidates;
- rollout sequence, compatibility window, rollback exercise, supersession,
  retirement, and final settlement evidence;
- roadmap completion or explicit supersession transition.

## Non-Scope

- bulk promotion from aggregate metrics;
- breaking public identity changes without an accepted versioned migration;
- accepting external residual risk for an absent owner;
- cleaning unrelated source, worktrees, branches, or runtime memory;
- claiming that every candidate must become reusable.

## Allowed Task Kinds

- `independent_program_validation` against the exact integrated candidate;
- `migration_candidate` for one bounded component or compatibility group;
- `control_transition_review` for one checker or routing control;
- `rollback_exercise` before strict activation;
- `supersession_or_retirement` after consumer and reachability review;
- `final_settlement_and_completion` after all selected effects close.

## Execution Contract

Validate the complete evidence chain before source migration. Group migration
only where components share one compatibility boundary; otherwise decide them
independently. Every strict-control proposal names current and target strength,
runtime parity, coverage, false positives/negatives, rollback, owner, and
transition record. Every retirement proves consumers migrated or explicitly
accepted removal.

Migration, promotion, supersession, retirement, integration, and roadmap
completion remain separate effects and receipts.

## Observation

Capture exact coverage, unresolved units, validation and mutation results,
pilot representativeness, runtime parity, false positives/negatives,
compatibility, residual risk, migration state, rollback result, consumer
readiness, external drift, promotion decisions, retirement reachability, and
resource settlement.

## Completion Contract

- final independent validation accepts the exact candidate or records a
  terminal bounded rejection;
- every selected component has `promote`, `retain_report_only`, `improve`,
  `grandfather`, `supersede`, `retire`, or `require_context` lifecycle
  disposition;
- accepted migrations preserve public identities or provide tested versioned
  compatibility;
- every strict control has runtime parity, representative coverage, false-
  positive/negative review, rollback exercise, owner acceptance, and separate
  transition evidence;
- every retired component has consumer migration, retained history, and
  settlement evidence;
- generated registries and documents match the final integrated source;
- all effects, workers, worktrees, and retained resources settle;
- the roadmap is completed with no selected phase, or explicitly superseded.

## Stop Conditions

- exact candidate, target, contract, inventory, external version, or evidence
  digest drifts;
- a mandatory authority, privacy, security, provenance, compatibility,
  rollback, owner, or settlement condition fails;
- migration changes behavior outside its accepted compatibility group;
- retirement leaves a live consumer unresolved;
- strict enforcement exceeds demonstrated runtime parity;
- aggregate success masks a component-specific failed gate.

## HITL Conditions

- residual material risk, compatibility break, user-impacting retirement, or
  external dependency acceptance requires owner decision;
- independent validator and implementation owner disagree on a mandatory
  finding;
- rollback fails or strict control creates unacceptable false positives;
- delivery requires push, PR, protected-branch, or other external authority.

## Worker Settlement

Every validation, migration, rollout, integration, and retirement resource is
projected by exact phase/revision and subject. A worker completion event is not
settlement. Retention requires owner, reason, wake condition, and receipt.
Final completion requires terminal-compatible task, worktree, contribution,
integration, external-effect, and delivery projections.

## Validation

- all focused schema, checker, fixture, mutation, generator, link, format,
  privacy, and package tests;
- package-scoped checks first, then repository typecheck and governance fitness
  when the blast radius crosses module boundaries;
- runtime/source and registry/generated-view parity;
- migration compatibility and rollback exercises;
- independent validation bound to exact commit/tree and evidence digests;
- external delivery checks only under separately accepted authority.

## Retry And Replan

The fingerprint binds exact subject, candidate, target, contracts, validation,
runtime parity, migration, and external versions. One correction may address a
unique finding. Two identical rejections or three total phase rejections close
equivalent work and route to replan or HITL.

## Blocked External Policy

For external protocol, provider, dependency, owner, CI, or delivery blockers,
record owner, exact observed revision/state, digest, wake condition, fallback,
and reassessment rule. An unchanged blocker does not create another rollout or
delivery attempt.

## Transition And Successor

The transition owner completes the roadmap only after exact final validation,
accepted selected effects, generated parity, and complete settlement. No
successor is implied. Further optimization, new capability adoption, or strict
expansion requires a newly selected plan or explicit successor contract.

## Rollback

Revert control strength through a lifecycle transition, restore the previous
compatible registry and generated views, disable optional routing, and restore
the accepted component version. Preserve assessment, failure, migration, and
retirement history. Use commit-preserving recovery; do not destructively clean
unrelated work.

## Evidence

- final independent validation and residual-risk report;
- per-component migration and lifecycle decisions;
- strict-control transition and rollback evidence;
- compatibility, consumer migration, supersession, and retirement reports;
- final registry/generated parity, integration, resource settlement, and
  roadmap completion records.

## Outputs

- accepted final source candidate or bounded terminal rejection;
- migrated and versioned reusable artifacts with explicit lifecycle states;
- independently accepted control-strength decisions;
- completed rollback and retirement evidence;
- final settlement and roadmap completion or supersession transition.
