# Knowledge Context Contract

## Purpose

This provider-neutral package represents the knowledge a loop discovered and
selected for one task, plus proposed changes to a knowledge store. It supports
search, bounded context composition, cross-session/worktree handoff, and safe
add/update/supersede/archive workflows without binding common architecture to
`docs/reference/**`, GitHub, Orca, a vector database, or an LLM provider.

It does not retrieve or write content, decide work scope, accept a claim,
reserve a worktree, mutate an issue, or authorize an external effect.

## Guaranteed Local References

- [Knowledge Governance](../../core/knowledge-governance.md)
- [Knowledge Discovery Hook](../../hooks/knowledge-discovery.md)
- [Knowledge Change Publication Hook](../../hooks/knowledge-change-publication.md)
- [Shared Document Publication Governance](../../core/shared-document-publication-governance.md)
- [Knowledge Vocabulary](vocabularies/knowledge-vocabulary.json)

Project pages, store indexes, issues, plans, runtime observations, and provider
search results are discovered evidence. They are never guaranteed by this
package.

## Record Kinds

- `knowledge-context/v1`: one query, catalog snapshot, selected item metadata,
  source-backed claims, composition rationale, exclusions, and unknowns.
- `knowledge-change-set/v1`: optimistic knowledge operations, exact targets,
  source refs, conflict domains, and publication/validation state.

## Layout

```text
knowledge-context-contract/
  README.md
  schemas/
    knowledge-context.schema.json
    knowledge-change-set.schema.json
  vocabularies/
    knowledge-vocabulary.json
  examples/
    task-context.example.json
    knowledge-change-set.example.json
  scripts/
    check_knowledge_contract.py
    test_check_knowledge_contract.py
```

## Role Separation

| Role              | Owns                                                             | Must not own                      |
| ----------------- | ---------------------------------------------------------------- | --------------------------------- |
| retriever         | catalog snapshot, candidates, source reads                       | task scope or publication         |
| composer          | bounded selection, exclusions, unknowns, packet digest           | claim truth or acceptance         |
| author            | private draft and change-set proposal                            | shared target mutation            |
| validator         | source, freshness, privacy, relationship, and replacement review | content repair or publication     |
| publication owner | target claim, base-drift reconciliation, adapter write, receipt  | implicit work or effect authority |

## Context Invariants

1. The repository target and catalog snapshot are immutable full identities.
2. Selected IDs equal the materialized item IDs and `totalItems`.
3. Every fact or observation claim cites a source present in the same item.
4. `exclude_stale` composition contains no stale selected item.
5. Content refs use portable locators and `sha256:` digests.
6. Exclusions and unknowns remain visible; context-size pressure never turns
   omitted material into falsehood.
7. `authorityEffect` is always `none`.

## Change-Set Invariants

1. `add` has no expected target digest; update/supersede/archive does.
2. `supersede` names a different replacement knowledge ID.
3. Every operation has sources, exact conflict domains, an author assignment,
   and an opaque worktree evidence ref.
4. Published changes name a target claim, independent validator, publication
   owner, and receipt; authoring and validation identities differ.
5. Catalog and target drift require recomposition, not overwrite.
6. Publication state has no authority effect outside the knowledge store.

## Check

```sh
python3 artifacts/loop-architecture/package/knowledge-context-contract/scripts/check_knowledge_contract.py \
  --context <knowledge-context.json> \
  --change-set <knowledge-change-set.json> \
  --format markdown
```

The checker is deterministic and report-only. It reads supplied JSON only and
performs no store lookup, filesystem mutation, Git operation, provider request,
index update, or authority transition. Use `--strict` to fail on warnings.

## Governance And Guardrails

- Keep store adapters in composition; do not add provider details to the
  contract.
- Keep detailed project prose in its owning knowledge store, not this package.
- Carry only bounded claims and metadata needed for the task.
- Never store raw prompts, private reasoning, credentials, unredacted output,
  personal data, terminal handles, absolute paths, or replayable approvals.
- Begin automated ranking and freshness checks report-only; promote separately.
