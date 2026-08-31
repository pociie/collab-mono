# Architecture Compatibility

## Resolution Order

1. Read primary and nested patterns from the selected workflow candidate.
2. Read context-defined architecture fields from the active package or plan.
3. Resolve known ids through `architecture-adapters.json`.
4. Normalize quorum, veto, review-only, monitoring, routing, approval, and
   context dispatch labels as aggregation or contribution capabilities.
5. For an unknown inferred pattern, require an extension adapter.
6. Apply the resulting adapter stack from leaf to root.

## Common Patterns

| Pattern                 | Delivery gate                                                 |
| ----------------------- | ------------------------------------------------------------- |
| pipeline                | dependency order and terminal output retain upstream refs     |
| fan-out/fan-in          | required inputs plus aggregation, quorum, veto, or owner rule |
| expert pool             | route evidence plus selected specialist output and fallback   |
| generator-validator     | accepted revision inside the revision budget                  |
| supervisor              | frozen dynamic task set plus truthful supervisor synthesis    |
| hierarchical delegation | leaf to subtree to parent synthesis with authority chain      |

Coordinator-only execution uses one assignment and owner decision. It must not
create decorative parallel evidence.

## Extension Adapter

An inferred architecture that cannot use a common adapter must declare:

- unique adapter and pattern ids;
- `extendsPatternId`;
- dependency shape and completion unit;
- contribution kinds and aggregation rule;
- decision and commit authority;
- partial-completion and disagreement policy;
- recovery scope;
- required evidence and metric aggregation;
- `inferredFromRefs` pointing to the artifacts that justify it.

Prefer extending the nearest common pattern over creating a standalone pattern.
Do not register aliases whose only difference is role naming.

Store context extensions in `delivery-architecture-adapters.json` with an
`adapters` array. Validate the file with
`schemas/architecture-adapter-set.schema.json`. The deterministic checker
discovers this convention under `artifacts/`; use `--extension-registry` for a
session-local candidate that has not been published into an artifact package.

## Nested Patterns

Each inner layer produces an accepted output ref for its parent. The parent may
aggregate that ref but cannot erase inner rejection, dissent, non-selection, or
failure. When an inner layer changes, recover and revalidate the smallest
affected branch, revision, task, or subtree, then replay parent aggregation.

## Context-Specific Modes

Normalize dispatch modes by what they contribute:

- `serial-first`, `parallel-safe`: source change when they hold write claims;
- `read-only-review`: finding or validation;
- `monitor`: monitoring observation;
- route, approval, negotiation: decision or interruption evidence.

These labels do not grant source-control authority.

## Unresolved Result

Return `delivery_unresolved` when required semantics cannot be derived. Record
the missing fields and evidence refs, do not commit, and route the finding to
pre-route workflow resolution. An unfamiliar pattern name alone is not a
failure.
