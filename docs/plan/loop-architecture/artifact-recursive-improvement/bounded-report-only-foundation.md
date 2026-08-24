# Artifact Recursive Improvement Bounded Report-Only Foundation

## Selection

This document is the single executable phase contract selected on 2026-08-24
for the bounded artifact-improvement foundation requested for
`artifacts/loop-architecture`. The six-mode resolution selected one local-owner
`loop`: investigation, contract design, deterministic implementation, and
verification repeat inside one bounded source-writing slice.

The integration checkout already contains unrelated and concurrent changes in
common loop-architecture and knowledge files. This phase preserves those
changes, adds an isolated package, and limits edits to explicit registry and
hook integration points.

## Goal

Define governed recursive artifact improvement as a report-only evidence loop
that can propose `create`, `improve`, `split`, `merge`, `retire`, `remove`, or
`retain` without self-promotion, self-validation, source mutation, or authority
transfer.

## Inputs

- existing component-reuse rubric, artifact discovery, optimization,
  observability, extraction, and migration contracts;
- current reusable artifact classes and composition-improvement hook;
- primary sources on maintenance/disposal, planned reuse, feedback-driven
  refinement, feedback memory, and monitor-analyze-plan-execute knowledge
  loops;
- exact candidate, catalog, rubric, validator, consumer, migration, rollback,
  and outcome references supplied by a future runtime or replay.

## Owned Outputs

1. `core/artifact-recursive-improvement-governance.md`;
2. `package/artifact-improvement-cycle-contract/` with schema, closed rubric
   catalog, example, deterministic checker, and negative tests;
3. a source-backed knowledge page describing the adopted and rejected research
   mechanisms;
4. bounded composition-improvement hook and artifact-registry integration.

## Completion Contract

- all seven operations have closed target/proposal cardinality and required
  rubric criteria;
- mandatory and qualifying failures cannot be offset by comparative metrics;
- candidate author, independent validator, decision owner, and effect owner are
  separated;
- evaluator and rubric identities are frozen before the candidate;
- `automaticPromotion`, `sourceMutation`, and `removalExecuted` are `false`;
- recursive lineage requires a prior outcome when `parentCycleRef` is present;
- the checker accepts the example and rejects self-validation, missing
  discovery, incomplete split migration, unsafe removal, aggregate-score, and
  lineage-without-outcome mutations;
- loop architecture structure and link checks pass for the touched slice.

## Validation

```sh
node artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/test_artifact_improvement_cycle.cjs

node artifacts/loop-architecture/package/artifact-improvement-cycle-contract/scripts/check_artifact_improvement_cycle.cjs \
  --input artifacts/loop-architecture/package/artifact-improvement-cycle-contract/examples/artifact-improvement-cycle.split.example.json \
  --pretty

python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
```

The first two commands prove only the report-only contract. They do not prove a
live inventory, a runtime improvement, causal benefit, consumer migration,
artifact acceptance, publication, retirement, or removal.

## Retry, Replan, And Stop

Correct malformed package-owned records at most twice for the same candidate
fingerprint. Repeating the same rejected fingerprint twice, discovering an
unresolved ownership conflict, or requiring an actual source removal stops this
phase and routes to replan or owner decision. Do not weaken a mandatory
criterion to make a fixture pass.

## Rollback And Successor

Rollback removes only this additive package, governance page, knowledge page,
registry entry, and hook integration. A successor may add inventory collection,
historical replay, shadow comparison, or a guarded pilot only after a separate
phase is selected with representative consumers, accepted outcome joins, an
effect owner, migration evidence, and rollback authority.
