# Current-Structure Reusable Operating Binding

## Status And Scope

This is the plan-wide structural binding for
`prompt-driven-engineering-workset-evaluation`. It defines reusable
responsibilities, resolution order, and the default Harbor Hub campaign
envelope selected for this plan. It does not turn that campaign envelope into
an Agent Architecture, Agent Swarm, routing mode, or reusable framework
default.

Every new operation first uses the
[reusable plan operation extraction](03-reusable-plan-operation-extraction.md)
to bind current native owners. A phase-local structure remains historical until
the current execution-routing, topology-requirement, Workflow-pattern,
Architecture, Swarm, and coordination decisions select an equivalent shape
again.

Use this binding together with the plan-wide
[quality intervention and adaptive transition binding](02-global-quality-intervention-and-adaptive-transition.md).
This document owns the reusable operating responsibilities; the second owns
the observable correction and transition cycle.
Every operation also uses the
[domain/work-pattern rubric and Plugin operation binding](05-domain-work-pattern-rubric-and-plugin-operation.md)
to interpret task-domain meaning without expanding a pattern from a domain
label or copying semantic ownership into a Plugin.

## Selected Campaign Envelope

Every Harbor Hub full-inventory operation selected by this plan starts from
the following campaign envelope:

| Concern                            | Plan-selected value                                            |
| ---------------------------------- | -------------------------------------------------------------- |
| logical population lanes           | `5` neutral shards                                             |
| admitted Agent capacity            | maximum `12` across lane controllers and bounded nested actors |
| Harbor Subject model               | `gpt-5.6-luna`                                                 |
| requested reasoning effort         | `max`                                                          |
| effective per-task timeout ceiling | `3600` seconds                                                 |

The [current Harbor Hub five-shard operation](04-current-harbor-hub-five-shard-operation.md)
must bind this envelope through a fresh current operation resolution. A missing
or contradictory effective capability is `require_context` or an item-scoped
hold; it is not permission to silently lower the effort, timeout, lane count,
or population coverage. A successor operation may replace the envelope only
through an explicit plan amendment and a new digest-bound operation
resolution.

These values configure the outer evaluation campaign. They do not preselect a
task's six-mode route, Workflow Pattern, Subject topology, Agent Architecture,
Agent Swarm, coordination pattern, or provider concurrency. Each admitted task
still resolves those concerns from its own current work context.

## Reusable Responsibility Shape

An evaluation operation preserves these responsibilities without assuming how
many Agents will perform them:

1. bind the plan-derived objective and current source owners;
2. route every bounded requirement scope through the current six-mode policy;
3. resolve reusable Artifact coverage and residual gaps;
4. apply the staged domain/work-pattern rubric and project contribution,
   dependency, ownership, validation, agreement, recovery, and existing
   structure coverage;
5. select the simplest compatible Workflow Pattern;
6. determine whether a separate Subject topology is required;
7. select and coordinate an eligible Agent Architecture and optional Agent
   Swarm only when required;
8. operate the provider-neutral Workset lifecycle;
9. validate domain invariants, outcome, and architecture evidence
   independently; and
10. settle resources and route findings to current native owners.

These are semantic responsibilities, not fixed roles. One Agent may perform
several compatible serial responsibilities. Several independent contributors
may require an eligible multi-contribution Architecture. The number of workers,
terminals, queue shards, or provider jobs never selects the mode or topology.

## Current Native Resolution Chain

Resolve the current structure in this order:

```text
reusable plan operation resolution
  -> current pre-route workflow resolution
  -> requirement-scoped context adaptation when an in-flight requirement exists
  -> execution routing per bounded scope or compound mode-journey projection
  -> Artifact reuse resolution
  -> rubric-bounded Work Pattern Context Resolution
  -> Workflow-pattern selection
  -> execution-topology requirement
  -> Agent Architecture and optional Agent Swarm selection
  -> pattern-specific coordination
  -> provider-neutral Simulation Loop
  -> independent Engineering Evaluation
  -> settlement and current-owner finding classification
```

The current canonical entrypoint is
`artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md`.
The `default-ai-execution-control` Composition owns Component order and
connections. Native Components own their decisions; functional Agent Loops own
operation and settlement.

`requirement-scoped-context-adaptation/v1` is owned by the Context Resolution
Loop and controls current/successor Projection lifetime. The
`compound-instruction-mode-journey/v1` algorithm is owned by Execution Routing
and emits ordered route scopes plus exact reasoning-envelope requirements. The
Composition exposes those results; only the owning Workflow sequences the
bounded invocations, branches, joins, recovery, and final settlement.

Routing does not select `fan_out_fan_in`, `hierarchical_delegation`, or another
pattern. The Agent Architecture layer must admit any currently supported
pattern and coordination policy that satisfies the bounded contribution and
operation evidence. A request for several independent expert results describes
a contribution obligation, not a hard-coded fan-in topology.

## Subject And Evaluation Separation

The outer evaluation operation does not force one Subject topology onto every
prompt.

- `communication`, `investigation`, and `session_control` normally remain
  no-separate-Subject-topology scopes unless a material transition changes the
  requirement;
- `single_task`, `loop`, and `orchestration` may resolve Architecture-only or
  Architecture-plus-Swarm shapes through current evidence;
- a lower-mode segment may support a higher outer objective without replacing
  its primary mode or completion obligation; and
- Controller, coverage, ambient runtime, provider, and evaluator actors are not
  counted as Subject actors.

A topology-bearing arm is eligible only after exact current route, topology
requirement, Workflow Pattern, Architecture, coordination policy, optional
Swarm, and operation-capability evidence are bound. A generic benchmark Agent
remains a valid baseline but cannot substantiate native Architecture or Swarm
operation.

The Workset sampling unit does not decide the Subject topology. One selected
provider task or one queue claim may still contain independent validation,
multiple specialist contributions, dependent handoffs, dynamic membership, or
multi-level delegation. Each claim therefore derives its contribution shape,
execution surface, responsibility classes, role count, validation obligation,
membership dynamics, and constraints from the exact task and workspace probe
before invoking `execution-topology-requirement-resolution`. A controller may
select no topology only from those semantic facts, never from task count.

The operation-capability evidence is not an ambient “runtime available” flag.
Before selection it is normalized as a
`subject-topology-operation-capability-qualification/v1` bound to the current
request and adapter digest. Each qualified binding names the exact mode,
Workflow Pattern, coordination policy, Architecture, optional Swarm, and
evidence refs. After execution, the native Subject-operation receipt remains a
separate proof. Qualification permits selection; it does not prove that the
selected topology actually ran.

## Capacity And Scheduling

Every operation keeps these values independent:

1. configured capacity of the currently selected Agent Swarm, if any;
2. runtime-effective Agent capacity;
3. work-claim or queue concurrency, when a queue is selected; and
4. provider trial concurrency.

For this selected plan, the Harbor Hub campaign defaults are five logical
lanes, a twelve-Agent admitted-capacity ceiling, `gpt-5.6-luna` with requested
effort `max`, and a 3600-second effective per-task timeout ceiling. A current
operation resolution must freeze their requested and effective forms after
capability and cost preflight. The five lanes are scheduling partitions, not
semantic roles, and the twelve-Agent value is a ceiling rather than a demand
to create twelve simultaneous actors.

When effective capacity is below the selected role count, use the selected
coordination and settlement policy to serialize, rotate, hold, or reallocate
work. Do not merge or silently drop semantic responsibilities merely to match
the available terminals.

An unchanged-failure policy always binds its scope explicitly. The narrow
default identity is the same work item, capability fingerprint, and framework
revision. Its terminal receipt leaves distinct pending items claimable. A
broader lane or population hold is admissible only when separately observed
evidence proves that all items in that scope depend on the same failed
precondition; one provider observation cannot supply that proof.

The framework revision is not only a human-readable label. Before a new claim
and at each safe lane boundary, Work Queue Coordination compares the frozen
allow-listed source-set digest with a fresh observation. Drift forbids a new
dispatch. When drift appears while an external provider operation is running,
the lane observes exact terminal process settlement first, treats evidence
that spans the two source revisions as inadmissible, and retries the item under
the changed revision. A successful provider exit cannot compensate for a
cross-revision evidence boundary.

Queue disposition and execution completion are distinct. A held item that did
not start preserves its exact wake condition and remains outside execution-
complete accounting. Frontier and convergence resolution also require a fresh
resource observation bound to the current queue revision, event cursor, and
event-head digest; active or running provider work makes an older settlement
snapshot stale.

## Historical Phase Relationship

Phase documents show how capabilities were introduced and what evidence was
observed at that revision. They do not form the default execution structure.

- Phase 69B owns the historical experiment that first exercised its persistent
  queue specialization. Its document is evidence, not the source of the
  current campaign envelope.
- The plan-wide binding and the selected current-operation document now own the
  five-lane, twelve-Agent-ceiling, Luna-max, and 3600-second campaign request.
- A new operation may select a queue or an equivalent Architecture again, but
  only from current native owners and current capability evidence.
- No phase transition record is required to produce the report-only reusable
  operation resolution. Material execution and source effects still require
  their ordinary readiness, capability, ownership, effect, admission, and
  settlement decisions.

## Validation

Validate the current Components and Composition rather than a copied phase
topology:

```sh
python3 artifacts/loop-architecture/components/spec/tools/evaluate_component_algorithms.py

node artifacts/loop-architecture/components/spec/scripts/check_loop_architecture_components.cjs

node artifacts/loop-architecture/compositions/spec/scripts/check_loop_architecture_compositions.cjs

python3 artifacts/agent-loop/document/plan-execution-readiness/reusable-operation-extraction/scripts/test_resolve_reusable_plan_operation.py
```
