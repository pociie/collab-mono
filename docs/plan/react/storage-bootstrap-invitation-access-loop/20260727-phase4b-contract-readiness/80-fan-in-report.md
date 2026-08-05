# Phase 4B Contract Readiness Fan-In

## Decision

Accept the three readiness reports as evidence that the current legacy
storage/session paths cannot be composed into secure bootstrap.

Select two bounded, parallel-safe implementation lanes:

1. a Workspace-owned provider-neutral provisioning contract, deterministic
   receipt use case, fake tests, and Board application mapping with no external
   HTTP mounting;
2. an Admin-owned status/setup/session/capability contract, production
   security-control composition, bootstrap status/unlock/setup routes, opaque
   session-backed auth compatibility, and focused controller/composition tests.

Notion provider writes, Obsidian missing-file creation, Admin-to-Board service
identity, external orchestration, final bootstrap completion, recovery
material, and top-level React routing remain outside this wave.

The coordinator also accepts and has implemented the predecessor-approved Web
secret-lifetime correction: verified provider secrets no longer live in shared
Zustand state, and activating an existing configuration no longer resends an
empty credential.

## Execution Matrix

| Role                         | Artifact                                        | Execution mode                | Task / dispatch                          | Status    |
| ---------------------------- | ----------------------------------------------- | ----------------------------- | ---------------------------------------- | --------- |
| Workspace/Board reviewer     | `10-workspace-board-readiness.md`               | tracked read-only Orca lane   | `task_de0b5ac8a624` / `ctx_8540a4113f01` | completed |
| Admin HTTP/session reviewer  | `20-admin-http-session-readiness.md`            | tracked read-only Orca lane   | `task_1102ac78e8b4` / `ctx_8e302d7b77da` | completed |
| Notion reviewer              | `30-notion-provisioning-readiness.md`           | tracked read-only Orca lane   | `task_0407b2bbc025` / `ctx_c3e585ed551a` | completed |
| Web secret-lifetime writer   | five selected Web files                         | coordinator-owned local slice | coordinator                              | completed |
| Review fan-in and scope lock | this report and `40-implementation-contract.md` | coordinator                   | coordinator                              | completed |

All three tracked workers sent valid `worker_done` messages and Orca marked
their tasks completed with only their assigned report in `filesModified`.

## Accepted Cross-Lane Findings

### Ownership

- Workspace owns provider-neutral inspect, write-verification, provision,
  safe-result, and receipt vocabulary.
- Board maps Workspace capabilities into its application/CQRS/runtime boundary.
  It does not own another journal.
- Admin owns the sole durable operation journal, setup and normal sessions,
  `storage:manage`, redacted configuration, encrypted secrets, public HTTP
  projections, and cross-runtime orchestration.
- Team owns first user/team/membership/project/work-area directory semantics.
- The browser never coordinates Team and Workspace bootstrap.

### Test Versus Provision

- A storage test is read-only inspection plus bounded capability verification.
- Workspace's current Obsidian test may initialize files and its Notion test may
  discover/create/update/persist. These remain legacy compatibility operations
  and cannot produce journal receipts.
- A provision operation begins only after the Admin operation is prepared and
  uses stable operation/configuration identity.

### Receipts And Retry

- A successful external step returns one deterministic opaque receipt ID based
  only on bounded, non-secret, converged evidence.
- Provider bodies, exception messages, request IDs, credentials, tokens,
  secret references, mutable labels, and unbounded maps are excluded.
- Retry inspects the exact stable identity before any write and returns the
  same receipt for the same operation and converged state.
- Ambiguous create, incompatible schema, divergent identity, cleanup
  uncertainty, and read-only state never become success.

### HTTP And Authority

- `GET /bootstrap/status` is the only public bootstrap read and is coarse.
- Bootstrap mutation uses a short-lived opaque setup cookie.
- Normal authentication uses an opaque, revocable server session; the literal
  `collab_user_id` cookie is not a production session.
- Team role and `storage:manage` are independent capability axes.
- Existing picker routes exist only in explicit local `dev-picker` mode.
- Storage UI and protected queries must not mount or fetch without the
  server-projected capability.

### Provider Decisions

- Obsidian remains stopped on physically missing canonical state until its
  separate atomic-create model gate is resolved.
- Notion provisioning requires an explicitly confirmed parent, explicit
  `use-existing` or `provision-new` mode, separate database/data-source IDs,
  an operation-derived marker, additive-only schema reconciliation, and
  no-blind-retry recovery.
- Current Notion SDK/API usage is not accepted for new provisioning. Provider
  implementation waits for a separately selected SDK/API migration slice.

## Coordinator Resolutions

### Transient Credential Contract

The first Workspace contract uses an opaque request-scoped
`credentialHandleId`, not raw provider credentials. Provider/runtime
composition owns handle resolution. The handle is not a durable secret
reference and is forbidden from receipts, diagnostics, logs, audits, read
models, and persisted operation state.

This resolves the difference between the Workspace report's illustrative raw
`access` union and the Notion report's stricter request-scoped handle.

### Workspace Receipt Shape

Do not reuse Team's file-shaped Obsidian receipt for Workspace or Notion.
Workspace receives its own bounded resource receipt. Team's provider-neutral
Notion receipt migration remains a later Team-owned slice.

### Admin First HTTP Slice

The selected Admin writer may expose only contracts that the existing durable
control plane can already enforce:

- coarse status;
- one-winner setup unlock and setup-session lookup;
- a minimal server-derived setup projection whose current route is `storage`;
- opaque normal-session lookup/logout and capability projection;
- dev-picker isolation with opaque session issuance;
- exact cookie and origin helpers;
- production composition of the accepted SQLite/token/secret adapters.

It must not expose storage test/provision/configure routes before the matching
Team/Workspace ports and internal service identity are accepted. It must not
claim atomic bootstrap completion because normal-session insertion is not yet
part of the final commit.

### Current Web Secret Finding

The Admin report's raw-Zustand finding was true at review start and is now
resolved in the shared worktree. Provider secrets remain only in mounted form
state. This does not authorize the current unguarded legacy storage endpoints;
those remain migration debt.

## Deferred Or Blocking Findings

| Finding                                               | Classification                              | Owner / next gate                 |
| ----------------------------------------------------- | ------------------------------------------- | --------------------------------- |
| Obsidian atomic create-if-absent                      | blocking for new Obsidian Vaults            | explicit model decision           |
| Notion provider implementation and SDK/API migration  | deferred after provider-neutral contracts   | Team/Workspace provider slice     |
| Admin-to-Board service identity                       | blocking for external Workspace composition | Phase 4C serial identity contract |
| Durable storage-resource binding registry             | deferred until Notion provider slice        | Admin schema migration            |
| Atomic normal-session insertion during final commit   | blocking for `POST /bootstrap/complete`     | Admin Phase 4C                    |
| Initial-owner recovery delivery                       | blocking for full Phase 4                   | separate delivery decision        |
| Trusted production proxy and strict Turbo environment | blocking for production startup claim       | serial root-runtime slice         |
| Wider Team/Board/RSC/Chat/Plugin caller authorization | deferred                                    | Phase 7                           |
| React startup routing and setup wizard                | deferred until selected HTTP DTOs pass      | Phase 5 implementation            |

## Rejected Findings

- Treating current Workspace `storage/test` as read-only verification.
- Treating `ok: true`, item counts, raw diagnostics, or discovered maps as
  provisioning receipts.
- Persisting provider credentials in Team or Board runtime singletons.
- Using broad Notion search or the first accessible page as provisioning
  identity.
- Using unconditional Obsidian PUT after an existence check.
- Authorizing a route by URL prefix, wildcard CORS, Team ownership, Vite proxy,
  or a body-provided actor/role.
- Adding another operation journal outside Admin.
- Returning setup/session/recovery tokens or secret references in JSON.
- Adding an Admin dependency on Board.

## Next Implementation Gate

Both selected writers must satisfy
[`40-implementation-contract.md`](./40-implementation-contract.md). The
coordinator will inspect every changed file, run focused tests, then fan in
package and root validation before selecting provider or React composition.
