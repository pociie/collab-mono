# Semantic Contribution Reconciliation Hook

## Trigger

Run this hook:

- before integrating multiple branches or worktrees;
- after conflict resolution;
- before calling a contribution superseded or stronger-current;
- after discovering a same-issue worktree outside the selected lineage;
- before pull-request creation or readiness promotion;
- after a refactor moves a previously reconciled target symbol.

Apply [Semantic Contribution Integration Governance](../core/semantic-contribution-integration-governance.md)
and the [Semantic Contribution Reconciliation Contract](../package/semantic-contribution-reconciliation/README.md).

## Discover

1. Freeze the integration base, target head, dirty manifests, and governing
   contract revisions.
2. Inventory active-lineage worktrees and same-issue, same-plan,
   same-integration-target, predecessor, orphaned, and retained contributions.
3. Record workspace-manager lineage and actual Git lineage separately.
4. Preserve full source commits, trees, blobs, tests, validation, and retained
   refs before retirement.

## Reconcile

1. Extract the problem, accepted outcome, non-goals, and stable invariants from
   inspectable evidence.
2. Map each invariant to the current owner module, target symbols, tests, and
   governing decisions.
3. Classify each target as absent, equivalent, strengthened, weakened,
   incompatible, or unverifiable.
4. Union orthogonal behavior and port missing semantic deltas against the
   current architecture.
5. Do not restore older helpers, exports, schemas, or storage shapes merely to
   make a patch apply.
6. Select one structured disposition and closed reason codes.
7. Record target commits, differences, validation, residual risk, and follow-up
   ownership.

## Validate

1. Run focused tests for every accepted invariant.
2. Re-run package and integration checks proportional to the affected semantic
   domains.
3. Verify target paths and tests at the candidate head.
4. Verify stronger-current claims have at least one observed source ref and
   target validation ref.
5. Run `check_semantic_contribution_reconciliation.py` on the packet.

## Decisions

- `ready`: every discovered contribution has a terminal disposition and every
  accepted invariant has target or decision evidence;
- `draft`: incomplete mappings are visible and remain inside a draft delivery;
- `blocked`: missing ownership, source evidence, or target mapping prevents safe
  integration.

`partially_ported` and `unresolved` cannot produce `ready`.

## Output

Record the packet ref, discovery scope, contribution matrix, invariant mapping,
conflict decisions, validation refs, residual risk, readiness state, and exact
next action. Do not include hidden reasoning, raw prompts, or sensitive content.
