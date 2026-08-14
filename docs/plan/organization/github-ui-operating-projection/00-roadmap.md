# GitHub UI Operating Projection Roadmap

- Plan ID: `github-ui-operating-projection`
- Plan status: `active`
- Selected phase: `phase-0-objective-change-and-baseline`
- Selected by: `user request on 2026-08-13`
- Predecessor checkpoint: `PR #89 candidate 16265c09aa9467b2f570d52a1cd7296a937fe8b5`
- Owner: `platform-engineering-integration-owner`
- Canonical mutable state: `.collab/memory/github-ui-operating-projection/`

## Objective

Make the DDD domain-team, work-category, role, and schedule model directly
legible in current GitHub organization/repository/Project UI. Map every managed
surface to one stable document record, track provider desired state, apply only
bounded supported mutations, and prove convergence through canonical read-back
without making GitHub UI or automation the semantic authority.

## Phase Sequence

| Order | Phase                                     | Contract                                                                                                      |
| ----- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 0     | objective change, baseline, and authority | [phase-0-objective-change-and-baseline.md](./phases/phase-0-objective-change-and-baseline.md)                 |
| 1     | UI contracts, desired state, and fitness  | [phase-1-ui-contract-desired-state-and-fitness.md](./phases/phase-1-ui-contract-desired-state-and-fitness.md) |
| 2     | bounded provider projection and read-back | [phase-2-provider-projection-and-readback.md](./phases/phase-2-provider-projection-and-readback.md)           |
| 3     | validation, PR update, and settlement     | [phase-3-validation-delivery-and-settlement.md](./phases/phase-3-validation-delivery-and-settlement.md)       |

## Invariants

- Preserve completed predecessor evidence and record the changed candidate.
- Semantic model, desired state, provider UI, and receipt remain distinct.
- Every managed UI surface has one stable surface ID and one documented owner.
- No mutation invents a member, role, readiness, priority, estimate, or schedule.
- No delete, rename, force operation, workflow activation, item backfill, or
  historical rewrite is implicit.
- Unsupported UI configuration remains a visible manual limitation.
- Provider verify-act-read is not described as atomic.
- Independent review remains unavailable while the organization has one member.

## Branch Operation Contract

- Base repository: `pociie/collab-mono`
- Frozen ordinary-work base: `origin/integration@698fea2e918fa3ddbab0a1cfc813f4e5a4d53ef9`
- Work branch: `judangs/domain-work-category-role-operations`
- Source-control mode: `continue_current_branch`
- Predecessor contribution: `16265c09aa9467b2f570d52a1cd7296a937fe8b5`
- Push remote: `origin` / `https://github.com/pociie/collab-mono.git`
- Existing PR: `pociie/collab-mono#89`, target `integration`
- Update policy: merge accepted target drift; never rebase or force push
- External Project target: `pociie` Project #1 / `PVT_kwDOEZdlMc4BgKVz`
- Delivery: task-root integration owner pushes the committed child contribution
- Post-effect: canonical Project read-back and retained receipt

## Completion Contract

- Knowledge, architecture, UI runbooks, surface map, desired-state manifest, and
  report-only fitness express the same model.
- Project header, Effect Owner, saved view names/layouts/filters/visible fields,
  and existing workflow states converge on the live target.
- UI-only/manual settings and auto-add/backfill remain explicit rather than
  falsely claimed as applied.
- The exact candidate/tree, validation, provider receipt, and PR checks are
  reread; PR #89 remains draft until predecessor and independent review settle.

## Stop And Rollback

Stop on target/viewer/base/plan drift, field type conflict, unsupported required
mutation, uncertain provider result, dirty ownership, failed validation, or PR
identity change. Recover by rereading and composing a new diff. Published source
uses a reviewed revert; provider state uses explicit inverse updates. Deletion
is not rollback.
