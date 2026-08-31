# Knowledge Store Projection Contract

## Purpose

This provider-neutral package represents a discoverable source catalog, a
derived retrieval-corpus Projection, and the synchronization observation between
them. It keeps canonical sources, reusable knowledge, project-purpose views,
historical plans, generated artifacts, and runtime-private material distinct
without selecting a Markdown layout, vector database, graph store, embedding
model, query dialect, endpoint, or provider workspace.

It does not retrieve content, build or mutate an index, publish a source,
choose authority, accept semantic truth, advance a phase, or authorize runtime
or external effects.

## Record Kinds

- `knowledge-source-catalog/v1`: immutable source identities, revisions,
  classifications, admission dispositions, and catalog integrity.
- `knowledge-corpus-projection/v1`: admitted source-to-derived-item lineage,
  transformations, access/deletion treatment, exclusions, and Projection
  integrity.
- `knowledge-corpus-sync-observation/v1`: separate source freshness and
  Projection synchronization state, tombstones, missing inputs, and a
  report-only recommendation.

## Source Classes

| Source class         | Default corpus posture   | Meaning                                                                         |
| -------------------- | ------------------------ | ------------------------------------------------------------------------------- |
| `owner_source`       | purpose-bound            | Current architecture, policy, interface, decision, or observation owner         |
| `reusable_knowledge` | admissible               | Portable source-backed claims under a reusable store                            |
| `project_projection` | admissible with binding  | Maintained project-purpose Projection with owner-source lineage                 |
| `historical_plan`    | excluded for current use | Planning history; admitted only for declared historical analysis or fixture use |
| `generated_artifact` | excluded as a source     | Rebuildable output, report, cache, corpus, or index                             |
| `runtime_private`    | prohibited               | Mutable session, assignment, prompt, handle, secret, or private worktree state  |

Directory location is evidence for classification, not authority. A source is
admitted only through a revision-bound policy decision.

## Projection And Synchronization Invariants

1. Every corpus item resolves to one admitted catalog source and preserves its
   source revision and digest.
2. Excluded, quarantined, generated, and runtime-private sources never
   materialize as corpus items.
3. Transformations declare method revision, input/output digests, lossiness,
   assumptions, limitations, and access/deletion treatment. `accessClass` may
   be equally or more restrictive than source sensitivity, never less. The
   opaque `accessPolicyRef` cannot weaken the normalized `accessClass` used by
   this portable checker.
4. Provider-specific index, endpoint, query mode, workspace, model, score, and
   raw-response metadata stay outside portable records.
5. Source freshness and Projection synchronization are separate axes. A fresh
   rebuild cannot make a stale or inapplicable source current.
6. Supersession, deletion, revocation, sensitivity change, and access change
   remain visible as tombstones or rebuild requirements. A source named by a
   sync tombstone cannot retain any corpus item associated with that source,
   and every item marked `tombstone` must have its source named by the same sync
   observation.
7. Every record has `authorityEffect: none`.

## Check

```sh
python3 artifacts/agent-loop/execution-preparation/context-resolution/knowledge-store-projection/scripts/check_knowledge_store_projection.py \
  --catalog artifacts/agent-loop/execution-preparation/context-resolution/knowledge-store-projection/examples/knowledge-source-policy.example.json \
  --projection artifacts/agent-loop/execution-preparation/context-resolution/knowledge-store-projection/examples/knowledge-corpus-projection.example.json \
  --sync artifacts/agent-loop/execution-preparation/context-resolution/knowledge-store-projection/examples/knowledge-corpus-sync-observation.example.json \
  --strict
```

The checker rejects closed-schema violations before it scans every nested
string value for provider/query/workspace/storage-private, sensitive,
runtime-private, secret-shaped, and local-path content, then enforces
cross-record lineage, access, and all-items-per-source tombstone invariants. It
performs no filesystem discovery,
source read, publication, corpus generation, provider call, index mutation, or
authority transition. Its output is report-only.

## Promotion Boundary

Schema, identity, lineage, privacy, and forbidden-source rules may become
strict for an owning repository after migration and false-positive review.
Semantic truth, source applicability, freshness adequacy, and corpus usefulness
remain separately evaluated. Promotion follows Governance Fitness Management
and requires an owner, bounded scope, evidence, rollback, waiver, and accepted
rule revision.
