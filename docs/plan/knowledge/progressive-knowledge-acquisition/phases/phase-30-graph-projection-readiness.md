# Phase 30: Graph Projection Readiness

## Entry Gate

Canonical claims, context facets, typed relationships, source lineage, and
model revisions can be represented independently of a graph provider.

## Owned Scope

- Define a derived semantic/provenance graph projection.
- Preserve canonical source, claim, TextUnit, node, edge, context-facet, and
  transformation identity.
- Distinguish explicit authored, deterministic derived, and model-inferred
  graph material.
- Define a future GraphRAG compatibility profile without installing or
  activating GraphRAG.

## Completion Contract

- Every edge resolves to nodes and at least one evidence or source TextUnit.
- Model-inferred edges cannot replace explicit or deterministic edges.
- Generated communities and summaries remain derived and non-authoritative.
- Tombstones and source-digest changes identify affected nodes, edges, and
  downstream rebuild requirements.
- Direct, local/multi-hop, global/community, and exploratory query intents have
  separate routing candidates and a lexical/hybrid fallback.

## Validation

Run schema/checker tests for missing provenance, orphan edges, duplicate stable
IDs, invalid origin precedence, stale source binding, and authority expansion.

## Retry And Replan

Rebuild only the source-change closure when explicit digests change. Replan if
provider compatibility would require canonical Markdown, claim identity, or
access policy to depend on provider-specific fields.

## Successor And Rollback

Successor: Phase 40. Roll back by discarding the graph projection and continuing
to use the current source catalog and corpus projection.
