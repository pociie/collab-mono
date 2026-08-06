# Phase 0 Validation Report

## Result

Phase 0 evidence, characterization, package checks, root typecheck, formatting,
and architecture fitness pass. The app-Web package's scoped typecheck command
still fails because its `tsc -b --noEmit` script disables emit across composite
project references; the root build-mode typecheck passes. This is recorded as
pre-existing validation-command drift, not hidden as a green Web result.

## Command Results

| Command                                                                                                 | Result                   | Evidence                                                                                                 |
| ------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------- |
| `npx vitest run apps/components/generic-sub-domain/admin/adapters/inbound/http/auth.controller.test.ts` | pass                     | 1 file, 8 tests                                                                                          |
| `npm --prefix apps/components/core-domain/team-collaboration run test`                                  | pass                     | 1 file, 1 test                                                                                           |
| `npm --prefix apps/components/generic-sub-domain/admin run typecheck`                                   | pass                     | TypeScript emitted no errors                                                                             |
| `npm --prefix apps/components/generic-sub-domain/board run typecheck`                                   | pass                     | TypeScript emitted no errors                                                                             |
| `npm --prefix apps/web/react run typecheck`                                                             | known failure            | TS6310 on referenced composite projects under `tsc -b --noEmit`                                          |
| `npm run typecheck`                                                                                     | pass                     | root `tsc --build tsconfig.json`                                                                         |
| `npx prettier --check ...` after formatting                                                             | pass                     | plan, Phase 0 packets/reports, and test file                                                             |
| `git diff --check`                                                                                      | pass                     | no whitespace errors                                                                                     |
| `npm run fitness`                                                                                       | pass after sandbox rerun | governance, module documentation, and plugin runtime contract passed; Turbo had no package fitness tasks |

## Web Typecheck Drift

`apps/web/react/package.json` invokes:

```text
tsc -b --noEmit
```

The package references composite projects including Shared, Workspace,
Conversation, Agent Runtime, Team Collaboration, Admin, Board, Plugin Catalog,
Display System, Design Preview, and Tool Runtime. TypeScript reports TS6310
because referenced projects may not disable emit in build mode.

The root command uses:

```text
tsc --build tsconfig.json
```

and passes. Phase 0 does not edit package scripts or root project references,
so the scoped Web command remains an explicit validation debt for a separately
selected structure/tooling slice.

## Fitness Sandbox Note

The first sandboxed `npm run fitness` attempt reached Python compilation but
could not create the default bytecode cache under the user Library path.
Re-running the same command with the required filesystem permission passed:

- governance fitness: pass;
- strict module documentation: pass;
- strict plugin runtime contract: pass;
- Turbo fitness: zero package tasks configured.

The first failure was environmental, not a governance finding.

## Formatting

The initial check found formatting drift in the active plan and the three
worker packets. Prettier was applied mechanically only to the selected plan,
Phase 0 evidence files, fan-in report, and characterization test. The final
check passes.

## Security Assertions Not Yet Claimed

Phase 0 does not prove:

- opaque durable sessions;
- one-time concurrency-safe bootstrap claim;
- encrypted credential persistence;
- `storage:manage` enforcement;
- invitation issue/redeem behavior;
- internal caller identity;
- Notion or Obsidian provisioning parity;
- React onboarding, accessibility, or visual parity.

Those remain implementation and validation obligations of later phases.

## Phase 0 Exit

Phase 0 is accepted:

- current behavior and callers are inventoried;
- control-store, secret-store, and dev-picker migration decisions are locked;
- the current auth HTTP behavior has a passing migration baseline;
- parallel Phase 1/2 scopes are non-overlapping and explicit;
- validation failures and environment drift are documented;
- the active plan lifecycle is `operating`.
