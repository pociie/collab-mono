# Phase 1E Capability-Request Derivation Policy Work Order

## Status And Authority

- Status: `delivered`
- Candidate slice: `phase1e-capability-request-derivation-policy`
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Readiness: [Phase 1E Readiness](../readiness/phase-1e-readiness.md)
- Delivery:
  [Phase 1E Capability-Request Derivation Delivery](../delivery/phase-1e-capability-request-derivation-policy-delivery.md)
- Execution profile:
  [Private Pure-Domain Policy V1](../profiles/private-pure-domain-policy-v1.md)
- Historical accepted E4 profile digest:
  `sha256:55bbe077c23e1f16855cb58624c6be010045a610e51dfc0163c5cfb2c5466147`
- Current accepted/exercised profile-document digest:
  `sha256:c0104282b45aa802d9dbea9407de03ceeaab58e628919feaaaa776021f20ceec`
- Accepted E4 decision:
  `issue42.phase1e.readiness.decision.lifecycle-e4-accepted-1a292f6`
- Accepted E4 event offset: `195`
- Delivered commit: `69141091e0e83eb9c276f98e3455e8531903e7bd`
- Implementation authorization: consumed by the delivered three-path slice;
  no residual or successor authority

The accepted profile supplied the shared context, A2A, handoff, claim,
validation, integration, delivery, recovery, and commit contract. This work
order retains only the Phase 1E domain delta and stable instance evidence.

## Delivered Domain Contract

The private, provider-neutral pure-domain policy derives ordered
`RoutingCapabilityRequest` values for one already-bounded Phase 1D slice. It
consumes normalized requested-effect facts, explicit capability hints, and
evidence refs. A request is a prerequisite candidate only: the policy cannot
allow, deny, degrade, own, approve, or grant a capability, and every result has
`authorityEffect: none`.

The exact signal vocabulary is `requested_effect | explicit_capability`.
Each fact has a unique `signalRef` and non-empty evidence. Requested effects
carry exactly one `RoutingStandardEffectId`; explicit hints carry exactly one
`RoutingCapabilityId` and `required | optional`. Inapplicable or extra fields
are rejected.

The exhaustive effect mapping is:

| Effect                | Required capability request |
| --------------------- | --------------------------- |
| `workspace_read`      | `workspace_read`            |
| `artifact_write`      | `artifact_write`            |
| `mutation`            | `workspace_write`           |
| `command_execution`   | `command_execute`           |
| `external_action`     | `external_action`           |
| `dispatch`            | `agent_dispatch`            |
| `commit`              | `commit_create`             |
| `completion`          | none                        |
| `session_observation` | `session_observe`           |
| `session_control`     | `session_control`           |

The remaining capabilities—`model_inference`, `context_retrieval`,
`network_access`, `mcp_use`, `agent_delegate`, `validation_execute`, and
`pr_integrate`—enter only through explicit hints. All 16 canonical capability
ids are covered. Mode, purpose, workstream, pattern, provider/model, prompt,
personal profile, and mode-owned `supportedCapabilities` cannot grant or
filter requests.

Empty signals return atomic `require_context` with no requests. A non-empty
completion-only set resolves to no requests. Duplicate facts merge,
`required` dominates `optional`, ordering follows `ROUTING_CAPABILITY_IDS`,
and every contributing evidence ref remains attributable.

Malformed material throws the typed, blocking reasons `material_invalid`,
`ref_invalid`, `duplicate_ref`, `effect_invalid`, `capability_invalid`,
`evidence_empty`, or `replayable_authority_material`. Exact plain records,
dense canonical arrays, bounded refs and scans, input non-mutation,
determinism, and deep-frozen results preserve the established Phase 1 safety
contract.

## Delivered Source Boundary

Exactly these paths changed:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/capability-request-derivation-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-capability-request-derivation-policy.test.ts
```

Their immutable source digests at the delivered commit are, in the same order:

```text
dcfe4f9f0609fec1c9864110c3123b5e02edeba8eb591a80623c81ab74d1f8cc
75c809cac99c4ba6d3c1233e51ddfeed6a7a3c63be2baefe6a4ecd34347abbcf
67e7478e0a297d45be55a2d32e0e25f068667ded9e3f6e4c99f168e06863d8bd
```

No Phase 1A–1D source, shared routing contract, package export, catalog,
application, adapter, composition, runtime consumer, Gateway, Conversation,
schema, persistence, socket, CLI, or UI path changed.

## Profile Instance And Delivery Evidence

- Instance prefix: `issue42.phase1e`
- Composition: `issue42.phase1e.composition.pipeline-generator-validator-v1`
- Validator messages: `msg_9dd9545764c7`, `msg_accf861d5537`
- Integration messages: `msg_33e17f963760`, `msg_f29fb01ecf0b`
- Canonical offsets: capsule base/context-curator dispatch `197`; capsule
  accepted `199`; claims acquired `200`; validation `204`; claim transfer
  `205`; commit delivery `207`; claims released `208`; projection reconciled
  `209`; successor fan-out `210`; lanes `211`/`212`; documentation-only fan-in
  `213`
- Three source claims: released; active Phase 1E claims: zero
- Profile overrides: none

E4 `195`, capsule capture/acceptance, claim acquisition, validation, target
handoff, atomic transfer, integration, commit delivery, release, projection,
successor lanes, and documentation-only fan-in remained separate causal facts.

## Validation And Completion

The delivered ladder passed under the selected repository toolchain:

- 141 focused Phase 1A–1E tests;
- Agent Runtime typecheck and all 1,231 package tests;
- Chat Gateway all 1,160 package tests;
- AI execution and composition checks;
- readiness, strict loop, link, and registry checks;
- 31 routing-corpus fixtures and 12 Runtime/Gateway parity fixtures with zero
  issues and all ten activation blockers retained;
- root typecheck and governance fitness.

Phase 1E is complete in `6914109`. The reusable profile is accepted and
exercised without operational overrides. Public/runtime/schema/Gateway/
Conversation/application/adapter/composition behavior remains unchanged, and
this delivery grants no Phase 1F implementation, activation, or human
authority.
