# Phase 30 — Evaluation Suite And Checker

- Phase ID: `prompt-authoring-phase-30-evaluation-checker`
- Plan status: `planned`
- Plan ref: `docs/plan/loop-architecture/prompt-authoring-hardening/00-roadmap.md`
- Phase revision: `1`
- Owner: `loop-prompting-end-to-end-owner`
- Predecessor phase: `prompt-authoring-phase-20-guide-examples`
- Successor phase: `prompt-authoring-phase-40-docs-validation`
- Canonical state ref: `.collab/memory/loop-prompting-end-to-end/phase-30/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Turn prompt-authoring expectations into a deterministic, reference-only
evaluation suite and checker.

## Entry Gate

- Phase 20 guide/examples have an accepted digest-bound handoff;
- AJV 2020 and Node test execution are available;
- suite, schema, checker, and test paths remain within the selected claim.

## Inputs And Evidence

- accepted Phase 20 guide and examples;
- six-mode ids and noncompensatory blocker semantics;
- current input-contract checker and AJV 2020 validator.

## Owned Scope

- prompt-authoring evaluation-suite schema and fixture;
- example auto-discovery and authoring-boundary semantic checks;
- focused negative mutation tests.

## Non-Scope

- reimplementing six-mode selection or changing route predicates;
- live prompts, model judgments, provider calls, application logic;
- asserting factual readiness, permission, acceptance, or settlement.

## Allowed Task Kinds

- `schema_authoring`: define closed reference-only suite contracts;
- `fixture_authoring`: add typical and negative normalized cases;
- `checker_extension`: add deterministic authoring-boundary invariants;
- `mutation_test`: prove each critical invariant can fail.

## Execution Contract

1. Define `prompt-authoring-evaluation-suite/v1` with closed schemas for
   reference-only fixtures, normalized request facts, and expected outcomes.
2. Cover ready examples for every mode and negative cases for missing,
   conflict, stale, correction, compound, adversarial, unsafe, and
   delegated-one-owner boundaries.
3. Extend the checker to discover all v2 examples and validate suite-level
   semantic invariants.
4. Add mutation tests for missing category coverage, privacy drift, blended
   compound mode, and delegation-to-orchestration inference.

Each task binds the phase revision, input schema/suite digest, and stable
failure fingerprint. Checker code may validate declared facts but must not
choose a mode from unconstrained natural language.

## Observation

Capture case/category/mode coverage, fixture-ref uniqueness, forbidden tracked
keys, preserved unknown/conflict refs, correction continuity, delegation
shape, bounded iteration, and exact test/checker results.

## Completion Contract

- JSON Schema validation passes;
- all six modes have at least one ready reference case;
- every required negative category is present;
- `ready` cases have no missing/conflicting facts;
- non-ready cases cannot advertise an eligible mode;
- compound cases prohibit blended mode;
- delegated one-owner cases prohibit orchestration inference;
- tracked fixture records contain no prompt body fields.

## Stop Conditions

Stop if a semantic rule would duplicate routing selection logic rather than
validate authoring/evaluation boundaries.

## HITL Conditions

Require owner review if an invariant needs live prompt content, if a case
implies new routing semantics, or if schema and native-owner rules conflict.

## Worker Settlement

One writer owns suite/checker/test changes. A reviewer may only inspect the
exact candidate; unresolved terminal, stale reviewer binding, or unknown
release state blocks transition.

## Validation

Run the input-contract checker, six mutation tests, JSON parsing, Composition
conformance, Prettier, and `git diff --check` against the same candidate.

## Retry And Replan

At most two bounded corrections are allowed per changed checker fingerprint.
A repeated unchanged fingerprint stops the phase; three phase rejections
require a revised plan and owner decision.

## Blocked External Policy

Record unavailable tool/dependency ownership, exact error digest, and wake
condition. Do not weaken a semantic invariant to compensate for a missing
tool.

## Transition And Successor

Phase 40 receives checker receipts and the exact descriptor-derived stage
inventory.
A digest-bound transition must identify the suite/schema/checker/test
candidate before Phase 40 can be selected.

## Rollback

Restore the previous checker and remove the new schema/suite/tests as one
bounded unit. Preserve unrelated checker behavior and source history.

## Evidence

- schema and suite digests;
- zero-finding checker receipt;
- mutation-test receipt with all cases passing;
- Composition conformance receipt.

## Outputs

- closed evaluation-suite schema;
- six-mode plus negative-case suite;
- auto-discovering checker extension;
- mutation tests and typed Phase 40 handoff.
