# Phase 40: Unicode And Model-Based Regression

- Phase ID: `phase-40-unicode-and-model-based-regression`
- Plan status: `selected`
- Plan ref: `docs/plan/agent-operation/loop-operation-modeling-framework-qualification/00-roadmap.md`
- Phase revision: `1`
- Owner: `privacy-compatibility-and-test-owners`
- Predecessor phase: `phase-30-phase-topology-and-policy-separation`
- Successor phase: `phase-50-non-runtime-adoption-decision`
- Canonical state ref: `.collab/memory/loop-operation-modeling-framework-qualification/phase-40/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `1`
- Phase rejection limit: `2`

## Purpose

Define the Unicode connection and composed-token policy as a testable domain
boundary and qualify property/model-based tests without modifying or accepting
the held six-mode revision 9 candidate implicitly.

## Entry Gate

- Phase 30 candidate and transition are accepted and settled;
- the exact held checker candidate and rejection fingerprint are frozen;
- privacy and compatibility reviewers agree on positive/negative oracle roles;
- test-only dependency and corpus boundaries are selected.

## Inputs And Evidence

- existing locator/URI/query/runtime-handle checker and regression tests;
- revision 4-9 privacy/compatibility findings;
- accepted Phase 10 responsibility and Phase 30 policy boundaries;
- ECMAScript Unicode property and selected property-testing tool evidence.
- accepted DDD/test architecture contract and current Vitest inventory;

## Owned Scope

- Unicode connector, opaque-handle, locator, and composed-token domain test
  models in the qualification tool;
- deterministic generators, shrinkable properties, seed/replay receipts, and
  regression fixtures;
- a report comparing the qualification model with the held checker;
- only an explicitly approved later checker correction after a separate
  replan/ownership decision.

## Non-Scope

- silently changing revision 9, accepting its candidate, storing generated
  sensitive examples, Unicode normalization of unrelated content, general i18n,
  runtime redaction, or production sanitizer behavior;
- framework runtime activation.

## Allowed Task Kinds

- one `test_model_writer` and dependent read-only privacy/compatibility lanes;
- bounded correction for a unique generator/oracle fingerprint;
- transition-only work after exact-candidate validation and settlement.

## Execution Contract

Keep sensitive-positive and safe-negative generators separate. Bind every
failure to tool version, seed, property ID, minimal sanitized counterexample,
and oracle revision. A generated example is evidence, not an accepted rule.
Model the selected Unicode connection profile and classification result as
immutable domain values and keep classification in a framework-independent
policy. Start with named fixed examples, then generate inputs through a
test-adapter arbitrary. Compare direct `fast-check` with `@fast-check/vitest`
and select the smallest maintainable integration; do not let either package
define the oracle.

## Observation

Record Unicode property profile, generator coverage classes, seeds, shrink
results, privacy false negatives, compatibility false positives, state-path
coverage, limitations, candidate identity, validation, and settlement.

## Completion Contract

- Unicode letters, marks, decimal digits, connector punctuation, astral code
  points, balanced delimiters, URI-safe punctuation, and hard-tail punctuation
  have explicit oracle coverage;
- connected Unicode suffixes are distinguished from terminal handle
  punctuation;
- actual Unicode local locators and opaque handles remain prohibited;
- generated failures are reproducible and sanitized;
- fixed examples document the ubiquitous-language cases before generated
  coverage, and minimized failures become explicit regression fixtures;
- fixture builders, generated values, and returned classification snapshots
  are mutation-isolated;
- dependency choice records runner compatibility, seed/path/replay behavior,
  shrink clarity, maintenance cost, and rollback;
- the held checker is not changed without a separate approved correction;
- independent privacy and compatibility reviews accept the exact candidate.

## Stop Conditions

Stop on ambiguous oracle ownership, unsanitized counterexample, non-replayable
failure, normalization assumption, privacy/compatibility conflation, held-plan
mutation, framework leakage, or exhausted retries.

## HITL Conditions

Require HITL to accept residual privacy risk, modify the held checker, select a
Unicode normalization policy, waive an oracle conflict, or proceed without
independent privacy and compatibility review.

## Worker Settlement

Settle generators, seeds, minimized fixtures, review lanes, dependency effects,
and any proposed external correction before transition. Unknown sensitive
content blocks publication.

## Validation

Run deterministic property replay, fixed regressions, privacy/compatibility
matrices, topology model tests, package typecheck/test, sensitive-content
inspection, `git diff --check`, and `npm run fitness`. Independent reviewers
bind the exact candidate and generator revision.

## Retry And Replan

One correction per unique oracle/generator fingerprint is allowed. A repeated
fingerprint, second rejection, or changed privacy oracle requires replan/HITL.

## Blocked External Policy

Record missing Unicode/tool/source evidence with owner, observed version,
limitation, and wake condition. Reassess once after source/version change.

## Transition And Successor

Complete only from a digest-bound transition that preserves the held checker
boundary and selects Phase 50 revision 1.

## Rollback

Revert Phase 40 test models, fixtures, and test-only dependency changes. Keep
prior accepted phases and the held six-mode evidence intact.

## Evidence

Evidence includes Unicode profile, generator definitions, seed/replay records,
minimal sanitized regressions, comparison report, candidate commit/tree,
independent reviews, transition, and settlement.

## Outputs

- reusable Unicode/composed-token test model and property suite;
- held-checker comparison and optional separately gated correction proposal;
- Phase 40 candidate and transition or typed blocker/replan.
