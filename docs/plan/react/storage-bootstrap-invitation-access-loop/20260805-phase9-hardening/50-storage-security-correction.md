# Phase 9 Lane B Storage Security Correction

## Decision

**ACCEPT_WITH_RESIDUAL**

P9-B-F-01 through P9-B-F-04 are closed in the selected Board, Workspace, and
Chat packages. Authoritative storage-backed scope now stops on the latest
refresh failure without changing the independently resolved Admin session;
released storage status is allowlisted and bounded; every successful writer
mutation reloads the corresponding projection with propagated failure; and
Board/Chat no longer forward safe-looking exception payloads unless the
released shape is canonical.

The residual is not an authorization fallback. Board's unauthenticated Dapr
subscriptions and Provenance's metadata-incomplete Reporting call remain
unavailable, as accepted in the lane-B audit. External Notion, Obsidian, Dapr,
Provenance, and secret-manager systems were not enabled or called. The root
typecheck remains red for seven unrelated Admin/Web errors described under
Validation; all selected package gates and repository fitness are green.

The task named `apps/services/chat-gateway/**`, which does not exist in this
tree. The correction was applied to the current Chat owner at
`apps/components/generic-sub-domain/chat-gateway/**`; no compatibility shim or
new service path was created.

## Closed Findings

### P9-B-F-01 — authoritative scope fails closed across outage and recovery

- `WorkspaceStorageSession` keeps the last-known snapshot for explicitly
  non-authoritative consumers, but records only `storage.unavailable` or
  `storage.unconfigured`; it never stores a provider exception message
  (`board/adapters/outbound/storage/workspace-storage-session.ts:7-16,71-102`).
- All storage-backed authorization lookups use one
  `authoritativeSnapshot()` gate. After freshness is attempted, any current
  storage error raises the stable
  `WorkspaceAuthorizationScopeUnavailableError` before document, mission,
  goal, work-area, or relationship lookup touches the retained snapshot
  (`board/adapters/outbound/read-model/workspace-authorization-scope.reader.ts:22-36,55-103`).
- The HTTP authorization service converts only that stable application-port
  signal to canonical HTTP 503 with code `storage.unavailable`, retryability
  `true`, and a bounded correlation ID; unrelated exceptions are not relabeled
  (`board/adapters/inbound/http/security/board-authorization.service.ts:70-77,120-152,180-188`).
- The focused outage scenario loads Team/project 1, injects a provider canary
  failure, proves authoritative lookup stops while the retained revision stays
  non-authoritative, explicitly reloads a recovered Team/project 2 snapshot,
  and proves the replacement projection is used
  (`workspace-authorization-projection.test.ts:51-98`). The authorization
  service test resolves the identical current Admin authority before and after
  the storage-scope rejection, proving the storage failure does not erase or
  replace the session principal.

### P9-B-F-02 — released storage status is bounded and redacted

- Session status no longer contains Obsidian URLs, constructed Notion URLs,
  database IDs, or raw provider messages. Its only error vocabulary is
  `storage.unavailable | storage.unconfigured`
  (`workspace-storage-session.ts:7-16,71-82,91-102`).
- The Board release mapper copies only current adapter, available adapters,
  configured booleans, projection metadata, refresh interval, and an
  allowlisted error code. It emits no `details`, provider URL, provider ID, or
  diagnostic body
  (`board/composition/workspace-storage/workspace-storage.providers.ts:68-83,169-188`).
- Malicious status tests inject a provider body, HTTP URLs, database ID,
  request ID, token-shaped value, and local path. None is present in the
  released value, while the two bounded error codes remain stable
  (`workspace-storage.providers.test.ts:4-46`). The outage/recovery test also
  proves the raw thrown provider canary is absent directly from session status.

### P9-B-F-03 — successful mutations reload projections

- Notion manifest synchronization now awaits `reloadFrom('notion', true)`
  after success. Obsidian mission-deploy, extraction, and mission-status writes
  each await `reloadFrom('obsidian', true)` after the provider mutation
  (`workspace/application/use-cases/workspace-storage-writer-use-cases.ts:69-77,136-140,157-163,180-200`).
- Existing document creation retains its successful Obsidian reload at
  lines 107-112. A failed mutation does not claim a reload, and a failed
  post-mutation reload is propagated rather than silently declaring fresh
  state.
- Focused Workspace tests cover the four newly locked mutation paths and the
  failure boundary at **1 file, 3 tests passed**
  (`workspace/test/workspace-storage-writer-use-cases.test.ts:9-58`).

### P9-B-F-04 — canonical Board and Chat error release

- Board now requires exactly `code`, `correlationId`, and `retryable`; a UUIDv4
  `board_` correlation format; and a locked status/code/retryability pair.
  HTTP 401 retains the two legitimate authentication and internal-service
  pairs, and HTTP 503 retains the two legitimate storage/internal unavailable
  pairs. Any extra key, mismatched code, retryability drift, or malformed
  correlation is replaced with a newly generated canonical error
  (`board/adapters/inbound/http/security/safe-http-error.ts:48-109`).
- Board malicious canaries cover extra provider detail, a status-mismatched
  code, and retryability/correlation mismatch; canonical storage-unavailable is
  preserved (`safe-http-error.test.ts:5-48`).
- Chat extracts at most an allowlisted code from a downstream `WsException` and
  always regenerates `{ code, message: code }`; it never rethrows the original
  object (`chat-gateway/adapters/inbound/websocket/chat.gateway.ts:342-353,446-466`).
  The malicious canary carries an allowed code plus a provider URL, token,
  request ID, and mismatched message, and the released object has exactly two
  canonical keys (`chat.gateway.test.ts:392-415`).

## Preserved Fail-Closed Residuals

- Chat `submit_adjustment` still reaches `rejectUnownedEvent` before any
  Dapr-facing capability (`chat.gateway.ts:213-215,363-365`).
- Board `/workflow-events` and `/declaration-events` remain unauthenticated
  subscription handlers and therefore are not treated as callable identity
  boundaries (`board/adapters/inbound/dapr/subscription.controller.ts:20-48`).
- Provenance still calls Reporting with only `{ reportId }`, so Reporting's
  exact service/OBO gate rejects the request before lookup
  (`provenance/adapters/outbound/dapr/create-dapr-report-trace-reader.ts:18-24`).

No correction changed these paths or converted transport location, app ID,
environment mode, or routing into authority.

## Validation

All commands ran with `COLLAB_E2E_LIVE`, `COLLAB_RAG_LIVE`,
`COLLAB_CHAT_LIVE`, `COLLAB_NOTION_LIVE`, and `NOTION_LIVE_E2E` unset.

- Focused Board correction: **4 files, 14 tests passed**.
- Focused Workspace writer correction: **1 file, 3 tests passed**.
- Focused Chat canonicalization: **1 file, 13 tests passed**.
- Full Board package: **12 files, 46 tests passed**; typecheck passed; ESLint
  passed.
- Full Workspace package: **7 files, 42 tests passed**; typecheck passed;
  ESLint passed.
- Full Chat package: **260 files, 683 tests passed**; typecheck passed; ESLint
  passed.
- Targeted ESLint passed for every correction source/test. Targeted Prettier
  check passed for all correction files, and `git diff --check` passed.
- `npm run fitness`: passed governance fitness, strict module documentation,
  strict plugin runtime validation, and the Turbo fitness invocation (the
  latter had no package fitness tasks to execute).
- `npm run typecheck`: failed with **7 unrelated errors** in the pre-existing
  Admin/Web lane: five missing `@collab/app-admin/inbound` exports across
  `team-members-administration-resource.ts`, `manage-team-members.ts`, and
  `MemberAdministration.tsx`, plus two implicit-`any` parameters in
  `MemberAdministration.tsx`. The selected Board, Workspace, and Chat package
  typechecks all pass.
- The package-wide Board `format:check` is not a clean repository gate: it
  reports **227 pre-existing files**, predominantly generated `dist/**` plus
  untouched `goal-workspace/query-handlers.ts`. No generated or out-of-scope
  file was reformatted; the correction-only Prettier gate is green.

## Boundary

This is non-live correction evidence. It proves fail-closed behavior,
projection replacement, bounded release, and malicious-payload handling using
in-memory fakes and current package suites; it does not claim a live provider
outage/recovery exercise. Dapr and Provenance remain unavailable residuals,
not accepted capabilities.
