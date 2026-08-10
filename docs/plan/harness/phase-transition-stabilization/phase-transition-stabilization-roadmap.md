# Phase Transition Stabilization Roadmap

- Plan ID: `phase-transition-stabilization`
- Plan status: `completed`
- Owner: `phase-transition-governance-owner`
- Governing package: `artifacts/loop-architecture/package/harness-phase-contract`
- Selected base: `6d1e13696dafdaac441032cafb2981fb066ada70`
- Canonical state namespace: `.collab/memory/phase-transition-stabilization/`

## Objective

Prevent a multi-agent run from remaining in one nominal phase while it creates
equivalent audits, validators, or implementation Tasks. Make each executable
phase independently planned, digest-bound, observable, and explicitly advanced.

This roadmap records ordering only. The linked phase documents are the
execution contracts. Mutable status belongs in the canonical state namespace,
not in this file.

## Phase Sequence

| Order | Phase                                           | Contract                                                                                    | Selected status |
| ----- | ----------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------- |
| 0     | current-state reconciliation                    | [phase-0-current-state-reconciliation.md](./phases/phase-0-current-state-reconciliation.md) | completed       |
| 1     | contract and report-only checker                | [phase-1-phase-contract-and-checker.md](./phases/phase-1-phase-contract-and-checker.md)     | completed       |
| 2     | workflow publication and independent acceptance | [phase-2-workflow-publication.md](./phases/phase-2-workflow-publication.md)                 | completed       |
| 3     | shadow adoption and promotion decision          | [phase-3-shadow-adoption.md](./phases/phase-3-shadow-adoption.md)                           | completed       |

## Plan-wide Invariants

- While the roadmap is active, exactly one phase contract is selected. A
  completed roadmap has no selected phase; mutable operational state remains
  in the canonical snapshot.
- At most one implementation attempt is active in that phase.
- A worker completion, validation result, integration decision, and phase
  transition remain distinct records.
- Run-wide Task and retained-worker totals never substitute for exact
  phase-revision attempt and resource projections.
- No phase advances from card, terminal, worktree, comment, or prose status.
- A successor starts only from a digest-bound transition record.
- An unchanged external blocker and a closed retry fingerprint create no new
  equivalent Task.
- Report-only tools never mutate Orca, Git, or run state.

## Selected Contract Revision

Phase 1 revision 2 supersedes revision 1 before independent acceptance. The
revision closes `phase.raw_retained_count_false_checkpoint` and
`phase.run_task_total_cross_phase_contamination` with a provider-neutral runtime
projection and sanitized regression observations. This correction remains
inside Phase 1 because it repairs the selected contract before its acceptance;
it does not activate Phase 2.

## Completion State

All four phase contracts are completed and no execution contract remains
selected. Phase 3 revision 1 completed against candidate commit
`5531db06a7bb15876582eff7f5e624bfdccc8f4d` and tree
`d29fe3f6ce77c4b264a481e3ee76426a99d4803b`. Its reviewed lifecycle decision is
`retain-shadow`: the package remains report-only because sampled live Runs lack
canonical phase bindings and terminal-presence evidence. Mutable observations,
the completion transition, and the decision remain in the canonical state
namespace.

## Publication Boundary

Phase 1 owns the isolated candidate only. Phase 2 may update shared registries
or stronger workflow references only after independent acceptance and semantic
ownership settlement. Phase 3 observes real runs without taking over their
coordinators or releasing their workers.

## Plan Completion

The plan is complete. Shadow evidence distinguishes phase progression, retry
closure, external blocking, validation, integration, and worker settlement.
Stronger enforcement was not promoted; any future hard gate requires a new
selected hardening plan and explicit HITL approval.
