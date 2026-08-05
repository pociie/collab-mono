# A4 Complete Route-Session Decision Final Review

## Verdict

**RETURN.** Packet `91` correctly enumerates the returned-session carriers and
submission `finally`, but it leaks a valid route-session authority when a
failure occurs after session opening and before a route collaboration snapshot
is returned.

The standing conditional `yes` does not apply. No writer may start from
packet `91`.

## Exact packet

| Material    | SHA-256                                                            |
| ----------- | ------------------------------------------------------------------ |
| Packet `91` | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3` |
| Review `90` | `c82b6b277149f1125cce598c74fd9ac9e6be7df721cdfc09736e80cd387ef006` |

This is a fresh independent read-only review.

## Missing pre-snapshot failure lifetime

The session opens before `MODEL_CLIENT_FACTORY.create()` and before the
asynchronous structured route. If creation throws after the required precheck,
or structured routing rejects, no `PromptRouteCollaborationSnapshot` returns:

```text
open session -> client create / structured route throws
             -> no snapshot -> submission workflow has no session to close
```

The packet only requires explicit close for an unavailable projection and lets
the submission workflow close after a successful snapshot. Neither path closes
a throwing pre-snapshot failure. That retains a valid zero-grant route view
after a failed submission, contrary to the packet's terminal lifetime claim.

## Required correction

The replacement must require
`PromptRunRouteCollaborationReadiness.prepare()` to retain the newly acquired
session locally, then close it exactly once on every post-open/pre-snapshot
outcome:

- unavailable client projection: close before returning `undefined`;
- synchronous client/model preparation throw: close, then rethrow;
- structured route rejection or any later pre-snapshot throw: close, then
  rethrow; and
- successful snapshot: transfer sole cleanup ownership to
  `PromptRunSubmissionWorkflow.send()`; it closes in `finally`.

The close port is idempotent but tests must prove a single effective disposal
and zero fake/resolver/host invocation from every old route/full view after
each thrown/unavailable disposal path.

## Next allowed move

Create an exact replacement packet that adds this pre-snapshot ownership
transfer/cleanup rule and its tests. It needs another fresh independent review
before conditional approval.
