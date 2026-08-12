# Post-Completion Reconciliation Roadmap

- Plan status: `completed`

## Plan Contract

- Objective: turn accepted execution output into a reviewable delivery, verify
  post-merge effects, reconcile knowledge and work items, settle resources, and
  close the canonical session without equating worker completion with work
  completion.
- Owner: `artifacts/agent-loop/operation/post-completion-reconciliation`.
- Accepted base: `6b113b698d53e5afff82fd24fdad0dce3b030e81`.
- Delivery target observed at activation:
  `d1cb3b16d30e303ddb55a2e1c2a1f18bcae4ad3d` on `pociie/collab-mono:main`.
- Active pull request: `pociie/collab-mono#68`.
- Control strength: report-only. The workflow may recommend a lane or gate but
  cannot acknowledge Deliveries, accept output, merge a pull request, publish
  knowledge, close an issue or session, release resources, or remove a
  worktree.
- Runtime state belongs in the canonical ledger and `.collab/memory/**`;
  `docs/plan/**` records only selected contracts and durable history.

## Phase Ordering

1. [Completion state and lane contract](phases/10-completion-state-and-lanes.md)
2. [Deterministic router and regression evidence](phases/20-router-and-regression.md)
3. [Composition, knowledge, validation and delivery](phases/30-composition-and-delivery.md)

Only one phase is selected. Each transition must bind the exact plan and phase
revision, candidate tree, validation evidence, resource settlement state and
successor effect.

## Global Stop Conditions

- `worker_done`, Task status, terminal exit, PR merge, or a passing metric is
  treated as end-to-end completion by itself;
- a report-only route performs GitHub, Git, Orca, knowledge-store or lifecycle
  mutation;
- PR merge, public-contract, production, destructive cleanup, legal-hold, or
  canonical-divergence authority is inferred from a role label;
- a follow-up issue or pull request is created without provider re-read and
  duplicate reconciliation;
- session close proceeds with an unsettled worker, claim, external effect,
  delivery, projection offset, successor, or post-merge verification;
- portable evidence contains raw prompts, reasoning, credentials, transcripts,
  personal data, absolute local paths, or replayable authority.

## Completion Contract

Completion requires a reusable loop contract, machine-readable input and
decision schemas, a deterministic report-only router with adversarial tests,
existing-agent composition, issue-execution integration, cataloged metrics,
knowledge and project references, accepted repository fitness, target-drift
reconciliation, and an updated draft pull request.

## Delivery Record

- Feature commit: `3cc54de4757d705c9358f11860112a95f05dd276`.
- Target refresh: `d1cb3b16d30e303ddb55a2e1c2a1f18bcae4ad3d`.
- Validated integration head:
  `c87f056ec6a61ffd7786d655d7bfb4ea2484a3f2`; this completion projection is
  published by a forward-only documentation commit in the same pull request.
- Draft pull request: `pociie/collab-mono#68`.
- Provider reconciliation observed the pull request as mergeable with the
  published head and refreshed target. Review, merge, post-merge verification,
  Issue #67 closure, enforcement promotion, and worktree retirement remain
  successor lifecycle decisions rather than completed effects of this plan.
