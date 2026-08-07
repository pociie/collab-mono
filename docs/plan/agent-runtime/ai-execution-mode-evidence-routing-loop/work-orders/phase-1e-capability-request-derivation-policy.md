# Phase 1E Capability-Request Derivation Policy Work Order

## Status And Authority

- Status: `candidate_narrowed_awaiting_fresh_e4`
- Candidate slice: `phase1e-capability-request-derivation-policy`
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Readiness decision: [Phase 1E Readiness](../readiness/phase-1e-readiness.md)
- Execution profile:
  [Private Pure-Domain Policy V1](../profiles/private-pure-domain-policy-v1.md)
- Profile digest:
  `sha256:55bbe077c23e1f16855cb58624c6be010045a610e51dfc0163c5cfb2c5466147`
- Candidate source base: `109050151b95f9390f65b58d8f437feb289e4ec0`
- First candidate revision: `378d18c8b4fe66e49c6a25f18ff96bb478e4f6fe`
- Narrowed E4: `task_8082f8d37b93` / `ctx_ac7cf10abf01` /
  `msg_84e274b4431c`
- Compacted E4: `task_a72b59d42a52` / `ctx_8b014113f05c` /
  `msg_9220328c4cf8` (`NARROWED`)
- Runtime session / Run: `issue42-phase0r-f93d8b5` /
  `run_d8cbdd0a34d7`
- Required evidence tier: `E4`
- Implementation authorization: `none`

The first E4 accepted the domain semantics and exact three-file source boundary
but narrowed the repeated operational prose. This revision extracts that shared
contract into `private-pure-domain-policy-v1`; a fresh immutable E4 must accept
the profile and this delta before the profile's activation checkpoint may run.
Repeated common-contract findings update this profile or a checker only; they
must not expand this work order or create another preparation-document layer.

## Outcome And Dependency Contract

Add one private, provider-neutral pure-domain policy that derives ordered
`RoutingCapabilityRequest` candidates for one already-bounded Phase 1D slice.
It consumes normalized requested-effect facts, explicit capability-request
hints, and evidence refs. It may request a capability; it cannot allow, deny,
degrade, own, approve, or grant one. Every result has
`authorityEffect: none`.

This is the earliest remaining dependency because owner decisions consume
requests, pattern resolution consumes requested capabilities plus owner
decisions, additive evidence and effective-envelope assembly consume later
decisions, and compatibility/Phase 2 ports require a more complete private
target. Lifecycle-valid audit reports `msg_1addae114fba` and
`msg_89cc79eb49cd` independently selected this order.

## Exact Domain Surface

The private module exports exactly:

- `CAPABILITY_REQUEST_DERIVATION_SIGNALS`;
- `CapabilityRequestDerivationSignal`;
- `CapabilityRequestSignalFact`;
- `CapabilityRequestDerivationInput`;
- `ResolvedCapabilityRequestDerivation`;
- `UnresolvedCapabilityRequestDerivation`;
- `CapabilityRequestDerivation`;
- `CapabilityRequestDerivationErrorReason`;
- `CapabilityRequestDerivationError`;
- `deriveCapabilityRequests`.

The private execution-routing barrel may re-export them. No package/public,
application, adapter, composition, Gateway, Conversation, socket, CLI, or UI
surface changes.

## Exact Input Contract

`deriveCapabilityRequests` accepts an exact plain object with:

| Field               | Contract                                     |
| ------------------- | -------------------------------------------- |
| `sliceRef`          | stable Phase 1D slice ref; never raw content |
| `boundedOutcomeRef` | stable normalized outcome ref                |
| `signals`           | dense bounded array of exact signal facts    |
| `evidenceRefs`      | non-empty slice-level derivation evidence    |

`CAPABILITY_REQUEST_DERIVATION_SIGNALS` is exactly
`requested_effect | explicit_capability`. Each fact has a unique `signalRef`
and non-empty evidence. `requested_effect` requires exactly one
`RoutingStandardEffectId`; `explicit_capability` requires exactly one
`RoutingCapabilityId` and `required | optional`. Discriminator-inapplicable
fields are forbidden.

No input field may contain mode-owned `supportedCapabilities`, allowlists,
owner decisions, evidence tiers, pattern/coordinator/surface/provider/model,
gate/budget/binding/claim, raw prompt, legacy route, or effective envelope.
Mode, purpose, workstream, profile, and provider values cannot branch this
policy.

Empty signals return an atomic `require_context` with
`missingContextKinds: [capability_request_signals]` and no requests. A non-empty
`completion`-only set resolves to no requests because completion remains an
effect decision.

Reuse the established Phase 1 safety contract: exact plain records, dense
canonical arrays, no accessors/symbols/custom prototypes/cycles/extra fields,
no replayable authority, no input mutation, refs at most 256 characters, at
most 64 signals or refs, scan depth 32, and at most 4,096 inspected entries.

## Exhaustive Effect Mapping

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
`pr_integrate`—enter only through explicit request facts. This table is a
prerequisite request mapping, never an allowlist or grant.

## Exact Result And Error Contract

A resolved result contains `status: resolved`, both identities, canonically
ordered `capabilityRequests`, sorted/deduplicated `selectionEvidenceRefs`, and
`authorityEffect: none`. Order follows `ROUTING_CAPABILITY_IDS`, not input or
locale. Duplicate facts merge; `required` dominates `optional`; every
contributing evidence ref remains attributable.

An unresolved result contains the identities, `status: unresolved`, no partial
requests, sorted evidence, `missingContextKinds:
[capability_request_signals]`, `unresolvedOutcome: require_context`, and
`authorityEffect: none`.

Malformed material throws `CapabilityRequestDerivationError` with
`wouldBlock: true` and exactly one of `material_invalid`, `ref_invalid`,
`duplicate_ref`, `effect_invalid`, `capability_invalid`, `evidence_empty`, or
`replayable_authority_material`. `completion` is the sole deliberate
no-capability mapping. Results are deeply frozen, deterministic, and leave
inputs unchanged.

## Exact Source And Effect Boundary

Only an accepted generator may modify:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/capability-request-derivation-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-capability-request-derivation-policy.test.ts
```

All Phase 1A–1D sources/tests, `routing-domain-contract.ts`,
`routing-vocabulary.ts`, package exports, catalogs/fixtures, application,
adapters, composition, runtime consumers, persistence, and schemas are
read-only. The barrel is the sole overlap risk. Public/runtime/schema/Gateway/
Conversation/provider/model/mode/pattern/effect/authority behavior is
unchanged. A fourth path or shared-contract change returns to readiness.

## Profile Instantiation

- Instance prefix: `issue42.phase1e`
- Composition:
  `issue42.phase1e.composition.pipeline-generator-validator-v1`
- Bindings / assignments:
  - `issue42.phase1e.binding.context-curator` /
    `issue42.phase1e.assignment.context-curator`;
  - `issue42.phase1e.binding.runtime-domain-lead` /
    `issue42.phase1e.assignment.runtime-domain-lead`;
  - `issue42.phase1e.binding.contract-validator` /
    `issue42.phase1e.assignment.contract-validator`;
  - `issue42.phase1e.binding.integration-owner` /
    `issue42.phase1e.assignment.integration-owner`.
- Capsules: `issue42.phase1e.context-capsule.<role>.v1`
- A2A policies: `issue42.phase1e.a2a.<edge-key>.v1`
- Handoffs: `issue42.phase1e.handoff.<edge-key>.v1`
- Claims:
  - `issue42.phase1e.claim.capability-request-derivation-policy`;
  - `issue42.phase1e.claim.execution-routing-index`;
  - `issue42.phase1e.claim.capability-request-derivation-policy-test`.
- Checkpoint / recovery / delivery:
  `issue42.phase1e.checkpoint-policy.v1`,
  `issue42.phase1e.recovery-policy.v1`, and
  `issue42.phase1e.delivery.pipeline.v1`.
- Canonical output destinations:
  `assignment:<assignment-id>:output`, the three claimed source paths, exact
  handoff/verdict refs, one implementation commit, and one delivery ref.
- Profile overrides: none.

All binding sources, authority, delegation, budgets, exact A2A response fields,
edge interruption contracts, handoff causality, claim state machine, delivery
aggregation/recovery/metrics, checkpoint, backpressure, provenance, retry, and
commit rules inherit the execution profile without restatement.

If the accepted delivery output is promoted into the tracked `delivery/`
document, bind `issue42.phase1e.binding.document-integration-owner` /
`issue42.phase1e.assignment.document-integration-owner` from
`artifacts/agents/agent-operation/agents/document-integration-owner.yaml`. It
receives no source claim or content-edit authority and may acquire only the
exact delivery-document target claim after the runtime revision and handoff are
accepted. It then applies the common copy-to-sibling, digest, atomic-rename,
validation, commit, and release contract.

## Validation Delta

Focused command adds the new test to the existing 113-test Phase 1A–1D suite:

```sh
npm --prefix apps/components/core-domain/agent-runtime exec vitest run test/execution-routing-domain-contract.test.ts test/execution-routing-operating-shape-selection-policy.test.ts test/execution-routing-purpose-workstream-derivation-policy.test.ts test/execution-routing-request-slice-decomposition-policy.test.ts test/execution-routing-capability-request-derivation-policy.test.ts
```

Then run Agent Runtime typecheck/full tests, AI execution and composition
checks, readiness v2, routing corpus/parity, strict loop/link/registry checks,
root typecheck, and fitness under Node `22.23.1`/npm `10.9.8`.

Tests cover all 16 capability ids and 10 effects; completion-only; explicit
required/optional facts; required dominance; canonical ordering/evidence union;
empty/unknown/ambiguous/adversarial material; all six modes and patterns being
irrelevant; replayable authority/accessor/sparse/extra-property rejection;
atomic unresolved; deep freeze; repeatability; and non-mutation.

## Stop And Completion

Stop on mode/profile/purpose/workstream/pattern/model/provider/prompt or legacy
capability authority; allow/deny/degrade/grant; owner/evidence/effective policy;
ambiguous mapping; fourth path; public/runtime/schema/cross-module effect;
unsafe/mutable/partial output; stale profile/capsule/digest/capability;
overlapping or partial claims; missing causal handoff; dependent validator;
integration content edit; second correction; or failed accepted validation.

Completion requires fresh E4, explicit profile/session/tool/base/claim
activation, exact three-path implementation, independent digest acceptance,
atomic transfer, no-content-edit integration, full validation, implementation
commit, delivery, claim release, projection reconciliation, and user summary.
No individual checkpoint implies another.
