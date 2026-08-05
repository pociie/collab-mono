# A4 Route-Session Conditional Approval Record

## Decision

- `resolution`: `yes`, derived from the user's standing instruction to treat a
  goal-consistent, structurally consistent, extensible, independently passed
  design as approval
- `recorded_at`: 2026-08-05
- `implementation_authorized`: one serialized A4 route-session implementation
  and independent validation only
- `capability_activation_authorized`: false
- `g2_status`: deferred

## Exact approval boundary

| Material                           | SHA-256                                                            |
| ---------------------------------- | ------------------------------------------------------------------ |
| Decision packet `95`               | `0f3346b2d78ef0178e36f09942b20a6e44cc51107c97aec2fc4b07fc37008622` |
| Bound carrier/lifetime packet `93` | `f91df687128afbd5b5079d48388ce750e94d5fc1d6fe205ab28bdebe850a164e` |
| Bound complete-carrier packet `91` | `a135c961c164f0ce92cc094e698be3c860a8d470bfb7253d4c5a9d0b3b1f0fb3` |
| Fresh independent review `96`      | `67be70038768b013038aaeaf937092680714fa2baefd67a153539c2ede19f161` |

The approval covers only the composition-owned per-submission route-session,
its private zero-grant route-model view, its retained answer lifetime, the
separate later full-execution view, exact private carrier paths, close-once
ownership transfer, focused tests, and validation specified by the bound
packet set.

## Explicit exclusions

This record does not authorize a provider, credential, provider-native tool,
MCP, skill, hook, workspace write, approval mutation endpoint, external
action, public transport field, persistence, global/ambient registry,
`development_open`, G2 fan-in, or G3 activation. Workflow modification remains
strict-unavailable. A non-settling cancellation lifecycle is a new decision,
not covered work.

## Next allowed move

Start one Agent Runtime writer, then run its independent focused validation.
Only after that validation passes may one Gateway writer implement the exact
private carriers and cleanup path. Any expanded path, public surface,
capability, A1/A2/A3 semantic change, or new final edge returns to a new
decision packet.
