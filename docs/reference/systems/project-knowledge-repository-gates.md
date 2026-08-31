# Project Knowledge Repository Gates

## Knowledge Identity

- Knowledge ID: `knowledge:system:project-knowledge-repository-gates`
- Knowledge type: `system`
- Status: `draft`
- Scope: `collab-mono publication, corpus admission, context assessment, and governance fitness for artifacts/knowledge and docs/reference`
- Owners: `knowledge publication, documentation governance, and context assessment owners`
- Tags: `knowledge-gate, publication, corpus-admission, context-assessment, fitness, migration`
- Last reviewed: `2026-08-20`
- Review cadence: `90 days or on knowledge contract, repository fitness, or gate promotion change`
- Content revision: `project-knowledge-repository-gates/v1-draft`
- Projection profile ref: `projection-profile:collab-mono:knowledge-repository-gates/v1`

## Summary

Collab-mono operates separate decisions for document placement, repository
fitness, source/corpus admission, Projection assurance, semantic context
readiness, shared publication, and phase acceptance. A pass at one boundary is
evidence for the next boundary; it never silently becomes the next decision or
an authority grant.

## Scope And Applicability

Apply this view to reusable pages, project-purpose reference Projections,
derived retrieval artifacts, and knowledge packets used for planning, design,
review, or future implementation. Runtime admission, provider operation, source
mutation, phase transition, merge, release, and deployment remain separately
owned.

## Composition Purpose

- Objective: `make repository and context gate semantics reconstructable without collapsing them into one score or status`
- Intended consumers and use: `knowledge authors, publication owners, planners, reviewers, and governance maintainers`
- Target refs and revisions: `knowledge governance, context assessment, store Projection, repository gate policy, and documentation fitness revisions`
- Risk class and failure concerns: `high; identity collision, copied ownership, stale/historical authority, private data, false strictness, and implicit phase authority`
- Context budget: `gate subject, digest, policy/checker revision, decision, reason codes, evidence, limitations, and waiver only`
- Work kind and phase: `documentation and decision_support during planning and validation`
- Required consumer capabilities: `source classification, knowledge assurance, privacy review, deterministic fitness, and publication ownership`

## Projection Binding

- Record kind: `knowledge-projection/v1` with downstream
  `knowledge-context-assessment/v1` where semantic readiness matters.
- Projection identity and revision policy:
  `projection:collab-mono:knowledge-repository-gates:<policy-revision>`.
- Authority policy and governing scope: Knowledge Governance, Governance
  Fitness Management, repository publication policy, and exact owner sources.
- Source snapshots: immutable loop contract and repository checker revisions.
- Phase view: placement, structural fitness, semantic assurance, readiness,
  publication, and phase-boundary evidence remain distinct sections.
- Integrity evidence: each machine record binds an exact digest; this page is a
  maintained human Projection profile.

## Knowledge Claims

| Claim ID                                | Origin  | Epistemic kind   | Project roles         | Source authority       | Normativity | Lifecycle/freshness | Overrideability | Statement                                                                                                                                                            | Confidence | Source/input refs                                                                |
| --------------------------------------- | ------- | ---------------- | --------------------- | ---------------------- | ----------- | ------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------- |
| `claim:project-gate:separate-decisions` | source  | fact             | constraint, interface | owner-document         | normative   | draft/current       | prohibited      | Structural fitness, knowledge assurance, semantic sufficiency, publication, phase acceptance, and execution admission are separate decisions.                        | high       | `source:knowledge-governance`, `source:phase-gate`, `source:gate-policy`         |
| `claim:project-gate:global-identity`    | derived | inference        | rule, risk            | not-applicable-derived | advisory    | draft/current       | owner-only      | Reusable and contextual-reference stores need one global ID inventory because the same identity cannot have two publication owners.                                  | high       | `source:knowledge-governance`, `source:boundary-fitness`                         |
| `claim:project-gate:strict-core`        | source  | decision-context | decision, procedure   | owner-document         | advisory    | draft/current       | owner-only      | Deterministic identity, index, privacy, and structural traceability may be strict for the owning repository while semantic truth and sufficiency remain report-only. | high       | `source:fitness-governance`, `source:gate-policy`                                |
| `claim:project-gate:no-authority`       | source  | fact             | constraint            | owner-document         | normative   | draft/current       | prohibited      | Every knowledge gate has `authorityEffect: none`; a sufficient context cannot publish a page, accept a phase, or admit an effect.                                    | high       | `source:knowledge-governance`, `source:assessment-contract`, `source:phase-gate` |

## Sources And Provenance

| Source ID                     | Authority      | Locator                                                                                                                                                  | Revision or observation | Supports                          | Limitations                                            |
| ----------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | --------------------------------- | ------------------------------------------------------ |
| `source:knowledge-governance` | owner-document | [Knowledge Governance](../../../artifacts/knowledge/governance/knowledge-governance.md)                                                                  | current candidate       | gate separation and non-authority | Provider-neutral; no repository-specific checker.      |
| `source:fitness-governance`   | owner-document | [Loop Governance Management](../../../artifacts/agent-loop/management/loop-governance-management/governance.md)                                          | current candidate       | rule lifecycle, waiver, rollback  | Does not choose local rule strength.                   |
| `source:phase-gate`           | owner-document | [Phase Acceptance Gate Governance](../../../artifacts/gates/phase-acceptance/phase-acceptance-gate-governance.md)                                        | current candidate       | phase acceptance separation       | Lifecycle gate, not a semantic context gate.           |
| `source:assessment-contract`  | owner-contract | [Knowledge Context Assessment Contract](../../../artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/contract.md) | v1 candidate            | semantic readiness                | Report-only and offline.                               |
| `source:gate-policy`          | owner-contract | [Knowledge repository gate policy](../../../artifacts/agent-loop/execution-preparation/context-resolution/policy/knowledge-repository-gate.policy.json)  | v1 candidate            | project rule strengths            | No hard-gate promotion selected.                       |
| `source:boundary-fitness`     | owner-contract | [Cross-store boundary fitness](../../../governance/documentation/knowledge-repository-boundary-fitness.mjs)                                              | current candidate       | global ID and migration inventory | Structural checker; cannot prove semantic duplication. |

## Reusable Knowledge Inputs

- `knowledge:governance:repository-policy`: publication assurance and storage boundary.
- `knowledge:operation:knowledge-catalog-corpus-lifecycle`: source/catalog/corpus/context separation.
- `knowledge:operation:knowledge-projection-contextualization`: Projection assurance and score-not-gate rule.
- `knowledge:operation:legacy-reference-projection-migration-review`: evidence-preserving legacy migration and independent-review separation.

## Selection And Transformation

The view selects exact owner contracts and project checkers, then maps their
different decisions without merging their vocabularies. No provider result,
runtime handle, prompt, absolute path, or mutable phase state is retained.

## Verification Record

- Decision: `revise`
- Verified by: `candidate author; independent knowledge-publication review pending`
- Method: `contract-to-checker trace, cross-store inventory, adversarial identity and semantic-gate comparison`
- Residual uncertainty: `legacy reference migration ordering and any future hard-gate promotion remain owner decisions`

## Evaluation And Feedback

Structural checker tests cover global identity collisions, index discovery, and
gate-policy strength. Offline assessment tests cover no-match, unavailable,
fallback, derived authority, privacy, score/confidence, historical plan,
stale/conflict, and normalization. False positives and legacy warnings feed a
change set or rule revision; they do not mutate pages automatically.

## Execution-context Boundary

A consumer may derive an Execution Context from the exact Projection only for a
declared gate review. It may order rule and evidence refs but must preserve every
blocking violation, warning, waiver, limitation, and `authorityEffect: none`.
Mutable receipts and runtime-private adapter details stay outside this page.

## Relationships

- [Project knowledge context operation](project-knowledge-context-operation.md)
- [Project knowledge retrieval baseline](project-knowledge-retrieval-baseline.md)
- [Knowledge Catalog And Retrieval Corpus Lifecycle](../../../artifacts/knowledge/operations/knowledge-catalog-corpus-lifecycle.md)

## Retrieval Cues

`knowledge gate`, `reference fitness`, `artifact knowledge`, `global knowledge
ID`, `publication gate`, `context sufficiency`, `strict vs report-only`, `gate
promotion`, `legacy reference migration`.

## Unknowns And Conflicts

Deterministic checks cannot prove semantic truth, actual reviewer independence,
or task applicability. Existing reference pages are in a compatibility window;
their missing Projection fields remain warnings until a bounded migration is
accepted. The 2026-08-20 baseline was 64 fields across 22 pages; the first
owner/source-ready candidate resolves 15 fields and intentionally retains 49.

## Invalidation And Refresh

Refresh when a knowledge contract, repository page template, source class,
fitness rule, waiver policy, assessment vocabulary, or hard-gate decision
changes.

## Non-Authority Boundary

This page cannot publish knowledge, resolve a duplicate automatically, select a
provider, accept a phase, admit execution, mutate source, or activate a hard
gate.

## Change History

- 2026-08-20: Added the project gate topology, rule-strength boundary, and
  cross-store identity model as a draft Projection.
