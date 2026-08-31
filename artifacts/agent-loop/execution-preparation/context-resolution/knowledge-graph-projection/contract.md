# Knowledge Graph Projection Contract

## Purpose

`knowledge-graph-projection/v1` represents a deterministic, source-backed,
provider-neutral graph projection over canonical owner sources, reusable
knowledge, and maintained project projections. It preserves TextUnit, claim,
node, edge, context-facet, transformation, derived-view, query-profile, and
synchronization lineage needed for future graph retrieval or GraphRAG shadow
evaluation.

The graph is disposable retrieval infrastructure. It is not canonical
knowledge, an ontology authority, a truth oracle, a publication receipt, a
runtime context, or an execution permission.

## Three-layer Boundary

```text
canonical semantic and provenance layer
  -> deterministic graph projection
  -> optional model-derived communities, summaries, and embeddings
  -> task-specific query projection
```

Canonical Markdown, owner documents, source catalogs, and accepted claim IDs
remain source-of-truth inputs. Generated graph and vector artifacts are rebuilt
from their exact digests and may be discarded without data loss.

## Record Content

- one immutable source-catalog binding;
- claim- or stable-section-level TextUnits;
- typed nodes with canonical refs and context-facet refs;
- evidence-backed typed edges;
- origin for every node and edge: `explicit_authored`,
  `deterministic_derived`, or `model_inferred`;
- derived communities, reports, and embedding references;
- query-intent profiles with lexical or hybrid fallback;
- source changes, tombstones, affected closure, and rebuild disposition;
- `authorityEffect: none`.

## GraphRAG Compatibility

The portable mapping is intentionally smaller than a GraphRAG provider schema:

| Portable graph           | GraphRAG-compatible role |
| ------------------------ | ------------------------ |
| source document          | `Document`               |
| TextUnit                 | `TextUnit`               |
| typed node               | `Entity`                 |
| evidence-backed edge     | `Relationship`           |
| time-bound claim/facet   | `Covariate` candidate    |
| generated community view | `Community`              |
| generated summary view   | `Community Report`       |

A BYOG adapter may transform these records into provider tables. Provider
table names, workspaces, endpoints, model credentials, query dialects, raw
responses, and score semantics stay adapter-private.

GraphRAG claim extraction is not required. Canonical Claim IDs are preferred
over re-extracting claims from prose. Model-derived claims or edges enter as
separate candidates and require validation before query use.

## Origin And Precedence

1. `explicit_authored`: relation is present in a canonical source.
2. `deterministic_derived`: relation follows from a declared, repeatable rule.
3. `model_inferred`: relation is a generated hypothesis.

An inferred edge may supplement but cannot replace an explicit or deterministic
edge with the same typed endpoints. A generated community or report cannot
become a taxonomy parent, source owner, domain owner, or accepted claim.

## Query Intent Routing

| Intent                                | Candidate strategy  | Fallback          |
| ------------------------------------- | ------------------- | ----------------- |
| exact ID or current rule              | `catalog_lexical`   | `catalog_lexical` |
| entity and direct neighbors           | `graph_local`       | `hybrid`          |
| bounded multi-hop relation            | `graph_local`       | `hybrid`          |
| whole-corpus theme or gap             | `graph_global`      | `hybrid`          |
| exploratory entity plus broad context | `graph_exploratory` | `hybrid`          |

Routing is query planning, not authority. Low-evidence or stale paths must
abstain, fall back, or request context.

## Synchronization

Source freshness and graph synchronization remain separate. A current rebuild
cannot make a stale source current. A changed or removed source produces a
bounded affected closure across TextUnits, nodes, edges, and derived views.
Tombstones remain observable until every downstream projection is rebuilt or
explicitly retained under an owner policy.

## Deterministic Invariants

The checker verifies:

- stable unique IDs and complete local references;
- exact source-catalog and digest bindings;
- TextUnit-to-source and claim lineage;
- every active edge has source, TextUnit, or claim evidence;
- inferred edges do not duplicate or override higher-precedence edges;
- derived views reference inputs, method revision, digest, lossiness, and
  non-authority;
- tombstone and affected-closure consistency;
- every non-lexical query profile has a lexical or hybrid fallback;
- no provider-private, raw-content, sensitive, local-runtime, or authority
  fields; and
- top-level and derived `authorityEffect: none`.

## Validation

```sh
node artifacts/agent-loop/execution-preparation/context-resolution/knowledge-graph-projection/scripts/check_knowledge_graph_projection.cjs \
  artifacts/agent-loop/execution-preparation/context-resolution/knowledge-graph-projection/examples/knowledge-graph-projection.example.json

node artifacts/agent-loop/execution-preparation/context-resolution/knowledge-graph-projection/scripts/test_check_knowledge_graph_projection.cjs
```

## Promotion Boundary

Start with deterministic extraction from explicit Knowledge IDs, Claim IDs,
source tables, relationship sections, and links. Evaluate lexical/hybrid
retrieval against graph-local/global/exploratory retrieval on a representative
query corpus. Only then qualify a GraphRAG BYOG adapter or optional model
extraction.

Promotion requires unsupported-edge and orphan-node review, entity-resolution
error analysis, community-summary loss review, retrieval/grounding evaluation,
prompt/model/version binding, cost and latency, poisoning and privacy tests,
deletion propagation, migration/rollback, and owner acceptance.

## Relationships

- [Progressive Knowledge Acquisition Contract](../../../work/progressive-knowledge-research/contract.md)
- [Knowledge Store Projection Contract](../knowledge-store-projection/contract.md)
- [Knowledge Context Contract](../knowledge-context/contract.md)
- [RAG Knowledge System Lifecycle](../../../../knowledge/ai/rag-knowledge-system-lifecycle.md)
- [Progressive Knowledge Acquisition And Contextual Modeling](../../../../knowledge/operations/progressive-knowledge-acquisition-and-modeling.md)
