# Reusable Artifact Discovery Contract

## Purpose

This package provides a deterministic, report-only baseline for discovering and
selecting reusable loop-architecture artifacts for one functional requirement
and context budget. It operates on an explicit revision-bound catalog and does
not crawl arbitrary files, execute a skill, activate an agent, connect an MCP
server, or grant tool or work authority.

The baseline closes the gap between static registry navigation and a concrete,
testable selection mechanism. It uses hard admission before ranking, BM25-style
lexical retrieval, reciprocal-rank fusion, deterministic weighted set-cover,
dependency closure, and MMR-style diversity fill. Ranking is discovery
evidence, never truth, applicability, compatibility, or acceptance.

## Algorithm

1. Validate the catalog, request, stable identities, dependency graph, budgets,
   closed vocabularies, source containment, source existence, and byte digests.
2. Reject candidates outside allowed status, kind, or risk support before
   ranking.
3. Produce independent exact, lexical, and required-capability-coverage ranks.
4. Combine rank positions with reciprocal-rank fusion; raw score scales are not
   mixed.
5. Select required capability coverage with a deterministic weighted greedy
   set-cover heuristic, charging the full new dependency closure cost.
6. If any required capability remains unresolved, abstain from relevance and
   diversity fill; otherwise fill remaining budget with MMR-style selection.
7. Emit selected and omitted candidates, dependency closure, required and
   optional coverage, unresolved capabilities, algorithm revision, and exact
   input/report digests.

Tie breaking is stable by artifact ID. Reordering catalog entries cannot change
the result. Missing, cyclic, inadmissible, or unaffordable dependencies prevent
the dependent candidate from being selected.

## Records

- `reusable-artifact-catalog/v1`: stable reusable artifact identities and
  capabilities; this is a curated catalog, not a filesystem scan.
- `reusable-artifact-discovery-request/v1`: purpose, query, required and
  optional capabilities, hard filters, risk class, item and cost budgets, and
  diversity parameters.
- `reusable-artifact-discovery-report/v1`: deterministic selection evidence and
  coverage state with `authorityEffect: none`.

## Context Boundary

The report can inform `knowledge-projection/v1` or `execution-context/v1`, but
it is not either record. A context materializer must reread selected source
refs, verify their current digests, apply instruction and privacy admission,
and create a consumer-specific projection. This package never loads artifact
bodies into a prompt.

## Evaluation

```sh
python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/discovery/scripts/check_reusable_artifact_discovery.py \
  --catalog artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/discovery/vocabularies/reusable-artifact-policy.json \
  --request artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/discovery/examples/context-tool-memory-discovery-request.example.json \
  --pretty

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/discovery/scripts/test_reusable_artifact_discovery.py

python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/discovery/scripts/evaluate_reusable_artifact_discovery.py \
  --catalog artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/discovery/vocabularies/reusable-artifact-policy.json \
  --evaluation-set artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/discovery/fixtures/discovery-evaluation-cases.json \
  --pretty
```

The tests cover complete and partial capability coverage, hard admission,
dependency failure, budget exhaustion, deterministic replay, catalog-order
metamorphism, lexical retrieval, diversity, and no-authority output. Offline
fixtures do not establish live retrieval quality or promotion readiness.

## Promotion Boundary

The baseline remains `report_only`. A repository adapter may be proposed only
after representative query judgments measure eligible recall, required
capability recall, unsafe selection, dependency closure, stale selection,
latency, and budget use. Semantic retrieval or a model reranker starts as a
separate shadow candidate and cannot weaken hard admission or provenance.

## References

- [Algorithm Mechanism Assessment Contract](../../../assessment/engineering-evaluation/algorithm-mechanism-assessment/contract.md)
- [Knowledge Store Projection Contract](../../../execution-preparation/context-resolution/knowledge-store-projection/contract.md)
- [Runtime Context Discovery](../../../observation/runtime-context-discovery/runtime-context-discovery-governance-structure.md)
- [Task-context Knowledge Reuse](../../../../knowledge/operations/task-context-knowledge-reuse.md)
- [Algorithm and mechanism research](../../../../knowledge/sources/engineering-loop-algorithms-and-evaluation.md)
