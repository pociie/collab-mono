# Phase 10: Domain Model And Rubric Contract

## Entry Gate

Phase 00 has established source applicability, current contract owners, and the
non-authority boundary.

## Owned Scope

- Define `ResearchGoal`, `CompetencyQuestion`, `KnowledgeDemand`,
  `KnowledgeNode`, `KnowledgeGap`, `ResearchTask`, `Evidence`, `Claim`, and
  `KnowledgeModelRevision`.
- Define disclosure, abstraction, context, coverage, evidence, freshness, and
  lifecycle vocabularies.
- Define a non-compensatory research rubric and deterministic reference checks.

## Completion Contract

- A versioned provider-neutral schema and example resolve all internal refs.
- `is_a` stays within one abstraction level; cross-level relationships use
  realization, implementation, dependency, or provenance types.
- Each material context facet has a scheme, value, source, scope note, and
  confidence; temporal applicability is explicit when applicable.
- Every external research task originates from a classified gap.
- Every `expert_pool` route has at least two candidates, exactly one selected
  capability, selected reason, and rejected reasons.
- Mandatory rubric failure cannot yield `continue` or `sufficient`.

## Validation

Run the package example checker and positive/negative tests. Validate forbidden
scalar scoring, unresolved references, invalid expert-pool selection, missing
gap provenance, and unsafe cultural-facet generalization.

## Retry And Replan

One bounded correction is allowed per unchanged checker fingerprint. Replan on
duplicate ownership with an existing knowledge-context, rubric, or corpus
contract.

## Successor And Rollback

Successor: Phase 20. Roll back by leaving the contract report-only and retaining
the current knowledge-context contract as the only consumer-facing packet.
