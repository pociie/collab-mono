# Phase 3: Production Container And Migration Delivery

- Phase ID: `phase-3-production-container-and-migration-delivery`
- Plan status: `planned`
- Plan ref: `docs/plan/backend-platform/nestjs-prisma-postgresql-adoption-roadmap.md`
- Phase revision: `3`
- Owner: `judang` (`backend-production-delivery-owner` role)
- Predecessor phase: `phase-2-database-test-and-local-infrastructure`
- Successor phase: `phase-4-existing-store-coexistence-and-adoption`
- Canonical state ref: `.collab/memory/backend-platform-adoption/phase-3/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Turn the tested Reporting PostgreSQL pilot into a production-deliverable,
observable, and recoverable service using an immutable Docker image, explicit
Prisma migration delivery, bounded `pg` pools, health/readiness checks,
graceful shutdown, and rollback/restore procedures.

Phase 3 executes through four internal gates. The gates preserve one phase
contract while preventing decision research, source mutation, rehearsal, and
provider acceptance from being treated as interchangeable evidence:

1. `3A` — production decision and capability readiness;
2. `3B` — immutable image and runtime delivery implementation;
3. `3C` — migration, restore, shutdown, and rollback rehearsal;
4. `3D` — provider acceptance and delivery readiness.

The [Phase 3 HITL decision packet](../phase-3-hitl-decision-packet.md) owns the
questions, accepted candidates, unresolved fields, evidence grades, and source
mutation stop gate for these internal stages.

The selected image-build framework is
[`knowledge:tool:docker-buildkit-buildx-bake`](../../../../artifacts/knowledge/tools/docker-buildkit-buildx-bake-capability-profile.md).
It supplies capability and usage guidance only; this phase contract retains
build, publication, migration, deployment, and acceptance authority.

## Entry Gate

- Phase 2 completed with accepted real PostgreSQL test and local infrastructure
  evidence bound to the current schema/migrations.
- Production repository, image namespace, target platform, PostgreSQL owner,
  backup/restore owner, CI/CD owner, and release authority are explicitly
  named. The exact staging host, database, secret provider, and deployment
  limits may remain deferred while only the bounded Phase 3B image/runtime lane
  is active.
- A delivery target contract freezes base, head, PR target, CI checks, and
  deployment evidence.
- Choices that shape the selected execution lane are approved before source
  mutation; unresolved choices stop only their affected lane or external
  effect.

All named human roles may be performed by `judang` while developing the
project alone. Role identity does not collapse authority: registry publication,
staging migration, staging deployment, production migration, production
deployment, restore, and merge remain distinct decisions and receipts.

## Inputs And Evidence

Use the exact accepted schema/migration and image-compatible PostgreSQL target,
current deploy configuration, Woodpecker workflows, service start scripts,
health endpoints, security configuration, expected replica count, database
connection limit, availability/recovery objectives, secret delivery contract,
and backup/restore capability evidence.

## Owned Scope

- Reporting production multi-stage Dockerfile and deterministic build context.
- Non-root runtime, signal propagation, minimal runtime dependencies, generated
  Prisma client inclusion, and startup command.
- Separate non-interactive `prisma migrate deploy` delivery step or job.
- Liveness and database-aware readiness behavior.
- Pool-size, acquisition/connection timeout, application name, TLS, and replica
  budget configuration through validated config.
- Graceful Nest shutdown and database resource cleanup.
- CI image build, migration validation, container smoke, and delivery evidence.
- Roll-forward, prior-image compatibility, and database restore runbook.

## Non-Scope

- Running a production deployment without explicit release authority.
- Storing credentials in images, Compose files, source, logs, or PR evidence.
- Automatic destructive rollback or editing applied migrations.
- Migrating other bounded contexts or external provider data.
- Replacing the repository's CI/CD platform.
- Production PGlite or in-memory fallback.

## Allowed Task Kinds

Allow implementation, security/build review, migration rehearsal against an
approved disposable environment, independent validation, one bounded
correction per fingerprint, and transition-only work. External deployment and
production migration are separate effect-authorized tasks.

## Execution Contract

1. Build an immutable multi-stage image from the repository-pinned Node/npm
   toolchain. Generate Prisma artifacts in the build stage and run as a
   non-root runtime user with correct signal forwarding.
2. Keep application start and schema migration separate. CI/CD applies only
   committed migrations with `prisma migrate deploy` under a single named
   migration owner before code requiring the schema becomes ready.
3. Calculate `pg` pool maximum and timeouts from database capacity divided
   across expected replicas and operational headroom. Validate all values at
   startup.
4. Liveness proves the process can respond; readiness proves required database
   access and schema compatibility without leaking credentials or internals.
5. Enable Nest shutdown hooks and prove SIGTERM stops listeners and releases
   owned database resources within the target grace period.
6. Rehearse migration, new image startup, rollback to the last compatible
   image, and restore/roll-forward against an approved non-production database.
7. Publish provider CI and deployment evidence separately from local checks.
   Phase 3B builds but does not publish; GHCR publication and every staging
   effect require separate authority.

## Internal Gate Contract

### Phase 3A — Decision And Capability Readiness

- Read repository and provider capability evidence without source mutation.
- Resolve or explicitly defer every `P3-D01` through `P3-D20` decision.
- Bind accepted decisions to the exact target HEAD and governing-contract
  digests.
- Stop the affected Phase 3B lane when a field that shapes that lane is unknown;
  do not use a database, recovery, or deployment unknown to stop an otherwise
  accepted image-build lane.

### Phase 3B — Immutable Image And Runtime Delivery

- Implement only decisions accepted by the Phase 3A transition.
- Build for `linux/amd64` with Docker BuildKit and Buildx Bake. Use
  `ghcr.io/pociie/collab-reporting:sha-<git-sha>` only as the build alias;
  deployment identity is the registry-observed manifest digest.
- Use isolated writer claims for container, runtime, migration-delivery, and CI
  surfaces; serialize shared manifests and phase documents.
- Building an image locally does not authorize registry authentication,
  `--push`, publication, migration, or deployment. The exact staging host may
  remain unknown until Phase 3D.

### Phase 3C — Non-Production Rehearsal

- Use an explicitly approved disposable or isolated non-production PostgreSQL
  target.
- Prove empty and existing-database migration, new-image startup, readiness,
  SIGTERM drain, prior-compatible-image fallback, backup, restore, known read,
  known write, and domain/concurrency invariants.
- A successful restore command alone is not acceptance.

### Phase 3D — Provider Acceptance

- Name and approve the exact staging host, PostgreSQL instance, network and
  secret boundary, resource limits, and rollout method before an effect.
- Observe provider CI, immutable image digest, security attestations, migration
  receipt, approved staging observation, and resource settlement separately.
- Phase completion records delivery readiness. It does not authorize or imply a
  production deployment.

## Observation

Observe image digest/size/SBOM if available, runtime user, included files,
secret scan, build reproducibility, migration status and duration, schema
version, readiness transitions, connections per replica, pool wait/timeouts,
SIGTERM duration, prior-image compatibility, restore rehearsal, CI statuses,
and exact candidate commit/tree.

## Completion Contract

- The image builds reproducibly, runs as non-root, contains required generated
  artifacts but no development secrets, and passes container smoke tests.
- Migration delivery is explicit, non-interactive, serialized, observable, and
  never uses `migrate dev`, `migrate reset`, or `db push` in production.
- Liveness/readiness and graceful shutdown pass against real PostgreSQL.
- Pool budgets are documented and validated for the accepted replica count.
- A non-production rehearsal proves migrate, start, prior-compatible-image
  fallback, and restore/roll-forward paths.
- Required CI, security, deployment-config, typecheck, and fitness checks pass;
  external deployment remains separately authorized.

## Stop Conditions

Stop on missing production owner, secret or backup boundary, unbounded pool,
unknown replica count, non-reproducible image, migration/startup race,
destructive or irreversible SQL without approval, readiness that cannot
distinguish dependency failure, failed shutdown, absent restore evidence,
provider CI failure, or target-base drift.

## HITL Conditions

Require explicit effect authority for registry publication, staging or
production migration, deployment, secret changes, database role changes,
destructive SQL, rollback/restore execution, availability-risk acceptance, and
merge/release approval.

The same person may approve several gates as `judang`, but each approval must
name the role, exact effect, target, revision, invalidation conditions, and
whether it grants source authority or external-effect authority.

## Worker Settlement

Build, migration rehearsal, validation, and delivery roles keep separate
authority. Before transition, all temporary registries/databases/containers are
settled, the integration worktree is clean, exact provider CI status is known,
and no unapproved deployment or migration remains active.

## Validation

Run schema/migration validation, image build, image secret/non-root inspection,
container health/readiness and SIGTERM smoke, migration and restore rehearsal,
then:

```sh
npm --prefix apps/components/generic-sub-domain/reporting run build
npm --prefix apps/components/generic-sub-domain/reporting run test
npm run ci:validate
npm run typecheck
npm run fitness
```

Run repository-owned deployment validation for the exact selected target and
record any external CI/status checks without treating local success as provider
acceptance.

## Retry And Replan

Fingerprint by image, migration, target database, deployment config, failed
gate, and candidate tree. A correction reruns the failed gate and all gates
invalidated by image or migration change, followed by the complete phase
validation. Two identical or three total rejections require replan.

## Blocked External Policy

Missing registry, CI, database, secret, backup, or deployment capability is a
typed external blocker with owner, digest, and wake condition. An unchanged
blocker permits no repeated publication or migration attempt.

## Transition And Successor

Phase 4 may be selected after source and delivery configuration are accepted,
provider CI is visible, rehearsal succeeds, and all phase resources settle.
The transition does not itself authorize production deployment; it records
that the platform is deliverable and ready for existing-store disposition work.

## Rollback

Use expand/contract compatibility, stop new rollout, restore the last compatible
image, and execute the accepted roll-forward or database restore procedure.
Never rewrite an applied migration or run a broad database reset. Preserve all
receipts and reconcile partial effects before another attempt.

## Evidence

Retain image and source digests, build/security inspection, migration and schema
status, pool calculation, health/shutdown smoke, backup/restore rehearsal,
provider CI, exact candidate commit/tree, independent acceptance, settlement,
and transition/effect receipts.

## Outputs

Produce the production Docker build, explicit migration delivery contract,
health/readiness and shutdown behavior, bounded pool configuration, operational
runbook, CI/deployment evidence, and completion or typed blocked/replan
transition.
