# A4 Route-Session Ownership-Transfer Final Review

## Verdict

**RETURN.** Packet `93` closes every pre-snapshot failure but leaves a small
post-transfer interval uncovered: the current submission workflow publishes a
route trace before a naïve implementation could capture the returned session
for its `finally`.

No conditional approval or implementation may start from packet `93`.

## Exact packet

| Material    | SHA-256                                                            |
| ----------- | ------------------------------------------------------------------ |
| Packet `93` | `f91df687128afbd5b5079d48388ce750e94d5fc1d6fe205ab28bdebe850a164e` |

The review confirms the pre-snapshot ownership and no-activation restrictions
are otherwise sound.

## Missing post-transfer capture rule

Current `PromptRunSubmissionWorkflow.send()` obtains route collaboration and
calls `publishRouteWorkflowExpectationTrace(...)` before entering route
execution. A trace publisher can throw. Packet `93` says that the returned
snapshot transfers cleanup ownership to the submission workflow, but it does
not require immediate local session capture before this trace call or require
a `finally` covering it.

The replacement must require this exact order:

```ts
const routeCollaboration = availability.routeCollaboration();
const session = routeCollaboration?.runtimeRouteSession;
try {
  publishRouteWorkflowExpectationTrace(...);
  if (!routeCollaboration) return;
  // all later route/execution work
} catch (error) {
  // existing failure projection
} finally {
  if (session) closeRuntimeRouteSession(session);
}
```

It must add a trace-publisher-throw test proving one close and no reuse of the
old route/full views. This is a bounded ownership-transfer correction; it does
not permit a public transport, capability, registry, or lifecycle expansion.

## Next allowed move

Write a replacement packet with the immediate post-snapshot capture and
trace-covered `try/finally`, then obtain a fresh independent review.
