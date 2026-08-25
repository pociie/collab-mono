# Algorithm And Mechanism Engineering Bounded Baseline

## Selection

This plan is the executable phase contract for the bounded documentation and
reference-implementation slice selected on 2026-08-24. The user requested
functional-requirement analysis, sufficient source research, an
algorithm-introduction/evaluation rubric, and applied improvements under
`artifacts/loop-architecture` and `artifacts/knowledge`.

The six-mode pre-route selected a local one-owner `loop`: the work is iterative,
bounded, and report-only. The integration checkout already contains unrelated
and concurrent documentation changes, so this slice is additive and does not
rewrite shared context-tool-memory or plan-realization conformance contracts.

## Goal

Provide a reproducible way to decide where algorithms or mechanisms are
necessary, apply one bounded reusable-artifact discovery baseline, and evaluate
it without transferring execution, approval, acceptance, or risk authority.

## Inputs

- repository and loop architecture governance;
- existing engineering decision rubric, tool, context, memory, knowledge, and
  projection contracts;
- primary sources for algorithm engineering, retrieval, rank fusion, set-cover,
  diversity, property testing, AI TEVV, and idempotent retries;
- current repository artifact entry documents and their SHA-256 digests.

## Outputs

1. `algorithm-mechanism-assessment-contract`: closed schema, rubric vocabulary,
   representative assessments, deterministic checker, and tests.
2. `reusable-artifact-discovery-contract`: curated catalog, request contracts,
   deterministic discovery/report algorithm, safe abstention, examples,
   fixtures, tests, and offline evaluation.
3. `knowledge:source:engineering-loop-algorithms-evaluation`: source-backed
   claims, functional-requirement map, evaluation rubric, bias/authority limits,
   and unknowns.
4. artifact knowledge index and loop artifact registry entries.

## Validation And Acceptance Evidence

- closed-record positive and negative tests for mechanism assessment;
- representative, edge, negative, and adversarial discovery fixtures;
- deterministic replay and catalog-order metamorphic checks;
- hard status/risk admission, budget, dependency, cycle, missing dependency,
  capability coverage, and abstention checks;
- offline metrics reported separately: recall, precision, required capability
  recall, unsafe selection, dependency closure, and replay failure;
- knowledge repository fitness, loop registry fitness, formatting/link checks
  applicable to touched files.

No aggregate score is an acceptance oracle. Zero unsafe selection, complete
dependency closure for selected items, valid closed records, and
`authorityEffect: none` are noncompensatory gates for this reference slice.

## Exclusions And Successors

This phase does not implement a live filesystem crawler, embedding service,
model reranker, execution-context materializer, memory runtime, provider MCP
adapter, consensus protocol, or activation workflow. Those require separate
domain inputs, representative workload evidence, owner selection, isolated
implementation phases, and promotion decisions. The plan records ordering and
scope only; mutable runtime phase state remains outside `docs/plan/**`.
