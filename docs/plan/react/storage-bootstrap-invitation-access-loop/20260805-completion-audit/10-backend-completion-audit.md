# Backend Completion Audit

Decision: **REJECT**

The current backend source is substantially safer than the plan baseline, and
the focused non-live suites are green. Completion is nevertheless not proven.
Criterion 4 lacks an executed restart proof that reconstructs the first Team
and project from persisted provider state, and criterion 10's literal `403` for
every storage mutation is contradicted by current setup/internal provisioning
routes that return `401` to the same browser caller. Neither finding is an
authorization bypass; both are failures of the exact completion claim.

## Execution Provenance

```text
execution_mode: orca_orchestration
executor: Codex backend completion auditor
task_or_agent_ref: task_74115aa6da63 / ctx_dfefe69c176f
worker_terminal: term_71572e8b-cb98-4963-9db4-b31d1513a57a
run: run_f01776ca46f6
started_at: 2026-08-05T20:15:02+09:00
completed_at: 2026-08-05T20:29:48+09:00
repository_head: 6e86d98054b9519833d67aa66eeb4f639274bfb1
branch: judangs/develop-front-app
files_written: docs/plan/react/storage-bootstrap-invitation-access-loop/20260805-completion-audit/10-backend-completion-audit.md
provenance_check: dispatch-show confirmed the live dispatched task and exact dispatch; task-list --run recovered the authoritative spec after dispatch-show omitted the task body
```

No live Notion, Obsidian, Dapr, Provenance, production identity, or production
secret-manager operation ran. Source, tests, configuration, manifests, the
active plan, and existing reports were not edited.

## Decision Rules

- `PROVEN`: current source plus an executed focused check establish the
  criterion at the selected non-live boundary.
- `CONTRADICTED`: current authoritative behavior conflicts with the criterion.
- `INSUFFICIENT`: the implementation may be correct, but the required behavior
  is not established by current executed evidence.
- `NOT_APPLICABLE`: the criterion does not apply to this lane.

Prior phase reports were treated only as pointers. Current source, current
tests, this audit's command results, and the explicit default-skipped live
profile decide the classifications below.

## Criterion Matrix

| #   | Classification   | Current authoritative evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Audit conclusion                                                                                                                                                                                                                                                                                                                                                                      |
| --- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2   | **PROVEN**       | `sqlite-control-store.ts:259-305` consumes the bootstrap-token digest in one conditional update and creates the setup session in the same transaction. `:845-979` atomically requires all three successful provider receipts, moves the singleton to `ready`, revokes setup authority, grants `storage:manage`, persists the recovery/session handoff, and writes bounded audits. The source-only Admin suite passed 24 files / 114 tests, including independent-handle one-winner claim, atomic rollback, ready-state immutability, and fresh-composition handoff replay.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Claim is durable, one-winner, and unusable once the singleton leaves `uninitialized`; completion cannot reopen it. The earlier missing literal socket-writer fault is not part of criterion 2 and the committed handoff replay now covers response loss at the application boundary.                                                                                                  |
| 3   | **PROVEN**       | Team Notion provisions exactly the five canonical resources and validates/reconciles typed schema before directory rows (`team-notion-directory-provisioner.adapter.ts:83-145,147-287`). Workspace Notion stops on binding/schema/projection disagreement (`workspace-notion-provisioner.adapter.ts:41-159`). Team and Workspace suites passed 91 and 42 tests, while the non-live Notion gate/scenario map passed. Obsidian explicitly refuses first-file creation because plugin 5.0.2 does not prove atomic create-if-absent (`team-obsidian.adapter.ts:74-89`) and its contract test preserves the zero-mutation 404 blocker.                                                                                                                                                                                                                                                                                                                                                                                                                                      | The criterion's alternative branch is satisfied: Notion has deterministic mocked contract evidence; Obsidian first-file provisioning remains explicitly incomplete and is not represented as parity. Live provider mutation remains unclaimed.                                                                                                                                        |
| 4   | **INSUFFICIENT** | The Admin restart test uses a real SQLite file and fresh security composition and proves ready state, encrypted credential recovery, storage permission, one normal session, bootstrap receipts, and persisted binding (`terminal-handoff-durability.test.ts:42-155`). However, its `TeamSecurityDirectory` is a static fake that always returns the first Team/project (`:392-419`); it does not reconstruct those records from Notion or Obsidian after restart. The only scenario that creates Team/project rows and then builds fresh provider instances is the opt-in live Notion spec (`e2e/specs/notion/notion-parity-live.spec.ts:54-115`), and that test was skipped in this audit and in the recorded default profile.                                                                                                                                                                                                                                                                                                                                       | First-principal control state survives a real local restart, and provider adapters have replay tests, but the exact joined claim that first administrator, Team, project, permission, and session all survive service restart has no executed authoritative proof. This is an evidence gap, not an observed data-loss defect.                                                         |
| 5   | **PROVEN**       | `InvitationAdministrationService` requires current owner authority, issues and rotates a new code only in the corresponding one-time result, and projects list/revoke data without a code (`invitation-administration.service.ts:41-147,198-237,268-306`). Team security replaces the protected digest on rotation and revision-CASes revoke (`team-invitation-security-service.ts:73-134`). Admin and Team suites passed the issue/list/rotate/revoke/read-model tests.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | A Team owner can preregister the immutable prospective-member intent and administer the lifecycle; list/revoke/recovery projections cannot retrieve an earlier plaintext code.                                                                                                                                                                                                        |
| 6   | **PROVEN**       | Team claim is a revision-CAS transition to one `redemptionId` (`team-invitation-security-service.ts:137-199`). The Admin handoff persists one code-digest/subject-bound normal session before the idempotent membership completion (`invitation-session-handoff.service.ts:62-128`; `invitation-redemption.service.ts:32-79`). Membership materialization uses exact Team/user identity and a claim-bound deterministic receipt (`ensure-claimed-team-invitation-membership-use-case.ts:21-82`). Two fresh Admin/SQLite harnesses produced one accepted redemption, one generic loser, one membership call, and one active session; all relevant suites passed.                                                                                                                                                                                                                                                                                                                                                                                                        | Current non-live source and concurrency evidence establish one durable membership effect and one usable server session per accepted code. Live provider execution is not needed to establish the one-winner control invariant, but remains unclaimed.                                                                                                                                 |
| 7   | **PROVEN**       | Missing prefix, digest mismatch, expiry, non-pending state, and CAS conflict all collapse to the same `INVITATION_UNAVAILABLE` result (`team-invitation-security-service.ts:137-199`). HMAC-SHA256 uses a 32-byte secret and fixed-size timing-safe comparison (`node-invitation-code-security.adapter.ts:8-13,31-87`). The controller maps every rejected redemption to the same `invitation.redeem-failed` body and sets no session cookie (`invitation-redemption.controller.ts:22-42`). Team security and Admin redemption suites passed invalid, expired, revoked, rotated/reused, concurrent, and retry cases.                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Rejection is generic and one-winner across the required code states; no validity classification is exposed publicly.                                                                                                                                                                                                                                                                  |
| 8   | **PROVEN**       | Every session read re-reads the current Team directory; a principal no longer present is revoked (`admin-security-application.service.ts:112-153`). Browser/service authority is derived from the opaque session and current memberships, never caller projections (`request-authority-http-resolver.ts:41-96`). Team and Board authorization filters Team/project scope (`request-authority.ts:53-101`; `board-authorization.ts:15-54`). The non-live P0/P1 matrix passed 62 tests with 18 intended skips, including revoked-session, principal-isolation, Team navigation, RSC, and cross-project cases.                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Returning identity is revalidated server-side and allowed data is constrained to the current Team/project projection.                                                                                                                                                                                                                                                                 |
| 9   | **PROVEN**       | `storage:manage` is a distinct system permission on `RequestAuthority`; it is not inferred from Team role (`request-authority.ts:22-38,83-85`). Admin and Board storage decisions accept only browser authority carrying that permission (`admin.controller.ts:144-166`; `board-authorization.ts:57-70`). The cross-module matrix and both controller suites passed owner-without-permission and member-with-permission cases.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Team owner and storage-administrator authority are separate and enforced at the inbound boundaries reviewed here.                                                                                                                                                                                                                                                                     |
| 10  | **CONTRADICTED** | The four Admin and four Board `/admin/storage*` read/mutation methods consistently require `storage:manage`, and an authenticated owner without it gets `403` (`admin.controller.ts:71-166`; Board `admin.controller.ts:129-198`). But `POST /internal/workspace-storage/provision` ignores browser session authority and returns `401 internal-service.unauthorized` when the exact service token is absent (`internal-workspace-provisioning.controller.ts:23-33`; its tests assert `401` at `internal-workspace-provisioning.controller.test.ts:11-31,134-147`). Likewise, a normal-session member calling `POST /bootstrap/storage/test` without setup authority receives `401 bootstrap.setup-expired` (`bootstrap.controller.ts:145-166`).                                                                                                                                                                                                                                                                                                                       | All reviewed exceptions fail closed and dispatch no mutation, so there is no privilege bypass. Nevertheless, the literal completion statement says a non-storage administrator receives `403` for **every** storage mutation. Current setup/internal routes return `401`, so the exact criterion is false unless its scope is revised to the authenticated `/admin/storage*` façades. |
| 11  | **PROVEN**       | Storage credentials enter the encrypted AES-256-GCM secret adapter and only an opaque reference enters control configuration (`storage-security-control.service.ts:49-129`; `encrypted-local-secret-store.ts:61-173`). Invitation storage contains prefix plus HMAC digest, while public invitation projections omit protected code state (`team-invitation-security-service.ts:34-69,333-346`). Released Workspace status allowlists bounded fields and errors (`workspace-storage.providers.ts:169-188`). Current tests assert canaries are absent from SQLite bytes, audit events, provider failures, receipts, and internal HTTP responses. Scoped Web inspection found no `localStorage`/`sessionStorage` use in onboarding, invitation administration, or storage forms; sensitive values remain component memory, are cleared after use/unmount, URLs contain only Team/invitation identifiers, and query keys contain no code or credential (`InvitationCodeEntry.tsx:27-117`; `OneTimeInvitationCodeDisplay.tsx:14-68`; `manage-team-invitations.ts:12-107`). | The current source and non-live canaries prove the selected repository-controlled paths. The authorized one-time issue/rotate response is the plan-approved exception to "invitation plaintext in response payloads"; later reads never return it. No claim is made about unexecuted external-provider logging.                                                                       |
| 12  | **PROVEN**       | `WorkspaceStorageSession` retains identity-independent last-known data but records only `storage.unavailable` on a failed reload (`workspace-storage-session.ts:71-111`). Every authoritative scope read refuses any errored session before using the retained snapshot (`workspace-authorization-scope.reader.ts:22-36,55-104`). All successful Workspace mutations await a propagating reload (`workspace-storage-writer-use-cases.ts:56-77,81-120,123-201`). The current non-live hardening test passed and proves the same authority object survives, outage access fails closed, recovery replaces Team/project scope, and the old membership is denied afterward.                                                                                                                                                                                                                                                                                                                                                                                                | The provider-neutral outage/recovery behavior and projection replacement are established by current source and executable E2E. Real Notion/Obsidian outage operation was prohibited and remains an explicit live-evidence residual, not a permissive fallback.                                                                                                                        |

## Validation Refs

All commands ran from the current dirty worktree. Live flags and Notion
credentials/parent values were explicitly unset for the E2E run.

| Command                                                                          | Result                                                             |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `npm --prefix apps/components/core-domain/team-collaboration run test`           | **PASS** — 10 files, 91 tests                                      |
| `npm --prefix apps/components/core-domain/workspace run test`                    | **PASS** — 7 files, 42 tests                                       |
| `npx vitest run apps/components/generic-sub-domain/admin --exclude '**/dist/**'` | **PASS** — 24 files, 114 tests                                     |
| `npm --prefix apps/components/generic-sub-domain/board run test`                 | **PASS** — 12 files, 46 tests                                      |
| `npm run test:p0p1` from `e2e/` with all live flags and Notion live inputs unset | **PASS** — 10 files passed, 3 skipped; 62 tests passed, 18 skipped |
| Team, Workspace, Admin, Board, and E2E package `typecheck` commands              | **PASS** — all five                                                |

One initial Admin command, `npx vitest run
apps/components/generic-sub-domain/admin`, also collected two stale compiled
tests under `admin/dist/**`. It reported 46 source files passed / 223 tests
passed and two zero-test compiled-suite import failures. The corrected
source-only command above passed and is the applicable result; no product test
failed.

## Accepted Findings

- Bootstrap control state, setup shutdown, permission grant, normal session,
  recovery handoff, and encrypted credential metadata are transactionally
  durable in the local SQLite/secret-store composition.
- Invitation issue/rotate/revoke/read, one-winner claim, idempotent membership,
  session handoff, generic rejection, and restart replay are present and green.
- Returning-session revalidation, Team/project filtering, and owner versus
  storage-administrator separation are enforced by current server source.
- Workspace outage authorization fails closed, successful mutations reload,
  and recovery replaces the authoritative projection without changing the
  identity object.
- Notion deterministic provider contracts are green; Obsidian first-file
  creation remains explicitly unsupported without a parity claim.

## Rejected Or Non-Applicable Findings

- The prior broad claim that every non-storage-administrator storage mutation
  returns `403` is rejected as written. Internal/setup storage mutation routes
  return `401` when their distinct authority is absent.
- No assigned criterion is `NOT_APPLICABLE`.

## Unresolved Or Stop Findings

1. **Criterion 4 evidence gap:** execute an authorized, safely isolated
   restart scenario that creates the first administrator/Team/project through
   the selected persisted provider, stops/reconstructs the services, and reads
   the same records plus control authority/session. The existing static Team
   fake and default-skipped live profile do not prove this combined claim.
2. **Criterion 10 contract conflict:** either change the implementation so an
   authenticated non-storage administrator receives `403` on every route
   included by the criterion, or narrow the criterion explicitly to the
   authenticated `/admin/storage*` façades and separately state the setup and
   internal-service denial contracts. This is a contract/lifecycle decision,
   not an audit-time source edit.

Because the plan says the loop is complete only when every numbered criterion
is proven, one `INSUFFICIENT` and one `CONTRADICTED` backend criterion require
**REJECT**. Fresh audit provenance cannot convert those states into completion.

## Residual Risk

- No live provider mutation, outage, recovery, or stopped-process restart was
  executed. Notion's live scenario remains opt-in and skipped; Obsidian atomic
  first-file creation remains unsupported.
- Exact HTTP/socket response-writer crash injection, a complete runtime capture
  preflight, and external-provider log inspection remain unexecuted.
- Invitation recovery remains tied to a bounded handoff and client-key digest;
  client network-address change can delay recovery until an owner intervenes.
- The five-minute Team member mutation lease is not renewed; provider timeouts
  must remain shorter than that lease before multi-instance live enablement.

## Coordinator Lifecycle Amendment

This appendix normalizes the plan-required packet fields without changing the
worker's `REJECT` decision or relabeling its Task. The report was written by
the dispatched worker, but `task_74115aa6da63` is authoritatively `failed`
because its final lifecycle capability was rejected; the retained artifact is
useful evidence, not a completed Task.

```text
execution_mode: orca_orchestration
executor: Codex backend completion auditor
task_or_agent_ref: task_74115aa6da63 / ctx_dfefe69c176f
started_at: 2026-08-05T20:15:02+09:00
completed_at: 2026-08-05T20:29:48+09:00 (report); task failed at 2026-08-05T11:33:01.234Z
files_written: 10-backend-completion-audit.md
provenance_check: dispatch provenance is verified; worker_done was rejected with dispatch_capability_invalid and is not represented as completion
evidence_inspected: current Team, Workspace, Admin, Board, Web security, storage, invitation, session, provider, and E2E source/tests named in the criterion matrix
accepted_findings: criteria 2, 3, 5, 6, 7, 8, 9, 11, and 12 in Accepted Findings
rejected_or_non_applicable_findings: criterion 10 in Rejected Or Non-Applicable Findings; no assigned criterion was non-applicable
unresolved_or_stop_findings: criterion 4 restart proof and criterion 10 route-scope wording in Unresolved Or Stop Findings
validation_refs: package, focused Admin, and E2E commands in Validation Refs
residual_risk: live-provider/runtime and mutation-lease boundaries in Residual Risk
```
