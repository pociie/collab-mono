# Phase 8 Notion Parity Validation

## Decision

**REJECT**

The dormant Notion profile is collected and skipped by default, its environment
gates run before mutating adapter/client construction, and all requested mocked,
package, E2E, lint, and format checks pass. Phase 8 cannot be accepted yet
because the same-host lock and the live parent-scope checks do not share one
canonical Notion parent identity. The gate accepts multiple spellings of the
same Notion UUID, but the lock hashes the raw spelling and key Team/Workspace
checks compare the raw spelling, making the exclusivity and executable-parent
claims false for the full accepted input grammar.

No live flag was enabled and no Notion request was made. No source, test,
environment, active-plan, or earlier report file was changed by this audit;
this report is the only output.

## Blocking Findings

### P8-F-01 — Equivalent parent IDs can acquire different same-host locks

Severity: **High / acceptance blocking**

`requireConfirmedNotionLiveProfile` accepts either a 32-hex Notion ID or its
hyphenated UUID form, with either uppercase or lowercase hex. The production
Notion adapters already define semantic Notion ID equality by removing hyphens
and lowercasing, so these are intentionally equivalent representations of one
provider identity.

`withConfirmedNotionLiveProfile` instead calculates its lock filename from
`sha256(profile.parentId)` without canonicalizing the parent. A compact and a
hyphenated spelling of the same parent therefore produce different lock files
and may both enter `constructAndRun` on one host. The focused gate test proves
that one raw lock file exists and is removed, but it does not exercise
contention or equivalent parent spellings.

This violates the frozen requirement that no two workers or processes may
mutate below the same Notion parent and contradicts the implementation report's
same-host exclusivity claim.

Required correction:

- derive lock identity from one canonical, case-insensitive Notion UUID form;
- add a contention regression proving that compact, hyphenated, and
  case-varied spellings of one parent share one lock and that the losing
  callback is never constructed; and
- preserve the current digest-only filename and fail-closed lock error.

### P8-F-02 — The accepted compact parent form is not consistently scoped

Severity: **High / acceptance blocking**

The live profile passes the raw accepted parent string into both provider
paths. Team's existing-resource check, created-resource verification, and
parent enumeration filter compare provider `page_id` values to that raw string
with `===`. Workspace's explicit-page retrieval and exact-title scoping under a
parent do the same.

Those comparisons are inconsistent with the packages' own `sameNotionId`
handling for database, data-source, relation, and invitation binding IDs. A
provider response that returns the equivalent canonical/hyphenated form for an
accepted compact input can therefore be rejected, filtered out, or treated as
absent. In the Workspace discovery path that can turn an existing exact
`Collab Documents` database under the confirmed parent into a new-create path;
in Team it can produce bounded partial creation followed by an
`unknown-create-outcome` rather than stable replay.

The current mocked tests use non-UUID parent literals with identical request and
response spelling, so they do not prove the live gate's two accepted UUID forms
are executable and replay-safe.

Required correction:

- compare every Notion parent identity through one canonical equality rule, or
  narrow and document the gate to one provider-canonical representation;
- add Team and Workspace fakes with compact input and equivalent hyphenated
  provider responses (and case variation), proving exact-parent reuse and zero
  duplicate mutation; and
- rerun the dormant live-spec collection only with all Notion variables unset.

## Work-Item Audit

| Item                                                    | Audit result                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Explicit parent selection/confirmation               | **Blocked by P8-F-01/P8-F-02.** The double-entry gate is exact and runs before construction, but its accepted ID grammar is not the canonical identity used by locking and adapter comparisons.                                                                                                   |
| 2. Five Team directory databases                        | **Supported.** The Team provisioner owns the five exact definitions, enumerates direct child databases, requires marker or persisted-binding identity, and rejects ambiguous matches in the covered spelling path.                                                                                |
| 3. Idempotent Team rows                                 | **Supported.** Exact stable-ID queries, duplicate/divergent stops, `data_source_id` creation, uncertain-create re-query, invitation user/relation membership replay, and bounded outcomes are exercised.                                                                                          |
| 4. Workspace-owned documents                            | **Implementation reuse is real, but final live safety remains blocked by P8-F-02.** The live sequence directly composes `WorkspaceNotionStorageProvisioner`; it does not duplicate the Workspace schema in E2E.                                                                                   |
| 5. Destructive conflict stop                            | **Supported.** Team builds schema plans before `dataSources.update`, Workspace checks type mismatches before `ensureSchema`, and identity/type conflicts avoid overwrite, deletion, or incompatible property changes. Partial additive creation remains represented as cleanup-required evidence. |
| 6. Persisted bindings outside secrets                   | **Supported as mapped evidence, not live restart.** Team persists database/data-source bindings through its collaboration; focused SQLite tests prove exact binding, operation receipt, and invitation intent durability across reopened stores without plaintext credentials.                    |
| 7. Mocked contracts plus opt-in live profile            | **Blocked by P8-F-01/P8-F-02.** The profile is genuinely collected and default-skipped, but its parent lock and full accepted input grammar are not yet safe enough to execute.                                                                                                                   |
| 8. Bootstrap/invitation/restart/authorization scenarios | **Mapped and executable in mocked/default modes, but not accepted for live execution.** The scenario map reaches all items 1–8 and the authorization policy remains provider-neutral; live restart is explicitly only fresh instances over an in-process binding map.                             |

## Confirmed Safety And Evidence

### Default skip and construction ordering

- `.env.example` keeps `COLLAB_E2E_LIVE_NOTION=0` and leaves the token,
  disposable parent, confirmation, and run ID blank with destructive-run
  guidance.
- Generic `COLLAB_E2E_LIVE` does not enable the profile.
- With the Notion-specific flag absent, Vitest collects one live test and skips
  it.
- With the flag present, token, parent grammar, byte-for-byte confirmation, and
  bounded run ID are all checked before `withConfirmedNotionLiveProfile`
  creates the local lock.
- The callback containing every `new Client`, Team provisioner, Workspace
  provisioner, and invitation composition is called only after lock
  acquisition. Static imports do not construct a mutating client.
- The lock is released in `finally`; the current finding concerns semantic
  parent identity, not ordering or raw-ID disclosure in the lock filename.

### Parent scope, replay, and conflicts

- Team provisions only through the selected parent and its direct child
  database enumeration; it does not use global search for provisioning
  identity.
- Workspace requires an explicitly retrievable page before creation, filters
  exact-title discovery back to that parent, and fails closed on multiple
  visible exact matches.
- Team storage and directory are separate operations, with zero row writes in
  storage and exact persisted bindings required for directory.
- Invitation creates or exact-matches one prospective user and the
  relation-backed membership and recovers uncertain creates by re-query.
- Fresh Team, Workspace, and invitation instances are constructed for live
  replay, but they intentionally share a private in-process binding map. The
  actual durable restart claim comes only from the existing SQLite evidence.

### Authorization, redaction, and scenario mapping

- The live policy check treats a Notion parent value as inert data; Team role,
  `storage:manage`, membership scope, session, Origin, and service/OBO rules
  remain provider-neutral in the mapped Phase 7 evidence.
- Team, Workspace, invitation, and Admin durability tests keep tokens, raw
  provider exceptions, provider IDs, URLs, request IDs, and secret material out
  of released receipts and durable views.
- The typed scenario map names `bootstrap`, `invitation`, `restart`,
  `authorization`, `conflict`, and `redaction`, covers work items 1 through 8,
  verifies its referenced source evidence, and classifies only bootstrap,
  invitation, and restart as mutating live stages.

## Independent Validation

Every command below ran with the Notion live variables explicitly unset where
E2E could collect the live spec:

- Team full tests: 10 files, 87 tests passed;
- Team typecheck and lint: passed;
- Workspace full tests: 6 files, 38 tests passed;
- Workspace typecheck and lint: passed;
- focused Admin orchestration/SQLite durability: 3 files, 29 tests passed;
- focused Notion E2E: 2 files and 11 tests passed; 1 file and 1 live test
  skipped;
- live spec alone: 1 file and 1 test skipped;
- E2E typecheck: passed;
- E2E P0/P1: 9 files passed, 3 skipped; 60 tests passed, 18 skipped;
- ESLint on the five new E2E TypeScript files: passed with zero warnings;
- Prettier on the five new E2E TypeScript files: passed.

Green checks confirm collection, default skipping, mocked contracts, and
current package behavior. They do not override the canonical-parent lock and
scope defects.

## Residual Live-Unproven Boundary

No live external mutation, Notion response conformance, cross-process service
restart, or cross-host locking was exercised. Even after P8-F-01 and P8-F-02
are corrected, the repository may claim only a safely executable opt-in live
profile plus mocked parity until a coordinator supplies and separately
confirms a disposable parent, chooses a bounded run ID, guarantees exclusive
cross-host ownership, explicitly enables the Notion-only flag, and records the
actual result.

Workspace's conservative failure on multiple exact `Collab Documents` matches
remains an availability stop, not an authority or arbitrary-parent bypass. The
in-process live binding map remains test harness state; durable restart evidence
continues to come from the Admin SQLite contracts until an actual stopped and
restarted live service is executed.

Phase 8 remains rejected and live Notion parity remains unproven.
