# Phase 7 Authorization Wave Shared Evidence

## Run Contract

- Run ID: `run_dd6c81c2b873`
- Selected slice: Phase 7 authorization enforcement and dev-picker isolation
- Execution mode: `orca_orchestration`, using the plan's contract-locked
  three-lane Phase 7 exception
- Dependency readiness: Phase 6 server/UI fan-in accepted; Phase 7 caller audit
  and common authority contract accepted before writer dispatch
- Started at: 2026-08-05 (Asia/Seoul)
- Coordinator scope: shared evidence, active plan, authorization matrix, E2E,
  cross-package validation, and final fan-in
- Non-scope: Notion live mutation and Phase 8 parity, production identity
  providers, root workspace restructuring, and global Display System changes

## Locked Contract

This wave consumes the serially accepted Admin-owned authority contract in
`20260728-phase7-authorization-readiness/20-common-authorization-contract.md`.
Writers must not change its closed authority variants, exact capability names,
safe error shapes, target decision order, or the subject-wide normal-session
revocation decision.

## Parallel Ownership

| Lane  | Orca task / dispatch                           | Exclusive source scope                        | Required outcome                                                                                             |
| ----- | ---------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Admin | `task_b8eec6221941` / `ctx_bca14202217c`       | `apps/components/generic-sub-domain/admin/**` | Admin routes resolve browser/service authority, enforce exact capability/origin/scope, and prove safe errors |
| Board | `task_03be272a69c3` / `ctx_f79022345a2e`       | `apps/components/generic-sub-domain/board/**` | Board routes consume the lock, replace wildcard CORS, enforce OBO/scope/observer behavior                    |
| Web   | `task_7bee56a86cf2` / retry `ctx_5da237aa3110` | `apps/web/react/src/**`                       | UI projects server capability safely, handles auth errors, and invalidates exact client context              |

The first Web dispatch (`ctx_64c35b2d4b3f`) failed during agent readiness
before it edited source. The retry is the only active Web attempt.

All three active terminals operate in the same integration worktree because
that is the runtime topology available to this run. The accepted exception is
path-based, not trust-based: the three top-level source roots above are
disjoint, this packet and the active plan remain coordinator-owned, and final
fan-in must inspect every changed path before accepting a lane. Any overlap or
shared-contract request immediately serializes the affected work.

## Required Worker Outputs

- Admin finding packet with route/caller coverage, authority resolution,
  safe-error mapping, changed files, focused tests, and residual callers.
- Board finding packet with exact-origin behavior, browser/service/OBO
  resolution, scope/observer enforcement, changed files, focused tests, and
  residual callers.
- Web finding packet with capability-driven visibility, mutation gating,
  `401` recovery, `403`/`404` rendering, cache invalidation, changed files,
  focused tests, and residual compatibility IDs.
- Coordinator-owned `80-fan-in-report.md`, `90-implementation-log.md`, and
  `99-validation-report.md` after the three inventories are accepted.

Each worker may inspect the locked contract, its module instructions, direct
callers, and package scripts. It must not broaden discovery into unrelated
modules except read-only evidence needed to classify a direct caller.

## Stop Conditions

- A writer needs to change the public `RequestAuthority` contract or another
  lane's source.
- A browser actor, service credential, URL prefix, proxy, loopback host,
  environment ID, wildcard CORS rule, or owner role is proposed as a broad
  bypass.
- Any route cannot resolve its resource scope without client-provided
  authority, or out-of-scope and missing resources become distinguishable.
- Role/permission changes rely on cache freshness rather than server
  re-evaluation and subject-session revocation.

## Runtime Provenance Recovery Note

The runtime assigned all three task/dispatch pairs, but their first injected
prompts remained idle. The coordinator woke the already assigned terminals
without creating duplicate tasks. A Board in-progress heartbeat was rejected
as `dispatch_capability_invalid` because the manual wake-up did not carry the
hidden dispatch capability. Source edits and transcript provenance remain
visible, but a rejected heartbeat or completion signal cannot be counted as a
successful lifecycle receipt. Fan-in must therefore require the materialized
finding packet, transcript/task identity, changed-file inspection, and an
independent coordinator validation. If final completion receipts are also
rejected, task-state repair is recorded explicitly as recovery rather than
represented as normal worker completion.

## Coordinator Fan-In

The coordinator owns shared client signatures, E2E authorization scenarios,
cross-package/root validation, and final acceptance. Worker reports must name
files changed, focused commands, remaining unguarded callers, and any reason
the stop conditions were triggered.

Planned validation references:

- package-scoped Admin, Board, and Web typecheck/lint/test/build commands;
- coordinator-owned actor/route authorization matrix covering anonymous,
  observer, member, owner, storage administrator, service, and OBO authority;
- direct-call and secret/actor-field searches from the active plan;
- E2E P0/P1, root typecheck, and architecture fitness after focused checks.
