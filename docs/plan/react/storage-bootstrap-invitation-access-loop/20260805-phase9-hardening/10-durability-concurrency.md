# Phase 9 Lane A — Durability and Concurrency Audit

Date: 2026-08-05  
Scope: bootstrap, session, storage-control, provider-journal, and invitation
restart/concurrency only  
Decision: **REJECT**

## Executive Decision

The SQLite records, encrypted storage configuration, provider journal, protected
invitation intent, and revision-CAS claim boundaries are materially durable and
their focused suites are green. The lane nevertheless fails the restart
acceptance question at two terminal handoff boundaries: a committed bootstrap
can lose both newly issued bearer values before the HTTP response reaches the
operator, and a redeemed invitation can lose its normal-session handoff. In
both cases the durable state has already closed the authority used to retry,
while the only recoverable token material is a digest and no bounded recovery
path exists.

These are source/protocol defects, not merely missing tests. The additional
fresh-composition and real service-concurrency cases listed below are evidence
gaps, but they are not the reason for rejection.

## Audit Method

- Read the Phase 9 shared evidence and the accepted Phase 1/2, Phase 3/4A,
  Phase 4C, and Phase 6 implementation/fan-in evidence relevant to Lane A.
- Inspected current Admin control database/store, encrypted secret store,
  bootstrap coordination/provider orchestration, security composition,
  invitation persistence, redemption, and owner recovery code.
- Inspected current Team invitation lifecycle, in-memory CAS proof, durable
  Admin repository proof, and Notion membership idempotency tests.
- Ran only local, non-mutating package tests and typechecks. No live Notion,
  Obsidian, Dapr, Provenance, or other external provider was invoked.

## Acceptance Evidence

| Concern                               | Current evidence                                                                                                                                                                                                                                                                                                                                          | Audit result                                                                                                                           |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Bootstrap claim                       | `SqliteControlStore.transaction` uses `BEGIN IMMEDIATE` and rollback/commit (`sqlite-control-store.ts:153-166`); the claim is one revision/state-qualified update (`:212-227`). Two independent handles produce one winner (`sqlite-control-store.test.ts:185-200`).                                                                                      | Accepted one-winner storage boundary. The test is deterministic independent-handle contention rather than a multi-process stress test. |
| Pre-completion restart                | Bootstrap configuring state, setup session, normal session, `storage:manage`, and safe audits are reopened from a fresh store (`sqlite-control-store.test.ts:135-183`). Setup and normal sessions enforce revocation/expiry (`:221-294`).                                                                                                                 | Accepted.                                                                                                                              |
| Local bootstrap completion            | Operation commit, `ready`, setup revocation, permission grant, recovery digest, normal-session digest, and audits execute inside one control-store transaction (`sqlite-control-store.ts:695-809`, under the wrapper at `:153-166`). Rollback on a later audit failure restores the entire pre-commit state (`sqlite-control-store.test.ts:782-836`).     | Local atomicity accepted; response handoff rejected by finding A-01.                                                                   |
| First-admin intent and receipts       | Canonical operation intent includes principal, team, project, provider, work areas, configuration revision, and secret handle. Partial receipts and the complete intent reopen exactly (`sqlite-control-store.test.ts:561-608`); accepted receipts cannot be replaced (`:610-647`).                                                                       | Durable local intent/receipt accepted. No live-provider identity claim is made.                                                        |
| Storage configuration and secret      | Redacted configuration and the replaced encrypted credential reopen from fresh control and secret stores (`sqlite-control-store.test.ts:315-430`). Authenticated encryption reopens, wrong/missing keys fail closed, and tampering is rejected (`encrypted-local-secret-store.test.ts:56-179`).                                                           | Accepted.                                                                                                                              |
| Local permissions and file protection | Storage management is independent from team role and revocable (`sqlite-control-store.test.ts:296-313`). Database directory/file modes are asserted as `0700`/`0600` on supported platforms (`:176-182`), and current open logic applies those modes (`sqlite-control-database.ts:307-318,433-439`).                                                      | Accepted for the supported local-filesystem contract.                                                                                  |
| Exact provider bindings               | Exact Team bindings survive close/reopen, exact replay is idempotent, and identity drift conflicts (`sqlite-control-store.test.ts:432-488`). Provider orchestration is serial, records each safe receipt, skips successful steps on replay/resume, and redacts provider exceptions (`bootstrap-provider-orchestration.service.test.ts:20-158`).           | Accepted for deterministic adapters and durable local facts. Live parity remains intentionally unproven.                               |
| Protected invitation intent           | The Admin SQLite repository reopens member identity/role/title without plaintext and rejects immutable retargeting (`sqlite-invitation-security-repository.test.ts:25-109`). Its revision-qualified update is the durable one-winner boundary (`sqlite-invitation-security-repository.ts:115-167`).                                                       | Accepted.                                                                                                                              |
| Invitation invalid/replay behavior    | Team gives one concurrent claimant and one generic loser, makes exact completion idempotent, and rejects public replay (`team-invitation-security.test.ts:146-181`). Malformed, expired, revoked, and rotated-old codes use the same unavailable result (`:183-239`); stuck claims remain resume-or-revoke and never reopen the public code (`:241-294`). | Accepted at lifecycle/CAS level; final session handoff rejected by finding A-02.                                                       |

## Source Defects

### A-01 — Bootstrap terminal commit is not response-loss recoverable

Severity: **blocking**

`BootstrapCoordinationService.commit` generates the normal-session and recovery
plaintext in memory, stores only their digests, and commits them with the
terminal bootstrap transition (`bootstrap-coordination.service.ts:152-239`).
The store then makes the operation `committed`, bootstrap `ready`, revokes the
setup session, grants `storage:manage`, and inserts the recovery/session rows
(`sqlite-control-store.ts:739-809`). Only after all of that returns does the HTTP
controller set the normal-session cookie and return the one-time recovery code
(`bootstrap.controller.ts:185-205`).

A process failure, connection loss, or response write failure after the SQLite
commit but before those response operations therefore leaves:

1. bootstrap durably `ready`;
2. the setup session durably revoked;
3. a normal session and recovery credential that contain only hashes in SQLite;
4. no browser cookie and no operator-held recovery plaintext; and
5. no usable retry, because the operation is no longer `prepared` and the setup
   authority has been closed.

The current codebase has recovery issuance but no recovery redemption/reissue
use case; the accepted Phase 4C report already records that residual at
`30-admin-provider-orchestration-implementation.md:73-76`. This is a concrete
post-commit lockout path. The current atomic-completion test validates only the
same open service immediately after commit (`sqlite-control-store.test.ts:715-780`)
and cannot disprove it.

Correction criteria:

1. Define a bounded, durable terminal handoff/recovery protocol that cannot
   reopen setup authority or reveal persisted plaintext.
2. Make response loss after commit recoverable by the intended first admin,
   with replay producing at most one usable current normal session and one safe
   recovery transition.
3. Add crash/fault-injection tests at least immediately before commit, after DB
   commit/before cookie write, and after cookie construction/before response
   completion, then reopen a fresh `createAdminSecurityControlComposition` and
   prove the operator can recover without reprovisioning provider resources.
4. In the same fresh composition, assert `ready`, exact committed intent and
   receipts, first-admin principal identity, active recovered normal session,
   revoked setup session, `storage:manage`, redacted configuration/secret
   readability, bindings, and bounded audits.

### A-02 — Invitation completion can become redeemed without a deliverable session

Severity: **blocking**

`InvitationRedemptionService.redeem` performs membership presence, then commits
the invitation to `redeemed`, and only afterward asks Admin to issue a normal
session (`invitation-redemption.service.ts:36-53`). If session issuance returns
undefined, throws, the process stops between those calls, or the response is
lost after session insertion, the public method returns/falls into the generic
failure path while the code is already permanently non-claimable. The Team
lifecycle intentionally rejects a claimed/redeemed public-code replay
(`team-invitation-security-service.ts:143-166`), and owner recovery accepts only
`redeeming` records (`invitation-administration.service.ts:150-195`), so it
cannot repair this terminal state.

The ordering unit test (`invitation-redemption.service.test.ts:13-64`) proves
that a session is not issued early, but it does not inject failure after durable
completion or after session insertion. This is not merely missing proof: the
present state machine has no transition that can recover the lost handoff.

Correction criteria:

1. Add an Admin-owned durable redemption-finalization/handoff state or an
   equivalent bounded protocol that joins durable invitation completion with
   normal-session delivery/recovery.
2. Preserve the existing guarantees: membership must be idempotently present
   before completion, the public code must not become reusable, all public
   failures remain non-enumerating, and concurrent attempts yield at most one
   usable current session/handoff.
3. Add fault-injection tests for membership success followed by completion
   failure, completion success followed by session failure, session insertion
   followed by response loss, and restart at each boundary.
4. Add a full concurrent redemption test using two independently composed
   Admin/SQLite callers and the same code. Assert exactly one accepted or
   recoverable handoff, one membership effect/receipt, one final invitation
   state, no second active session, and byte-for-byte identical safe failure
   responses for the loser and subsequent replay.

## Missing Proof That Is Not Independently a Defect

- There is no single test that closes the store after successful bootstrap
  completion and reopens the entire composition to assert the complete terminal
  tuple. Individual table restart tests plus the SQLite transaction make the
  intended persistence credible, but acceptance requires the integrated proof;
  it is included in A-01's correction criteria.
- The durable invitation test races two raw CAS transitions on one reopened
  repository (`sqlite-invitation-security-repository.test.ts:25-70`), while the
  full `Promise.all` claimant test uses the in-memory repository. There is no
  two-composition test of the public Admin redemption service, provider
  membership collaboration, final invitation state, and normal-session count.
- Bootstrap claim is exercised through independent SQLite handles, but because
  the API is synchronous the test calls are serialized in one event loop. The
  state-qualified update under `BEGIN IMMEDIATE` is a sound one-winner boundary;
  a two-process contention test would strengthen proof without changing the
  contract.
- Exact external provider state after a real process restart was not exercised.
  This is an intentional evidence residual: Phase 9 forbids live providers and
  no confirmed disposable parent was supplied. Deterministic fake-adapter and
  durable binding/receipt evidence must not be described as live parity.

## Reproduced Validation

Executed from the repository root on 2026-08-05:

| Command                                                                                                               | Result                     |
| --------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `rg --files apps/components/generic-sub-domain/admin -g '*.test.ts' -g '!**/dist/**' \| sort \| xargs npx vitest run` | PASS — 22 files, 102 tests |
| `npm --prefix apps/components/generic-sub-domain/admin run typecheck`                                                 | PASS                       |
| `npm --prefix apps/components/core-domain/team-collaboration test`                                                    | PASS — 10 files, 88 tests  |
| `npm --prefix apps/components/core-domain/team-collaboration run typecheck`                                           | PASS                       |

The green results confirm the accepted lower-level properties; they do not
exercise either terminal response-loss window above.

## Final Criteria

Lane A can move from **REJECT** only after A-01 and A-02 have source-level
recovery semantics and restart/fault-injection coverage meeting their exact
criteria. Live external-provider mutation is not required for that correction;
it remains a separately bounded evidence residual under the existing stop rule.
