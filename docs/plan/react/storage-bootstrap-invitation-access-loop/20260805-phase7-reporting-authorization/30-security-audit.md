# Phase 7 Reporting Authorization Security Audit

## Decision

**ACCEPT**

The final Reporting implementation satisfies the frozen authorization contract
for the HTTP, RSC, and gRPC boundaries. The audit found no remaining anonymous,
caller-actor, cross-team, observer-write, wildcard-origin, service-only, or
error-reflection path. The latest writer diff and the updated
`20-implementation.md` were re-read after the final redaction and wildcard
Origin corrections, and the focused validations were independently repeated.

## Audited Sources

- Frozen contract: `00-shared-evidence.md`
- Writer report: `20-implementation.md`
- Reporting domain, application, event-sourcing, HTTP, gRPC, client,
  composition, RSC, runtime wiring, and focused tests
- Final domain authorization policy at
  `domain/report/report-authorization.ts` and the application-owned
  `report-session-authority-reader` port
- React deployment caller and its sole current call site
- Admin `GET /auth/session` contract and normal-session DTO
- Provenance Dapr report reader

## Route And RPC Inventory

### HTTP

| Route                   | Final authority and result                                                                                                                                                                                                                                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /report/health`    | Public. This is the only public Reporting HTTP route.                                                                                                                                                                                                                                                                 |
| `POST /report/deploy`   | Requires an exact configured Origin and one bounded `collab_session`; resolves the session through Admin with `no-store`; requires a current non-observer membership for body `teamId`; derives the event actor from the verified principal. Legacy `userId` is not in the DTO and an extra runtime field is ignored. |
| `GET /report/:reportId` | Requires one bounded `collab_session`; loads the report, then authorizes the verified subject against the restored report `teamId`. Missing and cross-team targets both return the same safe `404 resource.not-found` shape.                                                                                          |

The global HTTP exception filter regenerates every unknown or malformed
exception into an exact `{ code, retryable, correlationId }` DTO. It accepts an
existing safe DTO only when the status-derived code, retryability, exact keys,
and `reporting_` UUID correlation ID all match.

### RSC

| Route             | Final authority and result                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /report.rsc` | Requires exactly one bounded `collab_session` cookie. Query `teamId`, `reportId`, `view`, and `plugins` remain selectors only. A configured Reporting identity is attached to gRPC together with the request-local OBO session; the gRPC server authorizes the restored owner and RSC independently requires returned `report.teamId === query teamId`. Stable redacted 401/403/404/503 JSON is returned on failure. |

The Vite middleware is prefix-mounted, but `authorizeReportRscRequest` performs
an exact `url.pathname === '/report.rsc'` check. RSC construction requires
`REPORT_GRPC_URL`, `COLLAB_REPORTING_RSC_SERVICE_ID`, and
`COLLAB_REPORTING_RSC_SERVICE_TOKEN`; there is no anonymous fallback. Vite RSC
CORS is disabled.

### gRPC `collab.report.v1.ReportService`

| RPC                       | Capability     | Resource/actor decision                                                                               |
| ------------------------- | -------------- | ----------------------------------------------------------------------------------------------------- |
| `Initialize`              | `report:write` | Authorizes requested `teamId`; persists that owner; actor is verified OBO principal.                  |
| `CaptureOutline`          | `report:write` | Authorizes restored report team; actor is verified OBO principal.                                     |
| `CaptureWorkflowSnapshot` | `report:write` | Authorizes restored report team; actor is verified OBO principal.                                     |
| `SubmitWorkspaceResult`   | `report:write` | Authorizes restored report team; actor is verified OBO principal.                                     |
| `OpenReviewSession`       | `report:write` | Authorizes restored report team; actor is verified OBO principal.                                     |
| `RecordFeedback`          | `report:write` | Authorizes restored report team; both event actor and feedback `authorId` are verified OBO principal. |
| `ResolveFeedback`         | `report:write` | Authorizes restored report team; actor is verified OBO principal.                                     |
| `AcceptDecision`          | `report:write` | Authorizes restored report team; actor is verified OBO principal.                                     |
| `AttachEvidence`          | `report:write` | Authorizes restored report team; actor is verified OBO principal.                                     |
| `PreparePublication`      | `report:write` | Authorizes restored report team; actor is verified OBO principal.                                     |
| `CompletePublication`     | `report:write` | Authorizes restored report team; actor is verified OBO principal.                                     |
| `ReadReport`              | `report:read`  | Authorizes restored report team before returning the record.                                          |

All twelve methods enter the same exact authority resolver. It requires one
text value for each of:

- `x-collab-service-id`
- `x-collab-service-audience: reporting`
- `x-collab-service-token`
- `x-collab-on-behalf-of-session`

Duplicate, binary, blank, short, whitespace/comma-containing, wrong-audience,
unknown-service, wrong-token, insufficient-capability, and invalid-session
inputs fail closed. Service capabilities come only from
`COLLAB_REPORTING_SERVICE_IDENTITIES_JSON`. Protobuf actor fields and feedback
author fields were removed and their old field numbers reserved.

## Adversarial Contract Results

### Caller actor replacement — PASS

- HTTP deploy constructs `{ id: verifiedPrincipalId, kind: 'user' }`; an extra
  body `userId` is ignored by the explicit mapping.
- gRPC protobuf requests cannot express an actor or feedback author. Every
  write constructs the actor from verified OBO authority, and
  `RecordFeedback` sets `authorId` to the same principal.
- Focused tests inject attacker-shaped legacy values and assert the canonical
  principal reaches the command port.

### Event-replayed ownership — PASS

`teamId` is required in `ReportInitialized`, evolved into `Report`, and
restored from the event stream. The replay test asserts the initialization
event and rehydrated aggregate retain the same team. No side authorization map
was introduced.

### Hexagonal policy placement — PASS

The coordinator fan-in moved the pure report membership/resource decision from
`application/security` to `domain/report/report-authorization.ts`. The domain
policy imports no React, SDK, transport, storage, environment, or infrastructure
code. The application session-reader port depends inward on that domain
language, while HTTP, gRPC, Admin-fetch, and RSC mechanisms remain adapters.
No stale `application/security` import or duplicate policy remains.

### Cross-team non-enumeration — PASS

HTTP and gRPC authenticate before repository lookup. After lookup, missing and
out-of-team records converge on `resource.not-found` with the same transport
status and safe code. Neither path exposes title, revision, team, membership,
upstream text, or an existence-specific code. RSC also converts a query-team
mismatch to the same safe 404.

### Observer read-only — PASS

The common authorization decision permits observer reads and rejects observer
writes. HTTP deploy, gRPC initialization, and all subsequent gRPC mutations use
the write decision; reads use the read decision. Focused HTTP and gRPC tests
cover allowed observer reads and denied writes.

### Exact Origin and CORS — PASS

Browser mutation requires a string Origin exactly present in the normalized
allowlist. Originless and suffix near-matches are denied. Configuration rejects
bare `*`, wildcard hostnames such as `https://*` and
`https://*.example.com`, duplicate normalized origins, credentialed origins,
paths, queries, fragments, invalid protocols, and oversized lists. Nest CORS
uses the same exact allowlist with credentials and does not allow originless
requests.

### Exact service/OBO metadata and isolation — PASS

Service IDs, tokens, audience, and capabilities are bounded server
configuration. The client stores only the service identity and creates fresh
metadata from a required per-call OBO context. Tests construct distinct calls
and prove the first session is unchanged after creating the second; there is no
process-global mutable user session. Missing metadata denies all twelve RPCs
before reader or command logic.

### Configuration fail-closed — PASS

Reporting resolves trusted origins, the exact Admin origin, and a non-empty
bounded service identity list before either listener starts. Missing or invalid
configuration throws `ReportingSecurityConfigurationError`. RSC similarly
throws during construction for missing identity or endpoint configuration.

### Error redaction — PASS

HTTP uses exact safe DTOs with new correlation IDs. gRPC exposes only stable
status and code details. RSC maps gRPC statuses to stable safe JSON, adds
`private, no-store`, and never reflects an upstream body, message, token, path,
or stack. The Admin reader catches network, JSON, and projection failures and
returns no authority without surfacing raw details.

## External Caller Findings

- The React deployment workflow now requires and sends `teamId`, no longer
  accepts or serializes `userId`, and its sole call site supplies
  `activeTeamId`.
- Admin `GET /auth/session` reads only `collab_session`, sets
  `Cache-Control: private, no-store`, and returns the verified current normal
  session projection used by Reporting.
- Provenance `createDaprReportTraceReader` still sends only `{ reportId }` and
  no Reporting service/OBO metadata. It is therefore intentionally denied by
  every current Reporting gRPC method; Dapr routing/app ID is not treated as
  identity.

## Independent Validation

Passed:

- `npm --prefix apps/components/generic-sub-domain/reporting run typecheck`
- `npx tsc -p apps/components/generic-sub-domain/reporting/rsc/tsconfig.json --noEmit`
- `npm --prefix apps/components/generic-sub-domain/reporting run test`
  — 7 files, 34 tests, including the RSC security suite
- `npx vitest run apps/components/generic-sub-domain/reporting/test/report-rsc-security.test.ts`
  — focused RSC rerun, 1 file, 8 tests
- `npm --prefix apps/components/generic-sub-domain/reporting run lint`
- `git diff --check` for Reporting, writer report, and this audit

Coordinator fan-in validation, re-read after the final policy relocation:

- root `npm run typecheck` — passed
- E2E P0/P1 — 29 tests passed
- root `npm run fitness` with task-local
  `PYTHONPYCACHEPREFIX=/tmp/...` — passed

These final root results supersede the earlier transient package-local
project-reference `TS6310` attempt recorded during the concurrent writer phase.

## Residuals

- Deployment must install matching Reporting server/RSC identity variables.
  Missing values intentionally prevent startup.
- Provenance/Dapr report reads remain functionally unavailable until that
  external caller receives an exact Reporting identity and request-local OBO
  contract; this is outside the frozen writer scope.
- Existing pre-contract durable streams would need an explicit ownership
  migration. The current repository is in-memory and all new streams persist
  ownership in `report.initialized`.

None of these residuals reopens an anonymous or cross-team Reporting path.
