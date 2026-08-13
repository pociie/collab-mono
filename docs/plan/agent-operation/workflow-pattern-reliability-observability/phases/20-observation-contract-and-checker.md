# Phase 20: Observation Contract And Checker

- Phase ID: `workflow-pattern-observation-contract`
- Plan status: `completed`
- Plan ref: `docs/plan/agent-operation/workflow-pattern-reliability-observability/00-roadmap.md`
- Phase revision: `1`
- Owner: `owner:operational-observability`
- Predecessor phase: `workflow-pattern-evidence-semantics`
- Successor phase: `workflow-pattern-validation-publication`
- Canonical state ref: `.collab/memory/plans/workflow-pattern-reliability-observability/phase-20.json`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Materialize a provider-neutral, report-only record and checker for pattern
selection, execution evidence, handoff delivery, state convergence, and
accepted-outcome cost joins.

## Entry Gate

Require accepted Phase 10 semantics, stable pattern vocabulary, declared
privacy boundary, and one writer for the operational observability package.

## Inputs And Evidence

Use the pre-route workflow contract, operational metric catalog, problem IDs,
official pattern applicability guidance, and sanitized representative cases.

## Owned Scope

Own the workflow-pattern observation schema, semantic checker, tests, example,
metric catalog additions, and observability package documentation.

## Non-Scope

Exclude live provider queries, runtime event persistence, billing computation,
Task mutation, automatic retries, worker release, Git delivery, and enforcement.

## Allowed Task Kinds

Allow schema implementation, deterministic checker implementation, positive
fixture validation, and bounded adversarial negative tests.

## Execution Contract

The checker consumes one immutable JSON record and catalog, reports closed
findings, stores nothing, and performs no external effect. Corrections change a
test or contract fingerprint before retry.

## Observation

Capture primary/nested pattern, selection alternatives, pattern-specific
bindings, lifecycle stages, output contracts, handoff receipts, convergence
axes, duration kinds, usage, allocation policy, and each join edge.

## Completion Contract

The checker rejects false pattern activation, accepted output without evidence,
convergence with unknown/nonterminal projections, completion signal rejection
without reconciliation, cost attribution through incomplete joins, and missing
pattern-specific bindings.

## Stop Conditions

Stop if the schema includes raw sensitive payloads, mutable handles, authority
effects, unbounded dimensions, pattern diversity scoring, or a hidden runtime
side effect.

## HITL Conditions

Require `judang` for enforcement promotion, public runtime correlation fields,
billing policy, or a lifecycle mutation based on a metric.

## Worker Settlement

No external worker is required. If a validator process is used, its process
completion is not accepted output until the declared tests pass.

## Validation

Run the workflow-pattern checker tests, existing operational observation tests,
strict example validation, JSON parse checks, and loop architecture fitness.

## Retry And Replan

Allow one bounded correction for each new semantic or fixture fingerprint.
Repeated unchanged failure returns to the contract owner.

## Blocked External Policy

Missing optional schema tooling is environment-owned; the standard-library
semantic checker remains canonical and does not silently skip its own rules.

## Transition And Successor

Record the validated schema/checker/example digests and activate
`workflow-pattern-validation-publication`.

## Rollback

Remove additive schema/checker/metric entries. Existing operational snapshots
remain valid because the new record kind is additive and report-only.

## Evidence

Preserve test receipts, validated example digest, catalog alignment, and exact
candidate tree. Do not preserve provider-private raw events.

## Outputs

Produce schema, checker, tests, example, metric additions, package docs, and a
digest-bound Phase 20 transition candidate.
