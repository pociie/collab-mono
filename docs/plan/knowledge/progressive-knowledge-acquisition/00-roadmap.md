# Progressive Knowledge Acquisition Roadmap

- Plan ID: `progressive-knowledge-acquisition`
- Plan status: `implementation-candidate-complete`
- Owner: `knowledge-architecture-publication-owner`
- Governing packages:
  - `artifacts/loop-architecture/package/progressive-knowledge-acquisition-contract`
  - `artifacts/loop-architecture/package/knowledge-graph-projection-contract`
- Canonical runtime state namespace:
  `.collab/memory/progressive-knowledge-acquisition/`

## Objective

Turn a requirement into an evolving, evidence-backed knowledge demand model;
discover the smallest useful local knowledge first; create explicit gaps when
coverage is partial, missing, stale, or conflicted; route only the selected gap
to bounded internal or external research; and revise the knowledge model without
making retrieval, classification, or generated graphs authoritative.

This roadmap orders the implementation. Each phase document is the executable
contract for that phase. Status in this file is planning history, not mutable
runtime state, phase acceptance, or promotion evidence.

## Structural Decision

The selected six-mode structure is `loop`: the request changes as evidence is
discovered, and the same bounded workflow must reassess competency questions,
classification, gaps, and stopping conditions. A nested `expert_pool` selects
one capability-distinct specialist per research task. Independent questions may
use `fan_out_fan_in` over separate expert-pool executions; one expert pool never
activates equivalent specialists in parallel.

Rejected candidates:

- `single_task`: cannot preserve evolving questions and model revisions;
- `pipeline`: useful inside one round, but insufficient as the outer structure;
- `orchestration`: not required until a runtime has genuinely independent
  questions, worker capability, fan-in evidence, and settlement responsibility.

## Phase Sequence

| Order | Phase                               | Contract                                                                                                  | Planned result                                                   |
| ----- | ----------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 0     | source and boundary qualification   | [phase-00-source-and-boundary-qualification.md](phases/phase-00-source-and-boundary-qualification.md)     | accepted-with-limitations research basis                         |
| 1     | domain model and rubric contract    | [phase-10-domain-model-and-rubric-contract.md](phases/phase-10-domain-model-and-rubric-contract.md)       | report-only checked contract                                     |
| 2     | reusable research loop              | [phase-20-research-loop-and-expert-pool.md](phases/phase-20-research-loop-and-expert-pool.md)             | reusable loop and operation skill                                |
| 3     | graph projection readiness          | [phase-30-graph-projection-readiness.md](phases/phase-30-graph-projection-readiness.md)                   | provider-neutral graph projection candidate                      |
| 4     | validation and adoption boundary    | [phase-40-validation-and-adoption.md](phases/phase-40-validation-and-adoption.md)                         | checked implementation candidate and explicit limitations        |
| 5     | Markdown context and bias operation | [phase-50-markdown-context-and-bias-operation.md](phases/phase-50-markdown-context-and-bias-operation.md) | reusable Markdown profiles, contextual facets, and bias controls |

## Plan-wide Invariants

- `artifacts/knowledge/**` remains the canonical reusable claim store.
- `docs/reference/**` remains a project-purpose composition, not a second
  canonical knowledge store.
- Disclosure depth, abstraction level, source authority, evidence strength,
  freshness, applicability, and context facets remain independent dimensions.
- Taxonomic `is_a`, structural `part_of`, realization, dependency, associative,
  and provenance relationships are not interchangeable.
- A cultural or linguistic facet is source-scoped and viewpoint-bound; it must
  not infer an essential property of a population.
- A generated graph, embedding, community, ranking, or summary has authority
  effect `none` and cannot overwrite an explicit authored relationship.
- A scalar score, weighted total, agent vote, or document count cannot
  compensate for a failed mandatory research criterion.
- External research is a gap response, not the default first step.
- Prompts, private reasoning, transcripts, secrets, raw provider responses, and
  mutable runtime handles remain outside tracked artifacts.

## Compatibility And Non-scope

The work is additive. Existing knowledge pages, context records, corpus
projections, agents, and loops remain valid. This plan does not install or run
GraphRAG, select a model or vector store, migrate Markdown to RDF, publish a
runtime context, dispatch agents, or promote report-only checks to hard gates.

## Validation Ladder

1. JSON Schema and deterministic package tests.
2. Knowledge page and local-link fitness.
3. Loop-package and agent-composition fitness.
4. Loop-architecture checks and repository fitness when cross-contract impact
   can be evaluated without overwriting concurrent work.
5. Independent semantic review before promotion or runtime adoption.

## Rollback And Stop

Stop on owner ambiguity, source-policy conflict, sensitive-data admission,
schema ownership duplication, unresolved mandatory evidence, dirty overlap with
another writer, or a proposal that makes generated retrieval data authoritative.
Rollback consists of removing only this additive candidate and retaining the
existing catalog, lexical retrieval, knowledge-context, and corpus projection
paths.
