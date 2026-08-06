# Phase 1 And Phase 2 Implementation Log

## Outcome

Phase 1 and Phase 2 were implemented in parallel, independently reviewed,
corrected, and accepted. The resulting capabilities remain behind application
and adapter boundaries and do not yet alter current HTTP or React behavior.

## Files And Ownership

### Admin Security Control Plane

New or changed areas:

- `domain/security-control/**`;
- `application/security-control/**`;
- `adapters/outbound/control-store/**`;
- `adapters/outbound/secret-store/**`;
- Admin responsibility documentation.

The SQLite schema is at version 2. Version 1 creates bootstrap, setup-session,
normal-session, permission, audit, and encrypted-secret tables. Version 2 adds
secret revision metadata and the bounded redacted storage-configuration table.
The migration is transactional and covered by a forward-migration test.

### Team Invitation And Directory

New or changed areas:

- `domain/invitation/**`;
- `application/ports/inbound/team-invitation.ts`;
- `application/ports/outbound/team-directory.ts`;
- `application/use-cases/invitation/**`;
- `adapters/outbound/in-memory/in-memory-team-directory.ts`;
- explicit inbound/read-model entries;
- Team responsibility documentation and focused tests.

No concrete Notion or Obsidian directory writer was introduced.

## Review Corrections

The coordinator required and verified:

- durable redacted storage configuration and secret replace semantics;
- secret/config revision coverage and v1-to-v2 migration coverage;
- movement of Team use cases into the canonical application shape;
- exact issue-intent comparison;
- duplicate redemption with a different timestamp leaving membership state
  unchanged;
- retry after a simulated partial membership failure.

## Tests Materialized

Admin:

- current auth migration baseline: 8 tests;
- SQLite control store and security-control service;
- encrypted local secret store with authenticated encryption, key failure,
  tampering, restart, version rotation, and replacement.

The final combined Admin selection contains 23 passing tests.

Team:

- existing inbound contract;
- invitation domain;
- invitation application;
- in-memory directory.

The final Team suite contains 16 passing tests.

## Containment

- No production route is switched to the new session/control store.
- No external Vault, Notion workspace, credential, or live server was used.
- No package name, root workspace, TypeScript reference, or global
  configuration changed.
- The Phase 3 readiness lane wrote only its evidence packet.

## Next Run

The next run is the bounded Phase 3 Obsidian transport-capability proof. Its
acceptance enables a later Team schema-reconciliation writer; failure keeps
full Phase 3 stopped without weakening to unconditional writes.
