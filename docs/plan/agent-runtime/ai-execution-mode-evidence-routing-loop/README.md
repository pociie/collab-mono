# AI Execution Mode Evidence Routing Loop Workspace

## Purpose

This directory is the source-controlled workspace for loop-local governance
authored through the active plan and for reusable, accepted documents promoted
from AI execution-mode and evidence-routing work sessions.

The canonical operating entrypoint remains
[AI Execution Mode And Evidence Routing Loop Plan](../ai-execution-mode-evidence-routing-loop-plan.md)
so issue links and existing plan references stay stable. Runtime execution
state and run-local documents remain under `<workspace>/.collab/memory`.

## Ownership Boundary

Use this directory for loop-local planning contracts explicitly requested by
the user or accepted by the active plan, and for documents promoted from one or
more runtime work sessions because they are reusable, reviewable, and needed in
source control. Examples include accepted work orders, compatibility or model
decisions, hardened contracts, readiness decisions required by a source change,
and final delivery summaries.

Do not write raw worker output, transient findings, live metrics, tool output,
session checkpoints, unaccepted fan-in reports, private reasoning, credentials,
or replayable authority here. Those remain canonical session evidence in
`.collab/memory`.

Tracked work orders and readiness decisions may freeze logical context-capsule,
A2A-policy, handoff-policy, checkpoint-policy, binding, assignment, and claim
refs needed to operate a future slice. Their live revisions, digests, messages,
acceptance events, leases, transfers, and projections remain runtime facts and
must not be copied here as an alternate ledger.

## Managed Structure

Create a subdirectory only when the first accepted document of that role is
promoted:

```text
ai-execution-mode-evidence-routing-loop/
  README.md
  contracts/       # accepted reusable routing, memory, or compatibility contracts
  profiles/        # reusable source-controlled execution profiles resolved by work orders
  work-orders/     # accepted source-writing slices that need repository history
  readiness/       # accepted readiness decisions referenced by tracked changes
  decisions/       # durable model, boundary, activation, or rollback decisions
  delivery/        # accepted slice and final delivery summaries
  scripts/         # deterministic validators for source-controlled loop contracts
```

Avoid duplicating the canonical operating plan or creating `current`, `next`,
and `roadmap` documents unless the existing plan can no longer perform those
roles. Update the existing managed document that already owns the change.

## Promotion Contract

A `.collab/memory` document may be promoted here only when all of the following
are true:

1. Its session, slice, run, assignment, document, and revision refs are stable.
2. The document is accepted by the named owner and its validation refs pass.
3. Sensitive or value-bearing runtime material is removed or replaced by safe
   refs and digests.
4. The promotion decision names the target path, source digest, reason,
   expected base digest, exact target claim, integration-owner binding, and
   expected commit policy.
5. The target role does not duplicate an existing managed document.
6. The integration owner stages only the accepted target paths and records the
   resulting commit ref back in the runtime ledger.

Authors prepare source-controlled document revisions only in their
assignment-private `.collab/work/<session>/<assignment>/documents/` root. The
accepted publication owner follows
[Shared Document Publication Governance](../../../../artifacts/loop-architecture/core/shared-document-publication-governance.md):
copy to a temporary sibling of the target, verify draft/base/temporary digests,
then use same-filesystem rename. Direct copy onto a shared target and direct
editing of `.collab/memory` projections are forbidden.

Promotion copies an accepted revision into source control; it does not delete
or replace the canonical runtime record. Later changes require a new runtime
revision and a new promotion decision. Direct loop-local planning documents
must reference their governing plan and validation; documents derived from a
runtime session must also reference their source-session evidence.

## Current Index

| Role                                                            | Tracked document                                                       | Status                                                                             |
| --------------------------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| operating/current plan                                          | `../ai-execution-mode-evidence-routing-loop-plan.md`                   | active; Phase 1F source immutable and lifecycle reconciliation blocks Phase 1G     |
| private pure-domain execution profile                           | `profiles/private-pure-domain-policy-v1.md`                            | accepted/exercised by Phase 1E; shared operational contract unchanged              |
| runtime document management planning contract                   | `contracts/runtime-document-management.md`                             | report-only; private draft and atomic shared-publication selection included        |
| memory ledger v4 design contract                                | `contracts/memory-ledger-v4-design.md`                                 | design v2 accepted by independent E4; implementation and migration remain disabled |
| Agent Runtime/Gateway parity fixtures                           | `contracts/runtime-gateway-parity-fixtures-v1.json`                    | classified Phase 0R drift baseline; activation blockers remain explicit            |
| routing acceptance corpus                                       | `contracts/routing-acceptance-corpus-v1.json`                          | frozen Phase 0R candidate/coverage contract; report-only                           |
| routing corpus validator                                        | `scripts/check-routing-acceptance-corpus.mjs`                          | deterministic coverage and safety-contract check                                   |
| runtime/Gateway parity validator                                | `scripts/check-runtime-gateway-parity-fixtures.mjs`                    | validates source snapshots, transitions, drift dimensions, and blocker ownership   |
| completed Phase 0R work order                                   | `work-orders/phase-0r-reconciliation.md`                               | completed; independent readiness accepted                                          |
| accepted Phase 0R readiness decision                            | `readiness/phase-0r-readiness.md`                                      | source-controlled gate authorizing exactly Phase 1A                                |
| completed Phase 1A work order                                   | `work-orders/phase-1a-routing-domain-contract.md`                      | completed in `307f4d1`; assignments complete and claims released                   |
| accepted Phase 1A delivery                                      | `delivery/phase-1a-routing-domain-contract-delivery.md`                | four-file private domain delivery and validation checkpoint                        |
| completed Phase 1B work order                                   | `work-orders/phase-1b-operating-shape-selection-policy.md`             | completed in `62c65de`; assignments complete and claims released                   |
| accepted Phase 1B readiness decision                            | `readiness/phase-1b-readiness.md`                                      | immutable E4 accepted; all deferred effects remain disabled                        |
| accepted Phase 1B delivery                                      | `delivery/phase-1b-operating-shape-selection-policy-delivery.md`       | three-file private policy delivery and validation checkpoint                       |
| completed Phase 1C work order                                   | `work-orders/phase-1c-purpose-workstream-derivation-policy.md`         | completed in `eb21c45`; assignments complete and claims released                   |
| accepted Phase 1C readiness decision                            | `readiness/phase-1c-readiness.md`                                      | immutable E4 gate satisfied before the completed activation sequence               |
| accepted Phase 1C delivery                                      | `delivery/phase-1c-purpose-workstream-derivation-policy-delivery.md`   | three-file private policy plus operational context/A2A/handoff checkpoint          |
| completed Phase 1D work order                                   | `work-orders/phase-1d-request-slice-decomposition-policy.md`           | completed in `2767db4`; assignments complete and claims released                   |
| accepted Phase 1D readiness decision                            | `readiness/phase-1d-readiness.md`                                      | immutable `cae21ab` E4 gate satisfied before the completed activation sequence     |
| accepted Phase 1D delivery                                      | `delivery/phase-1d-request-slice-decomposition-policy-delivery.md`     | three-file private policy plus operational context/A2A/handoff checkpoint          |
| completed Phase 1E work order                                   | `work-orders/phase-1e-capability-request-derivation-policy.md`         | delivered in `6914109`; assignments complete and claims released                   |
| accepted Phase 1E readiness decision                            | `readiness/phase-1e-readiness.md`                                      | lifecycle E4 accepted and consumed by the delivered bounded slice                  |
| accepted Phase 1E delivery                                      | `delivery/phase-1e-capability-request-derivation-policy-delivery.md`   | three-file private policy; 141 focused tests; zero runtime effect                  |
| historical Phase 1F activation work order                       | `work-orders/phase-1f-capability-owner-hard-safety-decision-policy.md` | source implemented at `5509ea1`; current lifecycle state moved to recovery order   |
| historical Phase 1F readiness decision                          | `readiness/phase-1f-readiness.md`                                      | activation contract retained; canonical delivery reconciliation remains pending    |
| Phase 1F lifecycle reconciliation work order                    | `work-orders/phase-1f-lifecycle-ledger-reconciliation-and-delivery.md` | human-selected immutable-output recovery; canonical append and delivery pending    |
| six-mode consistency restart decision                           | `decisions/six-mode-consistent-escalation-restart.md`                  | user-selected restart; R1/R2 remain zero-effect and require bounded readiness      |
| candidate Phase 1G work order                                   | `work-orders/phase-1g-execution-mode-reassessment-policy.md`           | profile-backed initial/direct versus active/adjacent decision; authority none      |
| candidate Phase 1G readiness decision                           | `readiness/phase-1g-readiness.md`                                      | blocked by Phase 1F lifecycle reconciliation and a fresh immutable E4              |
| runtime session documents                                       | `.collab/memory/sessions/<session-id>/`                                | gitignored canonical runtime scope                                                 |
| promoted contracts, work orders, readiness, decisions, delivery | role directories above                                                 | create on first accepted promotion                                                 |

This index records source-controlled ownership only. Runtime status, assignment
state, evidence acceptance, and projection freshness are read from the selected
`.collab/memory` work session.
