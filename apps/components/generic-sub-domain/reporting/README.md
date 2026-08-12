# Reporting Service

## Boundary

- Package: `@collab/service-reporting`
- Boundary key: `service-reporting`
- Source path: `apps/components/generic-sub-domain/reporting`
- Governance role: `generic-subdomain-service`
- Shape: `full-hexagonal`

This module owns the reporting service domain for mission report streams,
workspace snapshots, review decisions, evidence records, publication packages,
and trace graph construction.

## Responsibilities

- Start and evolve mission report streams from command use cases.
- Persist the owning `teamId` in report initialization events so ownership is
  restored with the aggregate during replay.
- Capture workspace, goal, workflow, step, prompt, adjustment, evidence, review,
  and publication facts as report state.
- Restore report state from event streams and calculate trace graph projections.
- Expose reader and command ports for report creation, deployment, and lookup.
- Provide UI, gRPC, client, and engine surfaces through explicit public
  subpaths.

## Does Not Own

- Workspace document parsing, mission drafting, or goal lifecycle ownership.
- Agent runtime execution, model selection, or workflow planning internals.
- Provenance traversal over already-built trace graphs.
- Concrete process startup, deployment topology, or persistent infrastructure
  beyond outbound ports and adapters.

## Provided Collaborations

- Inbound Port: report command, deploy mission report, and report reader
  contracts.
- Read Model: report, workspace snapshot, evidence, review, publication, and
  trace graph domain contracts.
- Client Adapter: report gRPC client surface.
- Runtime Adapter: authenticated HTTP, gRPC, RSC, and UI dispatcher surfaces.
- Composition Bundle: in-memory and configurable report composition factories.

## Consumed Collaborations

- Outbound Port: report repository, event journal, event id generator, and clock
  capabilities.
- Read Model: workspace and execution snapshots supplied by upstream runtime
  modules.
- Runtime Adapter: storage, transport, and UI bindings supplied by composition
  or app runtime packages.
- Admin authority: `TEAM_SERVICE_URL/auth/session` resolves the only accepted
  browser and OBO subject from the opaque `collab_session` value.

## Authorization Boundary

Reports are team resources. Owners and members may read and mutate them;
observers may read only. HTTP reads and mutations derive their actor solely
from the verified normal session, and browser mutations plus credentialed CORS
use exact normalized entries from `COLLAB_TRUSTED_ORIGINS`.

Every gRPC method requires exactly one `x-collab-service-id`,
`x-collab-service-audience: reporting`, `x-collab-service-token`, and
`x-collab-on-behalf-of-session`. Server identities and `report:read` or
`report:write` capabilities come from
`COLLAB_REPORTING_SERVICE_IDENTITIES_JSON`; request actor fields are absent and
feedback authors are the verified OBO principal. The client takes the OBO
session per call and never retains a user's session.

The RSC process requires `REPORT_GRPC_URL`,
`COLLAB_REPORTING_RSC_SERVICE_ID`, and
`COLLAB_REPORTING_RSC_SERVICE_TOKEN`. It reads only the incoming
`collab_session` cookie and fails construction closed when that identity is
missing. Uncredentialed Dapr and Provenance calls are intentionally denied.

## Public Surfaces

| Subpath                            | Purpose                            |
| ---------------------------------- | ---------------------------------- |
| `@collab/service-reporting`        | Domain and application contracts.  |
| `@collab/service-reporting/client` | Report gRPC client adapter.        |
| `@collab/service-reporting/engine` | Report composition root.           |
| `@collab/service-reporting/grpc`   | gRPC inbound adapter.              |
| `@collab/service-reporting/ui`     | UI dispatcher and state selectors. |

Do not deep-import adapter or composition files. Add a package export before a
new collaboration becomes public.

## Structure Notes

This is a full hexagonal service module. Domain and application code should stay
transport-independent; gRPC, UI, persistence, and memory implementations must
remain adapter or composition concerns.

## Local PostgreSQL Development

Use Node `>=22.22 <23` and npm 10. Keep the Reporting source process on the
host; Docker Compose owns only PostgreSQL. From the repository root:

```sh
npm --prefix apps/infra run postgresql:start
npm --prefix apps/infra run postgresql:health
```

Then configure the runtime, deploy the committed Prisma migrations, and start
Nest watch:

```sh
export REPORTING_PERSISTENCE_DRIVER=postgresql
export DATABASE_URL=postgresql://collab:collab_local@127.0.0.1:5432/collab
export REPORTING_DATABASE_POOL_MAX=5
export COLLAB_TRUSTED_ORIGINS=http://127.0.0.1:3000
export TEAM_SERVICE_URL=http://127.0.0.1:3001
export COLLAB_REPORTING_SERVICE_IDENTITIES_JSON='[{"serviceId":"local-reporting-client","token":"local-development-token-000000000000","capabilities":["report:read","report:write"]}]'
npm --prefix apps/components/generic-sub-domain/reporting run prisma:migrate:deploy
npm --prefix apps/components/generic-sub-domain/reporting run dev
```

The watch command uses the package-local Nest CLI configuration and restarts
the host process after TypeScript changes. Check `/liveness` for process-only
health and `/readiness` for runtime acceptance plus database access on the
configured `REPORT_HTTP_PORT` (default `3004`). `/report/health` remains a
compatibility alias for `/readiness`. Use
`npm --prefix apps/infra run postgresql:logs` for bounded database logs and
`npm --prefix apps/infra run postgresql:stop` for an ordinary stop that keeps
the named volume. The separately documented reset command is destructive and
must never be substituted for stop.

The real database gate requires a Docker-compatible runtime and creates its own
pinned PostgreSQL Testcontainer:

```sh
npm --prefix apps/components/generic-sub-domain/reporting run test:postgresql
```

This focused gate is intentionally separate from the default unit-test command.
PGlite is not an accepted substitute. CI must expose a Docker API before adding
this command to the required workflow; changing that runner capability requires
owner approval.

## Phase 3B Container Build

The production image uses Docker BuildKit with Buildx Bake. It is built for
`linux/amd64`, runs as the non-root `node` user, and uses the exact source
commit in its OCI revision label and SHA tag alias. Runtime code and
dependencies remain root-owned and read-only to the process; `/tmp` is the only
declared writable scratch path.

Use the canonical wrapper for every evidence-bearing build. It rejects dirty or
untracked source and rejects a `GIT_SHA` that differs from the checked-out
commit.

From the repository root, inspect the resolved target before building:

```sh
apps/components/generic-sub-domain/reporting/scripts/build-container.sh \
  --print reporting-local
```

Load the image into the local Docker image store without publishing it:

```sh
apps/components/generic-sub-domain/reporting/scripts/build-container.sh \
  reporting-local
```

Create a local OCI archive with SBOM and provenance attestations:

```sh
mkdir -p .tmp
apps/components/generic-sub-domain/reporting/scripts/build-container.sh \
  reporting-oci
```

The tag `ghcr.io/pociie/collab-reporting:sha-<git-sha>` is an alias only. These
targets have no registry output and must not be invoked with `--push` during
Phase 3B. Registry authentication/publication and deployment by the observed
manifest digest require separate effect authority.

## Validation

```sh
npm --prefix apps/components/generic-sub-domain/reporting run typecheck
npx tsc -p apps/components/generic-sub-domain/reporting/rsc/tsconfig.json --noEmit
npm --prefix apps/components/generic-sub-domain/reporting run test
npm --prefix apps/components/generic-sub-domain/reporting run test:postgresql
npx vitest run apps/components/generic-sub-domain/reporting/test/report-rsc-security.test.ts
npm --prefix apps/components/generic-sub-domain/reporting run lint
npm run fitness:module-docs
```
