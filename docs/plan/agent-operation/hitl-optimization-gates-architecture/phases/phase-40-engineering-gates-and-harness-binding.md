# Phase 40: Engineering Gate Contract And Harness Binding

- Phase ID: `hitl-optimization-gates-phase-40`
- Plan status: `planned`
- Plan ref: `hitl-optimization-gates-architecture@9`
- Phase revision: `4`
- Owner: `engineering-gate and harness-contract owner`
- Predecessor phase: `hitl-optimization-gates-phase-30`
- Successor phase: `hitl-optimization-gates-phase-50`
- Canonical state ref: `.collab/memory/hitl-optimization-gates-architecture/phase-40/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Implement a generic report-only engineering gate contract and compatibility
adapters that preserve the separation among hook, check, rubric, gate, gate
set, orchestrator, HITL, decision receipt, direct-successor activation,
postcondition, exception and settlement. Express provider-neutral workflow-edge
bindings, named gate sets, dependencies/composition, ordering/priority,
resource fences, durable hold/resume, progressive waves and postconditions
across six modes, agent architectures and component boundaries without making
scheduling or routing into authority.

## Entry Gate

Phase 30 is accepted and settled. The selected transition binds the exact HITL
and optimization candidates, harness hook and phase acceptance owners,
instruction/effect admission, source-control and provenance references, loop
governance, accepted gate-pattern knowledge, and a report-only enforcement
fence.

## Inputs And Evidence

- accepted Phase 20/30 candidates and limitations;
- gate/harness knowledge and official/local sources;
- accepted component inventory and Phase 10 gate-fragment disposition;
- harness PreHook/PostHook contract and entrypoints;
- phase acceptance, workflow-pattern, routing and direct-successor semantics;
- engineering rubric, typed HITL, instruction/effect admission, operational
  observability, source-control integration and provenance/artifact validation;
- assurance authority/control transition and reviewer competence owners;
- Azure check category/order/lock, Argo phase/wave/health, GitHub environment/
  resource protection, SLSA VSA, Kubernetes admission, Microsoft agent-workflow
  edge/checkpoint/HITL, Temporal durable wait/resume and STPA timing evidence;
- representative allow, deny, unknown, unavailable, stale, exception, HITL,
  correction, edge/set/order/lock, uncertain-effect and settlement scenarios.

## Owned Scope

Gate core governance, definition/binding/set/envelope schemas, semantic
checker, examples, mutation fixtures/tests, gate registry and dependency
topology, applicability/composition/order/priority semantics, activation fence,
exception/break-glass records, harness/workflow/specialized-gate adapter
interfaces, six-mode/agent-pattern mappings, report-only observation,
registries/relationships, and report/knowledge updates.

## Non-Scope

No GitHub ruleset/branch/environment mutation, CI workflow, deployment/admission
webhook, Orca/Codex approval configuration, actual gate resolution, phase
advance, runtime adapter activation, provider state normalization to Boolean,
protected resource acquisition, or hard enforcement promotion. No central
policy authority or live workflow scheduling change.

## Allowed Task Kinds

Schema/checker/test implementation, provider-neutral adapter contracts,
representative local compatibility fixtures, report-only observation mapping,
documentation/index integration, and focused validation.

## Execution Contract

1. Define independent axes: lifecycle placement, controlled edge/resource/
   effect, subject, evaluator, authority, applicability, composition, failure,
   enforcement and lifetime.
2. Define `gateDefinition` and `gateBinding` with exact candidate/digest,
   base/environment, policy/rubric, evidence/freshness, evaluator, authority,
   expiry, mode/pattern/component/lifecycle/risk/effect tier, decision,
   controlled target, invalidation and reconciliation.
3. Preserve `unresolved`, `open`, `closed`, `held`, `routed_to_hitl`, `expired`,
   `unavailable` and `not_applicable` without early Boolean collapse.
4. Make fail-closed, hold/escalate, limited fail-open-with-audit and
   not-applicable explicit and owner-selected.
5. Build an acyclic `gateSetDefinition`. Use mandatory `all_of`, lifecycle
   `ordered`, policy-qualified equivalent `any_of`, policy-owned quorum with
   independence/dissent/tie semantics, and progressive waves; reject cycles,
   missing dependencies, arbitrary bypass and correlated evidence double count.
6. Separate `dependencyOrder`, `evaluationOrder`, `schedulePriority` and
   `conflictPrecedence`. Reject priority-over-mandatory-deny/authority/expiry/
   lock and array-order policy.
7. Define safe short-circuiting: terminal mandatory denial may avoid later
   cost, but every unevaluated member and lost diagnostic coverage is recorded.
8. Map edge guard, stage entry, phase exit, fan-out/fan-in, resource fence,
   effect commit, HITL hold/resume, progressive wave, postcondition,
   reconciliation and shadow/report-only placements.
9. Map PreHook recommendation and PostHook evidence without granting them gate
   or effect authority.
10. Map typed HITL responses to the exact pending gate member/candidate and
    re-evaluate; use a durable checkpoint/request/expiry/resume correlation and
    never open unrelated successors.
11. Adapt phase acceptance and at least one instruction/effect or artifact gate
    while retaining their canonical records and authority.
12. Re-read candidate/base/gate-set/policy/rubric/evidence/authority/environment/
    validity/dependencies/resource lock/settlement at activation; invalidate
    stale evaluations.
13. Keep evaluation, authority, activation and postcondition receipts separate;
    reconcile partial activation and failed postconditions before successors.
14. Define exception and break-glass envelopes with exact scope, compensating
    controls, expiry/revocation, usage, audit, review and recurrence. Timeout or
    unavailability never selects break-glass.
15. Map all six modes and pipeline, fan-out/fan-in, expert-pool,
    generator-validator, supervisor and hierarchical-delegation architectures
    to exact bindings and set composition without deriving authority from mode.
16. Cover resource-lock fairness, maximum wait, cancellation, deadlock and
    priority inversion; cover WIP/backpressure, bounded retry/idempotency,
    privacy, uncertain effects and settlement.
17. Add report-only promotion and optimization observations with exact join
    coverage. A metric or priority cannot mutate a gate/set state.

## Observation

Report applicable/evaluated/short-circuited coverage, member and aggregate
open/closed/held/unknown/unavailable/not-applicable distribution, stale receipt,
false allow/block, bypass, dependency/order violations, priority inversion,
gate/HITL/fan-in/lock latency, correction and exception recurrence,
break-glass use, recovery, partial activation, postcondition mismatch and
accepted-outcome coverage. Include `p50`/`p95`/`p99`/maximum,
oldest-held/queue-depth, gate-set critical-path share, lock wait/fairness and
not-evaluated member counts where supportable.

## Completion Contract

The checker rejects mismatched candidate/base/policy/rubric/evidence/authority,
implicit unavailable allow, expired/replayed receipt, unadmitted evaluator,
broad successor, hook/check/rubric/task completion as authority,
activation-without-open and settlement-from-activation. It also rejects
dependency cycles, missing edge binding, arbitrary `any_of`/quorum, stale fence,
correlated evidence reuse, priority-over-deny/authority/expiry/lock, unsafe
short-circuit coverage, later-wave activation after unhealthy predecessor,
stale HITL resume, expired/exhausted exception, unavailable-as-break-glass,
missing postcondition and uncontained partial activation. Representative
adapters preserve original records and every new gate/set remains report-only.

## Stop Conditions

Stop on specialized owner replacement, provider-state information loss, silent
default allow, missing failure/order/priority owner, prompt/model authority,
actual external/source-control/runtime mutation, protected-resource access,
hard enforcement, or repeated mutation escape. Also stop when scheduling
priority, pass count, node completion, missing binding, array order, quorum, or
unhealthy wave opens a successor contrary to a mandatory owner policy.

## HITL Conditions

Use the Phase 20 contract only for human-owned gate policy, exception, failure
mode, residual risk, order/conflict policy, hard-promotion choice, or exact
candidate acceptance. Gate unavailability alone does not manufacture human
authority. Keep the original member/set held until an exact typed decision is
verified, resumed and re-evaluated.

## Worker Settlement

Settle gate writer, adapter/fixture work, any independent validator, and
integration owner. Provider queries are read-only and receipts sanitized.
Uncertain effects require reconciliation even though this phase owns none.

## Validation

Run formatter/parser checks; schema/checker and stale/authority/failure tests;
DAG/cycle/applicability/composition/order/priority mutations; arbitrary
any-of/quorum/correlated-evidence tests; safe short-circuit coverage;
progressive-wave health and resource-lock fairness/inversion/deadlock tests;
activation-fence and four-receipt mutations; exception/break-glass/partial-
activation reconciliation; durable HITL request/resume; harness/phase/HITL/
instruction-or-artifact adapter fixtures; six-mode/six-pattern edge/set
coverage; report-only observation; privacy/redaction; loop-architecture checks;
and repository fitness for shared registry surfaces.

## Retry And Replan

At most two material corrections per fingerprint. Replan if provider semantics
cannot be preserved, a specialized gate needs a separate contract, an
order/priority/failure policy lacks an owner, or report-only observation cannot
avoid lifecycle mutation.

## Blocked External Policy

Unavailable provider workflow, source-control, artifact trust, deployment,
resource-lock or agent-runtime state is retained as an adapter limitation. It
cannot be treated as allow or used to claim live integration.

## Transition And Successor

Independent exact-candidate validation and owner acceptance may close Phase 40
for report-only scope. A separate transition may select Phase 50. No hard gate,
runtime hook, resource, source-control rule, or deployment admission is
activated.

## Rollback

Revert generic gate and adapter source while leaving existing specialized gates
unchanged. Preserve report-only observations and compatibility findings.

## Evidence

Retain schema/checker revisions, binding/set/owner matrix, mutation reports,
observation coverage, registry/DAG digest, order/priority/short-circuit/wave/
lock results, activation-fence and receipt-separation reports, exception/
break-glass/reconciliation evidence, provider limitations, six-mode/pattern
fixtures, privacy/redaction scan, exact candidate, validation, independent
review, acceptance and settlement refs.

## Outputs

- generic report-only gate governance and contract;
- gate definition/binding/set, DAG/composition/order/priority semantics;
- workflow placement, resource fence, durable HITL and progressive-wave model;
- activation fence and evaluation/authority/activation/postcondition receipts;
- typed exception, break-glass and partial-activation reconciliation model;
- six-mode/agent-pattern edge/set and failure fixtures;
- harness/HITL/phase/instruction-or-artifact adapter proofs;
- Phase 50 calibration packet and unresolved provider limitations.
