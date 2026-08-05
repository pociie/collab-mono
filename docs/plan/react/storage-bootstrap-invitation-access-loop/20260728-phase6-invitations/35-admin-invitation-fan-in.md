# Phase 6A Admin Invitation Fan-In

Date: 2026-07-28  
Owner: Root coordinator  
Status: Implemented and source-validated

## Implemented

Admin now composes the Team invitation security and Notion membership
collaborations through the existing security control plane:

- schema v7 adds the hash-only `invitation_security` table to the existing
  owner-only SQLite control database;
- unique selector/redemption constraints and revision-qualified updates provide
  durable one-winner claim/CAS behavior across restart;
- a protected audit adapter maps Team events into bounded Admin audit records;
- a separate versioned 32-byte HMAC environment key protects invitation codes;
- owner list/issue/rotate/revoke/recover routes derive the actor from the
  opaque normal session and exact team capability;
- public redemption enforces exact Origin, bounded in-memory rate limiting,
  trim-only input normalization, one generic failure class, and `no-store`;
- redemption orders claim → exact Notion membership presence → durable
  completion → normal-session issue;
- owner recovery resumes the same redeeming claim and never opens a second
  public claim or issues a second session;
- startup/session/dev-picker/one-time responses now explicitly set no-store
  headers where required;
- frozen invitation DTOs are exported through `@collab/app-admin/inbound` for
  Web rather than duplicated.

The Notion credential is resolved by Admin from the encrypted secret store for
the duration of the protected membership call. Persisted users/memberships
bindings are read from the accepted bootstrap binding table. Team owns the
version-pinned client, exact identity queries, and redacted receipt.

## Main Product Files

Team fan-in corrections:

- `apps/components/core-domain/team-collaboration/application/ports/inbound/team-invitation-security.ts`
- `apps/components/core-domain/team-collaboration/application/ports/outbound/invitation-security-repository.ts`
- `apps/components/core-domain/team-collaboration/application/use-cases/invitation-security/team-invitation-security-service.ts`
- `apps/components/core-domain/team-collaboration/adapters/outbound/in-memory/in-memory-invitation-security-repository.ts`
- `apps/components/core-domain/team-collaboration/composition/team/team-invitation-security-composition.ts`
- `apps/components/core-domain/team-collaboration/composition/team/team-invitation-redemption-membership-composition.ts`
- `apps/components/core-domain/team-collaboration/adapters/outbound/notion/team-notion-directory-provisioner.adapter.ts`

Admin:

- `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-control-database.ts`
- `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/sqlite-invitation-security-repository.ts`
- `apps/components/generic-sub-domain/admin/adapters/outbound/control-store/control-store-invitation-security-audit.publisher.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/invitation-administration.service.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/invitation-redemption-rate-limiter.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/invitation-redemption.service.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/invitation-administration.controller.ts`
- `apps/components/generic-sub-domain/admin/adapters/inbound/http/invitation-redemption.controller.ts`
- `apps/components/generic-sub-domain/admin/composition/security-control/security-control.composition.ts`
- `apps/components/generic-sub-domain/admin/composition/security-control/security-control.module.ts`
- `apps/components/generic-sub-domain/admin/composition/runtime/admin-security-runtime.options.ts`
- `apps/components/generic-sub-domain/admin/application/security-control/security-http.contracts.ts`
- `apps/components/generic-sub-domain/admin/inbound.ts`

Configuration:

- `.env.example`

## Security Properties Proven

- Plaintext appears only in issue/rotate return values and the submitted redeem
  request; it is absent from database records, audits, list/recovery responses,
  receipts, errors, selectors, and persisted bindings.
- HMAC comparison uses the Team fixed-size timing-safe path even for malformed
  or unknown selectors.
- Concurrent claimants have one revision-CAS winner.
- Member intent cannot be retargeted during rotate, revoke, claim, completion,
  or recovery.
- Cross-team owner operations fail capability checks before mutation.
- Public rejection and rate-limit rejection share the same bounded response.
- Session issue cannot precede exact membership presence or durable invitation
  completion.
- Recovery cannot reset a redeeming record to pending or issue a second
  session.

## Validation

```sh
npm --prefix apps/components/core-domain/team-collaboration run typecheck
npm --prefix apps/components/core-domain/team-collaboration run lint
npm --prefix apps/components/core-domain/team-collaboration run test
npm --prefix apps/components/generic-sub-domain/admin run typecheck
npm --prefix apps/components/generic-sub-domain/admin run lint
rg --files apps/components/generic-sub-domain/admin \
  -g '*.test.ts' -g '!**/dist/**' | xargs npx vitest run
```

Results:

- Team: 10 files, 87 tests passed; typecheck and lint passed.
- Admin source tests: 16 files, 75 tests passed; typecheck and lint passed.
- Admin build, including RSC bundles, passed after the public DTO lock.

Generated Admin `dist/**/*.test.js` files are not counted or executed as
independent evidence.

## Residuals

- Live Notion mutation evidence still requires a disposable, explicitly
  confirmed parent and remains serial.
- A process-local rate limiter is correct for the current single Admin runtime;
  horizontal deployment requires a shared limiter before scale-out.
- Member role/removal APIs and UI remain stopped until Phase 7 locks the common
  authorization revision and session-invalidation contract.
- Final React session/cache fan-in and browser evidence follow the concurrent
  Phase 6B/6C Web lanes.
