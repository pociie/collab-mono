# Phase 2 Ledger And Checkpoint Storage Delivery

## Evidence Boundary

This document is source-managed candidate delivery evidence for the Phase 2
residual. It is not mutable phase state and does not authorize a phase
transition. The work began from verified commit
`a6034f3fd2458ecce8104932a5f611802ca0efb0` and tree
`3c9426be40363cb995d060461ab6fd9359355f1c` after the shared-worktree preflight
and settlement checks both admitted this isolated writer.

## Delivered Behavior

- a provider-neutral, validated external-change recovery graph joins the prior
  and successor objective and plan revisions, accepted material-change HITL
  decision, three checkpoint roles, exact repository identity, affected and
  preserved assignment/contribution refs, refreshed context and recovery-plan
  digests, and old/new epoch Run/Task/Dispatch/assignment/attempt lineage;
- operation, final-validation, settlement, generation-GC, and
  rollback-selection receipts are typed and reconstructed with invalidated and
  superseded evidence transitions;
- artifact classification and metadata lifecycle fields round-trip faithfully,
  while restricted artifacts are constrained to metadata-only storage;
- an additive schema-v5 migration and adapter operate only on generated test
  projections under the operating-system temporary directory;
- migration and graph writes are transactional, idempotent, fail closed on
  shape or digest drift, and expose pre-commit plus after-commit failpoints;
- schema-4 compatibility read, metadata-only generation-GC eligibility, and
  activation-off rollback selection remain dormant residual behavior.

## Compatibility And Runtime Guard

The accepted schema-4 DDL and digest are unchanged. The production ledger
inspector continues to reject schema 5 as `unsupported_newer`; only the explicit
fixture inspector recognizes the additive schema. The adapter rejects fixture
roots or database files outside the system temporary directory, so it cannot
open real `.collab/memory` state.

No Gateway activation, runtime Task rebinding, source rollback, destructive
downgrade, GitHub mutation, push, pull request, or merge is included. Phase 4
still owns actual recovery execution, and Phase 5 still owns activation and
integration hardening.

## Changed Paths

- `apps/components/core-domain/agent-runtime/domain/work-history/**`
- `apps/components/core-domain/agent-runtime/application/ports/outbound/external-change-recovery-graph-port.ts`
- `apps/components/core-domain/agent-runtime/adapters/outbound/work-history-ledger/**`
- `apps/components/core-domain/agent-runtime/test/work-history-ledger-schema.test.ts`
- `apps/components/core-domain/agent-runtime/test/work-history-ledger-write.test.ts`
- this delivery evidence

## Validation Evidence

```text
focused schema/write Vitest -> passed, 2 files and 27 tests
Agent Runtime typecheck -> passed
Agent Runtime full test -> passed, 148 files and 1,840 tests
targeted ESLint on owned TypeScript paths -> passed
Agent Runtime full lint -> failed on 4 pre-existing errors in unowned runtime-context/execution-routing paths
targeted Prettier check -> passed
work-history contract checker -> passed, 0 issues and 0 warnings
npm run fitness -> passed; governance, documentation, plugin, and Turbo fitness entrypoints passed
npm run typecheck -> failed in unowned workspace/team-collaboration Notion adapters against the available dependency declarations
```

The widened failures do not name an owned path. They were preserved rather
than repaired outside this dispatch.

## Acceptance Residual

Promotion requires coordinator review of the committed tree and digest-bound
transition evidence after worker and integration settlement. Schema-v5 support
must not be enabled in the production inspector or composed into runtime
writers without a separately authorized phase.
