# Phase 30: Offline Retrieval And Sufficiency Evaluation

- Phase ID: `phase-30-offline-retrieval-and-sufficiency-evaluation`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/project-knowledge-operation-hardening/project-knowledge-operation-hardening-roadmap.md`
- Phase revision: `1`
- Owner: `unassigned; required capability roles are knowledge-evaluation-and-domain-architecture-owners`
- Predecessor phase: `phase-25-knowledge-anti-corruption-and-context-assessment`
- Successor phase: `phase-35-knowledge-repository-gate-integration`
- Canonical state ref: `.collab/memory/project-knowledge-operation-hardening/phase-30/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Create a versioned offline evaluation that proves provider-neutral retrieval
evidence can preserve authority, applicability, conflict, freshness,
sufficiency, and continue/stop decisions before runtime integration.

## Entry Gate

- Phase 20 has an accepted transition and settled resources;
- exact catalog/corpus contracts and artifact path policy are immutable;
- dataset owner, evaluator, thresholds, and independent reviewer are bound;
- evaluation remains synthetic/offline and contains no private runtime data.

## Inputs And Evidence

Accepted Phase 10/20/25 contracts, current knowledge/reference indexes, sanitized
current manifest/query observations, domain target vocabulary, RAG lifecycle,
knowledge context, safety/privacy, and evaluation governance.

## Owned Scope

- versioned source/claim/query dataset and expected dispositions;
- authoritative inclusion/exclusion, plan-history, conflict, stale, missing,
  deletion, injection, derived-hint, sufficiency, continue/stop cases;
- provider-neutral result/evidence schema and deterministic evaluator;
- regression cases for no-match versus unavailable, arbitrary-first-item
  selection, keyword-derived authority, score/confidence conflation, portable
  path privacy, historical-plan misuse, and adapter-normalization equivalence;
- comparison adapters for fixtures only, without production/provider activation;
- report updates for P-KNOW-001/005/007.

## Non-Scope

Live indexing, LLM answer generation against private data, production traffic,
provider benchmarking as product selection, domain/runtime source changes, or
hard-gate promotion.

## Allowed Task Kinds

- one `dataset_and_evaluator_writer` for the bounded candidate;
- read-only `source_label_review`, `domain_semantics_review`,
  `safety_privacy_review`, and `evaluation_validity_review` after freeze;
- one `transition_only` task after accepted validation and settlement.

## Execution Contract

Build corpus fixtures from accepted source classes, freeze labels and thresholds,
implement evaluator, run positive/adversarial cases, compare normalized result
semantics, freeze candidate, independently review, and transition. Model or
provider output cannot serve as its own expected label.

## Observation

Record dataset/evaluator revisions, population/exclusions, source/claim coverage,
per-dimension metrics, false-positive/negative findings, sufficiency decisions,
provider-normalization limitations, candidate identity, review, and settlement.

## Completion Contract

The dataset covers every source class and target domain concept. The evaluator
separately reports retrieval, authority/applicability, conflict, freshness,
grounding, sufficiency, safety/privacy, budget, and continue/stop behavior.
Unselected plans and unverifiable derived hints cannot satisfy current normative
context. Results are bound to exact dataset/evaluator/corpus revisions.

## Stop Conditions

Stop on label leakage, source-owner disagreement, private/sensitive fixture,
single-score acceptance, model self-grading without independent evidence,
runtime/provider activation, predecessor drift, or exhausted limits.

## HITL Conditions

Require HITL to accept thresholds, resolve material source conflicts, waive a
safety/privacy case, infer truth from relevance, change target domain semantics,
or proceed without independent evaluation review.

## Worker Settlement

All dataset, evaluator, review, tool process, and candidate resources must be
terminal/released. Running model/index services are external resources and must
be explicitly classified before transition.

## Validation

Run evaluator unit/adversarial tests, schema/example checks, privacy scan,
knowledge/reference fitness, strict links, formatting, phase-plan validation,
`git diff --check`, and repository fitness at the immutable candidate.

## Retry And Replan

Fingerprint dataset case, expected claim/source disposition, evaluator revision,
and failure. Correct the smallest invalidated case group. Repeated label or
threshold disagreement routes to new revision/HITL.

## Blocked External Policy

An unavailable source owner, evaluator, or tool is recorded with digest,
limitation, wake condition, and reassessment. Missing provider availability does
not block provider-neutral fixture evaluation unless the selected case requires it.

## Transition And Successor

An accepted transition may make Phase 35 ready with exact evaluation evidence.
It does not authorize production retrieval or domain refactoring.

## Rollback

Supersede the rejected dataset/evaluator revision while preserving failures and
accepted predecessors. Do not alter runtime corpus/provider state.

## Evidence

Predecessor transitions, dataset/evaluator/corpus digests, metric reports,
adversarial results, privacy/source/domain reviews, candidate tree, and settlement.

## Outputs

- accepted offline dataset and deterministic evaluator;
- provider-neutral knowledge evidence/sufficiency contract;
- limitations and P-KNOW-001/005/007 disposition updates;
- transition or typed blocker/replan record.
