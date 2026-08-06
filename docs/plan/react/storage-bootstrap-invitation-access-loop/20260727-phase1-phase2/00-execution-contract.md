# Phase 1 And Phase 2 Parallel Execution Contract

## Run Identity

- Run ID: `20260727-phase1-phase2`
- Plan:
  `docs/plan/react/storage-bootstrap-invitation-access-loop-plan.md`
- Predecessor evidence:
  `../20260727-phase0-baseline/80-fan-in-report.md`
- Execution mode: tracked Orca parallel writers with coordinator fan-in
- Date: `2026-07-27`

## Lane Ownership

| Lane                                 | Task                | Dispatch           | Sole write scope                                                                                                 |
| ------------------------------------ | ------------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------- |
| Phase 1 Admin security control plane | `task_0a5aab5395e8` | `ctx_efc2d127551e` | `apps/components/generic-sub-domain/admin/**`, excluding current auth controller and its migration-baseline test |
| Phase 2 Team invitation domain       | `task_42863f612164` | `ctx_6598944590d5` | `apps/components/core-domain/team-collaboration/**`                                                              |
| Phase 3 readiness review             | `task_0c69aa49b2cf` | `ctx_ef6201699b0c` | `30-phase3-obsidian-readiness.md` only                                                                           |
| Fan-in and validation                | coordinator         | n/a                | this run directory and serial integration surfaces                                                               |

Correction dispatches selected during fan-in:

| Correction                                             | Task                | Dispatch           |
| ------------------------------------------------------ | ------------------- | ------------------ |
| Admin redacted storage metadata and secret replacement | `task_50ad056e9f2a` | `ctx_187bf4db8804` |
| Team canonical use-case shape and retry idempotency    | `task_04cbae19a6fb` | `ctx_51e3939331ba` |

## Shared Invariants

- Preserve `domain -> application -> adapters -> composition` dependency
  direction.
- Domain and application code must not import React, NestJS, SDK, filesystem,
  SQLite, crypto, or transport types.
- Phase 1 owns security records, hashing/secret/session concerns, and durable
  control state.
- Phase 2 owns invitation business state, membership eligibility, directory
  collaboration, and stable team IDs.
- Phase 2 must not accept, persist, hash, compare, or return plaintext
  invitation codes.
- Phase 1 must not duplicate Team invitation lifecycle decisions.
- Existing HTTP routes and React behavior remain unchanged in this run.
- Root workspace, TypeScript references, governance, CI, and Display System
  files are serial stop surfaces.

## Fan-In Requirements

The coordinator must:

1. inspect every changed file rather than relying only on `worker_done`;
2. reject cross-owner imports or duplicated business decisions;
3. run each package's tests, typecheck, and lint;
4. run focused hexagonal fitness and root typecheck/fitness;
5. scan persisted schema, fixtures, errors, and logs for plaintext secret/token
   material;
6. record accepted, corrected, or deferred findings;
7. keep Phase 3 blocked unless revision/conflict and sentinel-cleanup evidence
   is sufficient.

## Stop Conditions

- Either writer needs the other's package before the public contract is
  accepted.
- A public root-facade or root workspace change is required.
- Bootstrap claim cannot be atomic and fail closed.
- Encrypted records can be mistaken for safe handling while plaintext appears
  in persistence, DTOs, logs, or tests.
- Invitation lifecycle cannot remain independent from code verification and
  sessions.
- Existing compatibility requires editing the current auth controller during
  the parallel slice.
