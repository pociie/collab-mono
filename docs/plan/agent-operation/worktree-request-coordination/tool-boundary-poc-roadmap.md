# Tool Boundary POC Roadmap

Status: `completed-for-consumer-scope`.

Selected phase contract: `none`.

Final disposition: `retain_report_only`. All phase contracts completed their
consumer scope. Production adapters, runtime activation and independent
acceptance remain outside this roadmap.

Runtime phase state and transition receipts do not live in this document. This
roadmap records ordering, stable scope and promotion boundaries only.

## Outcome

Separate deterministic work-coordination policy from external-tool collection,
transport and effect behavior. Produce a provider-neutral observation contract,
pure boundary POC, property/adversarial evaluation and operating knowledge
without changing `apps/components/core-domain/agent-runtime`.

## Governing Evidence

- [Engineering Operating Model](../../../architecture/engineering-operating-model.md#eom-decision-protocol)
- [Work Coordination Tool Boundary Contract](../../../../artifacts/agent-loop/work/issue-worktree-orchestration/work-coordination-tool-boundary-contract.md)
- [Work Coordination Graph Contract](../../../../artifacts/agent-loop/work/issue-worktree-orchestration/work-coordination-graph-contract.md)
- [Tool Adapter Contract](../../../../artifacts/loop-architecture/package/tool-adapter-contract/README.md)
- [Responsibility, Domain Boundary And Algorithm Evaluation](../../../../artifacts/knowledge/sources/responsibility-domain-tool-boundary-and-algorithm-evaluation.md)

## Ordered Phase Contracts

1. [Phase 1 — Responsibility And Port Contract](./phases/phase-1-responsibility-and-port-contract.md)
   inventories tools, assigns deterministic responsibilities and defines the
   semantic/evidence boundary.
2. [Phase 2 — Tool-Neutral Boundary POC](./phases/phase-2-tool-neutral-boundary-poc.md)
   separates the pure graph kernel from CLI/file I/O and implements the closed
   observation boundary.
3. [Phase 3 — Provider Invariance And Promotion Evaluation](./phases/phase-3-provider-invariance-and-promotion-evaluation.md)
   evaluates hard gates and tradeoffs and selects the bounded disposition.

Only one phase may be operationally active. A successor opens from exact,
settled predecessor evidence. Passing tests or a successful tool exit alone do
not advance the roadmap.

## Stable Scope

- owner: `active-work-change-impact` loop operation;
- semantic graph policy remains provider-neutral and report-only;
- provider adapters are specified but not implemented;
- schemas and fixtures contain sanitized portable evidence only;
- existing request-coordination inputs and decisions remain compatible;
- prompt bodies, transcripts, credentials, private reasoning, absolute paths
  and mutable runtime handles stay outside tracked artifacts;
- direct shared-checkout mutation and integration authority do not change.

## Completion Contract

The consumer scope completes only when each phase is completed or superseded,
the POC tests provider substitution and fail-closed evidence, knowledge and
contract indexes resolve, focused/repository validation passes and the report
ledger records residual risks without claiming production adoption.

## Stop And Replan

Stop on another writer's ownership claim, target/contract drift, private output
entering a fixture, provider-specific policy entering the kernel, a known safety
false negative, repeated unchanged blocker or any attempt to use the POC as
effect/assignment/acceptance authority.
