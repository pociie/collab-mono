# A4 Chat Gateway Usability Reconciliation

## Disposition

**RETURN — do not apply the standing conditional `yes` to packet `83`.**

Report `84` independently reviewed the authority and final-edge design, but
its `PASS` cannot settle the product-level requirement that the selected A4
slice leave Chat Gateway usable for the developer-ready and later real-use
phases of the active plan. Packet `83` intentionally makes the current
pre-preparation `MODEL_CLIENT_FACTORY` family unavailable. In the current
Gateway call graph that family is not an optional legacy feature: it is the
mandatory model-readiness path for route generation. Its denial stops a normal
prompt submission before route collaboration and before the later
runtime-preparation carrier can exist.

The standing conditional approval applies only to a structure that is both
goal-consistent and extensible. Because packet `83` selects a functional
regression for the stated Chat Gateway developer-ready objective, that
condition is not met. This return does not reject composition-scoped Agent
Runtime authority, monotonic revisions, or the surface/grant distinction; it
rejects only the selected timing and strict-unavailable disposition for the
production route-model path.

No product code, public contract, capability, provider, tool, MCP, approval
flow, `development_open` profile, or G2 status changes through this report.

## Bound materials

| Material                   | SHA-256 / state                                                    |
| -------------------------- | ------------------------------------------------------------------ |
| Packet `83`                | `10b67294555d1fd00042c2fbcae9998266854fcc81af482f855ced10e7a75e2e` |
| Review `84`                | current artifact, verdict `PASS`                                   |
| Active implementation plan | `7a0302038774cb9c6376c14d1d85666548475ceef1db5bc05a0c2e7c03b9929f` |
| Current source             | inspected read-only on 2026-08-05                                  |

Packet `83` and report `84` remain immutable historical decision evidence.
This report records their reconciliation with the active product objective;
it does not rewrite their bytes or reinterpret the earlier record `93`.

## Reproducible current call graph

The following production path establishes the problem:

```text
PromptRunSubmissionWorkflow.send()
  -> PromptRunRouteCollaborationReadiness.prepare()
     -> PromptRunModelReadiness.prepare()
        -> PromptRunModelExecutionCollaboration.prepare()
           -> MODEL_CLIENT_FACTORY.create()
              -> RUNTIME_ADAPTER_PROVIDERS.runtimeModelAdapters()
```

The exact anchors are:

| Anchor                                               | Current effect                                                                                                          |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `prompt-run-submission-workflow.ts:49-79`            | calls route collaboration before route-execution preparation and before `preparedRouteExecution.start()`                |
| `prompt-run-route-collaboration-readiness.ts:88-109` | prepares runtime material, then model readiness; a missing model execution returns `undefined` and stops the route flow |
| `prompt-run-model-execution-collaboration.ts:61-72`  | invokes `modelClientFactory.create()` and returns `ok: false` when no client is supplied                                |
| `composition/runtime-adapter.providers.ts:45-50`     | binds `MODEL_CLIENT_FACTORY` to an independently constructed `runtimeModelAdapters()` scope                             |
| `prompt-run-runtime-preparation.ts:62-88`            | invokes the existing full `PrepareRuntimeExecution` only later in the execution-preparation flow                        |

Packet `83` says that precisely this `MODEL_CLIENT_FACTORY` family continues
to omit the compatibility carrier and must block before a fake, resolver,
probe, constructor, process, or SDK call. The existing unavailable projection
is therefore not a harmless migration behavior: it makes the normal prompt
route unavailable. The observation is deterministic and does not depend on a
provider credential, network connection, or enabling any capability.

The plan's passed G0B developer-ready baseline makes the regression directly
observable. `scripts/developer-ready-smoke.mjs:43-52` starts Gateway with
`CHAT_GATEWAY_TEST_RUNTIME=1`, then asserts deterministic CLI and Socket.IO
prompt replies. `server-ai-clients.ts:174-177` currently returns that
credential-free test client before asking Agent Runtime to create a real
client. Packet `83` instead requires missing compatibility to block before
this test fake. Its implementation would therefore invalidate the existing
developer-ready smoke, even though the smoke activates no provider, tool, MCP,
grant, or external action.

There is also a separate scope defect for a multi-user Gateway. Packet `83`
places one mutable compatibility authority in the object returned by
`runtimeExecutionPreparationUseCases()`. The Gateway binds that object through
the default Nest provider `RUNTIME_EXECUTION_PREPARATION_COMPOSITION` in
`composition/runtime-collaboration.providers.ts:31-34`, so the proposed scope
is application-composition scoped, not prompt-submission scoped. Packet `83`
also requires a later configuration registration to invalidate all snapshots
for the preceding revision. Two overlapping prompt submissions would therefore
invalidate each other's snapshot even when neither submission changed its own
configuration. A development-ready Chat Gateway must not make normal
concurrent submissions fail merely because another request reaches preparation.

## Why report `84` does not close this issue

Report `84` correctly establishes that a global/ambient authority and a
Gateway-issued lookalike would be owner-wrong. It also correctly observes that
a full execution preparation occurs after route selection. However its claim
that denying the independent legacy family "preserves already reachable
zero-grant model surfaces" is not true for the Gateway route path above: that
path is currently reachable and required to build the structured route, but
under packet `83` it becomes unavailable before any model interaction can be
selected.

This is not a request to make a grant-backed capability permissive. Model
surface execution and tool/MCP/skill/hook grants remain separate. The defect
is an ordering cycle:

```text
current:  model readiness -> structured route -> full runtime preparation
packet83: full preparation -> compatibility carrier -> model readiness
```

Blocking the first node breaks the only path to the second node. A4 cannot
claim to preserve the Gateway's developer-ready model flow while retaining
that cycle.

## Required correction before a new approval packet

The next packet must select and independently validate one owner-correct,
composition-scoped **early route-session preparation** arrangement. It must
meet all of these non-negotiable requirements:

1. Agent Runtime, not Chat Gateway, owns compatibility issuance, revisions,
   settlement state, expiry, revocation, and final-edge comparison.
2. The Gateway receives only an opaque, deeply frozen snapshot from the same
   Agent Runtime composition scope; it cannot construct, mutate, copy, or
   reserialize authority material.
3. The snapshot needed by `MODEL_CLIENT_FACTORY` exists before the model
   readiness call, and is the exact same authority scope later consumed by the
   selected outer driver and local workflow client for that submission.
4. The correction must not create a second independently valid configuration
   or allow a route-time snapshot to silently survive a configuration,
   settlement, expiry, or revocation change. The relation between early
   session material and later full runtime configuration must be explicit and
   revalidated.
5. Compatibility state that can be invalidated by another submission must be
   session/submission scoped. The composition may own a factory and private
   implementation, but a Nest singleton composition object cannot itself be
   the mutable current-configuration scope for all Gateway requests.
6. A zero-grant route/model surface may be covered only as a surface edge.
   Tool, MCP, skill, hook, workspace write, external action, provider-native
   tool, and approval-required grant paths remain denied unless separately
   authorized.
7. The checks must still precede resolver, selector, test fake, provider
   probe, constructor, process, browser, network, and SDK/model-host work.
8. No public socket/CLI/DTO payload, durable lifecycle, ambient context,
   singleton, dependency, export-map, or `development_open` activation may be
   introduced without a separate decision.

The corrective audit must compare at least two alternatives rather than
assuming one: (a) an Agent Runtime-owned narrow early route-session
preparation use case that is later bound/revalidated by full preparation, and
(b) a coherent reordering that produces the existing full preparation before
model readiness without duplicating configuration authority. It must prove
whether either can use the current runtime material and route/run identity
without changing protected public inputs. If neither can, the result is a new
explicit architecture decision, not an implementation workaround.

## Required validation evidence

The corrected packet must include tests proving both positive structural
continuity and negative zero-invocation behavior:

- a normal model-route readiness reaches the existing fake/client seam with a
  same-scope opaque snapshot and no grant-backed capability;
- a missing, copied, reserialized, foreign-scope, stale, open, revoked,
  expired, wrong-edge, or wrong-subject snapshot invokes zero resolver,
  selector, fake, probe, constructor, host, process, browser, network, hook,
  registry, connect, or tool;
- a configuration or settlement revision change between early route use and
  later driver/local-client use blocks before the next host edge;
- two overlapping prompt submissions retain independent session authorities;
  preparation in one must not stale or block the other's valid route/model
  surface;
- the legacy workflow-modification path remains unavailable unless it is
  separately and explicitly brought into the same proven session lifecycle;
- the standard Chat Gateway developer-ready smoke can still reach its normal
  route collaboration without real provider credentials or capability
  activation.

## Next allowed move

Create a replacement A4 timing/route-session audit and an exact decision
packet from its result. Do not create a decision record for packet `83`, do
not start its writer sequence, and do not use report `84` as approval for the
strict-unavailable Gateway model-route disposition.
