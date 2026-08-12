# Backend Platform Phase 0 Decision Summary

- Decision status: `accepted`
- Decision date: `2026-08-12`
- Frozen predecessor: `be8b362584201e61e857bdb513c82fa5b2950cc3`
- Roadmap: [NestJS, Prisma, And PostgreSQL Adoption Roadmap](nestjs-prisma-postgresql-adoption-roadmap.md)
- Successor contract: [Phase 1 Reporting PostgreSQL Pilot](phases/phase-1-reporting-postgresql-pilot.md)
- Acceptance authority: project operator HITL plus
  `backend-platform-architecture-owner`

## Accepted Decisions

- [ADR-001](decisions/adr-001-service-owned-prisma-topology.md) assigns schema,
  client, migration, adapter, and transaction ownership to each bounded
  context; Reporting is first.
- [ADR-002](decisions/adr-002-reporting-postgresql-canonical-store.md) makes
  PostgreSQL canonical for production-like Reporting streams/journals and
  retains memory only as an explicit ephemeral/test choice.
- [ADR-003](decisions/adr-003-platform-version-and-operational-baseline.md)
  freezes compatible package, Node, PostgreSQL image, configuration, and phase
  ownership boundaries.

## Data Authority Matrix

| Data class                                                  | Current authority                              | Accepted disposition | Canonical writer during the pilot                        | Change boundary                                             |
| ----------------------------------------------------------- | ---------------------------------------------- | -------------------- | -------------------------------------------------------- | ----------------------------------------------------------- |
| Reporting aggregate streams and journals                    | process-local memory                           | `pilot`              | Reporting PostgreSQL adapter in production-like profiles | Phase 1                                                     |
| Reporting unit-test state                                   | in-memory composition                          | `retain`             | test process                                             | explicit test/ephemeral only                                |
| Team and Workspace authored content                         | selected Notion or Obsidian adapter            | `retain`             | selected provider adapter                                | no Phase 1 change; sync/migration requires a later decision |
| Admin control/security records                              | local `node:sqlite`                            | `retain`             | Admin SQLite adapter                                     | security migration requires separate HITL                   |
| Agent Runtime sessions, cost, projections, and work history | workspace-local `node:sqlite`                  | `retain`             | Agent Runtime SQLite adapter                             | centralization requires separate authority decision         |
| Conversation channels/messages/threads/execution            | process-local memory                           | `migrate-later`      | current Conversation composition                         | retention/privacy/Redis relationship unresolved             |
| Redis-compatible Conversation state                         | adapter code without selected concrete binding | `unresolved`         | none selected                                            | classify cache versus durable authority before binding      |
| Other transient registries/gates/test doubles               | process memory                                 | `retain`             | owning runtime/test                                      | durability adopted only on explicit recovery requirement    |
| PGlite                                                      | absent                                         | `retain-absent`      | none                                                     | cannot replace real PostgreSQL acceptance evidence          |

No live Notion, Obsidian, SQLite, Redis, or PostgreSQL data is accessed,
copied, mutated, or reclassified by Phase 0 or Phase 1.

## Phase 1 Compatibility Contract

| Surface                         | Required compatibility                                                      |
| ------------------------------- | --------------------------------------------------------------------------- |
| domain/application imports      | no NestJS, Prisma, `pg`, generated client, or direct environment dependency |
| public exports and package name | unchanged; no Prisma/generated model export                                 |
| repository/event-journal ports  | signatures and expected-revision semantics unchanged                        |
| event identity                  | public `string` retained; PostgreSQL adapter uses restart-safe UUID values  |
| ordering and concurrency        | ordered replay; atomic append; stale expected revision rejected             |
| in-memory composition           | retained for tests and explicitly selected ephemeral execution              |
| production-like selection       | PostgreSQL required and fail-closed; no implicit memory fallback            |
| existing external/local stores  | no code, schema, credentials, data, or runtime binding changes              |
| current process-memory data     | no backfill exists; live cutover is outside Phase 1                         |

## Phase 1 Exact Write Set

Allowed shared writes are limited to the Reporting package, root Node runtime
declarations, and dependency lockfile effects:

- `apps/components/generic-sub-domain/reporting/package.json`
- `apps/components/generic-sub-domain/reporting/prisma.config.ts`
- `apps/components/generic-sub-domain/reporting/prisma/**`
- `apps/components/generic-sub-domain/reporting/adapters/outbound/postgresql/**`
- `apps/components/generic-sub-domain/reporting/composition/**`
- focused Reporting tests and private generated-client ignore/config paths
- `config/project-structure/module-boundary-map.mjs`, limited to allowing the
  accepted Reporting-owned Prisma config, schema, and private generated paths
- `.nvmrc`
- root `package.json` engine field only
- root `package-lock.json`

Other boundary entries, root workspaces, root scripts, root TypeScript
references, other packages, CI, Compose, production Docker, and deployment
targets are not Phase 1 writes.

## Ownership And Deferred Operational Gates

| Responsibility                                         | Owner role                                                  | Phase 1 status               |
| ------------------------------------------------------ | ----------------------------------------------------------- | ---------------------------- |
| Reporting schema/migration source                      | `service-reporting-persistence-owner`                       | accepted                     |
| Reporting adapter and transaction semantics            | `service-reporting-persistence-owner`                       | accepted                     |
| Nest config and Prisma lifecycle                       | `service-reporting-runtime-owner`                           | accepted                     |
| pilot pool example (`max=5`)                           | `service-reporting-runtime-owner`                           | accepted for local/test only |
| production total connection budget and replica count   | `database-platform-owner` plus `reporting-deployment-owner` | deferred; blocks Phase 3     |
| production migration identity/order                    | `reporting-deployment-owner`                                | deferred; blocks Phase 3     |
| backup/restore evidence and RPO/RTO                    | `database-platform-owner`                                   | deferred; blocks Phase 3     |
| production secret injection and registry/deploy access | `reporting-deployment-owner`                                | deferred; blocks Phase 3     |

## Parallel Lane Contract

After the Phase 0 candidate is accepted and settled, Phase 1 may run these
disjoint lanes from the exact same frozen commit:

1. `persistence`: Prisma schema/migration and PostgreSQL journal/repository
   adapter with focused adapter tests.
2. `runtime`: Zod configuration, Nest DI/lifecycle, runtime binding, Node engine
   declarations, and focused configuration/lifecycle tests.
3. `verification`: read-only baseline/public-surface capture followed by
   independent validation of the integrated candidate; it does not write the
   Reporting or lockfile paths.

Only the integration owner writes `package.json`, `package-lock.json`, shared
exports, or resolves cross-lane seams. Worker commits integrate in the order
`persistence -> runtime -> integration corrections`, followed by independent
read-only validation.

## Phase 0 Stacked Delivery Contract

- Delivery slice: accepted backend platform decisions, data-authority matrix,
  Phase 1 compatibility/write-set contract, and readiness selection.
- Integration owner: `backend-platform-architecture-owner`.
- Accepted predecessor commit: `be8b362584201e61e857bdb513c82fa5b2950cc3`.
- Base repository: `pociie/collab-mono`.
- Base remote and URL: `origin` /
  `https://github.com/pociie/collab-mono.git`.
- Base ref and frozen commit:
  `origin/docs/nestjs-prisma-postgresql-adoption` /
  `be8b362584201e61e857bdb513c82fa5b2950cc3`.
- Work branch: `docs/reporting-postgresql-phase-0-decisions`.
- Source-control mode: `new_worktree_from_remote_base`.
- Worktree policy: dedicated clean worktree; exclude local `main` changes and
  unrelated worktrees.
- Branch scope: Phase 0 documentation and stable readiness decisions only; no
  dependency, schema, source, infrastructure, or runtime implementation.
- Push remote and URL: `origin` /
  `https://github.com/pociie/collab-mono.git`.
- Head repository and branch: `pociie/collab-mono` /
  `docs/reporting-postgresql-phase-0-decisions`.
- PR repository and base: `pociie/collab-mono` /
  `docs/nestjs-prisma-postgresql-adoption`.
- Existing PR lookup:
  `pociie/collab-mono:docs/reporting-postgresql-phase-0-decisions -> pociie/collab-mono:docs/nestjs-prisma-postgresql-adoption`.
- Integration order: planning PR `#65`, this Phase 0 decision PR, then the
  Phase 1 implementation PR.
- Update policy: merge the selected base into this published branch; do not
  rebase or force-push without explicit approval.
- Commit policy: one phase-atomic decision commit after validation.
- Required checks: knowledge/reference fitness, phase-plan shape, readiness
  analyzer, scoped loop links, formatting, and independent candidate review.
- Merge policy: PR merge only; no direct push to either base branch.
- Post-merge: record provider merge evidence and settle the dedicated worktree.

## Residual Risks And HITL Boundary

Phase 1 does not need production topology to implement and validate the pilot.
Stop before Phase 3 if replica count, total PostgreSQL connection budget,
migration execution identity, backup/restore targets, secrets, registry, or
deployment access remain unknown. Public contract changes, destructive SQL,
live data access, or a dependency-major deviation also require a new HITL
decision.
