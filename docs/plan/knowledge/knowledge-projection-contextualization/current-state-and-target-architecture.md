# Knowledge Projection Current State And Target Architecture

## Record Status

- Observed: `2026-08-12`
- Baseline HEAD: `1e4989bc73700507052c1868bbcea8dbdd49a941`
- Predecessor candidate fingerprint:
  `ec7a94a307b2b9b91150237182531b6c7ce2f0e4f0afbedebed590adc7139435`
- Evidence class: planning analysis
- Authority effect: `none`

This document preserves the analysis used by the selected roadmap. It is not
architecture, task, phase-transition, publication, or runtime authority.

## Accepted Foundation

The predecessor plan established the reusable-store versus contextual-view
boundary, source-backed LLM/RAG guidance, multi-perspective evidence roles,
claim-level provenance, freshness, conflicts, transformations, budgets,
evaluation, safety, feedback, integrity, and a report-only
`knowledge-context/v2` checker. That foundation remains accepted.

## Completion Gap

The predecessor is complete for a bounded context packet, but not for an
explicit Projection architecture:

| Concern                   | Existing representation                    | Remaining gap                                                        |
| ------------------------- | ------------------------------------------ | -------------------------------------------------------------------- |
| task purpose              | objective, consumer, intended use, targets | work kind, phase, capabilities, output/decision class                |
| claim meaning             | fact, inference, procedure, observation    | separate reusable task-role taxonomy                                 |
| authority                 | source authority class and applicability   | normativity, overrideability, governing policy, resolution authority |
| transformation            | inputs, output digest, method, lossiness   | transformation kind, semantic effect, permission and review state    |
| derivation                | transformation lineage                     | first-class derived claim origin, rule, confidence, verification     |
| normalization             | possible in free-form method text          | explicit canonical-term mapping and vocabulary binding               |
| phase-specific use        | possible through intended-use prose        | explicit planning/execution/validation projection profile            |
| task view versus delivery | combined under composition and excerpts    | independent Projection and Execution Context records                 |
| utility                   | generic candidate score                    | component signals with scorer revision and non-authority rule        |
| contextualization policy  | distributed across governance and hooks    | one normative `MUST/SHOULD/MAY/MUST NOT` guideline                   |
| runtime proof             | examples and local checker                 | real producer, retriever, tokenizer, model, and corpus evidence      |

## Five Boundaries

### Canonical or owner sources

Accepted policy, architecture owner documents, ADRs, interfaces, schemas,
current implementation evidence, accepted work items, plans, and runtime
observations retain their existing authority. Their priority is
scope-dependent; there is no universal ordering that makes arbitrary task text
stronger than legal, security, or owner constraints.

### Reusable knowledge store

`artifacts/knowledge/**` owns sanitized, reusable statements and procedures
with stable identity, provenance, applicability, freshness, relationships,
uncertainty, and limitations. It does not copy mutable task state and does not
replace sources.

### Task knowledge projection

A Projection selects and transforms claims for a declared task semantic frame.
It records roles, normativity application, normalization, derivation,
conflicts, exclusions, unknowns, and evaluation. It may be durable or
ephemeral, but it never grants authority.

### Durable project view

`docs/reference/**` is a publication adapter for Projection results that are
project-specific and expected to remain useful across multiple work items.
Generated one-off contexts, prompts, transcripts, and mutable phase status do
not belong there.

### Execution context

An Execution Context selects, orders, and compresses a validated Projection for
one consumer capability and delivery budget. It retains projection identity,
digest, omissions, compression lineage, safety, and validation.

## Orthogonal Knowledge Dimensions

Do not overload one field with several meanings:

| Dimension        | Examples                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------- |
| epistemic kind   | `fact`, `inference`, `observation`, `procedure`, `decision_context`                         |
| knowledge role   | `constraint`, `rule`, `decision`, `rationale`, `example`, `evidence`, `interface`, `risk`   |
| source class     | owner document, primary external, work item, implementation, runtime observation, secondary |
| source authority | `owner_document`, `primary_external`, `work_item`, `runtime_observation`, `secondary`       |
| normativity      | `normative`, `advisory`, `informative`                                                      |
| lifecycle/use    | `draft`, `current`, `superseded`, `archived`, plus an explicit historical-use disposition   |
| lifecycle        | `draft`, `current`, `superseded`, `archived`                                                |
| applicability    | included targets, excluded targets, prerequisites, constraints, valid time                  |
| overrideability  | `prohibited`, `owner_only`, `allowed`                                                       |
| origin           | `source`, `derived`                                                                         |

## Projection Pipeline

1. Frame task semantics before retrieval.
2. Select candidates through direct relationships and declared retrieval
   strategies.
3. Filter stale, superseded, irrelevant, unsafe, duplicate, or wrong-scope
   candidates while retaining exclusion reasons.
4. Normalize terms through an owner vocabulary without rewriting sources.
5. Compose claims by task role and phase.
6. Derive only when a declared rule and source inputs justify an inference.
7. Resolve or preserve conflicts through a scoped authority policy.
8. Evaluate applicability, grounding, transformation fidelity, safety,
   privacy, freshness, budget, and unresolved unknowns.
9. Compress only after Projection validation and retain omissions.
10. Deliver a consumer-specific context, capture evidence, and route durable
    feedback through a change set.

## Authority Decision

Authority is multi-dimensional. A candidate score or fixed global source list
cannot decide it. Every material precedence decision must identify the
governing policy, scope, non-overridable constraints, owner, evidence, and
resolution. Explicit task requirements apply only inside those boundaries.

## Score Decision

Relevance, authority fit, applicability, freshness, redundancy, ambiguity, and
conflict risk may be retained as separately measured signals with scorer and
revision refs. They may rank candidates but cannot establish truth, override a
gate, or serve as acceptance authority. A single multiplicative utility score
is optional display evidence, not a normative decision.

## Migration Decision

- Preserve existing record kinds and meanings.
- Add new sibling record kinds rather than mutate v2.
- A legacy v2 adapter may emit a partial Projection and Execution Context only
  when copied fields are exact. Missing roles, phases, normativity, and
  derivation state remain unknown.
- New reference pages follow the Projection-aware template. Existing pages
  migrate when materially edited rather than through a broad rewrite.
- Begin report-only and retain explicit limitations until real producer and
  consumer evidence exists.

## Residual Limits

This slice can prove schema shape, local invariants, deterministic fixtures,
documentation placement, and compatibility. It cannot prove semantic truth,
retrieval quality, tokenizer accounting, model grounding, real latency or
cost, corpus freshness, production access control, or application effects.
