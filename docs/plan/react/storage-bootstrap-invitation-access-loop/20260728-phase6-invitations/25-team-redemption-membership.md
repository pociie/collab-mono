# Phase 6A Team Redemption Membership

Date: 2026-07-28  
Owner: Team collaboration  
Status: Implemented and verified

## Outcome

Team now exposes a protected, provider-neutral collaboration that accepts the
immutable `TeamInvitationRedemptionClaim` produced by invitation security and
idempotently makes its prospective user and `member | observer` membership
present. It does not complete invitation security, issue a session, accept an
invitation code, or use a second invitation metadata store.

The Notion implementation uses API version `2025-09-03` through a
caller-supplied client or a coordinator-supplied short-lived resolved
credential, plus a caller-supplied durable persisted-binding reader. Team owns
construction of the version-pinned client so Admin does not depend directly on
the Notion SDK. The accepted Team directory schema now includes a
single-property `User` relation
from memberships to the persisted users data source, plus `Title` and
`EnrolledAt`, so invitation redemption can enforce exact `TeamId + User
relation` membership identity without name matching or arbitrary discovery.

## Protected collaboration

The intended Admin-owned orchestration order is:

1. claim or resume the invitation through Team invitation security;
2. pass the returned protected immutable claim to
   `EnsureClaimedTeamInvitationMembership`;
3. retry or reconcile while the invitation remains `redeeming` if membership
   presence is not conclusively established;
4. durably complete Team invitation security only after a successful presence
   receipt;
5. issue the normal HTTP session only after completion.

The Team collaboration consumes the claim's exact `teamId`,
`prospectiveUserId`, `displayName`, `member | observer` role, optional `title`,
and `claimedAt`. The claim timestamp becomes the immutable membership
`EnrolledAt`. Runtime validation rejects `owner`, malformed identifiers,
non-canonical timestamps, blank display names, and malformed optional titles
before calling an adapter.

Success receipts contain only a SHA-256-derived deterministic receipt ID,
`present` disposition, and bounded `created | matched | reconciled` outcomes.
They exclude claim identifiers, display name, title, Notion IDs, provider
request data, provider errors, credentials, and invitation codes. Failures use
only bounded classifications and reconciliation flags.

## Notion identity and recovery

The adapter:

- loads exactly one persisted users binding and one persisted memberships
  binding;
- requires matching operation, configuration revision, parent, provider, and
  schema contract metadata;
- retrieves the exact bound data sources and verifies their IDs, database
  parents, titles, canonical properties, role options, and relation target;
- queries users only by exact stable `UserId` rich text;
- queries memberships only by exact `TeamId` rich text and exact `User`
  relation page ID;
- follows every query page with a cursor-cycle guard and a page size of 100;
- rejects duplicate stable identities and any exact-record metadata conflict;
- creates a missing user, then always requeries the exact identity;
- creates a missing membership, then always requeries the exact compound
  identity;
- treats a create exception as an uncertain result and classifies the exact
  requery as `reconciled` when the page is present;
- reports `unknown-create-outcome` with reconciliation required when the exact
  requery cannot prove presence;
- reports partial user creation safely and leaves security completion to a
  later successful retry;
- never calls Notion search and never matches by display name.

The Notion `2025-09-03` data-source contract supports a relation property whose
target is a data-source ID and page relation values containing exact page IDs.
The implemented schema uses a `single_property` relation to the bound users
data source. References consulted:

- <https://developers.notion.com/reference/update-a-data-source>
- <https://developers.notion.com/reference/data-source>
- <https://developers.notion.com/docs/upgrade-guide-2025-09-03>

## Files changed

Product:

- `apps/components/core-domain/team-collaboration/README.md`
- `apps/components/core-domain/team-collaboration/inbound.ts`
- `apps/components/core-domain/team-collaboration/application/index.ts`
- `apps/components/core-domain/team-collaboration/application/ports/inbound/team-invitation-redemption-membership.ts`
- `apps/components/core-domain/team-collaboration/application/ports/outbound/team-invitation-membership-writer.ts`
- `apps/components/core-domain/team-collaboration/application/use-cases/invitation-redemption-membership/index.ts`
- `apps/components/core-domain/team-collaboration/application/use-cases/invitation-redemption-membership/ensure-claimed-team-invitation-membership-use-case.ts`
- `apps/components/core-domain/team-collaboration/application/use-cases/team-directory/provision-team-directory-use-case.ts`
- `apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion-directory-provisioner.adapter.ts`
- `apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion-invitation-membership.adapter.ts`
- `apps/components/core-domain/team-collaboration/composition/index.ts`
- `apps/components/core-domain/team-collaboration/composition/team/team-invitation-redemption-membership-composition.ts`
- `apps/components/core-domain/team-collaboration/test/team-notion-directory-provisioning.test.ts`
- `apps/components/core-domain/team-collaboration/test/team-notion-invitation-membership.test.ts`

Report:

- `docs/plan/react/storage-bootstrap-invitation-access-loop/20260728-phase6-invitations/25-team-redemption-membership.md`

No Admin, Board, Web, root manifest/config, lockfile, active-plan, or other
report file was edited for this slice.

## Test coverage

The focused fake-client suite covers:

- creation with exact filters and exact relation-backed page properties;
- replay matching with an unchanged deterministic receipt ID;
- duplicate users and memberships;
- display-name, role, and membership metadata conflicts;
- paginated exact queries;
- throw-after-write recovery for both user and membership creation;
- partial user presence followed by an uncertain membership create;
- successful idempotent retry after partial state;
- missing or inconsistent persisted bindings;
- wrong relation targets;
- provider error and secret non-disclosure;
- runtime rejection of an owner claim.

The existing directory-provisioning test now also proves the memberships schema
is created with the exact users data-source relation, rich-text title, and date
properties.

## Commands and results

Focused tests:

```sh
npm --prefix apps/components/core-domain/team-collaboration test -- --run test/team-notion-invitation-membership.test.ts test/team-notion-directory-provisioning.test.ts
```

Result: passed, 2 files and 18 tests.

Full Team tests:

```sh
npm --prefix apps/components/core-domain/team-collaboration run test
```

Result: passed, 10 files and 87 tests.

Team typecheck:

```sh
npm --prefix apps/components/core-domain/team-collaboration run typecheck
```

Result: passed.

Team lint:

```sh
npm --prefix apps/components/core-domain/team-collaboration run lint
```

Result: passed.

Focused formatting:

```sh
npx prettier --check apps/components/core-domain/team-collaboration/README.md apps/components/core-domain/team-collaboration/application/index.ts apps/components/core-domain/team-collaboration/inbound.ts apps/components/core-domain/team-collaboration/application/ports/inbound/team-invitation-redemption-membership.ts apps/components/core-domain/team-collaboration/application/ports/outbound/team-invitation-membership-writer.ts apps/components/core-domain/team-collaboration/application/use-cases/invitation-redemption-membership/index.ts apps/components/core-domain/team-collaboration/application/use-cases/invitation-redemption-membership/ensure-claimed-team-invitation-membership-use-case.ts apps/components/core-domain/team-collaboration/application/use-cases/team-directory/provision-team-directory-use-case.ts apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion-directory-provisioner.adapter.ts apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion-invitation-membership.adapter.ts apps/components/core-domain/team-collaboration/composition/index.ts apps/components/core-domain/team-collaboration/composition/team/team-invitation-redemption-membership-composition.ts apps/components/core-domain/team-collaboration/test/team-notion-directory-provisioning.test.ts apps/components/core-domain/team-collaboration/test/team-notion-invitation-membership.test.ts
```

Result: passed.

Architecture checks:

```sh
npm run fitness
```

Result: passed governance fitness, strict module documentation, strict plugin
runtime contract validation, and the Turbo fitness invocation. Turbo reported
that no package-level `fitness` tasks were configured.

## Residual integration work

- Admin must provide the durable reader for persisted Team Notion resource
  bindings and resolve the credential for the protected call. Team constructs
  the API `2025-09-03` client and does not own credential persistence.
- Admin must compose the protected claim, membership presence, durable security
  completion, and session issuance sequence. This slice intentionally exposes
  no HTTP controller, credential store, or session behavior.
- Existing Notion directory installations must run the accepted Team directory
  schema reconciliation before invitation redemption so `User`, `Title`, and
  `EnrolledAt` are present. The adapter fails closed with `invalid-binding`
  until that is true.
