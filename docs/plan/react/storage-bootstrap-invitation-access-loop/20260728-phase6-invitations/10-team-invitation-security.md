# Phase 6A Team Invitation Security

## Outcome

The Team-owned provider-neutral invitation-security slice is implemented and
validated. It adds a high-entropy code issuer/verifier, hash-only access-record
contract, revision-CAS one-winner claim state, generic public failure
classification, protected audit evidence, and resume-or-revoke reconciliation
for stuck redemptions.

Coordinator fan-in additionally locked the immutable prospective-member intent
and protected owner read model needed by the Admin persistence and Web lanes.

No HTTP controller, cookie, normal session, Admin file, Web file, root
manifest/configuration, lockfile, active plan, or Phase 4 report was changed.

## Inputs Read

- `AGENTS.md`
- `docs/operations/agent-workflow.md`
- `docs/architecture/module-operating-model.md`
- Phase 6 and invitation/security sections of
  `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase1-phase2/00-execution-contract.md`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase1-phase2/80-fan-in-report.md`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase1-phase2/90-implementation-log.md`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260727-phase1-phase2/99-validation-report.md`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260728-phase6-invitations/00-shared-evidence.md`
- the accepted Phase 1/2 invitation domain, application use cases, in-memory
  directory, public entries, and focused tests under
  `apps/components/core-domain/team-collaboration`

## Implemented Contract

### Code protection

- `NodeInvitationCodeSecurityAdapter` issues codes shaped as
  `tiv1_<96-bit selector>_<256-bit secret>`.
- Only the issue and rotate results return the plaintext code.
- Persistent records receive a public lookup prefix, HMAC-SHA-256 digest,
  digest algorithm, and key identifier, never the plaintext code.
- The HMAC uses an injected server-side pepper of at least 256 bits.
- Verification always hashes the candidate and invokes one fixed 32-byte
  timing-safe comparison, including unknown prefixes and malformed stored
  digests.
- Redemption IDs use independent randomness and do not derive from or contain
  the invitation code.

### Lifecycle and concurrency

- Issue inserts one `pending` access record containing immutable
  `prospectiveUserId`, `displayName`, `member | observer` role, and optional
  title in the same revision-CAS record as the protected code.
- Rotate replaces the protected code under revision CAS and invalidates the old
  prefix/hash.
- Revoke accepts `pending` or `redeeming` and is idempotent once revoked.
- Claim verifies the code, evaluates expiry, and moves `pending` to
  `redeeming` under revision CAS.
- Concurrent verified claimants race on the same expected revision, so exactly
  one receives a redemption claim; every loser receives the generic public
  unavailable result.
- Completion requires the independent redemption ID and moves `redeeming` to
  `redeemed` under revision CAS. Exact completion retry is idempotent, while
  public-code replay remains unavailable.
- Expired, missing, malformed, mismatched, revoked, rotated, redeemed, and
  concurrent-loser cases all serialize to:

```json
{ "outcome": "unavailable", "code": "INVITATION_UNAVAILABLE" }
```

### Reconciliation and composition

- A protected reconciliation query reports records that have remained
  `redeeming` through the injected threshold.
- Evidence contains only independent redemption ID, invitation/team IDs,
  claim time, and the explicit `resume_or_revoke` recovery semantic.
- A stuck record is not released for a second public-code claim. The runtime
  coordinator must resume the same redemption ID or revoke it.
- The completion inbound contract states that external Team membership must
  first be idempotently present. Admin may issue a normal session only after
  the invitation completion is durably accepted.
- Protected audit events cover issue, rotate, revoke, claim, redeem,
  verification failure, and stuck-redemption detection. They exclude code,
  prefix, digest, pepper, and key material.
- The public `./inbound` surface exposes bounded use-case contracts and generic
  errors. The `./composition` surface exposes injectable cryptography,
  revision-CAS repository, and protected audit roles without exposing a
  concrete persistence implementation.
- Protected `read` and deterministic `listByTeam` use cases project only
  invitation/member intent and lifecycle state. They never expose
  `protectedCode`, digest, key ID, redemption ID, issuer identity, or plaintext.
- Repository CAS rejects changes to team or prospective-member intent, so
  rotate, revoke, claim, and complete cannot silently retarget an invitation.

## Files Changed

Modified:

- `apps/components/core-domain/team-collaboration/README.md`
- `apps/components/core-domain/team-collaboration/application/index.ts`
- `apps/components/core-domain/team-collaboration/inbound.ts`
- `apps/components/core-domain/team-collaboration/composition/index.ts`

Added:

- `apps/components/core-domain/team-collaboration/application/ports/inbound/team-invitation-security.ts`
- `apps/components/core-domain/team-collaboration/application/ports/outbound/invitation-code-security.ts`
- `apps/components/core-domain/team-collaboration/application/ports/outbound/invitation-security-audit.ts`
- `apps/components/core-domain/team-collaboration/application/ports/outbound/invitation-security-repository.ts`
- `apps/components/core-domain/team-collaboration/application/use-cases/invitation-security/index.ts`
- `apps/components/core-domain/team-collaboration/application/use-cases/invitation-security/team-invitation-security-errors.ts`
- `apps/components/core-domain/team-collaboration/application/use-cases/invitation-security/team-invitation-security-service.ts`
- `apps/components/core-domain/team-collaboration/adapters/outbound/crypto/node-invitation-code-security.adapter.ts`
- `apps/components/core-domain/team-collaboration/adapters/outbound/in-memory/in-memory-invitation-security-repository.ts`
- `apps/components/core-domain/team-collaboration/composition/team/team-invitation-security-composition.ts`
- `apps/components/core-domain/team-collaboration/test/team-invitation-security.test.ts`
- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260728-phase6-invitations/10-team-invitation-security.md`

## Focused Test Coverage

`team-invitation-security.test.ts` proves:

- 256-bit secret code shape and uniqueness;
- independent redemption-ID shape and uniqueness;
- hash-only stored state;
- fixed-size timing-safe comparison for match, mismatch, unknown, and malformed
  cases;
- exactly one concurrent claimant;
- one-time completion and public replay rejection;
- expiry, revoke, and rotation behavior;
- identical non-enumerating public failures;
- stuck redemption reporting, same-claim resume, and revoke behavior;
- absence of plaintext from records, audit evidence, claim receipts, and
  errors;
- immutable member intent plus deterministic protected owner views.

The tests use dynamic generated codes and do not write code values to
snapshots, fixtures, logs, or errors.

## Commands and Results

| Command                                                                                                                                                                                  | Result                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `npx vitest run test/team-invitation-security.test.ts` from the Team package                                                                                                             | pass: 1 file, 8 tests                   |
| `npm --prefix apps/components/core-domain/team-collaboration run typecheck`                                                                                                              | pass                                    |
| `npm --prefix apps/components/core-domain/team-collaboration run lint`                                                                                                                   | pass                                    |
| initial focused `npx prettier --check <15 Team files>`                                                                                                                                   | found 5 new files requiring formatting  |
| focused `npx prettier --write <5 reported files>`                                                                                                                                        | pass; 5 files formatted                 |
| `npm --prefix apps/components/core-domain/team-collaboration run test`                                                                                                                   | pass: 9 files, 78 tests                 |
| final `npm --prefix apps/components/core-domain/team-collaboration run typecheck`                                                                                                        | pass                                    |
| final `npm --prefix apps/components/core-domain/team-collaboration run lint`                                                                                                             | pass                                    |
| final focused `npx prettier --check <15 Team files>`                                                                                                                                     | pass                                    |
| `node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs`                                                                                                           | pass: `[component hexagonal shape] ok`  |
| `node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs`                                                                                                          | pass: `[component layer dependency] ok` |
| first combined focused source/report `npx prettier --check ...`                                                                                                                          | report required formatting              |
| `npx prettier --write docs/plan/react/storage-bootstrap-invitation-access-loop/20260728-phase6-invitations/10-team-invitation-security.md`                                               | pass; report formatted                  |
| final combined focused source/report `npx prettier --check ...`                                                                                                                          | pass                                    |
| `git diff --check -- apps/components/core-domain/team-collaboration docs/plan/react/storage-bootstrap-invitation-access-loop/20260728-phase6-invitations/10-team-invitation-security.md` | pass                                    |

## Residuals and Exact Missing Boundary

Team does not already own an accepted durable local control store. This slice
therefore deliberately adds only `InvitationSecurityRepository` plus an
in-memory CAS proof adapter; it does not invent filesystem, SQLite, or a second
Admin bootstrap journal.

Admin fan-in must:

1. implement the Team `InvitationSecurityRepository` contract in the accepted
   durable Admin control-store mechanism with atomic insert and revision CAS;
2. supply the protected audit publisher and transport/network rate limiter;
3. enforce owner capabilities and exact Origin/CSRF policy for issue, rotate,
   revoke, and inspection;
4. apply HTTP `no-store` semantics and ensure issue/rotate plaintext bypasses
   logs, caches, URLs, and browser persistence;
5. coordinate existing Team invitation/domain membership upsert, complete this
   security record only after membership is idempotently present, and issue
   exactly one normal session only after durable invitation acceptance;
6. schedule stuck-redemption inspection and choose same-redemption resume or
   revoke without reopening public claim eligibility.

The supplied Node verifier represents one active pepper/key ID. A runtime
keyring or pepper-rotation policy remains part of Admin-owned concrete security
composition. Audit publication and record persistence are separate ports, so
Admin must use its accepted durable operation/audit mechanism rather than
claiming cross-adapter atomicity.
