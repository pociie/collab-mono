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
- fixture publication is anchored to a held parent directory descriptor,
  rejects symlink escapes, binds staged writes to the admitted inode, uses an
  atomic destination exchange with identity verification and rollback, and
  quarantines cleanup under the held parent so a replacement directory cannot
  be deleted;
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
focused schema/write Vitest in the integrated checkout -> passed, 2 files and 40 tests
Agent Runtime typecheck -> passed
Agent Runtime full test in the final writer checkout -> passed, 148 files and 1,853 tests
targeted ESLint on owned TypeScript paths -> passed
targeted Prettier check -> passed
work-history contract checker -> passed, 0 issues and 0 warnings
npm run fitness -> passed; governance, documentation, plugin, and Turbo fitness entrypoints passed
```

The independent final validator accepted fixture candidate
`476abbe5765086ca4867eb2d7e1f12e18df13876` with tree
`9bdec6071c260905de5b7669d4e631964b256c48`. It passed the replacement cleanup
regression, 45 focused ledger tests, package typecheck, targeted ESLint and
Prettier, the work-history contract, fitness, diff, and clean settlement. The
coordinator integrated the six-commit contribution as `509f519` through
`c335f14` on local `main`, then independently reran package typecheck, the 40
schema/write tests, the work-history contract, repository fitness, and clean
status checks.

## Acceptance Residual

The fixture-only Phase 2 residual is accepted and integrated locally. This
acceptance authorizes an exact storage/read base for successor planning only.
Schema-v5 support must not be enabled in the production inspector, composed
into runtime writers, migrated against real `.collab/memory/**` state, pushed,
or externally delivered without a separately authorized phase.
