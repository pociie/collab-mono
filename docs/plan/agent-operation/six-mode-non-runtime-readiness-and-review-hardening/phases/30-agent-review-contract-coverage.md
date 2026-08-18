# Phase 30: Agent-Review Contract Coverage

- Phase ID: `phase-30-agent-review-contract-coverage`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/six-mode-non-runtime-readiness-and-review-hardening/00-roadmap.md`
- Phase revision: `1`
- Owner: `agent-review-contract-owners`
- Predecessor phase: `phase-20-offline-routing-corpus-and-evaluation`
- Successor phase: `phase-40-observability-and-governance-readiness`
- Canonical state ref: `.collab/memory/six-mode-non-runtime-readiness-and-review-hardening/phase-30/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Add deterministic positive conformance coverage for every agent-review mode and
retain adversarial tests for ownership, topology, correction, capacity,
observability, assurance, and non-authority boundaries without running live
review pilots.

## Entry Gate

- Phase 20 is completed and this exact revision is ready;
- offline routing and architecture vocabulary is accepted and unchanged;
- the agent-review schema/checker candidate and required common metrics/joins are
  exact and digest-bound;
- product runtime and live worker pilots remain prohibited.

## Inputs And Evidence

- accepted agent-review architecture contract, loop, examples, and tests;
- accepted offline routing corpus and pattern compatibility evidence;
- reusable reviewer profiles, prompt contract, competence/assurance contracts,
  and common observability catalog;
- current accepted owner-separation and retry invariants.

## Owned Scope

- add valid deterministic cases for deterministic gate, single independent
  reviewer, multi-lens, evaluator-optimizer, panel quorum, and qualified
  assurance chain;
- test required primary/nested patterns, reviewer counts, aggregation, input,
  correction, assurance predecessors, and local/worker execution boundaries;
- retain candidate/reviewer/acceptance/integration owner separation;
- extend package documentation and the offline coverage matrix;
- bind model-backed cases to prompt-contract references without storing prompts.

## Non-Scope

- actual agent assignment, model/provider selection, live review, runtime
  capability probe, production calibration, finding acceptance, candidate
  mutation, integration, assurance issuance, or control transition.

## Allowed Task Kinds

- one `contract_coverage_writer` task;
- read-only `review_semantics`, `authority_boundary`, and `assurance_boundary`
  reviews after candidate freeze;
- one bounded correction per changed conformance fingerprint;
- one transition-only task after validation and settlement.

## Execution Contract

Generate positive records from one accepted base fixture through explicit
mode-specific transformations, recompute canonical integrity, validate with the
published schema/checker, and retain separate negative regressions. Generated
test records are fixtures, not runtime assignments or review evidence.

## Observation

Record review-mode, pattern, reviewer-count, aggregation, correction, assurance,
owner-separation, capability, metric/join, positive-case, and negative-case
coverage with synthetic/offline classification.

## Completion Contract

- every review mode has one accepted deterministic positive case;
- every mode-specific invariant has a retained positive or negative test;
- all common patterns remain compatible with the selected execution mode;
- no example self-asserts validation, acceptance, integration, or authority;
- prompt-contract refs are present for model-backed cases and no prompt material
  is tracked;
- package tests, links, offline coverage checker, exact-candidate independent
  review, and settlement are accepted.

## Stop Conditions

Stop on schema/checker divergence, invalid mode transformation, self-review,
owner aliasing, unbounded correction, assurance bypass, runtime claim, prompt or
private-content leakage, or exhausted retry limits.

## HITL Conditions

Require HITL for a new review mode, changed quorum/assurance policy, authority or
privacy exception, residual-risk acceptance, or removal of an accepted
compatibility invariant.

## Worker Settlement

Do not transition while a generated fixture revision, test, review, correction,
terminal, or evidence projection is live, pending, unknown, or divergent.

## Validation

Run agent-review schema/checker tests and examples, offline evaluation tests,
loop package/skill/link checks, plan checks, `git diff --check`, and `npm run
fitness` against one exact candidate.

## Retry And Replan

Allow one correction per changed mode, schema, checker, fixture, authority,
assurance, or link fingerprint. Two identical rejections close that case; three
phase rejections require replan and HITL.

## Blocked External Policy

Record unavailable reviewer capability or assurance owner evidence as an
offline limitation. Do not fabricate runtime eligibility or dispatch another
reviewer for an unchanged blocker.

## Transition And Successor

Make Phase 40 ready only from accepted full review-mode coverage, exact candidate
identity, independent review, and resource settlement. Do not select the held
agent-review runtime-calibration Phase 20.

## Rollback

Return to the accepted Phase 20 corpus and predecessor agent-review package,
preserve failing fixtures, and supersede only the rejected coverage revision.

## Evidence

Evidence includes generated positive-case identities, negative regression
results, coverage matrix, contract/prompt/assurance digests, candidate
commit/tree, review, transition, and settlement receipts.

## Outputs

- complete offline agent-review mode coverage;
- extended deterministic regression suite and documentation;
- review/architecture coverage matrix;
- Phase 30 transition or typed blocker/replan record.
