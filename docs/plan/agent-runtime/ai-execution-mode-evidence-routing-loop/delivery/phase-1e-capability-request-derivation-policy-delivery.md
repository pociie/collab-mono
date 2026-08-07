# Phase 1E Capability-Request Derivation Policy Delivery

## Delivery Identity

- Status: `delivered`
- Slice: `phase1e-capability-request-derivation-policy`
- Accepted E4 decision:
  `issue42.phase1e.readiness.decision.lifecycle-e4-accepted-1a292f6`
- Accepted E4 event offset: `195`
- Implementation commit: `69141091e0e83eb9c276f98e3455e8531903e7bd`
- Work order:
  [Phase 1E Capability-Request Derivation](../work-orders/phase-1e-capability-request-derivation-policy.md)
- Readiness: [Phase 1E Readiness](../readiness/phase-1e-readiness.md)
- Execution profile:
  [Private Pure-Domain Policy V1](../profiles/private-pure-domain-policy-v1.md)
- Historical accepted E4 profile digest:
  `sha256:55bbe077c23e1f16855cb58624c6be010045a610e51dfc0163c5cfb2c5466147`
- Current accepted/exercised profile-document digest:
  `sha256:c0104282b45aa802d9dbea9407de03ceeaab58e628919feaaaa776021f20ceec`

## Delivered Scope

The commit adds one provider-neutral pure-domain capability-request derivation
policy, its private execution-routing barrel export, and its focused tests:

| Path suffix                                                      | SHA-256                                                            |
| ---------------------------------------------------------------- | ------------------------------------------------------------------ |
| `capability-request-derivation-policy.ts`                        | `dcfe4f9f0609fec1c9864110c3123b5e02edeba8eb591a80623c81ab74d1f8cc` |
| `domain/execution-routing/index.ts`                              | `75c809cac99c4ba6d3c1233e51ddfeed6a7a3c63be2baefe6a4ecd34347abbcf` |
| `execution-routing-capability-request-derivation-policy.test.ts` | `67e7478e0a297d45be55a2d32e0e25f068667ded9e3f6e4c99f168e06863d8bd` |

The policy maps normalized requested effects and explicit hints to ordered
required/optional `RoutingCapabilityRequest` values. It covers all 16
capabilities and the exhaustive 10-effect table, preserves completion as the
sole no-request effect, merges evidence with attribution, resolves required
over optional, and returns deterministic deep-frozen values without mutating
input. Empty signals remain atomic `require_context`; malformed or replayable
authority material fails closed.

Requests grant no capability. Owner decisions, hard safety, evidence policy,
patterns, effective envelopes, runtime activation, and external effects remain
later decisions.

## Validation And Integration

| Check                                   | Result                                          |
| --------------------------------------- | ----------------------------------------------- |
| focused Phase 1A–1E                     | 141 tests passed                                |
| Agent Runtime                           | typecheck and 1,231 tests passed                |
| Chat Gateway                            | 1,160 tests passed                              |
| routing corpus                          | 31 fixtures; zero issues                        |
| Runtime/Gateway parity                  | 12 fixtures; zero issues; ten blockers retained |
| AI execution/readiness/loop/link checks | passed                                          |
| root typecheck and governance fitness   | passed                                          |

Independent validator messages are `msg_9dd9545764c7` and
`msg_accf861d5537`. No-content-edit integration messages are
`msg_33e17f963760` and `msg_f29fb01ecf0b`. The source claims transferred as one
accepted bundle; active Phase 1E claims are zero. Canonical history is E4
`195`; capsule base/context-curator dispatch `197`; capsule accepted `199`;
claims acquired `200`; validation `204`; claim transfer `205`; commit delivery
`207`; claims released `208`; projection reconciled `209`; successor fan-out
`210`; lanes `211`/`212`; and documentation-only fan-in `213`.

## Effect Boundary And Next Gate

The delivery changed no public/package contract, runtime consumer, schema,
SQLite projection, catalog, Gateway, Conversation, application, adapter,
composition, provider/model, mode, pattern, session-control, or external-action
behavior. The private output has zero runtime effect.

All ten Runtime/Gateway activation blockers remain unresolved:

1. `transition-target-values`;
2. `conversation-to-work-purpose`;
3. `workstream-values`;
4. `mode-owned-model-reasoning-workflow`;
5. `mode-supported-capabilities`;
6. `structured-router-authority`;
7. `structured-router-purpose-topology`;
8. `effective-envelope-fields`;
9. `gateway-mismatch-taxonomy`;
10. `dormant-binding-continuation-cancellation`.

Phase 1E is complete. Its acceptance and commit grant no successor source
write, runtime activation, schema, Gateway, public-contract, capability, or
human authority.
