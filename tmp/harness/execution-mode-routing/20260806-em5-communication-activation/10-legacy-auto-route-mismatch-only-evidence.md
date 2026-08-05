# EM5-P1 Legacy Auto-Route Mismatch-Only Evidence

## Result

`PASS-AUTO-ROUTE-EVIDENCE` — the legacy declaration auto-route decision is now recorded as
a private compatibility mismatch fact. It cannot select an execution mode, change a route,
grant a capability, relax workspace authority, or alter an effective runtime claim.

This closes the accepted EM4-P1 deferral and supplies the last evidence prerequisite for the
D1 exact-byte decision. It does not activate `communication` or any other execution mode.

## Implementation

- `PromptRunRuntimeAgentClaimSelection` owns the selected-declaration boolean and derives it
  before the `orchestrator-dynamic` sentinel is inserted and flow IDs are deduplicated.
- Runtime claim selection sends only `{ requestRefId, autoRouteSelected }` to a private
  observer after readiness selection and before binding.
- Observer failures are contained and binding always receives the unchanged readiness.
- The observer token uses `useExisting` so it resolves to the exact private in-memory shadow
  observation recorder instance.
- The recorder can refine only the mismatch set. Its exact value-free input contract rejects
  non-enumerable fields, accessors, symbols, extra keys, and custom prototypes.
- The old fixed `autoRouteSelected: false` input was removed from shadow readiness.

## Returned Review And Remediation

The first independent review, task `task_f6a3e1c013a2`, returned three defects:

1. flow-ID inference produced a false negative when an enabled declaration used the
   `orchestrator-dynamic` ID;
2. production DI created a forwarding wrapper instead of an exact same-instance alias;
3. the refinement input guard accepted non-enumerable data fields.

The remediation introduced the selection-owned boolean before sentinel deduplication, an
explicit Nest `useExisting` alias, and the established enumerable-data shape rule. Regression
coverage includes the sentinel collision plus true, false, throwing-observer, descriptor,
symbol, extra-key, and prototype cases.

## Independent Acceptance

Task `task_7c57c5360817` independently reviewed the stable 16-file implementation diff against
base `0557f8d` and returned `PASS-AUTO-ROUTE-EVIDENCE`.

The reviewer confirmed:

- selected-declaration evidence remains correct through sentinel collision and deduplication;
- true, false, and throwing observation paths preserve effective binding;
- the private observer is an exact same-recorder alias;
- refinement material is strict and value-free;
- public and authority boundaries are unchanged.

Independent validation passed 8 focused files / 82 tests, the complete Gateway suite at
284 files / 1,147 tests, Gateway typecheck and lint, touched-file formatting, and diff checks.

## Coordinator Validation

- focused implementation suite: `PASS` — 6 files / 36 tests;
- complete Chat Gateway suite: `PASS` — 284 files / 1,147 tests;
- Chat Gateway typecheck, lint, and build: `PASS`;
- root typecheck and architecture fitness: `PASS`;
- built-process developer-ready smoke: `PASS` — 11 assertions, including workspace-omitted
  CLI and Socket terminal replies, correlation continuity, and cleanup;
- formatting and `git diff --check`: `PASS`.

## Boundary

No Conversation source, Agent Runtime policy source, React source, public Socket/CLI DTO,
package/root export, boundary map, positive workspace authority, `development_open` rule,
provider/tool policy, filesystem mutation path, or gate configuration changed.

The next executable slice is D1 over exact committed bytes. Effective `communication` remains
off until D1 records PASS and the later flag-gated activation receives its own independent
acceptance.
