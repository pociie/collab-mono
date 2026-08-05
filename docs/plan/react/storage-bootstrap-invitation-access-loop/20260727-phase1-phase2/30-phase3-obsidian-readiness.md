# Phase 3 Obsidian Readiness Audit

## Execution Provenance

- Run: `20260727-phase1-phase2`
- Task: `task_0c69aa49b2cf`
- Dispatch: `ctx_ef6201699b0c`
- Executor: dispatched read-only Phase 3 reviewer
- Date: `2026-07-27`
- Active plan:
  `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md`
- Sole write:
  `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase1-phase2/30-phase3-obsidian-readiness.md`

This was a static, read-only audit. It did not contact a Local REST API
endpoint, inspect credentials, mutate a Vault, run a server, or change product,
test, root, generated, or roadmap files.

## Gate Decision

**The full Phase 3 writer is stopped, but a bounded transport-capability slice
is implementable.**

The repository currently proves only unconditional Obsidian GET and PUT. It
does not carry the document-map revision, issue PATCH, forward `ifMatch` or
`If-Match`, negotiate the patch dialect/plugin version, or expose DELETE.
Official upstream evidence inspected at coordinator request changes the
capability conclusion, however: current
`coddingtonbear/obsidian-local-rest-api` main reports plugin version `5.0.2`,
documents a document-map content-hash `version`, makes PATCH conditional through
`ifMatch`/`If-Match` with `412` on conflict, and documents DELETE for
`/vault/{filename}`.

That upstream protocol is a viable bounded route, but it does **not** make the
existing full-file PUT conditional. The Team YAML writer must prove that
markdown-patch 2 raw-content PATCH can conditionally replace the document root
without changing YAML meaning, and it must negotiate an explicitly supported
plugin/API version. Until those adapter tests and cleanup guarantees exist, the
plan's stop conditions remain active
(`storage-bootstrap-invitation-access-loop-plan.md:1515-1519`) and the execution
contract requires Phase 3 to remain blocked
(`20260727-phase1-phase2/00-execution-contract.md:45-51`).

Only the transport-capability implementation/characterization slice is safe
next. Schema reconciliation, team-directory writes, Admin composition, and live
bootstrap provisioning remain deferred until that slice passes.

## Evidence Inspected

### Governing and predecessor evidence

- Repository routing and dependency rules:
  `AGENTS.md:6-17`, `AGENTS.md:31-55`;
  `docs/architecture/module-operating-model.md:32-59`,
  `docs/architecture/module-operating-model.md:140-182`;
  `docs/operations/agent-workflow.md:7-32`,
  `docs/operations/agent-workflow.md:71-104`.
- Current boundary registrations:
  `config/project-structure/module-boundary-map.mjs:141-158`,
  `config/project-structure/module-boundary-map.mjs:254-268`.
- Active Phase 3 requirements and stop conditions:
  `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md:1492-1527`.
- Accepted general storage requirements:
  `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md:868-905`,
  `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md:1853-1897`.
- Phase 0 storage packet:
  `../20260727-phase0-baseline/20-storage-persistence-finding-packet.md:260-279`,
  `../20260727-phase0-baseline/20-storage-persistence-finding-packet.md:395-400`,
  `../20260727-phase0-baseline/20-storage-persistence-finding-packet.md:485-502`.
- Phase 0 fan-in:
  `../20260727-phase0-baseline/80-fan-in-report.md:49-65`,
  `../20260727-phase0-baseline/80-fan-in-report.md:184-195`,
  `../20260727-phase0-baseline/80-fan-in-report.md:308-315`.
- Current run contract:
  `00-execution-contract.md:13-20`,
  `00-execution-contract.md:22-37`,
  `00-execution-contract.md:39-64`.

### Current implementation evidence

- Both Obsidian HTTP clients:
  `apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/obsidian-api-client.ts`
  and
  `apps/components/core-domain/workspace/adapters/outbound/obsidian/obsidian-api-client.ts`.
  A byte comparison found them identical.
- Team Obsidian adapter, canonical YAML contracts, personal-settings adapter,
  storage composition, new asynchronous team-directory port, in-memory fake,
  and focused Phase 2 tests.
- Workspace Obsidian adapter, storage writer use cases, storage composition,
  projection revision logic, runtime storage session, and storage test use
  case.
- Admin and Board runtime configuration/factory/session wiring.
- Repository tests referencing Obsidian clients and adapters; no focused
  Obsidian client or adapter test was found.
- `.env.example` and `docs/plan/strange-sync-document.md` Local REST API
  guidance.

### Official upstream capability evidence

At the coordinator's request, this audit also verified the upstream primary
source without contacting a Vault:

- Current upstream main identifies the package as version `5.0.2`
  ([upstream `package.json`, line 3](https://github.com/coddingtonbear/obsidian-local-rest-api/blob/main/package.json#L3)).
- The README API overview lists GET, PUT, PATCH, POST, and DELETE for
  `/vault/{path}`, and its patching notes say to pass the document-map `version`
  as `ifMatch`
  ([upstream README, API overview and patching notes](https://github.com/coddingtonbear/obsidian-local-rest-api#api-overview)).
- The OpenAPI document-map response defines `version` as a content-hash token
  returned by `Accept: application/vnd.olrapi.document-map+json`
  ([upstream OpenAPI, document map](https://github.com/coddingtonbear/obsidian-local-rest-api/blob/main/docs/openapi.yaml#L2100-L2134)).
- PATCH accepts that token as instruction-body `ifMatch` or raw-content
  `If-Match`; mismatch returns `412` without modifying the file
  ([upstream OpenAPI, optimistic concurrency](https://github.com/coddingtonbear/obsidian-local-rest-api/blob/main/docs/openapi.yaml#L680-L696),
  [upstream OpenAPI, precondition response](https://github.com/coddingtonbear/obsidian-local-rest-api/blob/main/docs/openapi.yaml#L1018-L1024)).
- DELETE `/vault/{filename}` returns `204`, returns `404` when already absent,
  and supports `permanent=true`; it does not document an expected-revision
  precondition
  ([upstream OpenAPI, file delete](https://github.com/coddingtonbear/obsidian-local-rest-api/blob/main/docs/openapi.yaml#L1954-L1993)).
- The upstream migration guide says patch format 2 became the default in plugin
  5.0 and returns the document-map version used by `ifMatch`
  ([upstream OpenAPI, 2.x migration](https://github.com/coddingtonbear/obsidian-local-rest-api/blob/main/docs/openapi.yaml#L3177-L3209),
  [upstream version timeline](https://github.com/coddingtonbear/obsidian-local-rest-api/blob/main/docs/openapi.yaml#L3236-L3242)).

The upstream branch is mutable and is not a substitute for a repository-pinned
minimum version plus adapter contract tests. It establishes implementability,
not readiness of the current Collab transport.

### Evidence path key

Short basenames used in findings below resolve to these exact repository files:

- Team `obsidian-api-client.ts`:
  `apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/obsidian-api-client.ts`.
- Workspace `obsidian-api-client.ts`:
  `apps/components/core-domain/workspace/adapters/outbound/obsidian/obsidian-api-client.ts`.
- `team-obsidian.adapter.ts`:
  `apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/team-obsidian.adapter.ts`.
- `local-personal-settings.adapter.ts`:
  `apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/local-personal-settings.adapter.ts`.
- `team-contracts.ts`:
  `apps/components/core-domain/team-collaboration/adapters/outbound/storage/team-contracts.ts`.
- `team-directory.ts`:
  `apps/components/core-domain/team-collaboration/application/ports/outbound/team-directory.ts`.
- `in-memory-team-directory.ts`:
  `apps/components/core-domain/team-collaboration/adapters/outbound/in-memory/in-memory-team-directory.ts`.
- `team-directory.test.ts`:
  `apps/components/core-domain/team-collaboration/test/team-directory.test.ts`.
- `workspace-obsidian.adapter.ts`:
  `apps/components/core-domain/workspace/adapters/outbound/obsidian/workspace-obsidian.adapter.ts`.
- `workspace-storage-writer-use-cases.ts`:
  `apps/components/core-domain/workspace/application/use-cases/workspace-storage-writer-use-cases.ts`.
- `workspace-projection.ts`:
  `apps/components/core-domain/workspace/adapters/outbound/storage/workspace-projection.ts`.
- `team-storage-session.ts`:
  `apps/components/generic-sub-domain/admin/adapters/outbound/storage/team-storage-session.ts`.
- `test-team-storage-use-case.ts`:
  `apps/components/core-domain/team-collaboration/application/use-cases/storage-endpoint/test-team-storage-use-case.ts`.
- `test-workspace-storage-use-case.ts`:
  `apps/components/core-domain/workspace/application/use-cases/test-workspace-storage-use-case.ts`.

## Classification Vocabulary

- **proven**: present and directly evidenced in current repository behavior.
- **implementable with bounded adapter work**: absent now, but the required
  behavior can be added within the Team Obsidian adapter boundary after stated
  prerequisites pass.
- **unresolved**: repository evidence cannot establish the external protocol
  capability or required ownership/semantics.
- **stop**: a Phase 3 stop condition is currently active; dependent writer or
  provisioning work must not begin.

## Phase 3 Requirement Classification

| Phase 3 requirement                                            | Classification                                                            | Evidence and decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Basic file write                                               | **proven**                                                                | The Team client issues unconditional `PUT` with `text/markdown` and throws on non-2xx (`obsidian-api-client.ts:109-136`; identical Workspace client). Team agent settings and Workspace documents call it (`team-obsidian.adapter.ts:90-101`; `workspace-obsidian.adapter.ts:190-192`). This proves only current client behavior, not conflict safety.                                                                                                                                                                                  |
| File delete                                                    | **implementable with bounded adapter work**                               | The Team client surface ends with `fileExists` and exposes GET/PUT only (`obsidian-api-client.ts:105-177`). Upstream 5.0.2 OpenAPI documents DELETE `/vault/{filename}` with `204` success, `404` absent, and optional permanent deletion. The Collab client must add it and define `404` as successful repeated sentinel cleanup; upstream does not document conditional DELETE.                                                                                                                                                       |
| Plugin/API version negotiation                                 | **implementable with bounded adapter work**                               | `ObsidianPingResult` already models optional `versions.self`, and `ping` returns the root JSON (`obsidian-api-client.ts:14-25`, `obsidian-api-client.ts:118-121`), but no caller enforces it. The first transport slice can fail closed outside an explicitly accepted plugin version/markdown-patch dialect.                                                                                                                                                                                                                           |
| Revision metadata                                              | **implementable with bounded adapter work**                               | The current response shape contains only `ok`, `status`, `text`, and `json` (`obsidian-api-client.ts:41-46`), and `nodeRequest` discards headers (`obsidian-api-client.ts:68-82`). Upstream patch format 2 instead returns a content-hash `version` in a requested document map. Collab can fetch and carry it after negotiating a supported plugin/API dialect. The runtime's Team/Workspace projection hashes remain unrelated and cannot be substituted (`team-storage-session.ts:65-70`; `workspace-projection.ts:124-135`).        |
| ETag/`If-Match` conditional write                              | **implementable with bounded adapter work**, with a full-file proof gate  | No current request uses expected revision metadata. Upstream 5.0.2 PATCH accepts document-map `version` as `ifMatch` or raw-content `If-Match` and fails with `412` without modification. Upstream whole-file PUT remains unconditional, so Phase 3 must switch to and characterize document-root PATCH for canonical YAML; merely adding a header to the existing PUT is not supported evidence.                                                                                                                                       |
| Alternative bounded compare/lock protocol                      | **unresolved**                                                            | `fileExists` followed by unconditional PUT is a time-of-check/time-of-use race, not a lock (`obsidian-api-client.ts:166-176`; `workspace-obsidian.adapter.ts:155-165`). Upstream evidence reviewed here does not prove atomic create-if-absent or conditional lock deletion. This alternative is unnecessary if document-root PATCH/`ifMatch` passes, and remains unavailable as fallback if it does not.                                                                                                                               |
| Sentinel write/readback/cleanup                                | **implementable with bounded adapter work**                               | No Collab sentinel operation exists, and Workspace “test” initializes real Vault files (`test-workspace-storage-use-case.ts:77-107`). Upstream documents file DELETE, so a unique path, exact readback, `finally` DELETE with `permanent=true`, `404`-as-absent handling, and post-delete absence verification are locally implementable. The cleanup stop remains active until those tests pass.                                                                                                                                       |
| Schema version representation                                  | **proven**                                                                | Every canonical Team envelope contains `version: number` (`team-contracts.ts:66-120`), and current scaffolds emit version 1 (`team-obsidian.adapter.ts:62-70`). Workspace sidecars and work-area files also model a version (`workspace-obsidian.adapter.ts:20-24`, `workspace-obsidian.adapter.ts:169-188`).                                                                                                                                                                                                                           |
| Schema version inspection and unknown-version stop             | **implementable with bounded adapter work**                               | Current readers parse with unchecked casts and do not test `kind` or `version` (`team-obsidian.adapter.ts:104-125`, `team-obsidian.adapter.ts:187-193`). The version field and canonical file list provide enough local shape for a strict validator, migration registry, and unknown-version error, but none exists yet. It must be implemented only after transport safety is proven.                                                                                                                                                 |
| Non-destructive canonical reconciliation                       | **stop**                                                                  | On an empty or unreadable normalized Team result, `loadTeams` falls through to `initializeVaultSettings` (`team-obsidian.adapter.ts:44-59`). That initializer unconditionally PUTs six files and hides all outcomes through `Promise.allSettled` (`team-obsidian.adapter.ts:62-73`); malformed or unknown-version content can therefore be mistaken for absence and overwritten. It also omits `agents.collab.yaml`, which the plan requires (`storage-bootstrap-invitation-access-loop-plan.md:881-891`).                              |
| Stable-ID user/team/membership/project upsert contract         | **proven**                                                                | The Phase 2 application port defines async stable-ID upserts (`application/ports/outbound/team-directory.ts:37-69`), and the in-memory adapter replaces records by stable keys (`in-memory-team-directory.ts:22-79`). Focused tests cover duplicate stable-ID writes (`test/team-directory.test.ts:8-65`).                                                                                                                                                                                                                              |
| Obsidian stable-ID user/team/membership/project writer         | **implementable with bounded adapter work**                               | No Obsidian adapter implements the new directory interfaces; `TeamObsidianAdapter` remains a projection reader plus whole-file agent-settings writer. Strict parse/validate, key-based replacement, conditional document-root PATCH, and conflict diagnostics can be contained in the Team adapter once the transport gate passes.                                                                                                                                                                                                      |
| Work-area upsert contract and writer                           | **unresolved**                                                            | `TeamDirectoryCollaborations` includes users, teams, memberships, projects, and invitations, but no work-area directory (`team-directory.ts:71-77`). Canonical YAML has a work-area shape (`team-contracts.ts:76-82`, `team-contracts.ts:116-120`). Fan-in must decide whether Phase 3 adds a Team-owned async work-area port or reconciles work areas through another already-accepted contract before writer work.                                                                                                                    |
| Idempotent write retry                                         | **implementable with bounded adapter work**                               | Stable-ID replacement semantics are locally proven for the in-memory directory, but the current Obsidian whole-file writes accept no operation ID or expected revision. A conditional read-modify-write that replaces by stable key can be retry-idempotent; an unconditional PUT cannot safely make that guarantee under concurrency.                                                                                                                                                                                                  |
| Idempotent delete retry                                        | **implementable with bounded adapter work**                               | No Collab delete primitive or status mapping exists. Upstream documents `204` for deletion and `404` for an already absent file, which permits idempotent retry for a uniquely owned sentinel. Because upstream DELETE has no documented revision precondition, it is not sufficient for deleting shared canonical data after a read.                                                                                                                                                                                                   |
| Recoverable partial writes                                     | **implementable with bounded adapter work**, with an ownership constraint | A per-file reconciliation result can report stable entity/file IDs and succeeded/failed steps so a retry resumes without duplicate rows. Current Team initialization instead discards rejected promises (`team-obsidian.adapter.ts:71-73`). Durable cross-service `prepared`/`committed`/`failed` ownership remains Admin/Phase 4, as locked by fan-in (`80-fan-in-report.md:184-195`); Phase 3 must not invent a second control store.                                                                                                 |
| Safe Workspace write/retry behavior usable as precedent        | **stop**                                                                  | `createDocument` writes markdown and sidecar sequentially with no rollback (`workspace-obsidian.adapter.ts:190-194`). If the sidecar write fails, retry sees the markdown path, chooses another slug (`workspace-obsidian.adapter.ts:266-278`), and can leave an orphan/duplicate. Extraction performs unguarded read-append-write (`workspace-obsidian.adapter.ts:214-227`), and sidecar update silently returns on read failure (`workspace-obsidian.adapter.ts:229-257`). Workspace is evidence of risk, not a reusable safe writer. |
| Empty/existing/malformed/conflict/retry/cleanup contract tests | **implementable with bounded adapter work**                               | The package already uses Vitest (`team-collaboration/package.json:35-43`), but no test references `ObsidianApiClient`, `TeamObsidianAdapter`, or `WorkspaceObsidianAdapter`. A loopback fake HTTP server and fake transport can cover response/header/status behavior without contacting a Vault.                                                                                                                                                                                                                                       |
| API URL guidance                                               | **implementable with bounded docs/config work**                           | Both client headers state `27123` (`obsidian-api-client.ts:1-7`), while `.env.example` states HTTPS `27124` (`.env.example:23-28`). The active plan correctly requires operator-provided plugin settings rather than an overriding default (`storage-bootstrap-invitation-access-loop-plan.md:903-905`). This drift does not resolve the transport gate.                                                                                                                                                                                |

## Transport Findings

### What the current client actually carries

The shared implementation is a thin Node HTTP wrapper:

1. It accepts arbitrary string headers internally but exposes no per-call
   request preconditions (`obsidian-api-client.ts:48-66`,
   `obsidian-api-client.ts:105-116`).
2. It reduces every response to status and body readers, dropping all response
   headers (`obsidian-api-client.ts:68-82`).
3. `readFile` returns only content (`obsidian-api-client.ts:124-132`).
4. `writeFile` returns `void` (`obsidian-api-client.ts:134-137`).
5. Directory-list errors become an empty list, including JSON parse errors
   (`obsidian-api-client.ts:139-156`).
6. `fileExists` maps every network exception to `false`
   (`obsidian-api-client.ts:166-176`).

These reductions erase distinctions Phase 3 needs: absent versus unauthorized
versus unavailable, content plus revision versus content alone, conflict versus
generic write failure, and successful delete versus cleanup uncertainty.

### Why projection hashes do not close the gap

Team and Workspace status expose values named `revision`, but both are derived
inside Collab from successfully parsed projections:

- Team hashes adapter label plus loaded team records
  (`team-storage-session.ts:63-71`).
- Workspace hashes source plus all loaded documents
  (`workspace-projection.ts:124-135`).

The Workspace create use case returns that projection hash only after an
unconditional write and reload (`workspace-storage-writer-use-cases.ts:89-101`).
No writer accepts it as `expectedRevision`. These hashes can detect that a
later snapshot differs; they cannot prevent overwriting a concurrent update.

### Upstream route and remaining proof

Official upstream 5.0.2 evidence selects a candidate protocol:

1. Negotiate the plugin's `versions.self` response and markdown-patch dialect 2.
   For the first slice, support only an explicitly characterized version or
   bounded range; do not interpret any configured Local REST endpoint as
   capable.
2. Fetch the document-map content-hash `version` before fetching full YAML
   content. This order may cause a safe spurious conflict if the file changes
   between GETs; the reverse order could pair stale content with a newer token.
3. Replace the document root through PATCH raw-content mode with
   `Markdown-Patch-Version: 2`, root target `null`, `Operation: replace`, and
   `If-Match: <document-map-version>`.
4. Map `412` to a structured conflict without retrying blindly.
5. Prove byte or parse-semantic round-trip for every canonical `.yaml` envelope.
   Markdown-patch owns edge whitespace, so YAML equivalence must be tested
   rather than assumed.
6. Use DELETE only for a uniquely owned sentinel. Treat `204` and verified
   `404` as cleanup success; use `permanent=true` so the test does not leave its
   own sentinel in Vault trash.

The upstream OpenAPI does not document conditional full-file PUT or conditional
file DELETE. Therefore the existing PUT path cannot be upgraded by merely
adding `If-Match`, and DELETE must not be used to remove shared canonical files
after a read. A client-side content hash, `fileExists` followed by PUT, or a
best-effort lock file remains insufficient.

## Adapter and Schema Findings

### Team adapter

The Team adapter reads normalized files concurrently, but its generic YAML
reader converts missing files, transport errors, and malformed YAML into the
same `null` result (`team-obsidian.adapter.ts:104-125`,
`team-obsidian.adapter.ts:187-193`). It never validates:

- exact canonical `kind`;
- supported `version`;
- required collection property;
- duplicate stable IDs;
- cross-file references;
- unknown fields or migrations.

The fallback then scaffolds all six files with unconditional PUT and ignores
individual failures. This is neither inspection nor reconciliation. It is also
not complete: `agents.collab.yaml` is read and written elsewhere
(`team-obsidian.adapter.ts:78-101`) but absent from the scaffold list.

The whole-file agent-settings and personal-settings writes accept no expected
revision (`team-obsidian.adapter.ts:90-101`;
`local-personal-settings.adapter.ts:80-86`). Personal settings can still include
`modelAuth` entries containing `apiKey` (`team-contracts.ts:55-64`), so Phase 3
must not expand those existing writes or claim the no-plaintext-credential
criterion.

### Workspace adapter as comparative evidence

Workspace proves that the duplicated transport is already used for multi-file
and read-modify-write operations, but none is conflict-safe:

- Initialization uses existence checks followed by PUT
  (`workspace-obsidian.adapter.ts:144-166`).
- Document creation is a two-write partial-commit window
  (`workspace-obsidian.adapter.ts:169-194`).
- Extraction records append without a stable event ID and overwrite the whole
  file (`workspace-obsidian.adapter.ts:214-227`).
- Sidecar status update performs unguarded read-modify-write and silently
  abandons some failures (`workspace-obsidian.adapter.ts:229-257`).

Workspace's client duplication should not be consolidated in the first Team
slice. Shared-package or cross-owner consolidation increases blast radius and
does not establish the missing external capability.

## Tests, Docs, and Configuration Findings

- Current Team storage testing only calls `loadTeams`
  (`test-team-storage-use-case.ts:21-54`). Because an empty Team read can
  scaffold files, this “test” is not reliably read-only.
- Current Workspace storage testing calls `initializeVaultStructure` when
  initialization appears necessary (`test-workspace-storage-use-case.ts:68-107`);
  it does not create/read/delete a unique sentinel.
- Phase 2 tests prove stable-key semantics only in memory
  (`test/team-directory.test.ts:8-89`).
- No focused Obsidian API-client, Team adapter, Workspace adapter, malformed
  schema, conflict, delete, sentinel, or mid-write failure test was found.
- `.env.example` documents port `27124` while both client comments say `27123`.
  Runtime clients use the operator-supplied URL and do not need a hardcoded
  fallback (`obsidian-api-client.ts:92-103`), so guidance should name the plugin
  display as authoritative.
- The broader Obsidian design doc also says configuration consists of Local
  REST API URL and API key and calls for URL/health/Vault-access validation
  (`docs/plan/strange-sync-document.md:708-724`). It does not prove conditional
  write or delete semantics.

## Unresolved and Stop Findings

### P3-STOP-01 — Collab does not negotiate or use the proven PATCH capability

Upstream 5.0.2 proves document-map version plus PATCH `ifMatch`, but the
repository does not pin a minimum plugin/API dialect, request the document map,
issue PATCH, or map `412`. It also has not proven document-root replacement for
canonical YAML. This blocks all read-modify-write directory work until the
bounded transport slice passes.

### P3-STOP-02 — Sentinel cleanup is unproven

Upstream DELETE exists, but the current client has no DELETE method or cleanup
verification. A write-permission test that can leave a file or trash entry
behind cannot be reported as successful.

### P3-STOP-03 — Current Team initialization can overwrite evidence

Malformed, inaccessible, empty, and unknown-version normalized data are not
distinguished before unconditional scaffold writes. No Phase 3 writer should
reuse this path.

### P3-UNRESOLVED-01 — Work-area directory port is missing

The Phase 2 async directory collaboration does not include work areas. Resolve
the Team-owned contract before claiming all five Phase 3 entity upserts.

### P3-UNRESOLVED-02 — Durable partial-operation ownership is later

Phase 3 can return a structured, stable-ID reconciliation report, but Admin must
own durable prepare/commit/fail/reconcile state. The current Phase 1 control
store has bootstrap/session/permission/audit transactions, but no external
storage-operation record was found. Do not add control persistence to Team.

### P3-UNRESOLVED-03 — Personal credential containment remains active

The existing personal-settings schema can carry model API keys. Phase 3 must
exclude personal-settings writes from its first slice and must not serialize
new plaintext secret material.

## Smallest Safe Phase 3 Slice

### Recommended slice: Team Obsidian transport capability proof

Status: **preparatory only; full Phase 3 remains stopped until its acceptance
criteria pass.**

Owner: `@collab/feature-team-collaboration`, outbound Obsidian adapter only.

Exact file ownership:

1. Modify
   `apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/obsidian-api-client.ts`.
2. Add
   `apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/obsidian-vault-transport.ts`
   for the internal metadata/precondition/error contract.
3. Add
   `apps/components/core-domain/team-collaboration/test/obsidian-vault-transport.test.ts`
   using a loopback fake HTTP server or injected fake request transport.

The slice must not own:

- `team-obsidian.adapter.ts`, schema reconciliation, or directory upserts yet;
- the duplicated Workspace client or Workspace adapter;
- Admin/Board composition or runtime configuration;
- public package exports;
- `.env.example`, root workspaces, TypeScript references, governance, CI,
  generated files, or React.

Required slice behavior:

1. Negotiate `versions.self` and markdown-patch dialect 2 against an explicitly
   supported plugin version/range; fail closed when unsupported.
2. Fetch and return the document-map `version`, then read YAML content, and
   forward the expected version through document-root PATCH `If-Match`.
3. Never represent the current whole-file PUT as conditional.
4. Expose distinct not-found, unauthorized, conflict/precondition, read-only,
   unavailable, and invalid-response errors without credential material.
5. Add file DELETE and define `204`/`404` repeated-delete behavior. Restrict
   unconditional delete to the uniquely owned sentinel path.
6. Implement a unique, non-secret sentinel flow with:
   write, exact readback, `finally` cleanup using `permanent=true`, and
   post-delete absence verification.
7. Fail terminally with `cleanup_required` when cleanup or cleanup verification
   fails; never report the write test as successful in that state.
8. Characterize document-root PATCH behavior for every canonical YAML envelope,
   including semantic equivalence after markdown-patch whitespace
   canonicalization.

Acceptance criteria:

- A pinned minimum version/dialect decision is enforced. The initially proven
  source is upstream main at `5.0.2`; do not claim a wider compatible range
  without evidence.
- Fake transport tests demonstrate document-map version acquisition,
  revision-before-content ordering, PATCH request headers, `412` conflict
  mapping, YAML round-trip, idempotent repeated cleanup, network failure,
  read-only response, and cleanup verification.
- No external Vault is contacted by normal package tests.
- No public export, Workspace, Admin, or root file is needed.

If the configured plugin is below the accepted minimum, does not return a
document-map version, rejects root PATCH, or changes YAML semantics, stop Phase
3 and write the plan-required model-change proposal. Do not fall back to
unconditional PUT or client-side hash comparison.

### Contingent second slice, not yet authorized

Only after the transport slice passes, a Team-only reconciliation slice may own:

- `apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/team-obsidian.adapter.ts`;
- `apps/components/core-domain/team-collaboration/adapters/outbound/storage/team-contracts.ts`;
- `apps/components/core-domain/team-collaboration/application/ports/outbound/team-directory.ts`
  for the explicitly accepted work-area collaboration;
- `apps/components/core-domain/team-collaboration/test/team-obsidian-provisioning.test.ts`.

That slice would add strict schema inspection, unknown-version stop, conditional
stable-ID upserts, complete canonical file reconciliation including
`agents.collab.yaml`, and per-file partial-operation reports. It must remain
separate from Admin composition and Workspace client consolidation.

## Validation Commands

### Commands run for this audit

Only read-only discovery commands were run:

```sh
orca status --json
orca orchestration dispatch-show --task task_0c69aa49b2cf --json
git status --short
rg --files apps/components
rg -n "<focused storage and transport terms>" apps config docs
nl -ba <governing-doc-or-source-file>
cmp -s \
  apps/components/core-domain/team-collaboration/adapters/outbound/obsidian/obsidian-api-client.ts \
  apps/components/core-domain/workspace/adapters/outbound/obsidian/obsidian-api-client.ts
```

The public upstream GitHub README, package metadata, and OpenAPI source were
read after the coordinator supplied them as primary evidence. No package test,
typecheck, lint, build, server, database, configured Local REST endpoint,
credential, Vault, Obsidian, or Notion command was run.

### Validation for the recommended transport slice

```sh
npm --prefix apps/components/core-domain/team-collaboration run test -- \
  test/obsidian-vault-transport.test.ts
npm --prefix apps/components/core-domain/team-collaboration run typecheck
npm --prefix apps/components/core-domain/team-collaboration run lint
npm --prefix apps/components/core-domain/team-collaboration run format:check
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs
git diff --check
```

The transport test must bind only a loopback fake server and must not read
`OBSIDIAN_API_KEY` or contact an operator Vault. A separately authorized plugin
characterization needs disposable non-production Vault ownership, a pinned
plugin version, a non-secret sentinel, and captured cleanup proof; it is not
part of the normal package test command.

### Validation for the contingent reconciliation slice

```sh
npm --prefix apps/components/core-domain/team-collaboration run test
npm --prefix apps/components/core-domain/team-collaboration run typecheck
npm --prefix apps/components/core-domain/team-collaboration run lint
npm --prefix apps/components/core-domain/team-collaboration run format:check
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs
npm run fitness
```

Required cases are empty, complete existing, missing compatible file, malformed,
duplicate stable ID, unknown version, unsupported plugin version, missing
document-map version, YAML root-PATCH equivalence, conditional conflict,
read-only, mid-sequence failure, retry/resume, delete-already-absent, and
sentinel cleanup failure.

## Residual Risk

- This static audit establishes what Collab currently sends and preserves, not
  what every Local REST API plugin version may support.
- The plugin version is not pinned in the inspected runtime configuration.
  Behavior can vary independently of this repository.
- The clients disable TLS certificate verification for localhost
  (`obsidian-api-client.ts:33-34`). That existing trust decision is outside
  Phase 3 writer scope but remains security risk for credentials and content.
- Client errors include paths and raw status but no structured safe-error
  contract. Upstream storage test use cases return raw `Error.message`
  (`test-team-storage-use-case.ts:40-50`;
  `test-workspace-storage-use-case.ts:51-62`).
- `listDirectory` and `fileExists` collapse authorization, transport, parsing,
  and absence failures. Strict reconciliation must not build on those ambiguous
  results.
- Team and Workspace retain duplicated clients. Fixing only Team avoids
  cross-owner expansion, but Workspace remains conflict-unsafe until a separate
  accepted migration.
- Current Workspace partial writes can continue independently of Phase 3.
  This audit does not authorize changing or composing them into bootstrap.
- Phase 2 files are present in the shared dirty worktree and require coordinator
  fan-in. Phase 3 implementation must not begin against an unaccepted public
  directory contract.
- API URL documentation drift remains until a separately owned docs/config
  correction is accepted.
- No live deletion, conflict, cleanup, permission, restart, or concurrent-edit
  evidence was produced, by design.
