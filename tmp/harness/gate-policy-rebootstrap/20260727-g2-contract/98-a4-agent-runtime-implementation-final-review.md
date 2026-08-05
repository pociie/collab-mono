# A4 Agent Runtime Implementation Final Review

## Verdict

**RETURN.** The implementation has a sound private, per-composition authority
and its focused checks establish the important admission mechanics. It is not
yet within the exact public-surface boundary approved by packets `91`/`93`/`95`:
it exports the route and full compatibility views (and their edge vocabulary)
from a public package subpath. That exposure must be removed or a new decision
must explicitly authorize it before the Gateway writer starts.

No capability is activated by this review. The next permitted move is a
serialized Agent Runtime correction and a fresh independent review of its exact
diff; do not start the Gateway carrier implementation from this RETURN.

## Bound materials

| Material             | SHA-256                                                            |
| -------------------- | ------------------------------------------------------------------ |
| Packet `95`          | `0f3346b2d78ef0178e36f09942b20a6e44cc51107c97aec2fc4b07fc37008622` |
| Packet `93`          | `f91df687128afbd5b5079d48388ce750e94d5fc1d6fe205ab28bdebe850a164e` |
| Packet `91`          | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3` |
| Approval record `97` | conditional serialized A4 implementation and validation only       |

## Verified implementation properties

- The authority is a composition-owned instance with a private
  `Map<RuntimeRouteSession, SessionRecord>` and removes only the requested
  identity on close. It issues distinct frozen route views, retains a valid
  route view after the same session binds its separate full view, and rejects
  copied, foreign, wrong-edge, and disposed identities. See
  `in-memory-runtime-execution-compatibility-authority.ts:71-142`.
- Route admission occurs before the injected factory or default client factory;
  returned clients recheck structured/text operations and first stream
  advancement. Full client and driver creation require the separate full view.
  See `runtime-model-adapters.ts:168-224`.
- A full bind is session-local, preserves the route record, and rejects a
  grant-backed configuration. `DefaultRuntimePreparationLifecyclePreparer`
  binds only the received request session. See
  `runtime-preparation-lifecycle.ts:372-380`.
- The independently rerun focused test passed: `4/4` tests in
  `runtime-execution-compatibility-admission.test.ts`. The writer also reports
  package test, typecheck, build, lint, and `git diff --check` as passing. This
  review did not modify Agent Runtime, Chat Gateway, or documentation source.

## Required correction

Packet `91` limits the existing public `./composition` and `./inbound` entries
to opaque session/open/close types and forbids an authority mutation surface;
its retained source-level public-surface limit also does not authorize a public
compatibility-view or edge taxonomy. Yet the public
`@collab/feature-agent-runtime/runtime-orchestration` export-map subpath
re-exports all of the following:

- `RuntimeExecutionCompatibility`, `RuntimeRouteCompatibility`, and
  `RuntimeFullExecutionCompatibility`;
- `RuntimeRouteModelEdge` and `RuntimeFullExecutionEdge`; and
- `OpenRuntimeRouteSessionResult`, which structurally exposes the route view.

They are exported at
`apps/components/core-domain/agent-runtime/runtime-orchestration.ts:15-23`.
The corresponding structural compatibility types and edge lists are public at
`domain/execution-configuration/runtime-route-session.ts:15-62`. In addition,
the public inbound preparation contract exposes a full compatibility view at
`application/ports/inbound/prepare-runtime-execution.ts:189-213`, and the
public driver orchestration contract accepts both private carrier values at
`application/ports/outbound/agent-runtime-driver.ts:90-105`.

This is not merely an internal implementation detail: `runtime-orchestration`
is an exported package subpath in `package.json`. It exceeds the approved
opaque-carrier boundary and makes the compatibility vocabulary available to
arbitrary package consumers. Remove these direct public re-exports and keep
the views/internal carriers within the approved private composition path (or
return for a new explicit public-contract decision). Add a focused public-entry
surface assertion to prevent regression, then resubmit for independent review.

## Decision disposition

The reviewer returns **RETURN** for the writer implementation. The identified
correction is narrow and does not require a capability activation or a Gateway
change, but a fresh review is required after it is applied.
