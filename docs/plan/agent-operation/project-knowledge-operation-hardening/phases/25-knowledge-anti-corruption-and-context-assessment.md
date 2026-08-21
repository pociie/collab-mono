# Phase 25: Knowledge Anti-Corruption And Context Assessment

- Phase ID: `phase-25-knowledge-anti-corruption-and-context-assessment`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/project-knowledge-operation-hardening/project-knowledge-operation-hardening-roadmap.md`
- Phase revision: `1`
- Owner: `unassigned; required capability roles are knowledge-context-contract-and-domain-architecture-owners`
- Predecessor phase: `phase-20-catalog-projection-and-artifact-model`
- Successor phase: `phase-30-offline-retrieval-and-sufficiency-evaluation`
- Canonical state ref: `.collab/memory/project-knowledge-operation-hardening/phase-25/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Define the provider anti-corruption boundary and a semantic context assessment
that keeps retrieval mechanism metadata out of portable and domain-facing
knowledge language.

## Entry Gate

- Phase 20 has an accepted digest-bound transition and settled resources;
- catalog/corpus record revisions are immutable;
- exact provider-leakage and context-sufficiency observations are refreshed;
- no runtime or provider adapter mutation is included.

## Inputs And Evidence

Accepted Phase 10/20 contracts, Knowledge Projection and Execution Context
contracts, module operating model, current domain/port/adapter observations,
and source/applicability/conflict/freshness policy.

## Owned Scope

- provider-neutral knowledge need, retrieval observation, and context assessment;
- typed no-match, unavailable, denied, invalid, stale, and partial outcomes;
- requirement coverage, selected/excluded claims, conflicts, stale claims,
  unknowns, missing requirements, sufficiency, and next recommendation;
- adapter-private receipt boundary and provider-metadata exclusion checker;
- derived-hint origin/lineage/quarantine and score/confidence separation.

## Non-Scope

`apps/**`, domain/port implementation, HTTP endpoints, provider selection,
production query execution, live corpus, environment, or deployment changes.

## Allowed Task Kinds

- one `contract_writer` for schema, vocabulary, examples, checker, and docs;
- read-only `domain_language_review`, `adapter_boundary_review`, and
  `knowledge_semantics_review` after candidate freeze;
- one `transition_only` task after accepted validation and settlement.

## Execution Contract

Freeze the provider-neutral vocabulary, author closed records, add positive and
adversarial examples, validate exact contracts, inspect forbidden mechanism
terms, independently review the candidate, and transition. Existing runtime
types are evidence only and are not edited.

## Observation

Record contract/checker revisions, forbidden-term findings, typed-outcome
coverage, requirement/claim treatment, assessment decisions, candidate tree,
reviews, fingerprints, and settlement.

## Completion Contract

The common contract can express one need and one assessment as `sufficient`,
`insufficient`, `blocked`, or `unknown`, with `continue`, `request_context`, or
`stop`. It cannot contain provider, query dialect, endpoint, workspace, raw
response, absolute path, or provider score semantics, and every result has
`authorityEffect: none`.

## Stop Conditions

Stop on provider terminology in common records, score-as-confidence, inferred
authority, missing claim disposition, untyped failure, private locator, runtime
mutation, predecessor drift, or exhausted rejection limits.

## HITL Conditions

Require HITL to change domain semantics, waive a privacy/authority blocker,
collapse unavailable into no-match, choose a provider, widen runtime scope, or
proceed without independent architecture review.

## Worker Settlement

All contract, fixture, validation, review, claim, and handoff resources must be
terminal and released. No provider process is a phase-owned resource.

## Validation

Run schema/checker unit and adversarial tests, forbidden-term scans, knowledge
contract tests, loop architecture/link checks, formatting, phase-plan
validation, `git diff --check`, and repository fitness.

## Retry And Replan

Fingerprint record kind, requirement/claim disposition, forbidden field, and
candidate revision. Retry the smallest invalidated record. Repeated semantic
ambiguity or limits exhaustion requires replan/HITL.

## Blocked External Policy

Record unavailable owner semantics or reviewer with digest, owner, wake
condition, and reassessment rule. Provider availability is not required for
this offline contract phase.

## Transition And Successor

An accepted transition may make Phase 30 ready with exact assessment contracts.
It does not authorize runtime type changes or provider activation.

## Rollback

Supersede the unaccepted contract revision and preserve accepted predecessors,
fixtures, and findings. Do not change runtime sources as rollback.

## Evidence

Predecessor transition, schema/vocabulary/example/checker digests, tests,
forbidden-term report, independent reviews, candidate tree, and settlement.

## Outputs

- accepted provider-neutral context assessment contract and checker;
- adapter-private metadata boundary and typed retrieval outcome vocabulary;
- derived-hint, score/confidence, and non-authority regression fixtures;
- transition or typed blocker/replan record.
