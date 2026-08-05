# Phase 8 Notion Parity Implementation

## Outcome

The Phase 8 source audit found no new Team or Workspace production gap that
justified changing a proven adapter or public contract. The bounded missing
artifact was the frozen, fail-closed Notion live profile and an executable map
from the Phase 8 scenarios to the current mocked, restart, and authorization
evidence. Those E2E artifacts are now materialized.

The live profile was **not executed**. No disposable confirmed parent was
supplied, no Notion provisioner was constructed by validation, and this report
does **not** claim live Notion parity.

## Phase 8 Work-Item Audit

| Item                                                    | Current evidence                                                                                                                                                                                                                                                                                                | Decision                                           |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 1. Explicit parent selection/confirmation               | Team provisioning requires `selection.parentId`; Workspace creates only when the configured resource resolves to the explicit page; the new live gate requires a valid disposable parent and a second byte-for-byte matching confirmation.                                                                      | Existing source preserved; live gate added.        |
| 2. Five Team directory databases                        | `TeamNotionDirectoryProvisioner` owns the five exact resource definitions, enumerates only the confirmed parent's direct child databases, and accepts a prior resource only by exact marker or exact persisted binding.                                                                                         | Existing source and mocked tests are sufficient.   |
| 3. Idempotent Team rows                                 | Directory scope queries stable IDs, exact-matches one page, rejects duplicate/divergent identity, creates with `data_source_id`, and re-queries uncertain creates. Invitation membership separately exact-matches the prospective user and relation-backed membership.                                          | Existing source and mocked tests are sufficient.   |
| 4. Workspace-owned documents                            | The live sequence calls `WorkspaceNotionStorageProvisioner`; it reuses the Workspace-owned `Collab Documents` adapter and never duplicates that schema in Team or E2E.                                                                                                                                          | Existing source preserved and directly composed.   |
| 5. Destructive conflict stop                            | Team preflights every schema plan before update and rejects title/type/relation conflicts; Workspace checks type mismatches before `ensureSchema`.                                                                                                                                                              | Existing source and mocked tests are sufficient.   |
| 6. Persisted bindings outside secrets                   | Team emits each database/data-source binding through `persistResourceBinding`; invitation reloads the exact persisted users/memberships pair. Current Admin SQLite tests prove exact binding and operation restart durability while the credential stays behind an opaque handle.                               | No second journal or E2E persistence format added. |
| 7. Mocked contracts plus opt-in live profile            | Team and Workspace package suites already cover v5 resolution, mutation, replay, conflicts, and redaction. The new Notion-only live profile is collected by Vitest and skipped unless every Notion gate passes.                                                                                                 | Gap closed without production changes.             |
| 8. Bootstrap/invitation/restart/authorization scenarios | The new typed scenario map links all eight work items to current executable test evidence. The guarded live spec composes the real Team, Workspace, and invitation Notion implementations and reconstructs fresh instances for replay; provider-neutral authorization is asserted separately from provider IDs. | Executable map and dormant live sequence added.    |

No public export, package manifest, TypeScript configuration, root
configuration, environment example, or production source was changed.

## Live Profile Safety Contract

`notion-parity-live.spec.ts` is disabled unless
`COLLAB_E2E_LIVE_NOTION=1`. Generic `COLLAB_E2E_LIVE` does not enable it.
After that Notion-specific opt-in, all of these values must pass before the
callback that constructs a provisioner or Notion client can run:

- `COLLAB_E2E_NOTION_TOKEN`: non-whitespace, bounded integration credential;
- `COLLAB_E2E_NOTION_DISPOSABLE_PARENT_ID`: a 32-hex or hyphenated Notion ID;
- `COLLAB_E2E_NOTION_CONFIRM_PARENT_ID`: separate value exactly equal to the
  disposable parent string;
- `COLLAB_E2E_NOTION_RUN_ID`: caller-selected, 3–40 lowercase
  alphanumeric/hyphen identifier.

The guarded entrypoint then takes an exclusive same-host lock whose filename
contains only a SHA-256 parent digest. The run stays serial, constructs every
mutating adapter inside the confirmed callback, passes the exact parent to
both Team and Workspace, and releases the lock in `finally`. Gate and
redaction errors contain only stable codes/text; the token and provider IDs are
not logged, snapshotted, returned, or placed in released receipts.

The live sequence is deliberately one ordered test:

1. Team `storage` provisions/reconciles five resources and verifies zero
   directory rows;
2. Workspace provisions/reconciles `Collab Documents` below the same parent;
3. Team `directory` uses the five persisted exact bindings;
4. invitation membership creates/exact-matches the immutable claimed user and
   relation-backed membership;
5. fresh Team, Workspace, and invitation composition instances replay to
   matched/stable evidence;
6. the provider-neutral Admin policy proves that an inert Notion parent value
   cannot grant `storage:manage`, select an actor, or cross Team scope;
7. every released result is checked again for token, parent, URL, provider
   body, and request-ID material.

## Executable Scenario Map

The map covers `bootstrap`, `invitation`, `restart`, `authorization`,
`conflict`, and `redaction`, and its P0 test reads every referenced test file
and verifies the exact executable proof remains present. It also verifies that
the union of scenario entries covers Phase 8 work items 1 through 8 and that
only bootstrap, invitation, and restart are live mutating stages.

Key linked evidence includes:

- Team directory storage/directory separation, replay, marker ambiguity,
  schema conflict, and sanitized partial outcomes;
- Team invitation exact user/relation membership, replay, conflict,
  uncertain-create recovery, and redaction;
- Workspace explicit parent, stable replay evidence, schema conflict, and
  provider-error redaction;
- Admin serial three-step orchestration, exact SQLite binding/operation restart
  durability, and invitation intent restart/CAS;
- the accepted Phase 7 session, storage permission, Origin, service/OBO, and
  non-enumeration E2E matrix.

## Files Written

- `e2e/lib/notion/notion-live-profile.ts`
- `e2e/lib/notion/notion-parity-scenarios.ts`
- `e2e/tests/notion/notion-live-profile-gate.test.ts`
- `e2e/tests/notion/notion-parity-scenario-map.test.ts`
- `e2e/specs/notion/notion-parity-live.spec.ts`
- this report

## Validation

Passed on the final writer state:

```text
npm --prefix apps/components/core-domain/team-collaboration run test
  Test Files 10 passed; Tests 87 passed

npm --prefix apps/components/core-domain/team-collaboration run typecheck
  passed

npm --prefix apps/components/core-domain/workspace run test
  Test Files 6 passed; Tests 38 passed

npm --prefix apps/components/core-domain/workspace run typecheck
  passed

npm --prefix e2e run typecheck
  passed

npm --prefix e2e run test:p0p1
  Test Files 9 passed, 3 skipped; Tests 60 passed, 18 skipped

(cd e2e && npx vitest run -c vitest.config.ts tests/notion specs/notion)
  Test Files 2 passed, 1 skipped; Tests 11 passed, 1 live skipped

(cd e2e && npx vitest run -c vitest.config.ts specs/notion/notion-parity-live.spec.ts)
  Test Files 1 skipped; Tests 1 skipped with all Notion variables explicitly unset

npx eslint <five new E2E TypeScript files>
  passed with zero warnings

npx prettier --check <five new E2E TypeScript files and this report>
  passed
```

No live test command with the Notion opt-in enabled was run.

## Residuals

- Live external mutation, provider response conformance, and cross-process
  restart against Notion remain unproven until the coordinator supplies and
  separately confirms a disposable parent, selects a bounded run ID, and owns
  the serial execution. Phase 8 must not be called live parity before that.
- The exclusive lock prevents same-host runs of this profile from sharing the
  parent. Coordination across different hosts remains an operator/coordinator
  responsibility; a parent must never be assigned to another worker or
  process during a live run.
- Workspace exact-title discovery remains deliberately conservative: multiple
  visible exact `Collab Documents` matches fail closed before creation. This
  may stop a live run for availability, but it cannot select or mutate an
  arbitrary parent.
- The live profile keeps binding IDs only in its private in-process store while
  reconstructing fresh adapters. Durable restart is mapped to the existing
  Admin SQLite tests; an actual stopped/restarted live service was not run.
