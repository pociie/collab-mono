# A4 Route-Session Atomic Ownership-Transfer Final Review

## Verdict

**PASS.** The exact packet `95`, with its explicitly bound packet-`93`
two-view authority and packet-`91` full carrier scope, is owner-correct,
implementable, goal-consistent, and sufficiently bounded for the user's
standing conditional approval.

No capability is activated by this PASS. The permitted next step is one
serialized A4 implementation followed by independent validation.

## Bound materials

| Material    | SHA-256                                                            |
| ----------- | ------------------------------------------------------------------ |
| Packet `95` | `0f3346b2d78ef0178e36f09942b20a6e44cc51107c97aec2fc4b07fc37008622` |
| Packet `93` | `f91df687128afbd5b5079d48388ce750e94d5fc1d6fe205ab28bdebe850a164e` |
| Packet `91` | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3` |
| Review `94` | `41cacb4338ce23dd889cc986a468af0bf10c4b06a413c4469d889577a1ae2ce1` |

## Independent findings

- Route collaboration owns every post-open/pre-snapshot outcome and closes the
  session exactly once for unavailable, synchronous throw, asynchronous route
  rejection, and other pre-snapshot failure.
- A successful snapshot transfers ownership atomically: submission captures
  the opaque session before trace publication or any other throwable work, and
  one encompassing `finally` disposes it after normal, caught-error, or
  pre-execution-interruption completion.
- The existing route client remains usable through structured routing and
  later model/status/workspace answers. Its zero-grant view is separate from
  the later full Configuration/settlement view required for driver and
  grant-backed final edges.
- Complete private carrier paths and branch projections are named; concurrent
  submissions receive independent private sessions.
- Agent Runtime retains authority ownership; Gateway gets only opaque values.
  No public transport, registry, persistence, positive capability,
  `development_open`, or G2/G3 activation is added.
- Existing cancellation is intentionally only relied on when the submission
  flow settles and reaches `finally`. A non-settling started stream remains a
  stop for a separate lifecycle decision, not an unproved guarantee.

## Decision disposition

The reviewer returns unconditional **PASS** for the exact bound packet set.
The user's standing conditional `yes` may be recorded against packet `95`
and its bound packet `93`/`91` scope. Any change outside that set requires
a new review and decision.
