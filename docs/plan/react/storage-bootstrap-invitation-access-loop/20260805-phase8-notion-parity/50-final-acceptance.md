# Phase 8 Final Acceptance

## Decision

**ACCEPT**

The canonical-parent correction closes both acceptance blockers from
`30-parity-validation.md`. One lowercase, hyphenated Notion UUID now drives the
released live profile, digest-only same-host lock, Team parent selection,
Workspace parent selection, and live redaction check. Equivalent compact,
hyphenated, uppercase, and lowercase spellings contend for the same lock before
the losing callback can construct a client or provisioner, and both production
adapters reuse exact resources across equivalent provider parent spellings.

This is acceptance of a safely executable, opt-in live profile plus the mocked
and mapped Phase 8 evidence. The live profile was **not executed**, the
Notion-specific live flag was never enabled, and no Notion request was made.
Live external mutation, real-provider response conformance, stopped/restarted
live-service durability, and cross-host exclusion remain unexecuted and
unclaimed.

## Blocking-Finding Closure

### P8-F-01 — Closed: one canonical live identity and lock

`requireConfirmedNotionLiveProfile` still validates the disposable parent and
separately entered confirmation and requires their raw strings to match exactly.
Only after that confirmation succeeds does it canonicalize the UUID to lowercase
hyphenated form. `withConfirmedNotionLiveProfile` hashes that canonical
`profile.parentId`, acquires the exclusive `wx` lock, and invokes
`constructAndRun` only after lock acquisition.

The focused regression holds the lock with a compact uppercase spelling and
attempts a second run using the equivalent lowercase hyphenated spelling. The
second run receives only `parent-lock-unavailable`, its callback is called zero
times, the lock filename remains digest-only, and the lock is removed after the
holder exits. The confirmed canonical profile is also the value subsequently
passed to Team, Workspace, the live authorization context, and the redaction
check.

### P8-F-02 — Closed: provider parent equality and exact reuse

Team now applies its semantic Notion-ID comparison (remove hyphens and lowercase)
to all three parent-sensitive boundaries identified by the rejection:

- persisted resource parent verification;
- newly created database parent verification; and
- direct-child database enumeration filtering.

Its regression supplies a compact uppercase selection, observes hyphenated
provider parents, then replays with a case-varied hyphenated selection. The first
run creates exactly five databases, the replay is `matched`, and the total
database-create count remains five with zero page creation.

Workspace applies the same semantic equality to both explicit page retrieval
and exact-title database scoping. Its regression supplies a compact uppercase
selection while the provider returns equivalent hyphenated/case-varied page and
database parents; the exact existing `Collab Documents` database/data source is
reused and `databases.create` is called zero times.

## Unchanged Fail-Closed Boundaries

The correction did not relax resource identity or schema checks:

- Team still requires exact titles, exact binding markers, exactly one child
  data source, and matching database/data-source relationships. Multiple marker
  matches, unmarked same-title resources, configured zero/multiple children,
  title mismatches, stable-row divergence, and canonical-property type conflicts
  remain bounded conflicts before destructive mutation.
- Workspace still uses exact `Collab Documents` title matching, rejects a
  configured database with zero or multiple data sources, rejects more than one
  visible exact-title match, requires an explicitly retrievable page before
  creation, and stops before `ensureSchema` when a property type is incompatible.
  Its multi-match rule remains deliberately conservative even when matches could
  later be parent-scoped.
- Released Team/Workspace/live evidence remains bounded and redacted; package
  tests continue to exclude credentials, raw provider failures, resource IDs,
  URLs, request IDs, and provider bodies from released outcomes.

## Live Executability And Default Skip

`.env.example` keeps `COLLAB_E2E_LIVE_NOTION=0` and leaves the token, disposable
parent, confirmation, and run ID empty. Generic live flags do not enable the
profile. With every Notion variable explicitly unset, Vitest collects the live
spec and skips its single test.

The live spec calls `withConfirmedNotionLiveProfile` before entering
`runLiveParityScenarios`. Every `Client`, Team provisioner, Workspace
provisioner, invitation composition, and mutating operation is constructed or
invoked inside that confirmed, exclusively locked callback. Static imports do
not construct a Notion client. This audit never set the live flag and never
called Notion.

## Work-Item Acceptance

| Item                                                    | Final audit result                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Explicit parent selection/confirmation               | **Accepted.** Raw double-entry confirmation precedes canonicalization; the resulting identity drives the lock and both provider paths.                                                                                                                                                              |
| 2. Five Team directory databases                        | **Accepted.** The five exact resource definitions remain marker/title scoped below the confirmed parent, with exact-child and ambiguity checks intact.                                                                                                                                              |
| 3. Idempotent Team rows                                 | **Accepted as mocked evidence.** Stable-ID exact matching, divergent/duplicate stops, uncertain-create recovery, and relation-backed membership replay remain green.                                                                                                                                |
| 4. Workspace-owned documents                            | **Accepted.** The live sequence reuses `WorkspaceNotionStorageProvisioner`; equivalent parent spellings now reuse the exact existing database without duplicate creation.                                                                                                                           |
| 5. Destructive conflict stop                            | **Accepted.** Team schema preflight and Workspace type-mismatch checks still stop incompatible mutation; identity ambiguity remains fail-closed.                                                                                                                                                    |
| 6. Persisted bindings outside secrets                   | **Accepted as mapped durability evidence.** Team persists exact bindings separately from credential handles. The immutable validator recorded the focused Admin SQLite/orchestration durability suite at 3 files and 29 tests passed; the correction did not touch that implementation or evidence. |
| 7. Mocked contracts plus opt-in live profile            | **Accepted.** Package regressions, canonical lock contention, default collection/skip, and pre-construction gates are executable and green. No live result is claimed.                                                                                                                              |
| 8. Bootstrap/invitation/restart/authorization scenarios | **Accepted as executable mapped/default evidence.** The scenario map covers items 1–8 and all six Phase 8 scenarios; authorization remains provider-neutral. Live restart still means fresh instances over a private in-process binding map, not a stopped process.                                 |

## Independent Validation

All E2E commands below ran with
`COLLAB_E2E_LIVE_NOTION`, `COLLAB_E2E_NOTION_TOKEN`,
`COLLAB_E2E_NOTION_DISPOSABLE_PARENT_ID`,
`COLLAB_E2E_NOTION_CONFIRM_PARENT_ID`, and
`COLLAB_E2E_NOTION_RUN_ID` explicitly unset.

- Team focused Notion test: **1 file, 10 tests passed**.
- Team full package test: **10 files, 88 tests passed**.
- Team typecheck and package lint: **passed**.
- Workspace focused Notion test: **1 file, 16 tests passed**.
- Workspace full package test: **6 files, 39 tests passed**.
- Workspace typecheck and package lint: **passed**.
- Focused Notion E2E: **2 files and 12 tests passed; 1 file and 1 live
  test skipped**.
- Live spec alone: **1 file and 1 test skipped**.
- E2E typecheck: **passed**.
- E2E P0/P1: **9 files passed, 3 skipped; 61 tests passed, 18 skipped**.
- Targeted ESLint over the five Phase 8 E2E TypeScript files and four corrected
  Team/Workspace adapter/test files: **passed with zero warnings**.
- Targeted Prettier over those nine TypeScript files plus
  `40-canonical-parent-correction.md`: **10 files passed**.
- Final-report Prettier check: **1 file passed**.

One initial focused E2E command used `npm exec --prefix` from the repository
root, so Vitest looked for the configuration in the wrong directory and exited
before collecting tests. The corrected command ran from `e2e/` and produced the
passing/skipped counts above; this was a command-location error, not a test or
application failure.

## Residual Live-Unproven Boundary

No disposable confirmed parent was supplied and no external mutation was
attempted. Consequently Phase 8 may not be described as proven live Notion
parity. An actual live claim still requires a coordinator-owned serial run with
an exactly confirmed disposable parent, a bounded run ID, exclusive ownership
across hosts, the explicit Notion-only opt-in, and retained execution evidence.

The same-host lock does not coordinate different hosts. The dormant live
restart reconstructs fresh objects over an in-process binding map; actual
stopped/restarted live-service behavior remains unproven, while durable restart
support continues to rest on the existing Admin SQLite contracts. Workspace's
conservative stop on multiple exact-title matches remains an availability
tradeoff, not an authority bypass.
