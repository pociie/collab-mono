# A4 Agent Runtime Public-Surface Correction Final Review

## Verdict

**PASS.** This narrow correction resolves review `98` without widening the
approved boundary. Public consumers receive only the opaque
`RuntimeRouteSession` identity and the open/close ports; route/full views,
their edge taxonomy, and the former open-result view remain private to the
composition-owned authority.

The underlying route and full views still exist as frozen private authority
records. The opaque session is the sole private Gateway carrier, so the
composition can select the retained route view before model-client creation and
the later full view only after same-session preparation binding. No capability
is activated by this PASS.

## Bound materials

| Material             | SHA-256 / result                                                   |
| -------------------- | ------------------------------------------------------------------ |
| Packet `95`          | `0f3346b2d78ef0178e36f09942b20a6e44cc51107c97aec2fc4b07fc37008622` |
| Packet `93`          | `f91df687128afbd5b5079d48388ce750e94d5fc1d6fe205ab28bdebe850a164e` |
| Packet `91`          | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3` |
| Approval record `97` | conditional serialized A4 implementation and validation only       |
| Review `98`          | RETURN for direct public compatibility-view/edge exports           |

## Independent findings

- `runtime-orchestration.ts` has no A4 compatibility, edge, or open-result
  exports. `inbound.ts` exports only `OpenRuntimeRouteSession`,
  `CloseRuntimeRouteSession`, and the opaque `RuntimeRouteSession`; the
  public preparation and driver contracts likewise contain no route/full
  compatibility view or edge taxonomy.
- The open port now returns only the opaque session. The private
  `InMemoryRuntimeExecutionCompatibilityAuthority` retains frozen route/full
  views in its composition-local `Map`, so copied, foreign, and closed
  identities cannot select a view. It deletes only the closed session and
  leaves a concurrent session valid. See
  `in-memory-runtime-execution-compatibility-authority.ts:70-139`.
- Route client creation checks the same session before the test/default factory,
  and structured/text/first stream advancement recheck it. Full-client and
  driver paths call the separate full assertion; that assertion cannot succeed
  until the same session has bound a zero-grant configuration. See
  `runtime-model-adapters.ts:117-178` and
  `runtime-preparation-lifecycle.ts:372-380`.
- The focused surface/admission suite passed independently: `5/5` tests in
  `runtime-execution-compatibility-admission.test.ts`. Package typecheck and
  `git diff --check` also passed. The focused suite includes a source-level
  regression assertion for the public entrypoints.

## Decision disposition

The public-surface correction receives **PASS**. Under approval record `97`,
the next allowed move is the single serialized Gateway carrier/cleanup writer,
followed by its own independent validation. The exclusions remain unchanged:
no provider, credential, tool, MCP, skill, hook, workspace write, external
action, public transport/persistence, `development_open`, G2, or G3
activation.
