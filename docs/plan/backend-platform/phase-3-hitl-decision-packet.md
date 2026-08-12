# Phase 3 HITL Decision Packet

- Plan: `nestjs-prisma-postgresql-adoption`
- Phase: `phase-3-production-container-and-migration-delivery`
- Packet revision: `2`
- Observed source commit: `4c44c0890de7775b3122db2e2b5a2eabbcc25786`
- Observed source tree: `1df921dc8cd82d37efa166b0bc4470c5d641e9a0`
- Observation date: `2026-08-12`
- Decision owner: `judang`
- Source mutation authority: `accepted for the bounded Phase 3B linux/amd64 image/runtime implementation, activated only by a digest-bound transition record`
- Production effect: `prohibited`

## Purpose

This packet separates observed capability, recommended policy, human decision,
source authority, and external-effect authority before Phase 3 implementation.
It is durable planning input; mutable acceptance state and digest-bound
transition records belong under
`.collab/memory/backend-platform-adoption/phase-3/`.

The desired evidence chain is:

```text
source commit
  -> migration-set digest
  -> image manifest digest
  -> approved deployment target
  -> migration/deployment receipt
  -> runtime and restore/rollback observation
```

A tag is a human-readable alias. Only an OCI digest identifies a deployed
image. Local Compose evidence proves image, process, migration, and database
interaction; it does not prove Kubernetes, ECS, or another orchestrator's
rollout semantics.

## Evidence Grades

| Grade | Meaning                                 |
| ----- | --------------------------------------- |
| `E0`  | assumption or unverified proposal       |
| `E1`  | repository observation                  |
| `E2`  | local runtime observation               |
| `E3`  | independently repeated local validation |
| `E4`  | provider CI observation                 |
| `E5`  | staging runtime observation             |
| `E6`  | production observation                  |

Evidence never promotes itself. For example, an `E3` Testcontainers pass is
not an `E4` provider-CI result, and no Phase 3 result is an `E6` production
observation without separately authorized production effects.

## Solo-Developer Role And Authority Matrix

All human assignments are held by `judang`, but the roles remain distinct so a
merge or successful check cannot silently grant a deployment or database
effect.

| Role                        | Assignee                                             | Authority boundary                                                   |
| --------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------- |
| PostgreSQL service owner    | `judang`                                             | availability, capacity, backup/PITR, upgrades, monitoring            |
| Reporting schema owner      | `judang`                                             | schema and migration design; no implicit execution authority         |
| migration executor          | `judang` via named CI/CD identity                    | serialized `migrate status/deploy`; no application rollout authority |
| Reporting runtime owner     | `judang`                                             | application configuration and `reporting_app` access                 |
| restore authority           | `judang` via separately controlled operator identity | approved restore target only                                         |
| registry publisher          | `judang` via registry credential                     | publish image; cannot migrate or deploy by implication               |
| staging deployer            | `judang`                                             | approved staging target only                                         |
| production deployer         | `judang`                                             | separate future effect packet; currently prohibited                  |
| independent validator       | `judang` in a separate read-only assignment          | may accept evidence; may not repair the candidate in that assignment |
| integration and merge owner | `judang`                                             | exact accepted commit and PR target only                             |

## Current Observed State

At the observed revision:

- Reporting is a bounded module at
  `apps/components/generic-sub-domain/reporting` and owns its Prisma schema and
  migration history (`E1`).
- Prisma `7.9.1`, `@prisma/adapter-pg` `7.9.1`, and `pg` `8.23.0` are the
  PostgreSQL runtime path (`E1`).
- local infrastructure pins `postgres:17.10-alpine3.23`; it is local
  infrastructure, not a staging or production target (`E1`).
- production rejects the memory driver, while PostgreSQL currently requires
  `DATABASE_URL` and `REPORTING_DATABASE_POOL_MAX` (`E1`).
- the runtime validates pool max, connection timeout, and idle timeout. It does
  not yet own query, statement, lock, idle-transaction, or application-name
  settings (`E1`).
- Nest shutdown hooks and Prisma disconnect already exist (`E1`), but their
  complete container SIGTERM sequence has not been proven (`E0/E1`).
- `/report/health` is database-aware when PostgreSQL is bound. Separate
  liveness, readiness, and startup semantics do not exist (`E1`).
- the repository has no Reporting production Dockerfile, immutable image
  publication workflow, GHCR receipt, staging deploy target, or restore
  rehearsal evidence (`E1`).
- Woodpecker build runs `node:22` and repository builds, but the merged Phase 2
  pull request exposed no provider status checks. Provider readiness remains
  unproven (`E1`; `E4` unavailable).
- Phase 2 post-merge validation passed locally against real PostgreSQL and
  Compose at the exact merge commit (`E3`).

## Decision Register

The register uses `accepted` only where the user instruction or repository
contract is explicit. A candidate may still require external capability
evidence before it can produce an effect.

| ID       | Decision                                 | Candidate or accepted direction                                                                                                                                                                        | Status                                            | Evidence      | Source-mutation stop                           |
| -------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------- | ------------- | ---------------------------------------------- |
| `P3-D01` | first delivery target                    | staging; Linux; Docker Engine + Compose; one replica; separate PostgreSQL 17 non-production instance; production effects prohibited; exact host deferred to Phase 3D                                   | accepted for bounded 3B; deploy target unknown    | user decision | no for image/runtime; yes for deploy           |
| `P3-D02` | registry and image identity              | `ghcr.io/pociie/collab-reporting`; `sha-<git-sha>` alias; optional release tag; deployment by manifest digest; Phase 3B build only                                                                     | accepted; publish not authorized                  | user decision | no for build; yes for publication              |
| `P3-D03` | image platform and hardening             | multi-stage build; pinned Node `>=22.22 <23`; non-root UID/GID; declared writable paths; `linux/amd64`; runtime CPU/memory limits deferred until deployment target                                     | accepted for image; runtime limits unknown        | `E0/E1`       | no for image; yes for deploy configuration     |
| `P3-D04` | supply-chain and vulnerability evidence  | BuildKit with Buildx Bake is the selected build framework; request SBOM and provenance; GitHub attestation optional; define blocking severities and exception TTL                                      | accepted for build framework; policy partly open  | `E1/E2`       | no for local build; yes for provider policy    |
| `P3-D05` | secrets and redaction                    | protected host file -> Compose secret -> `DATABASE_URL_FILE`; no secret in Git, image/layer, logs, receipts, CI output, or PR body                                                                     | accepted direction; provider/path unknown         | `E0/E1`       | database/staging runtime lane                  |
| `P3-D06` | effect authority                         | all roles assigned to `judang`, with separate merge, publish, migrate, deploy, restore, and production approvals                                                                                       | accepted                                          | user decision | no                                             |
| `P3-D07` | PostgreSQL version and identities        | PostgreSQL `17.x` minor-upgrade policy; `reporting_app`, `reporting_migrator`, and backup/restore identities separated                                                                                 | accepted direction; grants unknown                | `E0/E1`       | database role and migration effects            |
| `P3-D08` | migration execution and drift            | one serialized CI/CD executor; `prisma migrate status` -> `prisma migrate deploy` -> post-status; advisory lock is final safety net; never migrate on app startup                                      | accepted                                          | `E1`          | no for implementation; effect separately gated |
| `P3-D09` | migration safety and compatibility       | destructive/rewrite/lock/index/transaction review; session-scoped lock timeout; expand -> compatible deploy -> backfill/observe -> contract; preserve N/N-1 rollback                                   | accepted direction; compatibility horizon unknown | `E0/E1`       | yes for schema-changing implementation         |
| `P3-D10` | connection budget and pool               | `available = max_connections - reserved - operations - migration - monitoring/admin - other services`; ceiling per replica; initial candidate `5` only after budget approval                           | formula accepted; inputs unknown                  | `E1`          | database runtime and replica lane              |
| `P3-D11` | timeout contract                         | add query, statement, lock, idle-transaction, application-name, health/request/shutdown relationships; derive values from observed SLOs rather than inventing milliseconds                             | accepted direction; values unknown                | `E1`          | database/runtime timeout lane                  |
| `P3-D12` | TLS boundary                             | verified TLS for cross-host, managed, or public-network DB paths; one owner for connection-string/SSL configuration; private same-host bridge follows threat model                                     | accepted policy; staging network unknown          | `E0/E1`       | cross-host database and staging lane           |
| `P3-D13` | health semantics                         | `/liveness` excludes DB; `/readiness` checks DB, pool, and migration compatibility; startup/deployment smoke checks image and configuration                                                            | accepted                                          | `E1`          | no                                             |
| `P3-D14` | SIGTERM and graceful shutdown            | ready -> SIGTERM -> readiness false -> listener stop -> Prisma/pg drain -> bounded exit; prove HTTP and gRPC behavior in a container                                                                   | accepted                                          | `E1`          | no                                             |
| `P3-D15` | backup, PITR, RPO, and RTO               | choose logical backup versus PITR from data-loss consequences; monitor backup/WAL age                                                                                                                  | unresolved                                        | `E0`          | recovery and restore-rehearsal lane            |
| `P3-D16` | restore rehearsal                        | isolated fresh DB -> restore -> migration reconciliation -> image startup -> readiness -> known read/write -> constraint and concurrency invariants                                                    | accepted                                          | `E0/E1`       | no; restore effect separately gated            |
| `P3-D17` | deployment and rollback strategy         | one-replica staging may use recreate; production orchestration remains undecided; previous-image rollback only inside accepted schema compatibility horizon                                            | partly accepted; horizon unknown                  | `E0`          | staging deploy and rollback lane               |
| `P3-D18` | observability and capacity alerts        | log redaction; pool saturation/waiting count; DB connection/disk/storage; readiness; migration duration; backup/WAL age; schema drift; alert owner `judang`                                            | accepted direction; thresholds/backend unknown    | `E0/E1`       | yes for provider wiring                        |
| `P3-D19` | data rehearsal, retention, and clock     | synthetic data by default; sanitized snapshot requires separate privacy approval; UTC timestamps; no automated Reporting deletion until retention is accepted                                          | accepted safety default; retention unknown        | `E0/E1`       | yes for deletion or real-data use              |
| `P3-D20` | provider acceptance and phase transition | require exact commit/tree, migration-set digest, image digest, SBOM/provenance, provider CI, approved staging receipt, restore/rollback evidence, and resource settlement; production remains separate | accepted                                          | `E1`          | no                                             |

## Phase 3B Bounded Activation

The user has accepted authorization for the image/runtime implementation lane
without requiring an exact staging host. Execution starts only after an
accepted transition record under
`.collab/memory/backend-platform-adoption/phase-3/` binds this packet and phase
document digests to the exact candidate revision. This removes the
staging-target blocker only from the bounded Phase 3B build slice; it does not
promote any deployment evidence or advance the whole phase.

The selected build framework and usage guidance are recorded as
`knowledge:tool:docker-buildkit-buildx-bake`. Phase 3B may now:

- add the Reporting multi-stage Dockerfile, deterministic build context, and
  Buildx Bake targets;
- build and inspect a `linux/amd64` image locally or in a non-publishing CI
  job;
- use `ghcr.io/pociie/collab-reporting:sha-<git-sha>` as a metadata alias;
- request and inspect BuildKit SBOM/provenance evidence supported by the chosen
  exporter;
- implement non-root execution, generated Prisma artifacts, health/runtime
  behavior, and source-side validation that do not require target credentials.

Phase 3B must not authenticate to GHCR, invoke `--push`, publish a package,
mutate a database, inject a staging secret, deploy to staging, or claim an
`E4`/`E5` observation. Deployment identity remains
`ghcr.io/pociie/collab-reporting@sha256:<manifest-digest>` after separately
authorized publication and digest observation.

The remaining decisions are lane-local gates rather than one global stop:

1. exact staging Linux host, PostgreSQL instance, network boundary, CPU/memory
   limits, and rollout method block Phase 3D deployment, not Phase 3B image
   construction;
2. GHCR credentials, package permissions, retention, and whether a provider
   task may publish require a separate registry-publisher approval;
3. protected secret source and mount path, and whether
   `DATABASE_URL_FILE=/run/secrets/reporting_database_url` is accepted;
4. database `max_connections`, reserved/operational/other-service budgets, and
   maximum expected replicas;
5. request/health/migration-lock/shutdown requirements from which timeout values
   will be derived;
6. Reporting data-class loss consequence, numeric RPO, numeric RTO, and whether
   PITR is required;
7. N/N-1 compatibility horizon, vulnerability blocking
   policy, observability backend/thresholds, and retention period.

These unresolved fields stop only the database-effect, recovery, provider, or
deployment lane they shape. They must not be guessed merely to make the image
lane appear complete.

## Parallel Lane Architecture

Parallel work is bounded by writer and review capacity, not agent count.
Research lanes may share one immutable checkout read-only; source-writing lanes
use isolated children and integrate vertically into the Phase 3 root.

| Gate | Lane                                     | Write ownership                                | Output and fan-in rule                                                     |
| ---- | ---------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------- |
| `3A` | delivery/registry capability             | none                                           | Decision observations only                                                 |
| `3A` | PostgreSQL/migration/recovery capability | none                                           | Decision observations only                                                 |
| `3A` | runtime/health/rollout capability        | none                                           | Decision observations only                                                 |
| `3A` | decision synthesis                       | Phase 3 plan documents only                    | single serialized author; read-only validation before integration          |
| `3B` | image/runtime                            | Reporting Docker/runtime paths                 | isolated child; cannot publish                                             |
| `3B` | database config/migration delivery       | Reporting runtime/config and migration scripts | isolated child; serialized behind shared schema/package claims             |
| `3B` | CI/delivery configuration                | exact CI/deploy paths                          | isolated child; provider effect disabled                                   |
| `3C` | migration/restore rehearsal              | disposable evidence and bounded scripts        | no shared or production DB effect                                          |
| `3C` | container lifecycle validation           | read-only candidate plus disposable runtime    | independent acceptance; no candidate repair                                |
| `3D` | provider observation                     | no source writes                               | exact-SHA CI and registry/staging receipts                                 |
| `3D` | integration and PR                       | Phase 3 root only                              | accepted commits fan in; one PR to `main` under a frozen delivery contract |

If two lanes touch the Prisma migration sequence, package manifest, phase plan,
CI workflow, deployment target, or public runtime contract, their semantic
claims overlap even when file paths differ; they must be serialized.

## Phase 4 Store-Decision Lanes

Phase 4 remains inactive until an accepted Phase 3 transition and settlement.
Its later read-only discovery can be partitioned without assuming that every
store should move to PostgreSQL:

| Lane                     | Data classes                            | Required disposition                                                                                                              |
| ------------------------ | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Reporting                | PostgreSQL canonical plus memory option | confirm operating evidence; retain PostgreSQL authority and classify memory as runtime/test/retired behavior                      |
| collaboration knowledge  | Team and Workspace Notion/Obsidian      | choose retain, migrate, or synchronize per authority and conflict policy                                                          |
| local control state      | Admin and Agent Runtime SQLite          | choose local retention or a separately approved shared-store plan without conflating security/control and session/history meaning |
| conversation state       | process memory and Redis adapter        | decide durability, privacy, retention, and whether Redis is cache, coordination, or durable authority                             |
| runtime transport        | Dapr                                    | keep transport/delivery semantics separate from state authority                                                                   |
| test and temporary state | in-memory doubles                       | label retained test double, ephemeral runtime state, or retired implementation                                                    |

Each lane produces facts and a proposed disposition. One `judang` integration
owner synthesizes the cross-store matrix, and every migration becomes its own
future bounded plan rather than an implicit Phase 4 write.

## Validation And Stop Conditions

Validate this Phase 3A document slice with Markdown formatting and the selected
phase-plan checker when compatible with this roadmap layout. Before integration,
bind the exact changed paths and commit to a read-only review and run wider
fitness if the plan change crosses architecture governance.

Stop on target/base drift, missing or stale HITL decision, secret exposure,
unresolved writer ownership, exhausted retry fingerprint, unapproved registry
or database effect, provider failure, or a proposal being represented as an
observation. Production deployment remains prohibited until a separate future
effect packet names the exact target and authority.
