# Phase 7 Common Authorization Contract Lock

Date: 2026-07-28  
Owner: Root coordinator  
Status: Serial contract locked; module writers remain gated by their caller adapters

## Selected Contract

Admin owns the public contract in
`application/security-control/request-authority.ts` and exports it through
`@collab/app-admin/inbound`.

The closed authority variants are:

- `public`;
- `setup`, created only from an opaque setup session;
- `browser`, created only from an opaque normal session and its current
  membership/system-permission projection;
- `service`, carrying an exact audience, bounded capability list, and optional
  verified on-behalf-of subject.

Controllers pass resource targets separately. A browser or service request
cannot supply its effective actor through `userId`, team, project, document,
mission, or goal data. Service authority without the exact capability and a
verified OBO subject cannot read or mutate user-scoped Team/Workspace data.

## Resource Decision

The pure `authorizeTeamScope` decision follows this order:

1. validate the target identifier without resolving existence;
2. reject public/setup authority on protected Team resources;
3. require the exact service capability and OBO subject when the caller is a
   service;
4. find membership only inside the verified authority;
5. return the same `not-found` decision for missing and out-of-scope teams;
6. allow observer reads but reject observer writes;
7. require current owner membership for owner actions.

`storage:manage` remains a separate system permission. Team owner role alone
does not satisfy it.

Adapters map the locked decisions as follows:

| Decision | HTTP result |
| --- | --- |
| missing/invalid/expired/revoked browser authority | `401 auth.unauthenticated` |
| authenticated but coarse capability/role denied | `403 auth.forbidden` |
| missing or out-of-scope resource | identical `404 resource.not-found` |
| missing/wrong internal identity | `401 internal-service.unauthorized` |

All bodies retain `{ code, retryable, correlationId }` and exclude raw
resource/provider/storage/token/path details.

## Role And Permission Change Choice

The selected mechanism is current projection plus subject-wide revocation:

- every normal-session lookup already re-reads Team memberships and current
  `storage:manage`, so stale role data is not an authorization window;
- `normal_session` already has an indexed `principal_id`;
- the control store now exposes one atomic
  `revokeNormalSessionsForPrincipal` update;
- `SecurityControlService.revokePrincipalSessions` appends one bounded audit
  event when any session changes;
- membership/role/system-permission writers must persist the server decision
  first, then invoke subject revocation before returning success;
- repeated revocation is idempotent.

This avoids a second authorization-epoch table while retaining immediate
server re-evaluation and deterministic session invalidation. Web cache refresh
remains required for experience, not correctness.

## Validation

The focused contract tests prove:

- out-of-scope and malformed Team targets share `not-found`;
- observers can read but cannot write or perform owner actions;
- service identity alone is insufficient without exact capability and OBO;
- storage administration is independent from owner role;
- every active session for one principal is revoked atomically while another
  principal remains active;
- repeated subject revocation changes zero rows.

At this lock:

```text
Admin source tests: 17 files / 80 tests passed
Admin typecheck: passed
Admin lint: passed
```

Generated `dist/**/*.test.js` duplicates are excluded from evidence.

## Writer Start Conditions

The Admin, Board, and Web Phase 7 writers may run in parallel only when:

- their exclusive files match the scopes in
  `10-authorization-gap-audit.md`;
- hidden server callers use an explicit browser/service/OBO construction;
- the writer does not broaden a service capability or trust a URL prefix,
  proxy, loopback address, environment user ID, or wildcard CORS rule;
- unresolved document/mission/goal ownership causes a stop, not a
  client-supplied Team ID workaround.

Compatibility-client signatures and final E2E remain coordinator-owned.
