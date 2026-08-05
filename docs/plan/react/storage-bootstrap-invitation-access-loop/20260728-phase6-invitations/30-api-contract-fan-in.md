# Phase 6A Invitation API Contract Fan-In

Date: 2026-07-28  
Owner: Root coordinator  
Status: API/read-model lock accepted for Phase 6B and invitation-only Phase 6C

## Outcome

The Team security, Team Notion membership, Web contract review, and
coordinator-owned Admin integration are fanned in. Phase 6B may implement the
ready-installation invitation entry. Phase 6C may implement invitation
administration in its disjoint file scope. Member role/removal mutations remain
stopped behind the Phase 7 common authorization contract and must not be
simulated in Web.

The accepted server flow is:

```text
owner session/capability
  -> issue one-time 256-bit invitation code
  -> hash-only Admin control DB v7 record

public code + exact Origin + rate limit
  -> one-winner Team claim
  -> exact Notion UserId and TeamId+User membership presence
  -> durable invitation completion
  -> opaque normal session
  -> accepted-only response
```

Owner recovery resumes the same protected redeeming claim, reconciles exact
membership presence, and completes it without issuing a second session or
resetting public-code eligibility.

## Frozen Public Startup And Redemption Contract

`GET /bootstrap/status` returns:

```ts
type ReadyAccessModeDto = 'invitation' | 'dev-picker';

type BootstrapStatusDto =
  | { state: 'uninitialized' }
  | { state: 'configuring'; resumable: boolean }
  | { state: 'ready'; accessMode: ReadyAccessModeDto }
  | { state: 'storage-error'; retryable: boolean };
```

Session/production mode projects `accessMode: 'invitation'`; the explicit local
compatibility mode projects `dev-picker`. The response is `no-store`.

The invitation code profile is
`tiv1_<96-bit base64url selector>_<256-bit base64url secret>`. Case, `_`, `-`,
and both separators are significant. The browser trims surrounding whitespace
only on submit and preserves every internal character. The server accepts at
most 512 characters, rejects control characters, and applies the same public
result class to malformed and unusable values.

```http
POST /auth/invitations/redeem
Cache-Control: private, no-store
Origin: exact configured browser origin
```

Request and accepted response:

```ts
interface RedeemInvitationRequestDto {
  readonly code?: string;
}

interface RedeemInvitationAcceptedDto {
  readonly outcome: 'accepted';
}
```

Every invalid, expired, revoked, rotated, replayed, concurrently lost,
rate-limited, or inconclusive membership outcome returns one bounded failure
shape:

```ts
interface PublicInvitationFailureDto {
  readonly code: 'invitation.redeem-failed';
  readonly retryable: true;
  readonly correlationId: string;
}
```

The accepted response contains no invitation, member, team, receipt, or
session data. It sets the opaque `collab_session` cookie only after membership
presence and durable completion. Web must refetch `GET /auth/session`.

## Frozen Owner Invitation Contract

All routes derive the actor from `collab_session`, require the route team's
`team:invitations:manage` capability, and use `private, no-store`. Mutations
also require the exact configured Origin.

```http
GET    /admin/teams/:teamId/invitations
POST   /admin/teams/:teamId/invitations
POST   /admin/teams/:teamId/invitations/:inviteId/rotate
DELETE /admin/teams/:teamId/invitations/:inviteId
POST   /admin/teams/:teamId/invitations/:inviteId/recover
```

Issue input contains prospective member intent only:

```ts
interface IssueInvitationRequestDto {
  readonly prospectiveUserId?: string;
  readonly displayName?: string;
  readonly title?: string;
  readonly role?: 'member' | 'observer';
}
```

Rotate, revoke, and recover use a body revision guard:

```ts
interface RevisionGuardDto {
  readonly expectedRevision?: number;
}
```

Issue and rotate alone return `OneTimeInvitationCodeDto`. List, revoke,
recover, later reads, audit, errors, and receipts never contain plaintext,
prefix, digest, key ID, or redemption ID.

The list is ordered by `issuedAt DESC, inviteId`. It contains immutable member
intent, effective status at `evaluatedAt`, server-derived allowed actions, and
`in-progress | stuck` reconciliation state. Web must not rederive authority or
resort after mutations.

Recovery returns:

```ts
interface InvitationRecoveryResultDto {
  readonly invitation: TeamInvitationAdministrationItemDto;
  readonly membershipChanged: boolean;
  readonly outcome: 'resolved' | 'still-reconciling' | 'manual-review';
}
```

## Persistence And Secret Boundaries

- Admin schema v7 adds `invitation_security` to the existing owner-only control
  database; no second journal was introduced.
- The table has unique invitation selector and redemption ID constraints and an
  atomic revision-qualified update.
- Prospective user, display name, member/observer role, and optional title are
  immutable in that same record.
- Only HMAC-SHA-256 digest, selector, and versioned key ID are persisted.
- `COLLAB_INVITATION_HMAC_KEY` must decode to exactly 32 bytes and is paired
  with `COLLAB_INVITATION_HMAC_KEY_ID`. Production session mode fails closed
  when it is absent.
- The resolved Notion credential and persisted users/memberships bindings are
  supplied at the protected composition boundary. The Team adapter uses exact
  Notion API `2025-09-03` identity queries and emits redacted deterministic
  receipts.

## Accepted Parallel Writer Boundaries

Phase 6B owns only:

- startup ready/invitation branching;
- invitation entry presentation/local submit state;
- direct component-local redeem exchange;
- accepted session refetch and cache transition;
- invitation entry accessibility/responsive tests and evidence.

Phase 6C owns only:

- invitation administration resource/query files;
- invitation list, issue, one-time reveal, rotate, revoke, and recovery
  components;
- invitation-specific cache invalidation and tests.

The Root coordinator retains:

- `StartupGate`/top-level route fan-in when both lanes touch startup behavior;
- shared query keys and application cache invalidation;
- Admin DTO export changes;
- member mutation UI, which remains stopped until the Phase 7 contract lock;
- final browser, concurrency, authorization, and redaction validation.

Writers must stop if they need the other lane's files, shared Display System
tokens, root manifests, generated design bundles, or an unimplemented member
mutation endpoint.

## Validation At Lock

| Scope                                                                     | Result                    |
| ------------------------------------------------------------------------- | ------------------------- |
| Team invitation and Notion membership suite                               | 10 files, 87 tests passed |
| Team typecheck/build/lint                                                 | passed                    |
| Admin source suite                                                        | 16 files, 75 tests passed |
| Admin typecheck/lint                                                      | passed                    |
| SQLite migration/restart/CAS tests                                        | passed                    |
| Owner/public controller origin, no-store, cookie, and bounded-error tests | passed                    |

The Admin command enumerates source `*.test.ts` files and excludes generated
`dist/**/*.test.js` duplicates; the final Phase 6 report owns the terminal
count.
