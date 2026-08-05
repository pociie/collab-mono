# Phase 9 Lane A — Admin Durability Correction

Date: 2026-08-05  
Scope: Admin/Team correction lane A plus the active-plan-approved member
administration facade  
Correction decision: **IMPLEMENTED — A-01 and A-02 closed for the local durable
contract**

## Outcome

The two blocking terminal response-loss windows identified in
`10-durability-concurrency.md` now have restart-safe recovery protocols. The
same correction also materializes the approved owner-only member administration
facade at the exact `GET`, `PATCH`, and `DELETE
/admin/teams/:teamId/members...` routes, with a provider-neutral Team use case
and a tested Notion adapter. No live provider was invoked and no live parity is
claimed.

## A-01 — Bootstrap Terminal Handoff

Admin control schema version 8 introduced `terminal_session_handoff`. Bootstrap
completion now:

1. generates the normal-session token and recovery code;
2. stores the only recoverable payload in the existing AES-256-GCM secret
   adapter with purpose `terminal-handoff:bootstrap:<operationId>`;
3. atomically commits the operation, `ready` state, setup-session revocation,
   `storage:manage`, recovery digest, normal-session digest, exact handoff
   reference, and bounded audits in one `BEGIN IMMEDIATE` transaction; and
4. deletes the encrypted payload if the transaction does not commit.

An exact retry of `completeBootstrap` may use the now-revoked setup token only
as the digest lookup for that already-committed operation and its pre-commit
revision. It does not reopen setup authority. Recovery verifies operation,
principal, session, recovery credential, expiry, encrypted-secret purpose, and
both plaintext digests before returning the same normal session and recovery
code. No second normal session or recovery credential is issued.

`terminal-handoff-durability.test.ts` closes and recreates the full Admin
composition after simulating the lost terminal response. It asserts the same
response, `ready`, closed setup authority, first-admin identity, one active
session, `storage:manage`, configuration and encrypted credential readability,
exact binding/receipts, and absence of bearer plaintext in the SQLite bytes.
The existing rollback injection continues to prove that a failure before the
local commit restores the pre-commit state.

## A-02 — Invitation Terminal Handoff

Invitation redemption now persists a protected terminal handoff before calling
the external membership writer. The encrypted payload contains the protected
claim, exactly one pre-issued normal-session token, and a digest binding the
handoff to the initiating redemption client key. The plaintext invitation code
and session token are not persisted outside the encrypted secret adapter.

Every initial or recovered handoff re-runs the idempotent membership-presence
collaboration before exact invitation completion. This ordering covers all
terminal boundaries:

- failure before the handoff has no membership side effect;
- membership or completion failure leaves the same protected handoff
  restartable by the initiating client;
- completion success followed by session projection/response loss returns the
  same session after restart;
- a different client presenting the used code receives the same generic
  failure; and
- concurrent independently composed SQLite callers produce one accepted
  handoff, one generic loser, one membership effect, and one active session.

Replays by the initiating client during the session/handoff TTL are recovery of
the same logical redemption and return the same bearer, not a second use or a
second session. This bounded idempotence is necessary because the server cannot
distinguish a delivered HTTP response from a lost one without adding a new
public acknowledgement contract.

## Owner Member Administration Facade

The coordinator follow-up `msg_6a923daa4fac` was processed before completion.
The implemented transport contract is:

```http
GET    /admin/teams/:teamId/members
PATCH  /admin/teams/:teamId/members/:userId   { "role": "owner|member|observer" }
DELETE /admin/teams/:teamId/members/:userId   -> 204
```

The read DTO is exactly
`{teamId,members:[{userId,displayName,title?,role,allowedRoleTransitions,canRemove}]}`.
GET is owner-only and private/no-store. PATCH and DELETE additionally require
an exact trusted Origin; wildcard, missing, or mismatched Origins are rejected.
Missing and out-of-scope Teams share the bounded `resource.not-found` response,
and all conflicts/unavailability use fixed safe error codes.

The Team application use case reconstructs the current Team domain aggregate
from provider records and reuses `isOwner`, `roleReassigned`, and
`memberDeparted`. Thus caller-supplied identifiers never replace the session
actor, provider-replayed ownership is checked again at the mutation boundary,
observers cannot read or mutate owner administration, and sole-owner demotion
or removal conflicts before provider mutation. DELETE of an already-absent
member is idempotent after current owner/team verification.

The Notion adapter uses only exact persisted bootstrap bindings and exact
schema identities. It queries stable Team/User identifiers, changes only the
Role property, archives only the exact membership page for removal, and treats
a lost SDK response as success only after an exact re-read. Provider exceptions
are reduced to `conflict` or `unavailable` and cannot reflect raw text.

Control schema version 9 adds a five-minute, crash-recoverable per-Team mutation
lease. `BEGIN IMMEDIATE` acquisition gives independent Admin compositions using
the same control DB one mutation winner; only the current holder can release,
and an expired lease can be reclaimed. The affected principal's sessions are
revoked after lease acquisition but before the provider write, so response loss
cannot leave old role authority usable. Providers without a proven mutation
adapter, including the current Obsidian administration path, return bounded
`503 internal.unavailable` rather than falling back to a permissive write.

## Persistence and Migration

- Schema v8: `terminal_session_handoff`, keyed by kind plus lookup digest, with
  unique subject, encrypted secret, normal session, and optional bootstrap
  recovery references.
- Schema v9: `team_member_mutation_lease`, keyed by Team with holder and bounded
  acquisition/expiry instants.
- Version 7-to-8 and 8-to-9 migrations are executable and covered. Older
  migration fixtures were updated to remove later tables before replaying the
  migration chain.
- Open-time required-table/required-column checks include both new tables and
  future schema versions still fail closed.

## Files Changed

### Admin

- `application/security-control/ports/control-store.ts`
- `adapters/outbound/control-store/sqlite-control-database.ts`
- `adapters/outbound/control-store/sqlite-control-store.ts`
- `application/security-control/bootstrap-coordination.service.ts`
- `application/security-control/invitation-session-handoff.service.ts`
- `application/security-control/invitation-redemption.service.ts`
- `application/security-control/admin-security-application.service.ts`
- `application/security-control/security-http.contracts.ts`
- `application/security-control/member-administration.service.ts`
- `adapters/inbound/http/member-administration.controller.ts`
- `composition/security-control/security-control.composition.ts`
- `composition/security-control/security-control.module.ts`
- `inbound.ts`
- `adapters/outbound/control-store/sqlite-control-store.test.ts`
- `adapters/inbound/http/bootstrap.controller.test.ts`
- `application/security-control/invitation-redemption.service.test.ts`
- `application/security-control/member-administration.service.test.ts`
- `composition/security-control/terminal-handoff-durability.test.ts`

### Team

- `application/ports/inbound/team-member-administration.ts`
- `application/ports/outbound/team-member-administration-store.ts`
- `application/use-cases/team-membership/administer-team-members-use-case.ts`
- `adapters/outbound/notion/team-notion-invitation-membership.adapter.ts`
- `composition/team/team-invitation-redemption-membership-composition.ts`
- `application/index.ts`
- `inbound.ts`
- `test/team-notion-invitation-membership.test.ts`

## Validation

| Command                                                                                       | Result                                                            |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `npx vitest run --exclude 'dist/**'` in Admin                                                 | PASS — 24 files, 114 tests                                        |
| `npm run typecheck` in Admin                                                                  | PASS                                                              |
| `npm run lint` in Admin                                                                       | PASS                                                              |
| focused Prettier check for all changed Admin files                                            | PASS                                                              |
| `npm run test` in Team                                                                        | PASS — 10 files, 91 tests                                         |
| `npm run typecheck` in Team                                                                   | PASS                                                              |
| `npm run lint` in Team                                                                        | PASS                                                              |
| focused Prettier check for all changed Team files                                             | PASS                                                              |
| `npm --prefix e2e run test:p0p1`                                                              | PASS — 62 passed, 18 intentionally skipped live/nonmatching cases |
| `PYTHONPYCACHEPREFIX=/tmp/collab-phase9-lane-a-python node governance/governance-fitness.mjs` | PASS                                                              |

The root `npm run typecheck` was also attempted twice and is not green because
the concurrent Board lane currently reports six pre-existing/out-of-scope
`TS1206: Decorators are not valid here` errors in Board storage/read-model
files. Admin and Team package typechecks are independently green. The Team-wide
`format:check` remains red on hundreds of existing/generated files; every file
changed by this lane passes the focused Prettier check.

## Residuals

1. No live Notion, Obsidian, Dapr, Provenance, or production secret manager was
   invoked. Notion behavior is proven with deterministic SDK fakes and exact
   persisted binding/schema checks, not live parity.
2. Obsidian member mutation remains explicitly unavailable because the current
   canonical reconciliation contract does not prove safe deletion plus the
   required last-owner concurrency boundary. This is fail-closed, not a bypass.
3. Expired encrypted handoff rows and ciphertext are not yet garbage-collected.
   Expiry and session joins make them unusable, and SQLite never contains their
   bearer plaintext; bounded cleanup is future operational maintenance.
4. The Team mutation lease is five minutes. A crashed holder recovers after
   expiry; a provider request exceeding that bound is outside the deterministic
   proof and should be governed by the runtime provider timeout before enabling
   multi-instance live administration.

Within the local durable/fake-provider acceptance boundary, A-01 and A-02 meet
their correction criteria and the accepted member facade is implemented
without reopening setup authority, invitation reuse, stale sessions, or
unproven provider fallbacks.
