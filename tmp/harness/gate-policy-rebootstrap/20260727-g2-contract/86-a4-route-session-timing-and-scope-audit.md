# A4 Route-Session Timing And Scope Audit

## Verdict

**PASS-STOP.** A per-submission, Agent Runtime-owned early route-session
authority is feasible without a Socket.IO or CLI DTO change. Packet `83`'s
single mutable authority created inside the Gateway's singleton preparation
composition is not feasible: it both arrives too late for route-model
readiness and lets one submission invalidate another submission's state.

This audit is independent, read-only, and follows report `85`. It authorizes
no implementation. A replacement decision packet must bind the selected
route-session contract before a writer starts.

## Current ordering

```text
opening -> runtime material -> model client -> structured route
        -> run/claim/route execution -> full runtime preparation -> driver
```

`PromptRunSubmissionWorkflow.send()` invokes route collaboration before route
execution preparation. Route collaboration loads runtime material and then
calls `PromptRunModelReadiness`; its model execution collaboration calls
`MODEL_CLIENT_FACTORY.create()` (`prompt-run-submission-workflow.ts:48-92`,
`prompt-run-route-collaboration-readiness.ts:88-109`,
`prompt-run-model-execution-collaboration.ts:53-80`).

The full `PrepareRuntimeExecution` path runs only after route and execution
state exist. Its input requires a run ID, manifest ID, route, agent/source,
flow identity, and other later materials
(`prepare-runtime-execution.ts:144-181`,
`prompt-run-runtime-preparation.ts:62-88`). Full configuration is constructed
from runtime assembly, including later tool/skill/MCP/hook loads
(`runtime-preparation-lifecycle.ts:437-504`).

Therefore moving the existing full preparation ahead of model readiness is not
a valid correction: it would require Gateway to invent or duplicate owner
configuration before the route, run, claim, and assembly data exist.

## Scope finding

`RUNTIME_EXECUTION_PREPARATION_COMPOSITION` is constructed by a normal Nest
provider (`runtime-collaboration.providers.ts:31-52`). Packet `83` places one
mutable compatibility authority in the object constructed by
`runtimeExecutionPreparationUseCases()`, then invalidates preceding snapshots
whenever a later configuration is registered. In this Gateway that means a
singleton application composition, rather than a request/submission scope.

Two normal overlapping submissions would consequently stale each other's
route/model snapshot. That conflicts with developer-ready and real-use
operation independently of all grant-backed capability decisions. A
composition may own a factory and its implementation, but it may not be the
one mutable current-configuration scope shared by all Gateway requests.

## Alternatives assessed

| Alternative                                                          | Result      | Reason                                                                                                                                                                         |
| -------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Reorder the existing full preparation before model readiness         | `RETURN`    | Required full configuration inputs are not available until after the model-generated structured route and execution opening. Guessing them duplicates Agent Runtime ownership. |
| Deny current `MODEL_CLIENT_FACTORY` as a legacy path                 | `RETURN`    | It stops the mandatory prompt-route model readiness and passed developer-ready test-runtime seam before route collaboration.                                                   |
| Agent Runtime-owned `openRouteSession` with per-submission authority | `PASS-STOP` | It can issue a frozen opaque zero-grant route/model snapshot immediately before model readiness, then bind/finalize the same private session during later full preparation.    |

## Selected correction constraints

The candidate next packet must use the third arrangement only if it proves all
of the following:

1. Agent Runtime composition owns an immutable session factory and authority
   implementation. `openRouteSession` creates one private session authority
   per request/submission, bound to the request reference and not exposed for
   mutation to Gateway.
2. The route session issues a deeply frozen opaque snapshot covering only
   zero-grant `route_model`/model-client surface edges. It is not a second
   independently valid execution configuration and cannot authorize a tool,
   MCP, skill, hook, workspace write, external action, or approval-required
   grant.
3. Gateway carries only that same opaque object from model readiness through
   the route collaboration snapshot, route execution handoff, full runtime
   preparation, selected driver, and nested local workflow client. Full
   preparation binds/finalizes the existing session, registers the actual
   final configuration, and rechecks current revision/settlement before the
   next final edge.
4. A configuration/settlement transition affects only the owning session. It
   blocks stale snapshots in that session but cannot stale a concurrent
   submission's snapshot.
5. The model client request needs an internal carrier and the Gateway needs
   private wiring through route readiness. This may add a composition or
   internal inbound-port type; whether it is exported from an existing public
   TypeScript surface must be stated as an explicit compatibility decision.
6. The test-runtime client must be checked by A4 before its fake is returned,
   while the passing developer-ready smoke still reaches the fake with a valid
   zero-grant route snapshot. No real provider, credential, process, browser,
   network, grant, or `development_open` activation is involved.

## Required stops

Stop and return to a new decision if the implementation would:

- construct an early route snapshot as a second independent `Configuration`;
- use singleton/global/ambient mutable current state;
- fail to preserve one session identity from model readiness to driver and
  local workflow-client checks;
- let an old route snapshot ignore configuration, settlement, revoke, or
  expiry changes within its session;
- move the carrier into Socket.IO, CLI, trace, DTO, persistence, or a public
  Gateway transport contract; or
- widen the standalone `runtimeModelAdapters()` scope instead of using the
  session derived from the selected preparation composition.

## Next allowed move

Write a replacement A4 route-session decision packet. It must enumerate exact
new/changed types and paths, the public-surface disposition, test-runtime
ordering, the same-session carrier route, transition/revocation behavior,
concurrency tests, rollback, and exclusions. A fresh independent review must
pass that exact packet before the standing conditional `yes` can be applied.
