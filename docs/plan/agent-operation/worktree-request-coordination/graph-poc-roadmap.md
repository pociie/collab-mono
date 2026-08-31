# Work Coordination Graph POC Roadmap

Status: `completed-for-consumer-scope`.

Selected phase contract: `none`.

Final disposition: `retain_report_only`. All three phase contracts completed their
consumer scope; runtime activation and independent acceptance remain pending.

Runtime phase state and transition receipts do not live in this document. This
roadmap records ordering, stable scope and promotion boundaries only.

## Outcome

Produce and evaluate a code-level, report-only proof of concept for coordinating
multiple user sessions that target one logical worktree. The POC must distinguish
safe private-candidate concurrency from unsafe direct mutation, detect plan and
propagation cycles, explain whole conflict components, and refuse to infer
completion without acknowledgement and convergence evidence.

The POC does not activate parallel writers, dispatch agents, mutate a plan, write
to a running checkout through a broker, integrate a candidate, or change
`apps/components/core-domain/agent-runtime`.

## Governing Evidence

- [Engineering Operating Model](../../../architecture/engineering-operating-model.md#eom-decision-protocol)
- [Work Coordination Graph Contract](../../../../artifacts/agent-loop/work/issue-worktree-orchestration/work-coordination-graph-contract.md)
- [Worktree Request Coordination Contract](../../../../artifacts/agent-loop/work/shared-worktree-coordination/worktree-request-coordination-contract.md)
- [Graph Coordination Operating Model Plan](./graph-coordination-operating-model-plan.md)
- [Work Coordination Graph Algorithms](../../../../artifacts/knowledge/sources/work-coordination-graph-algorithms.md)

## Ordered Phase Contracts

1. [Phase 1 — Deterministic Graph Kernel](./phases/phase-1-deterministic-graph-kernel.md)
   defines the closed snapshot, pure algorithms, schema and hard-invariant tests.
2. [Phase 2 — Shadow Replay And Adversarial Evaluation](./phases/phase-2-shadow-replay-and-adversarial-evaluation.md)
   replays sanitized scenarios and records false-negative, stale-state and false-
   completion evidence without effects.
3. [Phase 3 — Review And Promotion Decision](./phases/phase-3-review-and-promotion-decision.md)
   evaluates the exact POC through architecture, algorithm, distributed-systems,
   safety, privacy, operations and performance lenses and chooses a bounded
   disposition.

Only one phase may be operationally active. A successor opens only after the
predecessor's exact validation evidence settles. A terminal command, passing
unit test, empty queue or worker summary does not advance this roadmap.

## Stable Scope

- owner: `active-work-change-impact` loop operation;
- canonical input remains owned by existing request, session, plan, candidate,
  Git and lifecycle contracts;
- graph snapshots and evaluation receipts are derived, revision-bound evidence;
- POC implementation is pure Python plus JSON Schema and sanitized fixtures;
- current embedded conflict analysis remains compatible;
- generated run output stays under `.collab/artifact/**` and is not committed;
- prompt bodies, transcripts, private reasoning, credentials and runtime handles
  are excluded.

## Roadmap Completion Contract

This consumer-scope roadmap is complete only when every phase is completed or
superseded, focused and repository validation passes, the report ledger records
residual risks, and no runtime activation or independent acceptance is claimed.
Promotion beyond report-only requires a new selected plan and explicit governance
acceptance.

## Stop And Replan

Stop equivalent work when another writer claims an owned path, the target HEAD or
governing contract changes, a repeated rejected fingerprint exhausts the phase
budget, fixture data would contain private content, or a heuristic result is used
as execution/assignment/acceptance authority.
