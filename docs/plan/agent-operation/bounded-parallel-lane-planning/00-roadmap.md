# Bounded Parallel Lane Planning Roadmap

## Objective

Extend the reusable issue-worktree orchestration loop so a coordinator derives
parallel lanes from an explicit component inventory and schedules only the
waves that fit ownership, review, integration, context, and worker budgets.
Preserve report-only authority: the plan describes Dispatches and worktree
placement but does not create either one.

## Governing References

- `AGENTS.md`
- `docs/operations/agent-workflow.md`
- `artifacts/loop-architecture/core/pre-route-workflow-resolution.md`
- `artifacts/loop-architecture/core/distributed-work-coordination-governance.md`
- `artifacts/loop-architecture/core/plan-execution-efficiency-governance.md`
- `artifacts/loop-architecture/core/semantic-contribution-integration-governance.md`
- `artifacts/agent-loop/operation/issue-worktree-orchestration/loop.yaml`

## Phase Order

1. [Inventory and topology](phases/10-inventory-and-topology.md)
2. [Contract and deterministic planner](phases/20-contract-and-planner.md)
3. [Composition, validation, and delivery](phases/30-composition-validation-delivery.md)

Phase 2 depends on accepted Phase 1 evidence. Phase 3 depends on a stable Phase
2 contract and focused test result. Parallel work is limited to read-only
evidence lanes until exact write and semantic-conflict ownership is settled.

## Completion Boundary

The roadmap is complete when the reusable loop, coordinator profile, planning
skill, operational reference, curated knowledge page, regression fixtures, and
semantic reconciliation evidence agree on one bounded planning contract and
PR #68 contains a validated candidate. Runtime worker creation and product
runtime enforcement remain outside this roadmap.
