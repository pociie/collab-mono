# Phase 2: Ledger And Runtime Adapter Adoption

## Purpose

Adopt accepted workspace-memory inventory, recovery-anchor, and selection
facts in the canonical runtime only after the runtime owner approves a schema,
migration, rebuild, compatibility, and rollback contract.

## State

Deferred. This phase is not an active slice and is not authorized by the Phase
1 branch.

## Owner And Dependencies

- Owner: runtime persistence and composition owners.
- Dependencies: accepted Phase 1 report, the active runtime schema migration
  plan, parity evidence, upgrade/downgrade policy, and explicit human decision
  for any destructive or externally visible migration.

## Scope

- Version canonical inventory/snapshot/reference fact families.
- Bind provider adapters through application ports.
- Add projection rebuilds and resume-selection decisions.
- Prove legacy and upgraded workspace compatibility.

## Non-Scope

- No automatic import of archived bytes.
- No completion inference from Git or Orca metadata.
- No schema reuse by merely copying the Phase 1 JSON manifest into
  `.collab/memory`.

## Stop Conditions And Rollback

Stop if migration, rebuild, downgrade, privacy classification, ownership, or
authority is ambiguous. Rollback must preserve canonical facts and restore a
known compatible runtime; it may not delete history or silently rebuild from a
projection.

## Validation Ladder

Require package-scoped runtime tests, migration/rebuild tests, legacy fixture
compatibility, end-to-end resume evidence, `npm run typecheck`, and `npm run
fitness`. Failed-only corrections rerun affected layers and every invalidated
successor.

## Completion Criteria

This phase completes only with accepted schema/runtime parity, migration and
rollback receipts, provider-neutral adapter tests, and a fresh Phase 3
readiness handoff.
