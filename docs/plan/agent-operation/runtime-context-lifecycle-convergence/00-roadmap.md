# Runtime Context And Lifecycle Convergence Roadmap

## Objective

Turn the runtime-context and worktree-lifecycle incident findings into an
auditable report, one reusable operating procedure, and a versioned execution
admission contract. Keep repository report-only controls separate from the
later Orca runtime adoption required for end-to-end enforcement.

## Governing References

- `AGENTS.md`
- `docs/operations/agent-workflow.md`
- `docs/report/README.md`
- `docs/report/runtime-context-and-lifecycle-convergence/problem.md`
- `artifacts/loop-architecture/package/knowledge-context-contract/README.md`
- `artifacts/loop-architecture/hooks/shared-worktree-preflight.md`
- `artifacts/loop-architecture/hooks/worktree-settlement.md`
- `artifacts/loop-architecture/core/branch-operation-governance.md`
- `artifacts/loop-architecture/hooks/session-execution-supervision.md`
- `artifacts/agent-loop/operation/issue-worktree-orchestration/loop.yaml`
- `artifacts/agent-loop/operation/post-completion-reconciliation/loop.yaml`

## Phase Order

1. [Report and operating contract](phases/10-report-and-operating-contract.md)
2. [Execution intake v2](phases/20-execution-intake-v2.md)
3. [Source-control reconciliation and delivery](phases/25-source-control-reconciliation-and-delivery.md)
4. [Runtime adapter and adoption](phases/30-runtime-adapter-and-adoption.md)

Phase 2 depends on accepted problem IDs, context tiers, disclosure stages and
completion semantics from Phase 1. The delivery phase depends on an exact Phase
1-2 checkpoint and settles its overlap with draft PR #78 before either
candidate is merged. Phase 3 depends on a valid v2 contract and adversarial
fixtures from Phase 2, but its product work remains a separate authority and
delivery slice. No phase status is stored in this roadmap; the implementation
ledger is the topic `solution.md`, and live transitions belong in digest-bound
runtime memory.

## Decision Boundaries

- New material dispatches target `issue-execution-intake/v2`.
- Version 1 remains readable for legacy evidence and deterministic replay, but
  it is not the target for a newly admitted material writer.
- Portable Knowledge Projection and Execution Context never contain raw
  transcripts or runtime locators.
- A runtime-only Local Execution Envelope supplies exact local selectors and is
  bound by opaque reference and digest.
- Completion intent production, delivery and application use separate
  semantics; workspace close additionally requires post-completion convergence.
- Static contract validity is not runtime adoption evidence.
- The repository mitigation is delivered in its own PR before draft PR #78 is
  refreshed from `main`; PR #75 and PR #76 remain independent slices.
- A published branch is updated by merging the frozen `main` ref. Rebase,
  force-push and direct push to `main` are outside this plan.

## Completion Boundary

The repository roadmap is delivered through Phase 2 only when the reports,
reference, v2 schema/checker/example, loop declaration, workflow and regression
tests agree, focused plus architecture fitness checks pass, the exact candidate
is merged through a reviewed PR, and the resulting commit is reachable from
the provider's `main`. End-to-end completion remains open until Phase 3 proves
Orca runtime creation, placement verification, instruction binding, completion
outbox acknowledgement and lifecycle convergence with runtime evidence.

## Replan And External-Blocker Policy

The same rejected schema or capability fingerprint may receive one correction
after its input digest changes. An unchanged fingerprint on two checkpoints
stops equivalent Task creation and routes to replan, alternate adapter,
coordinator-only execution or HITL. Lack of access to Orca product code is an
external scope boundary, not permission to claim Phase 3 complete.
