# Engineering Gate Governance

## Purpose

This document defines engineering gates as provider-neutral control records
placed on workflow edges, protected resources, effects, and lifecycle
transitions. It covers gate definitions, bindings, named gate sets, ordering,
priority, evaluation, authority, activation, postconditions, exceptions, HITL
hold/resume, and reconciliation.

A gate is not a check, rubric, Hook receipt, task status, agent vote, or
Workflow node. A Gate definition may attach compatible native Gate Hooks by
ref without transferring its condition or decision to those Hooks. The first
implementation is `report_only`; it evaluates and explains without opening a
successor or performing an effect.

## Canonical Responsibility Split

| Component           | Owns                                                             | Must not own                              |
| ------------------- | ---------------------------------------------------------------- | ----------------------------------------- |
| check               | deterministic or model-backed evidence result                    | permission, approval, acceptance          |
| rubric              | criteria, anchors, applicability, aggregation support            | effect or successor                       |
| Gate Hook           | timing-bound recommendation or evidence receipt attached by ref  | Gate resolution, authority, or activation |
| gate definition     | reusable subject, evaluator, policy, failure, lifetime semantics | workflow placement                        |
| gate binding        | exact edge/resource/effect and applicability                     | member criterion authority                |
| gate set            | member topology, composition, order, aggregate disposition       | policy or human authority                 |
| orchestrator        | evaluation scheduling and evidence movement                      | policy, approval, acceptance              |
| HITL loop           | exact human-owned decision receipt                               | automatic gate opening                    |
| authority owner     | positive permission or bounded exception                         | evidence fabrication                      |
| activation owner    | exact direct-successor/effect activation                         | retroactive evaluation                    |
| postcondition owner | read-back, containment, reconciliation                           | prior authorization                       |

Existing phase acceptance, instruction/effect admission, source-control,
artifact trust, assurance transition, and provider policies remain specialized
owners. A generic gate references their records and does not replace them.

## Gate Definition And Binding

`gateDefinition` declares the reusable gate identity, subject class,
evaluator contract, policy/rubric refs, authority requirement, normalized
states, failure policy, evidence freshness, lifetime, exception policy, and
control strength.

`gateBinding` places one definition on an exact workflow edge, lifecycle
point, resource, or effect. It binds candidate/base/environment, mode, agent
pattern, component, risk/effect tier, applicability, controlled target,
direct successor, validity, and invalidation. Node completion, array position,
pass count, model output, or mode name does not create a binding.

## Normalized States

Preserve at least:

- `unresolved`: required facts or ownership are incomplete;
- `open`: evaluation and required authority support the bound target;
- `closed`: the bound target is denied;
- `held`: a declared dependency, decision, resource, or reconciliation is
  pending;
- `routed_to_hitl`: the original gate remains held while one exact human-owned
  decision is pending;
- `expired`: validity ended;
- `unavailable`: evaluator or required evidence cannot be obtained; and
- `not_applicable`: the applicability predicate is explicitly false.

Do not collapse these states to Boolean before the owning failure policy is
applied. Timeout or unavailable never becomes implicit open.

## Workflow Placement Patterns

| Placement                 | Controlled boundary               | Typical use                                 |
| ------------------------- | --------------------------------- | ------------------------------------------- |
| edge guard                | one stage-to-stage transition     | exact output-to-input admission             |
| stage entry               | all work entering a stage         | prerequisite evidence and ownership         |
| phase exit                | phase candidate to transition     | validation, acceptance, settlement          |
| fan-out lane              | one independent lane              | lane-specific capability or scope           |
| fan-in assurance          | aggregate contribution            | completeness, dissent, conflict             |
| resource fence            | protected resource acquisition    | locks, worktrees, capacity, credentials     |
| effect commit             | irreversible or external effect   | source, provider, deployment, data mutation |
| HITL hold/resume          | exact pending gate member         | human-owned decision and re-evaluation      |
| progressive wave          | ordered cohort or deployment wave | earlier-wave health before later wave       |
| postcondition             | effect read-back                  | containment and reconciliation              |
| continuous reconciliation | state convergence boundary        | drift and partial-effect handling           |
| shadow/report-only        | no controlled effect              | calibration and promotion evidence          |

## Named Gate Sets

A `gateSetDefinition` owns an acyclic member/dependency graph, applicability,
composition, ordering, failure, diagnostic coverage, aggregate state, and one
direct successor. Supported composition kinds are:

- mandatory `all_of`;
- lifecycle `ordered` with explicit dependencies;
- policy-qualified `any_of` only for declared equivalent alternatives;
- policy-owned `quorum` only with competence, independence, dissent, tie, and
  veto rules; and
- `progressive_wave` with health and rollback conditions before later waves.

Arbitrary pass counts, majority, score, or array order cannot open a mandatory
set. Correlated evidence must not be counted as independent members.

## Ordering And Priority

Keep four fields separate:

1. `dependencyOrder`: which member requires another member's terminal result;
2. `evaluationOrder`: deterministic order used to reduce cost or preserve
   lifecycle semantics;
3. `schedulePriority`: which ready evaluation receives capacity first; and
4. `conflictPrecedence`: which owning policy controls when dispositions
   conflict.

Priority is a scheduling hint. It never overrides a mandatory denial,
authority requirement, expiry, resource lock, dependency, or conflict
precedence. Safe short-circuiting may stop after a terminal mandatory denial,
but every unevaluated member and lost diagnostic coverage is retained.

## Evaluation, Authority, Activation, And Postcondition

Keep four receipts distinct:

- `gateEvaluationReceipt`: evaluator result for exact definition, binding,
  candidate, policy, rubric, evidence, and time;
- `gateAuthorityReceipt`: separately proven positive authority or bounded
  exception for the exact effect;
- `gateActivationReceipt`: the activation owner's exact direct-successor or
  effect attempt and read-back; and
- `gatePostconditionReceipt`: post-effect validation, containment, recovery,
  or reconciliation.

Immediately before activation, re-read candidate, base, gate-set, policy,
rubric, evidence, authority, environment, validity, dependencies, locks,
settlement, and exceptions. Drift makes the prior evaluation stale or held.
An open evaluation is not an activation, and activation success is not
postcondition success or settlement.

## Failure Policies

Every applicable member declares one owner-selected response:

- fail closed;
- hold and resolve context;
- hold and route a human-owned decision;
- limited fail open with audit only for explicitly non-protected evidence and
  a current authority decision; or
- not applicable with an exact predicate.

Unavailable, timeout, malformed output, stale receipt, policy conflict, and
unknown external effect remain typed. They do not select break-glass.

## HITL Hold And Resume

When policy assigns a material decision to a human, bind the HITL request to
one exact gate member, set, candidate, authority, effect, expiry, and resume
correlation. Preserve a durable checkpoint. The gate remains `held` or
`routed_to_hitl`. After a valid decision, re-evaluate all invalidated facts;
never replay the response to an unrelated successor or a changed candidate.

## Resource Fences And Progressive Waves

Resource gates define acquisition identity, owner, capacity, fairness,
maximum wait, cancellation, expiry, release, deadlock detection, and priority
inversion handling. A lock receipt is not policy authority.

Progressive waves declare exact membership, predecessor health, observation
window, rollback/containment, and later-wave hold semantics. The first
unhealthy or unresolved wave stops later waves until an authorized recovery
decision and fresh evidence exist.

## Exceptions And Break-Glass

An exception records original gate/member, scope, candidate/effect, authority,
rationale, compensating controls, evidence, expiry, revocation, usage,
post-use review, recurrence fingerprint, and reconciliation. It cannot alter
the base policy or become permanent by repetition.

Break-glass is a narrower emergency path with predefined authority,
containment, notification, audit, expiry, recovery, and post-use review. It is
never the automatic fallback for unavailable evaluation, timeout, priority,
or operator preference.

## Six-Mode And Agent-Pattern Mapping

Communication does not open effect edges. Investigation uses read/privacy
admission. Single-task mode uses pre-write, pre-tool, or delivery bindings.
Loop mode uses phase and HITL hold/resume bindings. Orchestration uses lane,
fan-in, integration, backpressure, and settlement sets. Session-control uses
exact-revision mutation gates.

Pipeline uses stage-entry sets. Fan-out/fan-in uses lane and aggregate sets.
Expert-pool separates capability admission from output acceptance.
Generator-validator binds each validation to one attempt. Supervisor uses WIP
and resource fences. Hierarchy composes subtree and parent receipts. No mode,
pattern, agent count, vote, or priority creates authority.

## Observation And Promotion

Report applicable, evaluated, short-circuited, unevaluated, open, closed,
held, unavailable, stale, false allow/block, bypass, dependency/order
violation, priority inversion, gate/HITL/fan-in/lock latency, oldest held,
queue depth, exception recurrence, partial activation, postcondition failure,
recovery, and accepted-outcome coverage. Metrics have `authorityEffect: none`.

Promotion from report-only to enforced requires stable contracts, provider
adapter parity, representative positive/negative/stale/unavailable/HITL/
exception/partial-effect cohorts, false allow/block review, lock/wave recovery,
independent validation, policy and effect-owner acceptance, migration,
observability, and rollback. Each specialized gate adopts separately.

## Stop Conditions

Stop or keep the target closed when definition, binding, member owner,
applicability, dependency, order, failure policy, authority, validity,
exception, lock, direct successor, postcondition, or reconciliation is missing
or conflicting. Stop when priority, pass count, node completion, unavailable
state, stale HITL receipt, unhealthy wave, or unreconciled partial activation
would open a successor.

## Related Contracts

- [Engineering Gate Contract](../../agent-loop/assessment/engineering-gate/contract.md)
- [Harness PreHook And PostHook Contract](../../loop-architecture/components/harness-engineering/references/harness-pre-post-hook-contract.md)
- [Phase Acceptance Gate Governance](../phase-acceptance/phase-acceptance-gate-governance.md)
- [Instruction Execution Admission Contract](../../agent-loop/assessment/engineering-gate/instruction-execution-admission/contract.md)
- [Human-In-The-Loop Decision Governance](../../agent-loop/work/human-decision/human-in-the-loop-governance.md)
- [Engineering Optimization Governance](../../agent-loop/improvement/engineering-optimization/engineering-optimization-governance.md)
- [Engineering Calibration And Independent Review Governance](../../agent-loop/assessment/engineering-calibration/engineering-calibration-and-review-governance.md)
