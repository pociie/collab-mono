# Work Coordination Promotion Readiness Roadmap

Status: `active-awaiting-corrected-candidate-independent-validation`.

Selected phase contract:
[Phase 4 — Promotion Evidence Implementation](./phases/phase-4-promotion-evidence-implementation.md).

The selected phase now has reusable assurance profiles, explicit qualification
and delegation contracts, and a report-only admission checker under the bounded
[Assurance Agent Authority Implementation Plan](./work-coordination-assurance-agent-authority-implementation-plan.md).
The implementation does not create an external authority root or independent
receipt. Phase 4 therefore remains selected until an independent verifier
accepts the corrected exact committed candidate and tree. Runtime activation is
not selected.

## Outcome

Prepare the evidence and deterministic tooling needed to evaluate promotion of
the report-only work-coordination graph. The roadmap covers canonical snapshot
assembly, complete-or-unknown edge collection, bounded overflow, recovery,
shadow false-negative review, independent safety/architecture review and
explicit governance acceptance without treating any checker as effect authority.

The assurance correction additionally separates:

- independent knowledge verification from implementation and safety/architecture review;
- reviewer eligibility from the review decision;
- subject, policy and evidence-bundle digest binding;
- governance authority provenance from risk acceptance;
- enforcement, evidence exposure and failure behavior;
- approved, requested, installed and observed control state.
- orchestration completion from verification, qualification issuance,
  independent review and delegated governance authority.

## Governing Evidence

- [Engineering Operating Model](../../../architecture/engineering-operating-model.md#eom-decision-protocol)
- [Work Coordination Graph Contract](../../../../artifacts/agent-loop/work/issue-worktree-orchestration/work-coordination-graph-contract.md)
- [Work Coordination Tool Boundary Contract](../../../../artifacts/agent-loop/work/issue-worktree-orchestration/work-coordination-tool-boundary-contract.md)
- [Work Coordination Promotion Readiness Contract](../../../../artifacts/agent-loop/work/issue-worktree-orchestration/work-coordination-promotion-readiness-contract.md)
- [Tool Adapter Contract](../../../../artifacts/loop-architecture/package/tool-adapter-contract/README.md)

## Ordered Phase Contracts

1. [Phase 4 — Promotion Evidence Implementation](./phases/phase-4-promotion-evidence-implementation.md)
   implements the pure canonical adapter, completeness and overflow gates,
   recovery runbook, shadow review, reviewer-eligibility admission,
   governance-decision validation and report-only control-transition checker.
   Its completion gate also requires a distinct verifier to accept the exact
   knowledge content, source set and policy used by the candidate.
2. [Phase 5 — Independent Safety And Architecture Review](./phases/phase-5-independent-safety-architecture-review.md)
   reviews the exact committed candidate through separate safety and architecture
   lenses and may accept, limit or reject it.
3. [Phase 6 — Governance Acceptance](./phases/phase-6-governance-acceptance.md)
   binds accepted review evidence to an explicit permitted control strength.

Runtime adoption is not a fourth phase in this roadmap. After Phase 6 completes,
the separately blocked
[Work Coordination Control Activation Roadmap](./work-coordination-control-activation-roadmap.md)
may be selected by an authorized owner.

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
- a reviewer count, role label, signature or agent agreement does not establish
  independence without relation and correlation evidence;
- governance acceptance bounds a maximum permitted control profile but does not
  install it;
- control profiles keep enforcement, exposure and failure behavior independent;
- activation compares desired and observed state and never infers convergence
  from an accepted decision;
- `apps/components/core-domain/agent-runtime` remains outside this roadmap.

## Roadmap Completion Contract

The roadmap completes only after Phase 4 has an independently verified
knowledge set and accepted exact candidate, Phase 5 has issuer-qualified and
independently accepted safety and architecture review lenses, Phase 6 records
an explicit governance decision for that same candidate, every worker/resource
and worktree settles, and the roadmap leaves no selected phase.

Until then the strongest allowed disposition is `retain_report_only` with
synthetic, replay or shadow observation that has no blocking effect. No default
promotion exists.

## Stop And Replan

Stop on another writer claim, target/contract drift, private data in a fixture,
unknown edge evidence represented as complete, a safety false negative, overflow
that still emits a wave, reviewer/candidate mismatch, self-review presented as
independent, reviewer eligibility asserted by the implementation owner alone,
governance authority without a current source, single-axis control strength, or
governance evidence used to activate an external effect.
