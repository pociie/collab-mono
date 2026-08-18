# Phase 20: Rubric Definition, Assessment, And AI Inference Contract

- Phase ID: `phase-20-rubric-definition-assessment-and-ai-inference-contract`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/engineering-decision-rubric-governance/00-roadmap.md`
- Phase revision: `5`
- Owner: `engineering-rubric-contract-owners`
- Predecessor phase: `phase-10-component-responsibility-and-quality-lens-taxonomy`
- Successor phase: `phase-30-follow-up-and-reuse-criteria-catalogs`
- Canonical state ref: `.collab/memory/engineering-decision-rubric-governance/phase-20/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Create the provider-neutral rubric-definition, assessment, AI inference, and
deterministic validation contract without storing prompts, private reasoning,
runtime handles, or authority-bearing state.

## Entry Gate

- Phase 10 taxonomy is accepted, immutable, and settled;
- package owner, schema version, prompt-contract owner, validator, privacy
  boundary, and rollback are bound;
- exact rubric consumers and non-authority effects are fixed.

## Inputs And Evidence

- accepted Phase 10 taxonomy and crosswalk;
- reviewer competence and prompt-engineering contract patterns;
- knowledge provenance and privacy requirements;
- schema/checker conventions, canonical digest rules, and existing decision
  records.

## Owned Scope

- define rubric-definition and rubric-assessment schemas;
- bind subject, objective, criteria catalog, evidence, policy, prompt,
  evaluator, and integrity revisions;
- bind each material source with both its exact ref and canonical digest, use a
  non-circular profile projection for prompt specialization, and bind one exact
  sanitized source bundle;
- separate observed facts, derived claims, counterevidence, assumptions,
  confidence, uncertainty, applicability, alternatives, and limitations;
- encode mandatory precedence, named anchors, closed dispositions, freshness,
  invalidation, deterministic validation, and independent validation refs;
- publish checker and synthetic shape/decision fixtures.
- require favorable anchors and terminal independent validation to resolve to
  current, applicable, non-unavailable bundle facts; reject free-form fact
  strings.
- validate the exact source bundle transitively whenever an assessment is
  checked; supported criterion IDs must resolve to the loaded definition or
  profile;
- store only boolean or null facts, require `true` for favorable evidence, and
  reject credential-shaped identifiers and references;
- reject duplicate fact ownership of one evidence reference as ambiguous and
  prevent fact order from choosing a surviving value;
- require every scenario to bind only loaded knowledge and only the criteria
  that name that scenario as their owner;
- derive loaded source identities from repository-relative locators so a
  sanitized live bundle can be checked without accepting an arbitrary ref or
  copying private content into tracked fixtures.

## Non-Scope

- context-specific criteria, universal weights, live prompt text, chain of
  thought, runtime evaluation drivers, dispatch, acceptance, integration, or
  promotion.

## Allowed Task Kinds

- schema and vocabulary authoring;
- pure deterministic checker and unit fixtures;
- prompt-contract and privacy review;
- one correction per changed schema or invariant fingerprint.

## Execution Contract

Use an outcome contract for the AI assessor. Activate model methods only for a
named semantic failure class. The model may propose criterion activation,
scenario, mapping, alternatives, and bounded explanation. The checker must
enforce shape, digests, activated hard-gate coverage, decision precedence,
duplicate/conflict handling, privacy exclusions, expiry, and
`authorityEffect: none` independently of the model.

## Observation

Record candidate digest, schema and catalog versions, prompt-contract ref,
activated methods, malformed or conflicting input, hard-gate coverage,
decision result, invalidation trigger, validation, and limitations.

## Completion Contract

- definition and assessment records have closed shapes and canonical digests;
- mandatory criteria cannot carry compensating weights;
- missing and conflicting evidence remain distinct from fail or pass;
- facts and derived claims remain distinguishable and source-linked;
- supported evidence, independent reviewer identity/evidence, and source
  metadata are coherent with the bound source bundle;
- each evidence reference resolves to exactly one fact before it can support a
  claim, criterion, coverage result, or independent validation;
- every favorable criterion, derived claim, coverage claim, and independent
  validation cites a source declared for that exact semantic role;
- changing a ref while retaining a digest fails, and the prompt/profile binding
  has no stale or circular digest edge;
- material subject, rubric, policy, prompt, source, evaluator, or relationship
  changes invalidate reuse;
- no tracked field admits prompt bodies, private reasoning, secrets, identity,
  absolute paths, runtime locators, or authority;
- malformed input returns a structured none-effect result;
- focused tests, review, and settlement complete.

## Stop Conditions

Stop on hidden thresholds, inference represented as fact, average-score
authority, missing hard-gate precedence, unbounded evaluator loops, privacy
leak, schema ambiguity, or runtime implementation scope.

## HITL Conditions

Require an owner decision for new normative vocabulary, stakeholder thresholds,
privacy exceptions, or a change to a non-compensatory blocker. Deterministic
failures cannot be waived by the model.

## Worker Settlement

Do not transition while schema, checker, fixture, prompt-contract, validator,
candidate, or source ownership remains pending, unknown, dirty, or divergent.

## Validation

Run schema compatibility, checker unit tests, malformed-input, privacy,
canonical-digest, prompt-contract, knowledge, link, phase-plan, scope, and
`git diff --check` validation.

## Retry And Replan

Permit one correction for a materially changed schema, decision order, or
privacy fingerprint. Repeated identical failure routes to replan rather than a
new evaluator attempt.

## Blocked External Policy

Record unavailable schema runtime, prompt-contract evidence, evaluator method,
or owner with limitation and wake condition. Absence cannot become an eligible
assessment.

## Transition And Successor

Make Phase 30 ready only from an immutable checked contract with exact prompt,
privacy, and deterministic boundaries. The contract remains report-only and
activates no consumer.

## Rollback

Retain the Phase 10 taxonomy, return to the last accepted schema candidate, and
preserve rejected invariants and fixtures for regression.

## Evidence

Evidence includes schema/vocabulary/checker digests, prompt-contract decision,
fixture and privacy results, findings, transition, and settlement receipts.

## Outputs

- rubric-definition and assessment contract candidate;
- deterministic checker and synthetic contract fixtures;
- Phase 20 transition or typed blocker.
