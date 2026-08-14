# GitHub Issue Work Item Contract

## Purpose

This package defines a provider-neutral snapshot for reconciling GitHub work
items with live execution, immutable contributions, and human decisions.

The packet is discovered run evidence. Do not commit a mutable project backlog
into this common package. Context packages or temporary validation inputs may
instantiate the contract.

## Layout

```text
github-work-item-contract/
  README.md
  schemas/github-work-item-graph.schema.json
  templates/bounded-work-item.md
  examples/github-work-item-graph-example.json
  scripts/check_github_work_item_graph.py
  scripts/test_check_github_work_item_graph.py
```

## State Model

The graph separates:

- `domain`: one durable primary owning team and affected teams;
- `workCategory`: the dominant engineering lifecycle capability;
- `roleReadiness` and `roleAssignments`: accountable organizational roles for
  this exact work item;
- `githubState`: whether the durable conversation is open or closed;
- `workState`: backlog, blocked, ready, active, validating, accepted,
  integration-ready, integrated, completed, rejected, or superseded;
- `contributionState`: whether source evidence exists and whether it is fenced
  or reachable from the declared integration target;
- `authorityState`: bookkeeping-only, report-only, HITL required, bounded
  approval, or activated;
- `effects`: proposed, approved, or performed source-control, schema, runtime,
  Gateway, public-contract, provider, or external effects.

These values are intentionally not derived from GitHub labels or checkboxes.

## Required Invariants

1. Every non-root item links an existing parent.
2. Every dependency links an item in the same snapshot.
3. Parent and dependency graphs are acyclic.
4. `ready`, `active`, or `validating` items have no unresolved blocker.
5. Bounded slices name a coordinator, writer, validator, and integration owner.
6. Writer and validator identities differ for independently validated source.
7. V2 executable items name one primary domain team, one work category, a
   Domain Steward, a primary Delivery DRI, and at least one contributor.
8. V2 category-required and conditional roles are present before role readiness
   becomes `ready`; an exception names an explicit reference.
9. Review Partners differ from the primary DRI and every exact-candidate
   contributor.
10. Source-control delivery names an organizational Integration Owner;
    non-source provider/runtime/schema/public/external work names an Effect
    Owner.
11. An integration-ready item has an accepted candidate and runtime integration
    owner.
12. `integrated` names an integration evidence reference.
13. `activated` names an approved gate and an effect receipt.
14. A closed issue cannot describe active work.
15. An effect marked `approved` or `performed` has a current approved gate.
16. `candidate_accepted` never implies `integrated` or `activated`.

## Versioning

- `schemaVersion: 1` remains readable for existing snapshots and retains its
  original execution-owner checks.
- `schemaVersion: 2` adds `domain`, `workCategory`, `roleReadiness`, and
  `roleAssignments` to every item. Organizational roles supplement rather than
  replace `owners`, which continues to describe coordinator/writer/validator
  and runtime integration responsibility.

Use v2 for new work and migrate a v1 item only after current provider/source
evidence identifies its domain, category, and roles. Missing people remain
null with `unassigned` or `partial`; never fabricate an identity to satisfy the
contract.

## Checker

```sh
python3 artifacts/loop-architecture/package/github-work-item-contract/scripts/check_github_work_item_graph.py \
  --input <graph.json> --format markdown
```

Add `--strict` to exit non-zero when issues are found. The default remains
report-only. The checker reads only the supplied snapshot and does not access
GitHub or Orca.

## Reconciliation Boundary

GitHub connector reads, Orca CLI reads, and Git reads are performed by the
coordinator before constructing a packet. Sensitive values must be reduced to
opaque references or digests. The packet must not contain access tokens,
private reasoning, raw prompts, raw tool output, or external personal data.

The normalized packet digest may be attached to a HITL decision. If the issue
graph, target HEAD, governing contract, ownership, or gate status changes, the
old decision is stale.
