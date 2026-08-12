# Phase 2: Projection And Execution-context Contracts

- Phase ID: `phase-2-projection-and-execution-contracts`
- Plan status: `completed`
- Plan ref: `docs/plan/knowledge/knowledge-projection-contextualization/knowledge-projection-contextualization-roadmap.md`
- Phase revision: `1`
- Owner: `knowledge-context-contract-owner`
- Predecessor phase: `phase-1-projection-knowledge-and-governance`
- Successor phase: `phase-3-reference-adaptation-and-validation`
- Canonical state ref:
  `.collab/memory/knowledge-projection-contextualization/phase-2/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Add compatible, deterministic records for task knowledge Projection and
consumer-specific Execution Context.

## Entry Gate

Phase 1 is accepted; normative meanings and vocabulary are stable at recorded
digests; v1/v2 compatibility remains unchanged.

## Inputs And Evidence

Use contextualization governance, the accepted v2 schema/example/checker,
supported JSON Schema subset, vocabulary, integrity rules, and negative
counterexamples.

## Owned Scope

- `knowledge-projection/v1` schema, vocabulary, and example.
- `execution-context/v1` schema and example.
- Kind dispatch and semantic checks.
- Positive, negative, compatibility, and deterministic-order tests.
- Package README and loop registry/checker routing.

## Non-Scope

No v1/v2 mutation, semantic truth oracle, production adapter, tokenizer,
retriever, model, Vector DB, hard gate, or automatic migration.

## Allowed Task Kinds

Contract implementation, fixture construction, checker testing, adversarial
read-only review, bounded correction, and transition work.

## Execution Contract

One writer owns all schema/checker changes. The Projection must carry task
semantics, roles, authority application, normalization, derivation,
transformation, conflicts, exclusions, unknowns, evaluation, provenance, and
integrity. Execution Context must bind one immutable Projection and retain
consumer, ordering, budget, compression, omissions, safety, validation, and
integrity.

## Observation

Capture kind dispatch, legacy results, field coverage, referential integrity,
authority invariants, derivation counterexamples, digest validation, budget
reconciliation, and deterministic finding order.

## Completion Contract

Valid examples pass; invalid authority, derivation, provenance, conflict,
budget, omission, and digest cases fail deterministically; all prior v1/v2
tests remain unchanged and passing.

## Stop Conditions

Stop on legacy regression, unsupported schema behavior, ambiguous identifiers,
unbound derivation, execution context without an immutable Projection,
authority effect other than `none`, or validation that claims source truth.

## HITL Conditions

Require approval to break record compatibility, select a mandatory provider,
or promote a report-only finding.

## Worker Settlement

The exact candidate is frozen before independent validation. The validator
cannot edit schemas, examples, checker, or tests.

## Validation

Run unit tests, strict checks for every valid example, adversarial fixture
probes, loop checks, `npm run fitness`, and compatibility comparison.

## Retry And Replan

Fingerprint by kind + invariant + schema/checker path + candidate digest.
Repeated identical rejection routes to replan.

## Blocked External Policy

No provider blocker is required. Environment/tool failures are recorded by
command and dependency identity, not retried blindly.

## Transition And Successor

Activate Phase 3 only after exact-tree independent acceptance and resource
settlement.

## Rollback

Remove or supersede only the new sibling record-kind bundle; preserve all
legacy artifacts.

## Evidence

Retain schema/example/checker/test digests, command outputs, compatibility
evidence, independent verdict, and transition record.

## Outputs

Produce two new report-only contracts, documentation, deterministic checker
coverage, and Phase 2 acceptance evidence.
