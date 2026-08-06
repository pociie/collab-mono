# Phase 9 Lane B Security And Recovery Audit

## Decision

**REJECT**

Current direct HTTP, RSC, WebSocket, and gRPC authorization remains materially
consistent with the accepted Phase 7 contract. The focused current suites prove
normal-session re-resolution, revocation, member/observer/owner/storage-admin
separation, exact service identity and request-local OBO, actor replacement,
non-enumeration, and the existing bounded error paths. The uncredentialed Board
Dapr callbacks and Provenance Reporting reader also remain the previously
accepted fail-closed residuals; no Dapr or Provenance capability was opened.

Lane B cannot be accepted because Phase 9's storage outage/recovery and
projection-reload requirement is neither implemented safely nor covered by an
executable scenario. Board can authorize from a stale resource projection after
a refresh failure, exposes raw provider failure text and provider URLs/IDs in a
successful storage-status response, and does not invalidate/reload the
projection after several successful storage mutations. Board HTTP and Chat
socket error guards also pass through safe-looking exception objects without
requiring the exact bounded shape, leaving a canary-reflection path that
Reporting already closes correctly.

No live Notion, Obsidian, Dapr, Provenance, or secret-manager operation ran. No
source, fixture, manifest, active-plan, or prior evidence file was changed; this
report is the only audit output.

## Accepted Current Enforcement

### Admin HTTP and RSC

- Browser authority is derived only from the opaque `collab_session`; current
  session state is resolved server-side and responses use `private, no-store`.
- Team navigation and project projections are filtered to current memberships.
  Missing, malformed, and out-of-scope Team selectors converge on
  `resource.not-found`.
- Observers retain reads but cannot mutate. Team owner authority and
  `storage:manage` remain independent axes.
- Service calls require exact configured capability/audience/token plus a
  currently verified OBO session; an invalid service credential never falls
  back to a browser cookie.
- Focused current evidence: Admin inbound security **7 files, 30 tests passed**.

### Board HTTP and server projections

- Browser mutations resolve current Admin authority and require exact Origin.
- Workspace reads are filtered to the verified membership's project list;
  observers are stopped before command dispatch, and owner status alone cannot
  manage storage.
- Document, mission, goal, and graph selectors are resolved from server-side
  workspace state before the common membership/action decision.
- Focused current evidence: Board authorization **4 files, 14 tests passed**.

### Chat WebSocket

- Socket admission requires exact Origin and one bounded cookie. Every event
  re-resolves the current session; revocation disconnects only that subject.
- Allowed actor fields are replaced by the verified principal. Observer writes,
  cross-Team targets, caller filesystem context, and unowned process-global
  operations remain denied.
- Protected Admin and Board calls carry exact least-privilege identities and the
  current AsyncLocalStorage-bound OBO session; concurrent sockets and later CLI
  work do not inherit one another's authority.
- Focused current evidence: Chat security **5 files, 27 tests passed**.

### Reporting HTTP, RSC, and gRPC

- HTTP deploy derives the actor from the current Admin session and exact Origin;
  reads authorize the restored report Team.
- RSC requires one bounded cookie and sends it request-locally as OBO with an
  exact Reporting read identity. Query values remain selectors only.
- All twelve gRPC methods require exact service ID, `reporting` audience,
  configured capability/token, and current OBO session before reader or command
  logic. Mutation actors and feedback authors come from that OBO principal.
- Observer reads and denied writes remain distinct, while missing and
  cross-Team reports converge on `resource.not-found`.
- Reporting's HTTP filter is the correct comparison point: it accepts an
  existing safe error only when keys, status-derived code/retryability, and the
  correlation-ID format match exactly
  (`adapters/inbound/http/report-http-security.ts:104-116`).
- Focused current evidence: Reporting security **6 files, 33 tests passed**.

### Cross-transport, revocation, and non-enumeration

The direct E2E matrix invokes current controllers and adapters rather than only
pure policies. It covers revoked sessions, principal isolation, member/observer/
owner/storage-admin decisions, exact Origin, exact service/OBO metadata,
actor-field replacement, complete missing-versus-out-of-scope response
equality, socket error redaction, and denied Dapr/Provenance paths. It passed at
**3 files, 26 tests** with every live flag explicitly unset.

## Accepted Durable Audit Evidence

The current Admin SQLite audit stream stores bounded event type, actor/subject
identifiers, and occurrence time rather than plaintext credentials. Focused
control-store and invitation-audit tests passed at **2 files, 25 tests** and
continue to prove that bootstrap/session tokens, storage credentials, and
invitation plaintext are absent from durable audit evidence. Admin session DTO,
Chat prompt-failure, Reporting HTTP/gRPC/RSC, and E2E safe-error tests also
remain green.

That accepted durable evidence does not cure the successful Board storage-status
response leak described below.

## Blocking Findings

### P9-B-F-01 — Storage refresh failure leaves authorization on stale scope

Severity: **High / acceptance blocking**

`WorkspaceStorageSession.reloadFromAdapter` catches a provider failure, keeps
the prior `currentSnapshot`, stores the error, and marks the failed attempt as
fresh by updating `loadedAt`
(`board/adapters/outbound/storage/workspace-storage-session.ts:90-107`).
`WorkspaceAuthorizationScopeProjection` then calls `ensureFresh` and immediately
resolves document, mission, goal, and relationship scope from that retained
snapshot without checking `session.status.error`
(`board/adapters/outbound/read-model/workspace-authorization-scope.reader.ts:20-34,53-95`).

The browser/service principal and membership still come from current Admin
authority, so an outage does not erase or replace identity. However, a changed
provider-side document/mission Team or project cannot be observed during the
outage, and the stale resource scope can still authorize Board commands. The
failed reload is also suppressed until the refresh interval elapses unless a
privileged explicit reload occurs. This is not a safe preservation of
authorization state and is more than missing test evidence.

Smallest correction:

1. Preserve the current Admin session identity, but make every storage-backed
   authorization-scope resolution stop with one target-independent bounded
   `storage.unavailable` response whenever the latest required refresh failed.
2. Do not perform resource lookup or command dispatch from the retained
   projection in that state. A last-known snapshot may remain available only to
   an explicitly classified non-authoritative read path.
3. Add one non-live outage/recovery scenario proving the same session principal
   survives, resource mutations are denied during outage, a recovered explicit
   reload replaces the snapshot and clears the error, and authorization uses the
   recovered Team/project scope.

### P9-B-F-02 — Successful storage-status responses release raw provider detail

Severity: **High / acceptance blocking**

On reload failure, `WorkspaceStorageSession` assigns an arbitrary
`Error.message` or `String(error)` to `lastError`
(`workspace-storage-session.ts:102-104`). Its public status also constructs an
Obsidian endpoint URL and a Notion URL containing the database ID
(`workspace-storage-session.ts:73-87`). The Board composition copies all three
values into `error` and `details`
(`board/composition/workspace-storage/workspace-storage.providers.ts:68-88`),
the application DTO mapping preserves them
(`board/application/use-cases/workspace-storage/workspace-storage.use-cases.ts:28-40`),
and `GET /admin/storage` returns that successful DTO to the caller
(`board/adapters/inbound/http/admin.controller.ts:129-135`).

Because this is a successful response, the global safe-error filter does not
redact it. A provider body, request ID, filesystem/network location, token-shaped
substring, Obsidian URL, or Notion database ID can therefore be released. The
current direct and package tests do not exercise this canary path.

Smallest correction:

1. Replace `lastError` in every released storage DTO with a stable bounded code
   and retryability flag; keep raw diagnostics only in a protected server sink.
2. Remove provider URLs and provider resource IDs from released status evidence,
   or introduce a separately reviewed privileged DTO whose security contract
   explicitly permits each field. Do not reuse the general endpoint-status DTO.
3. Add Board controller and E2E canaries containing a provider body, URL,
   request ID, local path, and token-shaped value and assert none is returned.

### P9-B-F-03 — Several successful writes do not invalidate or reload projections

Severity: **Medium / acceptance blocking for Phase 9 completion**

The workspace write collaboration reloads the projection after document
creation (`workspace-storage-writer-use-cases.ts:89-100`). In contrast, mission
deploy record, extraction record, and mission-status writes return after the
provider mutation without either `reloadFrom` or an invalidation signal
(`workspace-storage-writer-use-cases.ts:113-117,132-137,153-168`). No current
test covers storage outage/recovery or proves the next authorized read observes
those mutations.

Smallest correction: after each successful storage mutation, either reload with
propagated bounded failure or invalidate the session so the next read and
authorization check must reload before using a projection. Add focused tests for
all write methods plus the single cross-module outage/recovery E2E scenario from
P9-B-F-01.

### P9-B-F-04 — Board and Chat trust safe-looking exception payloads

Severity: **Medium / response-redaction blocking**

Board's global filter preserves any `HttpException` object that merely has
string `code`, boolean `retryable`, and string `correlationId`; it does not
require exact keys, an allowed/status-matched code, matched retryability, or a
bounded correlation format
(`board/adapters/inbound/http/security/safe-http-error.ts:48-81`). Extra
provider/body fields therefore survive.

Chat's `isSafeSocketException` similarly trusts any `WsException` whose payload
has one allowed `code`, without requiring exact keys or the canonical
`message === code` value
(`chat-gateway/adapters/inbound/websocket/chat.gateway.ts:446-466`). A downstream
exception carrying an allowed code plus a sensitive message or extra property is
re-thrown unchanged by `authorizedEvent` (`chat.gateway.ts:343-353`).

Smallest correction: use Reporting's exact safe-object validation pattern for
Board, and make Chat regenerate a new canonical `{ code, message: code }` object
instead of forwarding an existing exception. Add malicious safe-looking
canaries with extra keys and mismatched messages.

## Dapr And Provenance Residuals

These remain **accepted fail-closed residuals**, not new blockers or available
features:

- Chat `submit_adjustment` still calls `rejectUnownedEvent` before the Dapr-facing
  capability (`chat.gateway.ts:213-215`).
- Board `/workflow-events` and `/declaration-events` still dispatch without an
  authenticated caller/audience envelope
  (`board/adapters/inbound/dapr/subscription.controller.ts:31-48`). They must
  remain network-contained and unavailable to Chat until independently
  authenticated and Team-scoped.
- Provenance still invokes Reporting with only `{ reportId }`
  (`provenance/adapters/outbound/dapr/create-dapr-report-trace-reader.ts:18-24`).
  Reporting therefore rejects it for missing exact service/OBO metadata before
  lookup.

No current evidence treats Dapr routing, app ID, loopback, or environment mode
as identity. Phase 9 must continue to describe these capabilities as
unavailable.

## Independent Validation

Passed on the audited shared-worktree state:

- Admin inbound authorization/security: **7 files, 30 tests passed**.
- Admin durable audit redaction: **2 files, 25 tests passed**.
- Board authorization: **4 files, 14 tests passed**.
- Chat socket/OBO/safe-failure security: **5 files, 27 tests passed**.
- Reporting HTTP/RSC/gRPC security: **6 files, 33 tests passed**.
- E2E direct authorization transports: **3 files, 26 tests passed**.
- Admin, Board, Chat, Reporting, and E2E package typechecks: **all passed**.

The E2E command explicitly unset generic, RAG, Chat, and Notion live flags and
all Notion credential/parent variables. No test contacted an external system.
An additional ad hoc `tsx` diagnostic did not execute because its transformer
rejected Nest parameter decorators before module evaluation; it made no
application or external call and supplies no acceptance evidence.

## Final Boundary

Direct Phase 7 transport authorization, durable audit redaction, revocation,
non-enumeration, and the denied Dapr/Provenance paths remain accepted. Phase 9
lane B remains rejected until the Board outage state fails closed for resource
authorization, successful status responses are redacted, storage mutations
invalidate or reload projections, and the exact response guards receive
malicious-payload regressions. No public-contract or root-manifest change is
required for the smallest correction; the coordinator should assign bounded
Board/Workspace/Chat source and test ownership, with one E2E outage/recovery
scenario owned only at fan-in.
