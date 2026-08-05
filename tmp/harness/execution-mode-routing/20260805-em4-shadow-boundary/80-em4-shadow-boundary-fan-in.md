# EM4 Shadow Boundary Fan-In

## Verdict

`PASS-ORDERED` — the private Gateway shadow design is accepted, but Gateway product work
remains stopped until a separate Agent Runtime-owned collaboration-surface checkpoint
receives `PASS-INACTIVE` and is committed.

The accepted order is:

```text
EM4-P0 Runtime collaboration surface
  -> independent Runtime boundary review
  -> checkpoint commit
  -> EM4-P1 Gateway private selection/profile/mismatch shadow
  -> independent policy and compatibility review
  -> EM4-P2 continuation binding and close-once lifetime integration
  -> differential rollback validation
  -> D1 decision
```

This decision does not activate a mode, alter legacy execution, approve workspace-less
`development_open`, settle Decision B/D3, add public mode input, or approve D5 workflow
observation/UI output.

## Inputs

- `10-runtime-collaboration-surface-review.md`: `PASS-INACTIVE` design;
- `20-gateway-shadow-integration-review.md`: `RETURN` until EM4-P0;
- `30-policy-security-compatibility-review.md`: `PASS-BOUNDED` after EM4-P0;
- accepted EM2 purpose checkpoint `50dc7cc`;
- accepted EM3 inactive Runtime checkpoint `f1fde7b`.

## Resolved Collaboration Surface

Agent Runtime owns and implements EM4-P0. It may change only the Runtime collaboration
surface and its explicit governance allowlist.

Selected Runtime surface:

1. Add type-only inbound ports for profile derivation, mode-transition evaluation, and
   legacy-workstream normalization.
2. Refactor the existing internal use-case implementations to implement those ports.
3. Add a private normalizer use-case implementation whose source is fixed to
   `legacy_capability_field`.
4. Add a frozen `RuntimeModeUseCases` bundle and `runtimeModeUseCases()` composition
   function.
5. Add exactly `RuntimeModeUseCases` and `runtimeModeUseCases` to the Agent Runtime
   composition-surface allowlist.

Rejected surface expansion:

- no new package subpath or `package.json` export;
- no Agent Runtime root-file edit;
- no `read-model.ts` export for mode aggregates;
- no public implementation class, policy catalog, validator, domain normalizer, authority,
  provider, tool, worker, sandbox, or final-edge adapter;
- no caller-supplied Runtime policy/factory override.

The unchanged Runtime root wildcard/namespace makes new type and composition members
transitively reachable as an existing-facade nuance. Product consumers must still import
only `@collab/feature-agent-runtime/inbound` and `/composition`.

## Resolved Gateway Boundary

After EM4-P0, Gateway uses its existing
`application/ports/inbound/chat-runtime-use-case-ports.ts` as the sole Runtime feature
boundary. It adds local DI tokens/types there and binds them from a composition-only
provider that calls `runtimeModeUseCases()` once.

The fan-in rejects a second Gateway-owned Runtime policy/catalog port. Gateway application
and domain code receive injected Runtime inbound ports and never import Runtime
composition, application, domain, or read-model implementation paths.

Gateway owns only:

- trusted mode-selection precedence and correlation;
- conservative purpose-to-candidate mapping;
- structured canonical workstream/capability evidence intake;
- sanitized private binding and mismatch records;
- compatibility comparison and rollback disposition.

Runtime continues to own:

- mode profile, model tier, reasoning, workflow shape, budgets, capability decisions,
  workspace requirement, transition rules, legacy alias normalization, hard safety, and
  final-edge markers.

## Shadow Selection Contract

Selection precedence excludes D4 transport input:

1. absent-by-default composition-private trusted request material;
2. valid principal/correlation-bound active continuation binding;
3. trusted harness/session narrowing;
4. Conversation purpose mapping;
5. `communication` fallback.

Purpose mapping is closed:

| Purpose            | Candidate                                               |
| ------------------ | ------------------------------------------------------- |
| `communication`    | `communication`                                         |
| `task`             | `single_task`                                           |
| `loop`             | `loop`                                                  |
| `workflow_control` | bound mode if valid; otherwise `communication` fallback |

`deep_loop` requires trusted private plan/session material and a Runtime-accepted
transition. Prompt content, provider/model/reasoning fields, legacy route, target, work
area, alias, workspace presence, and gate posture cannot select or elevate a mode.

Workstreams are empty by default and require trusted canonical evidence. Purpose alone,
`workspace_edit_plan`, `targetType`, `autoRoute`, design/develop/front/back wording, and
legacy requested work areas cannot select a workstream. Legacy aliases may be sent only to
the Runtime normalizer for diagnostic comparison and never feed selection.

## Workspace And Authority Contract

EM4 shadow performs no positive authority resolution.

- no workspace capability -> Runtime receives `not_requested` and shadow performs zero
  workspace/authority calls;
- requested workspace capability without a candidate -> `unavailable`;
- requested workspace capability with a candidate path -> `present_untrusted`;
- `read_authorized`, `write_authorized`, authority refs, `bindRun`, `consume`, approval,
  filesystem read/write, and mutation are vetoed.

The current legacy opening flow retains its existing resolver order and call count in EM4.
The shadow records that the future capability-conditional path would have skipped that
lookup; it does not reorder effective behavior before D1/EM5.

## Observation And Compatibility Contract

Shadow records are composition-private, capacity-bounded, deeply frozen, value-free, and
have no public publisher or read port. They may contain only enum/category/version/count
material, opaque server refs, confidence bands, zero-grant/hard-safety/final-edge markers,
and rollback ownership.

They exclude content, excerpts, paths, principals, provider/model values, reasoning,
credentials, secrets, authority refs, campaign/gate internals, aggregates, tool data, and
workspace values. Existing Socket, CLI, RSC, request, event, trace, inspection, status, and
React contracts remain byte-for-byte compatible.

Legacy route/profile/topology/model/tool/workspace behavior remains the sole effective
path. A shadow mismatch or failure never blocks, reroutes, dispatches, approves, mutates,
or changes the public result. Disable/remove-shadow remains the one-step rollback.

## Implementation Slices

### EM4-P0 — Runtime owner checkpoint

Expected files are exactly the three new inbound port files, three internal application
implementations (two refactored, one new), `inbound.ts`, `composition/runtime-mode.ts`,
`composition/index.ts`, the two-name boundary allowlist delta, focused tests, and evidence.

Stop if a new subpath, read model, root edit, implementation class, catalog, adapter, or
authority surface is needed.

### EM4-P1 — Gateway private shadow

Implement purpose binding, injected Runtime ports, conservative selection, trusted evidence
readers, workspace projection, profile derivation, value-free mismatch classification, and
bounded recording beside unchanged opening behavior. Default trusted mode/workstream inputs
are empty.

Stop if any shadow output reaches effective execution or public transport/observation.

### EM4-P2 — Binding and lifetime

Add principal/correlation/task/expiry-bound shadow mode bindings and integrate one
idempotent cleanup lease behind the existing cancellation registry atomic claim. The
existing Runtime route session remains the only execution session and is closed exactly
once.

Stop if promise return is not a proven terminal edge, if a binding is reusable by request
ref alone, or if any cancel/settle/error race can leak or double-close either resource.

## Required Fan-In Evidence

Each slice needs owner implementation evidence and a different-agent independent review.
The final EM4 validation must prove:

- shadow on/off identical legacy decisions, public payloads, provider/tool calls,
  authority-source effective calls, cancellation behavior, and session-close counts;
- zero provider/model/MCP/shell/network/tool/worker/filesystem calls caused by shadow;
- every mismatch category has one owner and rollback disposition;
- malformed Runtime material degrades to private unavailable evidence only;
- package tests/typechecks/lint/build and governance fitness pass;
- no remaining cross-owner deep import or unapproved public-surface delta exists.

D1 remains closed until P0-P2, independent policy/security review, compatibility
differential, and rollback evidence all pass.
