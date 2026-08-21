# Project Knowledge Operation Hardening Roadmap

- Plan ID: `project-knowledge-operation-hardening`
- Plan status: `planned`
- Owner: `unassigned; required capability roles are project-knowledge-context-and-module-architecture-owners`
- Governing package: `artifacts/loop-architecture/package/harness-phase-contract`
- Accepted input commit: `unselected; baseline observation used 3654f42ee903f703cd3b08aa76855ce5a88cd6c9`
- Canonical state namespace: `.collab/memory/project-knowledge-operation-hardening/`
- Authority effect: `none`
- Runtime integration: `not selected; prohibited until a later explicit runtime phase`

## Objective

Align reusable knowledge, project reference projections, derived retrieval
corpora, and agent filesystem consumption without treating a search provider or
historical plan as domain knowledge or authority. Establish source admission,
freshness, provenance, evaluation, and consumer evidence before any runtime
refactor or provider migration.

This roadmap is ordering context only. It is not selected, and no phase is
active. Mutable attempts, assignments, fingerprints, observations, acceptance,
and transitions belong in the canonical state namespace after an authorized
activation.

## Phase Sequence

| Order | Phase                                             | Contract                                                                                                                | Plan status |
| ----: | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------- |
|    10 | source taxonomy and repository admission          | [10-source-taxonomy-and-corpus-admission.md](phases/10-source-taxonomy-and-corpus-admission.md)                         | planned     |
|    20 | catalog, projection, and generated-artifact model | [20-catalog-projection-and-artifact-model.md](phases/20-catalog-projection-and-artifact-model.md)                       | planned     |
|    25 | anti-corruption and context assessment contract   | [25-knowledge-anti-corruption-and-context-assessment.md](phases/25-knowledge-anti-corruption-and-context-assessment.md) | planned     |
|    30 | offline retrieval and sufficiency evaluation      | [30-offline-retrieval-and-sufficiency-evaluation.md](phases/30-offline-retrieval-and-sufficiency-evaluation.md)         | planned     |
|    35 | repository gate integration and promotion         | [35-knowledge-repository-gate-integration.md](phases/35-knowledge-repository-gate-integration.md)                       | planned     |
|    37 | legacy reference Projection migration             | [37-legacy-reference-projection-migration.md](phases/37-legacy-reference-projection-migration.md)                       | planned     |
|    40 | agent consumption and runtime-refactor readiness  | [40-agent-consumption-and-runtime-refactor-readiness.md](phases/40-agent-consumption-and-runtime-refactor-readiness.md) | planned     |

Only a digest-bound transition may make the exact successor revision ready.
Checker success, document creation, a worktree card, or a retrieved result does
not advance the roadmap.

## Current Prework Classification

The coexisting Phase 35 gate/checker candidate, Phase 37 migration candidate,
and Phase 40 consumption/readiness candidate are preparation against planned
contracts only. Their presence together does not prove predecessor entry,
ordered execution, transition, acceptance, or phase completion. All seven
phases remain `planned`, no canonical phase is selected, and runtime work stays
excluded.

## Architecture Decision

The current preparation resolves to a single-owner pipeline because source
classification, catalog semantics, evaluation, and readiness are dependent
contracts with shared definitions. A selected phase may use read-only
source/applicability/privacy reviewers after an immutable candidate exists, but
one publication owner owns every shared target bundle.

The target semantic flow is:

```text
owner sources + reusable claims + project projections
                 -> admitted catalog snapshot
                 -> derived corpus/index
                 -> provider-neutral retrieval observation
                 -> task Projection / Execution Context
                 -> semantic context assessment
```

Domain language is limited to knowledge requirement, claim selection/exclusion,
applicability, conflict, freshness, context sufficiency, and continue/stop
rationale. Provider, query mode, endpoint, corpus workspace, index/storage, and
model details remain adapter/composition metadata.

## Plan-Wide Scope Fence

Phases 10 through 40 are non-runtime contract, documentation, deterministic
fixture, checker, and offline evaluation work. They may plan a later runtime
refactor but must not edit `apps/**`, production composition, provider service,
environment, deployment, active manifest/corpus, or `.collab/memory` projection.

The future runtime refactor is not an executable phase of this roadmap. It
requires a new owner-selected plan after Phase 40 produces an accepted readiness
decision.

## Cross-Phase Invariants

1. Searchability, relevance, truth, applicability, normativity, authority, and
   freshness remain separate properties.
2. `artifacts/knowledge` publishes portable claims; `docs/reference` publishes
   project-purpose projections; `docs/plan` is historical unless selected.
3. A corpus/index is derived and replaceable; every item traces to an admitted
   source revision and deletion/supersession rule.
4. Retrieved text and derived hints are untrusted evidence and cannot grant
   work, phase, tool, publication, acceptance, or external-effect authority.
5. Agent instruction, tracked files, ignored/local worktree files, runtime
   memory, and retrieval results remain distinct channels.
6. Runtime/provider work remains closed until independent review accepts an
   exact non-runtime readiness candidate.
7. Structural fitness, knowledge assurance, semantic sufficiency, publication,
   phase acceptance, and execution admission are distinct decisions with no
   implicit authority propagation.
8. Gate results bind exact subjects, policy/checker revisions, reason codes,
   evidence, limitations, and `authorityEffect: none`; one aggregate score never
   overrides a non-compensatory blocker.

## Plan-Wide Completion Contract

- source classes, precedence, exclusions, freshness, conflict, privacy, and
  deletion are machine-checkable;
- artifact/reference identities are globally unique, indexes are bidirectional,
  and legacy Projection/publication gaps remain visible during migration;
- catalog, Projection, corpus, index, and generated-output ownership are explicit;
- provider-neutral need, retrieval observation, and semantic assessment records
  distinguish packet assurance from `sufficient | insufficient | blocked | unknown`;
- a versioned offline dataset validates source/claim coverage, stale/conflict
  handling, sufficiency, continue/stop, and provider-neutral normalization;
- repository rules have explicit report-only/strict promotion, waiver, rollback,
  and false-positive evidence instead of inheriting one undifferentiated gate;
- legacy reference pages are migrated by owner/source readiness, unresolved
  warnings remain visible, and the author cannot issue independent acceptance;
- Codex/Orca/other agent consumption expectations are captured without retaining
  runtime-private data;
- a Phase 40 decision either recommends a bounded runtime-refactor plan or
  records a typed blocker; it does not implement or activate runtime changes;
- all candidates have exact digests, independent review, link/format/fitness
  receipts, and settled resources.

## Validation Ladder

Run changed-document format and strict links first, then artifact/reference
knowledge fitness and relevant contract tests, then phase-plan validation and
repository fitness. Later checker/package phases add their focused unit and
adversarial tests before wider gates.

## Stop, Replan, And Rollback

Stop on source-owner ambiguity, overlapping shared-file ownership, private data
admission, authority widening, runtime path mutation, untraceable corpus item,
unknown candidate digest, or unavailable independent review. Repeating the same
fingerprint follows the phase retry/replan policy rather than creating an
equivalent Task.

Rollback supersedes or removes only the unaccepted candidate surface while
preserving dated observations, rejected evidence, and owner sources. Never
rewrite history or delete runtime/worktree state to make a plan appear settled.
