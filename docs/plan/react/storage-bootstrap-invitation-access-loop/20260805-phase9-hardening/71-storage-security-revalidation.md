# Phase 9 Lane B Storage Security Revalidation

## Decision

**REJECT**

The Board, Workspace, and Chat correction behavior closes the four reported
source defects, and every selected package typecheck, full test suite, and lint
gate passes. P9-B-F-02, P9-B-F-03, and P9-B-F-04 are accepted. P9-B-F-01 is
rejected only at the required coordinator-owned cross-module evidence boundary:
`storage-outage-recovery.test.ts` passes under Vitest, but it makes the E2E
package typecheck fail with six decorator errors and it fails the targeted
Prettier check.

Those two integration-gate failures are blockers, not live-provider evidence
limitations. Unavailable Dapr and Provenance paths remain fail closed, and the
absence of a live Notion/Obsidian outage exercise remains an explicit residual;
none of those residuals caused this rejection.

## Dispatch Provenance

- Task: `task_1aa516a024a2`
- Dispatch: `ctx_c76b270daf88`
- Worker terminal: `term_843c5888-6386-40d9-86a5-c76bdfbad19f`
- Coordinator terminal: `term_33a7f401-c4f8-4130-8519-cfc7149171de`
- Review date: `2026-08-05` (`Asia/Seoul`)
- Immutable inputs reviewed: `00-shared-evidence.md`,
  `20-security-recovery.md`, and `50-storage-security-correction.md`
- Write boundary: no source, fixture, manifest, active plan, or existing report
  was edited; this report is the only revalidation output.

## Criterion Decisions

### P9-B-F-01 — REJECT

The source behavior passes: authoritative scope goes through
`authoritativeSnapshot()`, rejects any current storage error before reading the
retained snapshot, and recovers onto the replacement Team/project projection
(`workspace-authorization-scope.reader.ts:22-36,55-104`;
`workspace-authorization-projection.test.ts:51-98`). Board maps only the stable
scope-unavailable signal to canonical retryable HTTP 503 while the Admin
authority resolver continues to return the same authority
(`board-authorization.service.ts:70-77,180-188`;
`board-authorization.service.test.ts:70-93`).

The coordinator-owned E2E scenario also passes at **1 file, 1 test**, proving
identity stability, outage denial, recovered scope replacement, and
post-recovery denial under the old membership
(`e2e/tests/hardening/storage-outage-recovery.test.ts:7-65`). However, that
required artifact imports Nest-decorated implementation classes directly
(`:2-5`), causing `npm --prefix e2e run typecheck` to fail with six `TS1206`
decorator errors, and it fails targeted Prettier at `:29-35`. A required
cross-module correction artifact that breaks repository typecheck and format
gates is acceptance blocking.

### P9-B-F-02 — ACCEPT

Session status retains only the bounded `storage.unavailable` and
`storage.unconfigured` vocabulary and never stores the thrown provider message
(`workspace-storage-session.ts:7-16,71-102`). The release mapper allowlists
status fields and drops provider URLs, resource IDs, raw messages, and arbitrary
`details` (`workspace-storage.providers.ts:169-188`). Malicious canaries passed,
and the released revision is a short digest derived by the Workspace projection
rather than a provider URL or resource ID
(`workspace-storage.providers.test.ts:4-46`;
`workspace-projection.ts:124-135`).

### P9-B-F-03 — ACCEPT

Notion manifest sync and all three previously missing Obsidian mutation paths
await `reloadFrom(..., true)` after the mutation; document creation retains the
same rule
(`workspace-storage-writer-use-cases.ts:69-77,94-120,136-163,180-200`). Focused
evidence passed at **1 file, 3 tests** and proves the Notion reload, all three
Obsidian reloads, and no false reload claim after a failed mutation
(`workspace-storage-writer-use-cases.test.ts:9-58`). Awaiting the reload also
propagates post-mutation reload failure rather than returning success.

### P9-B-F-04 — ACCEPT

Board preserves an existing error only for the exact three-key shape, UUIDv4
`board_` correlation format, and status-matched code/retryability pair;
otherwise it regenerates a canonical response (`safe-http-error.ts:48-110`).
Chat extracts at most an allowlisted code and always constructs a new
`{ code, message: code }` exception (`chat.gateway.ts:342-353,447-466`). Board
and Chat malicious-payload canaries passed, including extra provider
body/request fields, mismatched status/retryability/correlation, provider URL,
token, and noncanonical message (`safe-http-error.test.ts:5-48`;
`chat.gateway.test.ts:369-415`).

## Acceptance Blocker

`npm --prefix e2e run typecheck` fails because the new E2E test brings
Nest-decorated Board implementations into the E2E TypeScript program while the
E2E compiler configuration does not enable decorator syntax. The independent
run reported:

- `workspace-authorization-scope.reader.ts:18,19` — `TS1206`
- `workspace-storage-config.service.ts:19` — `TS1206`
- `workspace-storage-session.ts:41,43` — `TS1206`
- `workspace-storage-adapter.factory.ts:23` — `TS1206`

Targeted Prettier also rejects the multiline `memberships` array in
`storage-outage-recovery.test.ts:33-35`. The smallest correction is coordinator
owned: make the non-live E2E scenario compile under `e2e/tsconfig.json` without
weakening root architecture boundaries, format that file, then rerun its E2E
test, E2E typecheck, and the root typecheck when the concurrent Admin/Web lane
is ready. No Board, Workspace, or Chat source correction is requested by this
finding.

## Independent Validation

All selected package tests ran with `COLLAB_E2E_LIVE`,
`COLLAB_E2E_LIVE_RAG`, `COLLAB_E2E_LIVE_CHAT`, `COLLAB_RAG_LIVE`,
`COLLAB_CHAT_LIVE`, `COLLAB_NOTION_LIVE`, and `NOTION_LIVE_E2E` explicitly
unset.

- Focused Board outage/redaction/error correction: **4 files, 14 tests passed**.
- Focused Workspace mutation reload correction: **1 file, 3 tests passed**.
- Focused Chat canonical socket error correction: **1 file, 13 tests passed**.
- E2E storage outage/recovery hardening: **1 file, 1 test passed**.
- Full Board package: typecheck passed; **12 files, 46 tests passed**; ESLint
  passed.
- Full Workspace package: typecheck passed; **7 files, 42 tests passed**;
  ESLint passed.
- Full Chat package: typecheck passed; **260 files, 683 tests passed**; ESLint
  passed.
- E2E package typecheck: **failed with 6 `TS1206` errors** described above.
- Targeted Prettier: all selected correction files passed except
  `e2e/tests/hardening/storage-outage-recovery.test.ts`.
- `git diff --check`: passed globally and for the selected tracked correction
  files. Prettier, rather than `git diff --check`, is the applicable check for
  the untracked E2E file.

No matching live flag was present in the worker environment before the runs.
The E2E hardening source imports only the Board policy/session/projection
classes, injects a mocked `loadSnapshot`, and contains no `fetch`, HTTP client,
SDK, Dapr, or provider construction; its only URL is a malicious canary string.
No live Notion, Obsidian, Dapr, Provenance, or secret-manager operation ran.

## Preserved Unavailable Residuals

- Chat `submit_adjustment` still reaches `rejectUnownedEvent` and returns the
  canonical `resource.not-found` path before any Dapr-facing operation
  (`chat.gateway.ts:213-215,363-366`).
- Board `/workflow-events` and `/declaration-events` still lack an authenticated
  caller/audience envelope and therefore remain unavailable as identity
  boundaries (`subscription.controller.ts:31-48`). Network placement, Dapr app
  ID, and routing are not treated as authority.
- Provenance still sends Reporting only `{ reportId }`, without the exact
  service identity, audience, capability/token, and OBO metadata required by
  Reporting (`create-dapr-report-trace-reader.ts:18-24`;
  `report-grpc-authority.ts:58-80`). It remains rejected before report lookup.
- The outage/recovery proof is non-live and uses an in-memory fake reader. A
  live Notion or Obsidian outage/recovery exercise is unavailable evidence, not
  an authorization bypass and not the blocker recorded above.

## Revalidation Boundary

The Lane B source corrections themselves are acceptable: stale storage scope
cannot authorize, released status and errors are bounded, successful mutations
reload projections, and malicious safe-looking payloads are regenerated. Lane
B remains rejected until the coordinator-owned E2E evidence is typecheck-clean
and format-clean; Dapr, Provenance, and live-provider unavailability must remain
described as residuals rather than capabilities.
