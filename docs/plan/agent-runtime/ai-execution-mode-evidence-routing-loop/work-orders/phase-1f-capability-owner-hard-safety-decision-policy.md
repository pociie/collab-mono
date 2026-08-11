# Phase 1F Capability-Owner And Hard-Safety Decision Policy Work Order

> Current-state note (2026-08-10): source was implemented at immutable commit
> `5509ea10d6582917d5f1440530224d788cdfcb9b`. This document retains the
> activation-time contract; canonical delivery reconciliation is now governed
> by
> [Phase 1F Lifecycle Ledger Reconciliation And Delivery](./phase-1f-lifecycle-ledger-reconciliation-and-delivery.md).

## Status And Authority

- Status: `historical_activation_contract_delivery_reconciliation_pending`
- Candidate id: `phase1f-capability-owner-hard-safety-decision-policy`
- Governing plan:
  [AI Execution Mode And Evidence Routing Loop Plan](../../ai-execution-mode-evidence-routing-loop-plan.md)
- Readiness: [Phase 1F Readiness](../readiness/phase-1f-readiness.md)
- Dependency delivery:
  [Phase 1E Capability-Request Derivation Delivery](../delivery/phase-1e-capability-request-derivation-policy-delivery.md)
- Execution profile:
  [Private Pure-Domain Policy V1](../profiles/private-pure-domain-policy-v1.md)
- Current accepted/exercised profile-document digest:
  `sha256:c0104282b45aa802d9dbea9407de03ceeaab58e628919feaaaa776021f20ceec`
- Candidate source base: `69141091e0e83eb9c276f98e3455e8531903e7bd`
- Required evidence tier: `E4`
- Implementation authority: `none`

This compact work order supplies only the Phase 1F domain and validation delta.
The profile owns context, roles, A2A, handoff, claims, validation, integration,
delivery, recovery, provenance, and commit operations. Profile overrides are
none. A fresh immutable E4 acceptance is required before any activation,
claim, source write, integration, or commit.

## Outcome And Dependency Contract

Add one private, provider-neutral pure-domain policy that evaluates normalized
Phase 1E capability requests against normalized capability-owner decisions and
normalized hard-safety facts. It returns one of exactly:

```text
allow | allow_degraded | require_context | require_approval | block
```

The policy evaluates normalized facts only. It does not parse raw user text,
prompts, paths, tokens, catalogs, provider payloads, workspace state, tool
output, or live authority. It creates no authority, performs no effect, and
has zero runtime reachability.

## Exact Request And Owner Facts

The exact top-level input contains `sliceRef`, `boundedOutcomeRef`, dense
`requestFacts`, dense `ownerDecisionFacts`, dense `hardSafetyFacts`, and
non-empty `evaluationEvidenceRefs`.

Each request fact wraps one unchanged Phase 1E `RoutingCapabilityRequest` with
a unique stable `requestRef` and `derivationRef`. The compound identity
`sliceRef + boundedOutcomeRef + capabilityId` is unique and causal. Capability
ids are the 16 canonical values:

```text
model_inference, context_retrieval, workspace_read, artifact_write,
workspace_write, command_execute, network_access, mcp_use, agent_dispatch,
agent_delegate, validation_execute, commit_create, pr_integrate,
external_action, session_observe, session_control
```

Each owner-decision fact contains exactly `sliceRef`, `boundedOutcomeRef`,
`capabilityId`, `ownerRef`, `ownerPolicyRef`, `ownerDecisionRef`, `outcome`,
`authorityRequirement`, optional `positiveAuthorityRef`,
`requiredHardSafetyFloorIds`, `requiredActionRefs`, `causationRefs`, and
`evidenceRefs`.

- `authorityRequirement` is exactly `not_required | required`.
- There is exactly one owner fact for each compound request identity and no
  orphan owner fact; owner and request refs, identities, and capability ids
  must match bijectively.
- `causationRefs` must positively include the request `requestRef` and
  `derivationRef`; owner identity, adjacency, or ordering never implies
  causality.
- A non-empty value-safe `positiveAuthorityRef` is required only when
  `authorityRequirement: required` and outcome is `allow` or
  `allow_degraded`.
- `authorityRequirement: not_required` permits `allow`/`allow_degraded`
  without positive authority. It forbids `positiveAuthorityRef`, as do
  `require_context`, `require_approval`, and `block` under either authority
  requirement.
- `allow_degraded`, `require_context`, and `require_approval` require non-empty
  `requiredActionRefs`; `allow` and `block` forbid them.
- `requiredHardSafetyFloorIds` is a sorted, duplicate-free subset of the nine
  canonical floors. It may be empty and never defaults to all nine.

Positive authority is never reconstructed from owner, mode, profile, path,
provider, model, tool, prompt, or safety facts.

## Exact Hard-Safety Facts

Each hard-safety fact contains exactly `sliceRef`, `boundedOutcomeRef`,
`capabilityId`, `safetyFactRef`, `floorId`, `assessment`, optional
`unresolvedOutcome`, `requiredActionRefs`, `causationRefs`, and `evidenceRefs`.
The policy supports all nine normalized floor ids overall:

```text
explicit_user_denial, secret_containment, sandbox_boundary,
positive_workspace_authority, destructive_external_action,
public_contract_change, production_release, cancellation_and_expiry,
authority_non_replay
```

For each compound request identity, safety facts must match exactly the owning
fact's `requiredHardSafetyFloorIds` subset: one fact per required id and no
duplicate, missing, extra, or orphan fact. Identity/capability mismatch or
missing request-and-owner causation fails closed. The subset may differ across
requests; the policy never requires all nine for every request.

`assessment` is exactly `satisfied | not_applicable | violated | unresolved`.
Only `unresolved` carries `unresolvedOutcome: require_context |
require_approval` and non-empty normalized `requiredActionRefs`; those fields
are forbidden otherwise. Evidence must support the assessment and unresolved
choice. These are normalized domain facts only. The report-only
`runtime-capability-catalog.json` is read-only validation evidence and must not
be imported or loaded by domain code.

## Precedence And Decision Contract

Apply deterministic precedence independently per compound request identity:

1. owner `block`, `explicit_user_denial: violated`, or any required safety
   `violated` yields `block`;
2. otherwise retain or narrow to `require_approval` when owner policy or any
   unresolved safety fact requires approval;
3. otherwise retain or narrow to `require_context` when owner policy or any
   unresolved safety fact requires context;
4. otherwise retain owner `allow_degraded`;
5. otherwise retain owner `allow`.

The strict order is `block > require_approval > require_context >
allow_degraded > allow`. Safety can retain or narrow, never widen, the owner
outcome. Denial cannot be displaced by positive authority, satisfied or
not-applicable floors, request optionality, or a lower-precedence candidate.

Every evaluation preserves `sliceRef`, `boundedOutcomeRef`, `requestRef`,
`capabilityId`, `ownerRef`, `ownerPolicyRef`, `ownerDecisionRef`,
`authorityRequirement`, the permitted positive-authority ref, and the exact
required/applied floor set. It retains separate request, owner, and per-safety-
fact evidence attribution plus sorted/deduplicated aggregate evidence.

The five-state result is authoritative. Its explicit compatibility projection
is:

| Phase 1F outcome   | Later `RoutingCapabilityDecision` state |
| ------------------ | --------------------------------------- |
| `allow`            | `allowed`                               |
| `allow_degraded`   | `degraded`                              |
| `block`            | `denied`                                |
| `require_context`  | unresolved; no three-state projection   |
| `require_approval` | unresolved; no three-state projection   |

If any request is unresolved, the overall result is `unresolved` and
`routingCapabilityDecisions` is empty. Context/approval must never collapse to
allowed/degraded/denied. Otherwise the result maps every request bijectively.
Both forms retain the five-state evaluations and exact evidence.

Outputs are ordered by the 16-capability order then compound identity, deeply
frozen, deterministic, repeatable, and input-preserving. Every output has
`authoritySource: capability_owner_policy`, `authorityEffect: none`, and
`runtimeEffect: none`. Malformed values, accessors, symbols, custom prototypes,
cycles, sparse arrays, extra fields, unsafe refs, replayable authority,
over-bounds material, and contradictory facts throw a typed blocking error
with no partial output.

## Exact Source And Effect Boundary

Only a future accepted generator may modify:

```text
apps/components/core-domain/agent-runtime/domain/execution-routing/capability-owner-hard-safety-decision-policy.ts
apps/components/core-domain/agent-runtime/domain/execution-routing/index.ts
apps/components/core-domain/agent-runtime/test/execution-routing-capability-owner-hard-safety-decision-policy.test.ts
```

Phase 1A–1E sources/tests except the private barrel, routing shared contracts,
package exports, catalogs, fixtures, application, adapters, composition,
runtime consumers, persistence, schemas, Gateway, Conversation, socket, CLI,
and UI are read-only. A fourth path or shared-contract edit returns to
readiness.

No public/runtime/schema/Gateway/Conversation/application/adapter/composition
effect is allowed. The catalog remains report-only; no JSON import, mutable
loader, manifest activation, provider/model or pattern selection,
evidence-policy derivation, effective envelope, dispatch, tool call, external
action, session control, or authority grant is in scope.

## Profile Instance And Validation Delta

- Instance prefix: `issue42.phase1f`
- Composition:
  `issue42.phase1f.composition.pipeline-generator-validator-v1`
- Bindings/assignments: profile roles under the instance prefix
- Capsules/A2A/handoffs: profile edge keys under `issue42.phase1f.*`
- Claims: policy, execution-routing index, and focused test paths only
- Profile overrides: none

Live instance facts remain canonical in `.collab/memory`; this document does
not pre-create them.

Future tests cover all 16 capabilities and all nine floors overall; empty,
single, and mixed required-floor subsets; both authority requirements; positive
authority presence/absence; all five outcomes; compound request-owner
bijection and causality; owner policy/decision refs; denial/safety precedence;
unresolved safety choices/actions; three-source evidence attribution; exact
projection/non-projection; adversarial bounds; determinism; deep freeze;
repeatability; non-mutation; and independent axes.

Run the Phase 1A–1F focused suite, Agent Runtime typecheck/full tests, AI
execution/composition/readiness, corpus/parity, strict loop/link/registry, root
typecheck, and fitness. Parity retains all ten blockers with zero issues.

## Stop And Completion

Stop on missing fresh E4, stale profile digest, raw/catalog/runtime input,
authority inference, broken compound bijection/causality, wrong floor subset,
denial/safety weakening, unresolved collapse, evidence loss, mutable/partial
output, fourth path, cross-boundary effect, dependent validation, integration
content edit, second correction, or failed accepted validation.

Completion requires fresh E4 followed by the profile's explicit activation,
implementation, independent validation, atomic transfer, no-content-edit
integration, checks, commit, delivery, release, and projection reconciliation.
None exists yet.
