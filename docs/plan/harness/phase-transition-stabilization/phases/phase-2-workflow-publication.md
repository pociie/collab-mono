# Phase 2: Workflow Publication And Independent Acceptance

- Phase ID: `phase-2-workflow-publication`
- Plan status: `planned`
- Plan ref: `docs/plan/harness/phase-transition-stabilization/phase-transition-stabilization-roadmap.md`
- Phase revision: `1`
- Owner: `phase-transition-integration-owner`
- Predecessor phase: `phase-1-phase-contract-and-checker`
- Successor phase: `phase-3-shadow-adoption`
- Canonical state ref: `.collab/memory/phase-transition-stabilization/phase-2/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Independently accept the Phase 1 candidate and publish it through settled
repository governance and reference surfaces without overriding concurrent
owners.

## Entry Gate

Phase 1 revision 2 has an exact candidate commit/tree, independent validation
decision, accepted predecessor decision, and clean worker/worktree settlement.
The Phase 2 transition record activates this phase as ready.

## Owned Scope

- Revalidation against the current integration target.
- Shared reference, registry, or fitness publication explicitly assigned by
  the integration owner.
- Compatibility and rollback decision for report-only adoption.

## Non-Scope

- Hard-gate promotion.
- Product runtime changes.
- Taking over another Run coordinator.
- Repeating Phase 1 validation against an unchanged candidate.

## Execution Contract

Compare the candidate's governing-contract digest and exact paths with current
integration claims. If drift exists, fence the candidate and rework in a fresh
child. Otherwise integrate only the accepted slice and rerun independent checks.

## Completion Contract

The report-only package and workflow references are integrated at an exact
commit, shared-path ownership is settled, all assigned workers are released,
and the publication decision records compatibility and invalidation conditions.

## Validation

Run package-specific tests, documentation format/link checks, `npm run fitness`,
and an independent diff review against the exact integration tree.

## Retry And Replan

A checker defect may receive one bounded correction per distinct fingerprint.
Contract drift is a replan, not a retry. The global same-fingerprint and phase
rejection limits remain in force.

## Blocked External Policy

Pending shared-path ownership or integration approval is `blocked_external`.
Record the owner, target digest, observed digest, and wake condition. Do not
spawn more publication audits while it remains unchanged.

## Transition And Successor

After integrated publication and full settlement, publish the completion record
and activate only Phase 3 as ready. Integration acceptance and phase completion
remain separate decisions.

## Rollback

Revert only the accepted integrated slice through the integration owner, or
supersede the candidate and preserve its commit. Never clean unrelated parent
changes.

## Evidence

Record exact pre/post integration commits, tree, validation decision, semantic
ownership settlement, and the Phase 2 completion transition.
