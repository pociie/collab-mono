# Work Coordination Promotion Readiness Roadmap

Status: `active-awaiting-independent-validation`.

Selected phase contract:
[Phase 4 — Promotion Evidence Implementation](./phases/phase-4-promotion-evidence-implementation.md).

The selected phase has an implementation candidate but cannot transition until
an independent validator accepts the exact committed candidate and tree. Runtime
activation is not selected.

## Outcome

Prepare the evidence and deterministic tooling needed to evaluate promotion of
the report-only work-coordination graph. The roadmap covers canonical snapshot
assembly, complete-or-unknown edge collection, bounded overflow, recovery,
shadow false-negative review, independent safety/architecture review and
explicit governance acceptance without treating any checker as effect authority.

## Governing Evidence

- [Engineering Operating Model](../../../architecture/engineering-operating-model.md#eom-decision-protocol)
- [Work Coordination Graph Contract](../../../../artifacts/loop-architecture/package/work-coordination-graph-contract.md)
- [Work Coordination Tool Boundary Contract](../../../../artifacts/loop-architecture/package/work-coordination-tool-boundary-contract.md)
- [Work Coordination Promotion Readiness Contract](../../../../artifacts/loop-architecture/package/work-coordination-promotion-readiness-contract.md)
- [Tool Adapter Contract](../../../../artifacts/loop-architecture/package/tool-adapter-contract/README.md)

## Ordered Phase Contracts

1. [Phase 4 — Promotion Evidence Implementation](./phases/phase-4-promotion-evidence-implementation.md)
   implements the pure canonical adapter, completeness and overflow gates,
   recovery runbook, shadow review and promotion-readiness checker.
2. [Phase 5 — Independent Safety And Architecture Review](./phases/phase-5-independent-safety-architecture-review.md)
   reviews the exact committed candidate through separate safety and architecture
   lenses and may accept, limit or reject it.
3. [Phase 6 — Governance Acceptance](./phases/phase-6-governance-acceptance.md)
   binds accepted review evidence to an explicit permitted control strength.

Only one phase may be operationally active. Test success, implementation-owner
review, a worker completion signal or an uncommitted tree cannot advance Phase 4.

## Stable Scope

- owner operation: `active-work-change-impact`;
- provider-specific live collectors remain outside the deterministic adapter;
- exact mutable locators and raw provider output remain runtime-private;
- the canonical adapter assembles normalized facts but does not discover them;
- incomplete or unknown required collections never become empty edge sets;
- overflow prevents a positive candidate-wave decision while preserving source
  causes and bounded diagnostics;
- recovery, shadow and review tooling remains report-only;
- `apps/components/core-domain/agent-runtime` remains outside this roadmap.

## Roadmap Completion Contract

The roadmap completes only after Phase 4 has an independently accepted exact
candidate, Phase 5 has two independent accepted review lenses, Phase 6 records an
explicit governance decision for that same candidate, every worker/resource and
worktree settles, and the roadmap leaves no selected phase.

Until then the strongest allowed disposition is `retain_report_only` or an
explicitly accepted lower control strength. No default promotion exists.

## Stop And Replan

Stop on another writer claim, target/contract drift, private data in a fixture,
unknown edge evidence represented as complete, a safety false negative, overflow
that still emits a wave, reviewer/candidate mismatch, self-review presented as
independent, or governance evidence used to activate an external effect.
