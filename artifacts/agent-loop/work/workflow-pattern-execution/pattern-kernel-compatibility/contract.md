# Workflow Pattern Registry Contract

## Purpose

This report-only package separates four responsibilities:

- `workflow-pattern-kernels.json` owns the closed six-pattern canonical kernel
  set and every descriptor needed to select, configure, validate, account for,
  and teach a kernel;
- `execution-strategies.json` federates provider/context adapters without
  turning them into patterns;
- `responsibility-profiles.json` stores reusable registered and third-party
  assignments against kernel-owned responsibility slots; late-bound dynamic
  assignments remain execution-record data rather than registry entries; and
- `delivery-adapters.json` resolves canonical delivery semantics and checked
  context extensions by parent chain.

All records have `authorityEffect: none`. Registration, schema validity, or
execution compatibility grants no phase, capability, authority, validation,
acceptance, delivery, integration, or settlement effect. Strategy and delivery
extensions may add evidence or strengthen constraints; they cannot weaken the
kernel invariants listed in `protectedInvariants`.

The six kernels are a closed owner-reviewed set for this framework revision.
They are not the global set of every workflow, provider, transport, model, or
context strategy. `moderated_debate` demonstrates a context delivery extension
over `generator_validator`; it is not a seventh kernel.
Independent one-round group consultation similarly extends
`fan_out_fan_in`, while iterative consultation extends the moderated
`generator_validator` adapter. Collaboration adapters bind a versioned
protocol schema and canonical structural example; round, speaker, termination,
quorum, and dissent semantics remain in that protocol instead of becoming
untyped adapter prose.

## Role Separation

Kernel owners define pattern invariants and responsibility slots. Strategy
owners define execution-surface evidence and budgets. Responsibility-profile
owners bind assignees at runtime or in reusable packages. Delivery-adapter
owners define candidate handoff semantics. None may assume the validation,
acceptance, integration, settlement, or authority owned elsewhere.
Active-owner transfer, synthesis-owner continuity, leader election, and
replicated control state are lifecycle or execution-strategy concerns. They are
not delivery adapters and cannot be inferred from collaboration agreement.

The Orca strategy evidence schema uses one `unitReceipts` row per execution
unit so Task, Dispatch, worker, terminal, claim, and lifecycle receipts remain
correlated. It does not replace the execution record's separate external
resource-universe declaration, validation evidence, delivery identity, or
settlement decision.

Strategy `fallback` remains an ordered pre-activation route. The separate
`runtimeTransition` descriptor can be `unsupported`, `report_only_candidate`,
or `qualified` and binds candidate kernel pairs, safe-point policies, and
qualification evidence. Only `qualified` plus current per-execution capability
evidence can participate in an authorized active-workflow transition. The
current provider strategies are not qualified. Portable work stealing is a
report-only scheduling candidate with its own snapshot, task-partition,
checkpoint, fencing, duplicate-suppression, and settlement evidence shape.

Contract Net and auction-consensus delivery adapters bind their typed
redistribution protocol records to `supervisor` and
`hierarchical_delegation`. They do not add workflow kernels and their allocation
agreement does not imply output validation, human acceptance, owner transfer,
or replicated-state consensus.

## Governance

Registry schemas and the semantic checker own local structural consistency.
The six-mode route owns mode and kernel selection; workflow-pattern execution
owns v2 record validation; runtimes own actual capabilities and effects.

## Guardrails

- Reject unknown kernels, provider-as-pattern identities, unresolved refs,
  duplicate strategy/profile/adapter IDs, repository-escaping refs, parent
  cycles, kernel/surface mismatch, and invariant weakening.
- Resolve every delivery adapter lineage as the exact ordered, acyclic
  child-to-root chain. Set membership is insufficient: a reordered child,
  baseline, and intermediate parent chain is invalid even when it names the
  same adapters. A child may narrow an `any` parent to one execution surface,
  but it cannot broaden or replace a restricted parent's surface.
- Interpret each kernel's output `requiredStates` as the exact categories that
  may make accounting complete. `classificationStates` supplies the closed
  classification vocabulary only when `classified` is one of those required
  categories; it does not independently make a classification complete.
- Model strategy fallback as ordered, kernel-scoped routes. Every route kernel
  must be supported by both source and target strategies, `never` has no
  routes, and the per-kernel fallback graph must be acyclic. Registration never
  implies that an unsupported kernel may be serialized or silently downgraded.
- Keep runtime transition separate from fallback. Reject unknown or unsupported
  target kernels, duplicate transition pairs, capability claims on an
  `unsupported` strategy, and `qualified` status without exact evidence.
- Resolve registered and third-party responsibility profiles to the exact
  registry source kind, kernel, slot set, and assignees without editing a
  kernel descriptor. Reject duplicate slot bindings. Dynamic profiles remain
  late-bound outside the registry and cannot collide with a registered profile
  ID; `resolutionSources` advertises the three consumer resolution paths, not
  three permissible stored profile kinds.
- Keep this package report-only until a separate promotion decision accepts
  stronger control.

## Guaranteed Local References

- `registries/workflow-pattern-kernels.json`
- `registries/execution-strategies.json`
- `registries/responsibility-profiles.json`
- `registries/delivery-adapters.json`
- `schemas/`
- `scripts/check_workflow_pattern_policies.cjs`

## Discovered Evidence

Current runtime capabilities, strategy availability, responsibility
assignments, provider receipts, candidate validation, acceptance, delivery, and
resource settlement are discovered per execution and are not guaranteed by
registration.

## Validation

Run:

```sh
node artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/scripts/check_workflow_pattern_policies.cjs --pretty
node --test artifacts/agent-loop/work/workflow-pattern-execution/pattern-kernel-compatibility/scripts/test_workflow_pattern_policies.cjs
```
