# Phase 7 Reporting Authorization Implementation

## Outcome

Implemented the frozen Reporting contract within the Reporting package. Report
ownership is now domain/event language, browser and gRPC actors are derived
from current Admin sessions, all RPCs require exact configured service identity
and per-call OBO, RSC is fail-closed, and client-visible failures are stable and
redacted.

## Contract Evidence

- `teamId` is required by `report.initialized`, restored into `Report`, and
  asserted after replay. It is not stored in a process-local authorization map.
- Owners and members may read/write; observers may read but not write. Missing,
  unknown, and cross-team reports return the same `resource.not-found` result
  after authentication.
- HTTP reads only `collab_session`, calls exact
  `TEAM_SERVICE_URL/auth/session` with `cache: no-store`, ignores legacy body
  `userId`, derives a user actor from the verified principal, and requires an
  exact trusted origin for deployment. CORS uses the same exact normalized
  allowlist with credentials.
- All twelve gRPC methods require exactly one service ID, `reporting` audience,
  bounded token, and bounded OBO session. Every call resolves the OBO session
  through Admin, requires `report:read` or `report:write`, authorizes the
  restored report team, and replaces transport actor/author data with the
  verified principal.
- The public gRPC client stores only configured service identity and requires
  OBO as a per-call argument. The proto no longer contains caller actor or
  feedback author fields.
- RSC construction requires a configured gRPC endpoint and Reporting identity.
  Requests read only `collab_session`, pass it as request-local OBO, require the
  returned report owner to match the requested `teamId`, and map upstream
  failures to safe 401/403/404/503 JSON without reflecting upstream details.
- HTTP safe DTOs contain only `code`, `retryable`, and a `reporting_` correlation
  ID. gRPC exposes only stable status/code details. Missing, duplicate,
  malformed, short, multi-valued, wrong-audience, and uncredentialed Dapr calls
  fail closed.
- Exact-origin parsing rejects normalized duplicates, wildcard hosts such as
  `https://*` and `https://*.example.com`, suffix matches, paths, and malformed
  origins. The global HTTP filter regenerates malicious or unknown exception
  bodies instead of trusting caller-shaped safe-looking fields.

## Files Changed

Domain and application:

- `apps/components/generic-sub-domain/reporting/domain/report/report.ts`
- `apps/components/generic-sub-domain/reporting/domain/report/events.ts`
- `apps/components/generic-sub-domain/reporting/domain/report/decide-report.ts`
- `apps/components/generic-sub-domain/reporting/domain/report/evolve-report.ts`
- `apps/components/generic-sub-domain/reporting/application/ports/inbound/deploy-mission-report.ts`
- `apps/components/generic-sub-domain/reporting/application/ports/inbound/report-command-port.ts`
- `apps/components/generic-sub-domain/reporting/application/ports/outbound/report-session-authority-reader.ts`
- `apps/components/generic-sub-domain/reporting/domain/report/report-authorization.ts`
- `apps/components/generic-sub-domain/reporting/application/use-cases/deploy-mission-report-use-case.ts`
- `apps/components/generic-sub-domain/reporting/index.ts`

HTTP, gRPC, client, and runtime wiring:

- `apps/components/generic-sub-domain/reporting/adapters/inbound/http/report-http-security.ts`
- `apps/components/generic-sub-domain/reporting/adapters/outbound/http/admin-session-authority.reader.ts`
- `apps/components/generic-sub-domain/reporting/adapters/inbound/grpc/security/report-grpc-authority.ts`
- `apps/components/generic-sub-domain/reporting/adapters/inbound/grpc/report-grpc-adapter.ts`
- `apps/components/generic-sub-domain/reporting/adapters/inbound/grpc/report.proto`
- `apps/components/generic-sub-domain/reporting/client/report-grpc-client.ts`
- `apps/components/generic-sub-domain/reporting/client.ts`
- `apps/components/generic-sub-domain/reporting/composition/security/reporting-security.options.ts`
- `apps/components/generic-sub-domain/reporting/providers/report.providers.ts`
- `apps/components/generic-sub-domain/reporting/providers/report.tokens.ts`
- `apps/components/generic-sub-domain/reporting/report-http.controller.ts`
- `apps/components/generic-sub-domain/reporting/report.controller.ts`
- `apps/components/generic-sub-domain/reporting/app.module.ts`
- `apps/components/generic-sub-domain/reporting/main.ts`
- `apps/components/generic-sub-domain/reporting/cqrs/commands/deploy-mission-report.command.ts`
- `apps/components/generic-sub-domain/reporting/cqrs/handlers/deploy-mission-report.handler.ts`
- `apps/components/generic-sub-domain/reporting/cqrs/handlers/read-report.handler.ts`

RSC:

- `apps/components/generic-sub-domain/reporting/rsc/entry.rsc.tsx`
- `apps/components/generic-sub-domain/reporting/adapters/inbound/rsc/report-rsc-route.ts`
- `apps/components/generic-sub-domain/reporting/adapters/inbound/rsc/report-rsc-security.ts`
- `apps/components/generic-sub-domain/reporting/rsc/report-share-view-adapter.ts`
- `apps/components/generic-sub-domain/reporting/rsc/vite.config.ts`

Tests and documentation:

- `apps/components/generic-sub-domain/reporting/test/deploy-mission-report-use-case.test.ts`
- `apps/components/generic-sub-domain/reporting/test/report-ownership-authorization.test.ts`
- `apps/components/generic-sub-domain/reporting/test/reporting-security-options.test.ts`
- `apps/components/generic-sub-domain/reporting/test/admin-session-authority-reader.test.ts`
- `apps/components/generic-sub-domain/reporting/test/report-http-authorization.test.ts`
- `apps/components/generic-sub-domain/reporting/test/report-grpc-authorization.test.ts`
- `apps/components/generic-sub-domain/reporting/test/report-rsc-security.test.ts`
- `apps/components/generic-sub-domain/reporting/README.md`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-phase7-reporting-authorization/20-implementation.md`

## Validation

- Focused authorization suite: 6 files, 33 tests passed.
- Reporting package typecheck: passed.
- Reporting RSC typecheck: passed.
- Reporting package full tests: 7 files, 34 tests passed, including RSC.
- Focused RSC tests: 1 file, 8 tests passed.
- Reporting package lint: passed.
- Reporting package build: passed.
- Target README/implementation report Prettier check: passed.
- `git diff --check` for Reporting and this report: passed.

## Residuals And Fan-In

- The coordinator owns the React deployment caller update: supply `teamId` and
  remove legacy `userId` from the browser request.
- Deployment configuration must install matching
  `COLLAB_REPORTING_SERVICE_IDENTITIES_JSON` entries and the RSC client identity
  variables. Missing configuration intentionally prevents listener/RSC startup.
- Provenance/Dapr remains uncredentialed and is intentionally denied. Adding an
  exact Reporting identity and request-local OBO to that caller is outside this
  writer scope.
- Shared authorization E2E, React caller typecheck, root typecheck, and root
  fitness remain coordinator-owned fan-in validations.
- Reporting persistence is currently in-memory. New streams carry durable
  ownership; if an external durable journal containing pre-contract
  `report.initialized` events is introduced, it requires an explicit ownership
  migration rather than an anonymous compatibility fallback.
