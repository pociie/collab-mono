# Phase 69B — Persistent Harbor Hub Queue And Revision Propagation

## Goal

Freeze the complete observed public Harbor Hub dataset inventory, distribute it
across five persistent logical lanes, and repeatedly invoke bounded
reward-guided Workflows without imposing a global round barrier. A lane that
settles one item proceeds directly to its next qualified item. A changed Loop
Architecture or reusable Artifact revision is adopted before that lane's next
dispatch, while an already-running item finishes under its frozen revision.

This phase does not claim that every Hub task has executed. Inventory,
qualification, execution, evaluation, improvement, and settlement are distinct
states. Provider cost, license, platform, credential, verifier, or model-effort
holds remain explicit queue evidence.

## Model And Ownership Policy

- the current-session orchestrator is the only tracked-source improvement
  owner;
- every Orca lane worker and every Harbor Subject or evaluator Agent uses
  `gpt-5.6-luna` with requested reasoning effort `max`;
- requested and effective model/effort are both fingerprinted; absence of an
  effective `max` receipt is typed unavailability, not a successful arm;
- each newly admitted Harbor Subject claim has an effective agent execution
  ceiling of `1800` seconds. The lane freezes the task-native timeout and the
  exact Harbor multiplier or override that produces `1800`; changing the
  ceiling creates a changed execution fingerprint and never rewrites or
  resumes a trial started under a shorter ceiling;
- workers write only assignment-specific Working Memory and generated evidence;
  they do not edit reusable source;
- independent validation remains separate from candidate generation and no
  reward grants acceptance, integration, or activation authority.

## Queue Shape

The mutable queue lives under the selected
`.collab/memory/prompt-driven-engineering-workset-evaluation/<run>/` namespace.
It has three document surfaces:

1. an append-only event stream containing inventory, qualification, claim,
   opaque terminal-receipt, revision, final-disposition, and settlement events;
2. a replaceable snapshot bound to the event cursor/head digest; and
3. one lane cursor and settlement record per logical worker.

`architecture-algorithm:persistent-work-queue-frontier` consumes the immutable
snapshot and emits report-only proposals. Before mutation,
`architecture-algorithm:atomic-lane-claim-admission` arbitrates concurrent
proposals, reserves active capacity, rejects stale revision/cursor/head
expectations, and emits the exact compare-and-swap precondition. The runtime
queue owner alone commits claims, appends events, replaces the snapshot,
refreshes lanes, and settles queue resources.

Before a completed lane can advance,
`architecture-algorithm:lane-settlement-normalization` binds the exact claim,
lane identity, queue event head, frozen framework revision, one portable
terminal-round receipt ref/digest, and resource-settlement refs. The receipt is
opaque to queue coordination. Requested/effective model and effort, rubric,
reward, Harbor parsing, Artifact lifecycle, Architecture, and Swarm evidence
are validated inside the lane-owned Workset Terminal Reward Round.

Apply the plan-wide
[default reusable operating structure](../01-default-reusable-operating-structure.md).
Also apply the plan-wide
[quality intervention and adaptive transition binding](../02-global-quality-intervention-and-adaptive-transition.md).
Phase 69B does not own its Agent Architecture, five-lane taxonomy, Agent Swarm,
configured twelve-Agent hierarchy ceiling, quality checkpoints, mode or
execution-shape transition, or work-reallocation semantics. This phase
specializes those defaults only with persistent queue, atomic claim, opaque
settlement, drain, and framework-revision propagation behavior.

Five lanes are logical persistent queue identities. The runtime records its
currently observed effective Agent capacity separately and maps it to the
declared roles. When effective capacity is below the selected topology size,
it rotates roles at settled boundaries without collapsing, renaming, or
omitting lane identity. Queue `maxConcurrency` is separately set to the
runtime-observed direct lane-claim capacity, bounded by five logical lanes; it
is not set to the twelve-Agent hierarchy ceiling. Harbor trial concurrency is
a third provider/resource decision and may increase only after CPU, memory,
provider-budget, credential, verifier, and settlement preflight.
Platform and every effective task, Agent, verifier, and step network policy
are qualified before environment construction. An unavailable `no-network` or
`allowlist` capability becomes a provider hold; it is never discovered only
after model admission or weakened to public networking.

## Five Logical Lanes

| Lane | Hub inventory shard                   | Primary stress perspective                                                                   |
| ---- | ------------------------------------- | -------------------------------------------------------------------------------------------- |
| 1    | pages 1 and 6 of the frozen inventory | communication, investigation, ambiguity, research, document topology                         |
| 2    | pages 2 and 7                         | single-task, least structure, backend, frontend, database, legacy                            |
| 3    | pages 3 and 8                         | iterative Loop, recovery, validation, ML, data, science                                      |
| 4    | pages 4 and 9                         | orchestration, Architecture-plus-Swarm, aggregation, dissent, reassignment, settlement       |
| 5    | pages 5 and 10                        | session control, multi-session/worktree continuity, reward-adversarial and platform behavior |

Page allocation is only the initial frozen-shard function. Stable dataset ids,
not page numbers, remain the queue identity after inventory. If Hub ordering or
count changes, create a successor inventory revision and reconcile added,
removed, or changed ids without rewriting prior events.

The lane table is not a routing oracle. Resolve the actual task prompt through
the native six-mode route before unit qualification. If that route is outside
the lane's selected stress slice, preserve the observation and return or hold
the item for a compatible claim before Oracle/model admission. Never force
`communication`, `loop`, or `orchestration` merely because the worker is named
lane 1, 3, or 4.

## Per-Item Lifecycle

Each queue item advances through:

```text
inventoried
  -> qualified | held | incompatible | unknown
  -> claimed
  -> one lane-owned Workset Terminal Reward Round
  -> opaque digest-bound terminal receipt
  -> settled
  -> next item on the same lane
```

The lane internally runs Working Memory, Workset Simulation, final independent
Engineering Evaluation, and one terminal reward. It owns every timely rubric
and dynamic Artifact decision needed by that invocation. The queue neither
replays those stages nor copies their internal fields. A settled finding may be
read directly by the current-session orchestrator; it does not reopen the item
or require another finding-selection component.

Before a successor can spend model tokens, it materializes the complete
six-mode × six-Architecture-pattern × all injected agreement-policy population
through `architecture-algorithm:execution-combination-space-materialization`.
Architecture-only and every injected reusable Swarm variant are separate arms.
Every arm receives `selected`, `eligible`, `rejected`, `not_applicable`, or
`require_context`; only a bounded selected comparison arm may proceed to
Harbor. Complete review is not execution evidence, and a generic Harbor Agent
does not prove that the represented Architecture or Swarm operated.
For a topology-bearing selected arm, model-token admission additionally
requires an exact candidate Architecture and coordination-policy match, the
exact optional Swarm match, and a digest-bound provider-neutral operation-
capability observation. A benchmark-only arm may still run for outcome
comparison, but its reward cannot fill Architecture, Swarm, or Subject-
operation dimensions.

The queue does not prescribe private reasoning or timely rubric intervention.
Those are lane-local Workflow responsibilities. Queue policy sees only the
opaque work ref before claim and the digest-bound terminal receipt after work.

Inside its terminal round, the lane evaluates whether an existing
reusable Artifact satisfies the exact workset obligation. A residual native
responsibility gap may create one run-private dynamic candidate only when a
boundary-specific rubric binds its parent Workflow/Architecture/Swarm,
allowed scope, source digests, qualification evidence, validity window,
expiry/invalidation conditions, validation/holdout plan, rollback plan, native
owner, and `report_only` promotion state. The lane records create, reuse,
reject, and compose dispositions. Post-execution classifies the candidate as
`retain_task_specific`, `propose_reusable`, `revise`, or `reject`; only the
current-session source owner may later change reusable source after independent
reward and holdout evidence.

## Orchestrator Improvement And Revision Propagation

The current-session orchestrator directly reads settled owner-routed findings.
It checks current-revision applicability, groups related evidence as part of
its own diagnosis, researches missing sources, selects a bounded native-owner
change, implements it, and runs deterministic plus relevant holdout checks. A
new framework fingerprint contains the exact changed Artifact, component,
algorithm, schema, rubric, reward, and checker digests.

There is no reusable Component whose purpose is to decide whether a finding is
"sufficient" for research or improvement. That judgment remains part of the
orchestrator's selected engineering Loop. Provider, Simulation-adapter,
environment, license, cost, or effective-effort gaps remain routed to their
native owners and are not converted into Loop Architecture defects. Historical
evidence proven resolved on the current revision receives a final resolved
disposition rather than reopening an equivalent patch. Unknown applicability
remains an explicit limitation.

This creates an asynchronous control cycle:

```text
settled lane terminal receipt(s)
  -> current-session orchestrator diagnosis and research
  -> bounded native-owner improvement
  -> deterministic validation and changed framework revision
  -> queue revision event
  -> idle lanes refresh before next claim
  -> active lanes finish current claim, refresh, and continue
```

The runtime queue owner still appends the revision event and applies the safe
adoption policy. Neither queue state nor a reward grants source-write,
acceptance, dispatch, or activation authority.

After every stored item has a final disposition, append those dispositions and
one queue-drained event without rewriting earlier events. Publish a closed
successor snapshot with no items or active claims. Preserve external holds and
evidence ceilings in the disposition manifest; an empty active queue is not a
claim that those external conditions were resolved.

After a change:

- idle lanes receive `refresh_before_next` and cannot claim an item bound to an
  older framework revision;
- working or settling lanes receive `finish_current_then_refresh`; their result
  remains evidence for the old revision;
- if another validated revision supersedes the pending refresh, the lane skips
  intermediate revisions and adopts the latest digest-bound revision before
  its next item;
- pending items are rematerialized or replaced by successor items before they
  become eligible;
- failed evidence is preserved; no queue event or result is rewritten;
- the first successor item for every affected gap is a changed-fingerprint
  comparison, not an equivalent retry.

## Reward And Rubric Feedback

Keep protected eligibility, named diagnostic dimensions, and optimization
direction separate. The root reward remains non-compensatory. Queue priority
may consume a separately produced diagnostic priority, but queue coordination
does not interpret reward semantics.

Add or revise a rubric criterion only when settled evidence identifies:

- a previously unobserved failure that a declared component responsibility
  should have prevented;
- a false allow, false hold, or missing abstention confirmed by an independent
  check;
- a timing gap where an existing criterion was applied after an irreversible
  aggregation, retry, or settlement decision; or
- a repeated evaluator disagreement that can be expressed using observable
  evidence without private chain-of-thought.

Every criterion revision records its owner, source evidence, protected or
diagnostic class, applicable event boundaries, validity window, calibration
population, false-allow/false-hold results, and rollback trigger.

## Round-10 r3 Five-Lane Source-Owner Fan-In

The five independently settled review lanes each materialized the complete
report-only boundary:

```text
6 routing modes
  x 6 Agentic Architecture patterns
  x 6 coordination policies
  x (Architecture-only + 3 injected reusable Swarms)
  = 864 arms
```

No review arm was token-admitted or operated. The full population therefore
proves classification coverage only. It does not prove Subject operation,
provider-effective `max`, verifier isolation, topology incremental value, or
holdout quality.

All five lanes independently reported the same reusable-source gap: the
effective-primary/segment mode boundary and the coverage, ambient,
Controller, and Subject topology identities were not bound by one exact
operation-handoff decision. The current-session orchestrator classified the
repeated cluster as a native source improvement for the
`agent-execution-topology-selection` owner. Provider timeout, malformed
redaction, effective-effort export, and provider/verifier isolation findings
remain routed to their provider or Simulation owners and are not converted
into Loop Architecture defects.

The bounded source-owner improvement is
`architecture-algorithm:subject-operation-scope-binding`. It:

- selects the exact effective-primary or segment scope without collapsing the
  outer and nested modes;
- emits `not_required` for no-topology modes instead of inventing an Agent
  Architecture or Swarm;
- admits only the exact content-bound Architecture, optional reusable Swarm,
  Workflow Pattern, and coordination policy selected for that scope;
- labels coverage as `coverage_stimulus_only`, ambient topology as
  `context_only`, and Controller topology as `control_plane_only`;
- fails closed on missing required identity or an upstream topology hold; and
- grants no actor, provider, phase, acceptance, settlement, or reward effect.

Default AI Execution Control now produces this binding for all six modes, and
the provider-neutral Workflow Pattern Execution Loop rejects a Subject
operation request that omits it or counts a non-Subject topology as Subject.
The `prompt-driven-subject-operation` Workflow exposes the binding as a
required operation input. Existing reusable Swarm descriptors remain
unchanged because the repeated evidence found an operation-scope composition
gap, not a descriptor-shape defect.

This fan-in closes the current-revision representational counterexample only.
The next Harbor successor must refresh to the changed framework fingerprint
and test at least one nested segment, one no-topology route, one
Architecture-only route, and one Architecture-plus-Swarm route. Phase
acceptance and reward improvement remain withheld until the changed successor
and untouched holdout settle.

## Round-10 r6 Successor Wave And r7 Native Improvement

The r6 successor wave rematerialized the complete 864-arm report-only
population in each of five Luna `max` lanes before selecting or holding one
bounded arm. This is complete combination review, not complete Hub execution.
The settled outcomes were:

| lane | bounded purpose                                                                       | Harbor outcome                                                                                                                 | reusable-source disposition                                                                                      |
| ---- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| 1    | nested communication/investigation reassessment inside an outer Loop                  | no task admitted; 58 unused inventory rows remained listing-only                                                               | outer Loop continuity preserved; no current-revision topology gap                                                |
| 2    | smallest Architecture-only single task                                                | provider/task qualification held before token admission                                                                        | no current-revision topology gap                                                                                 |
| 3    | Loop recovery on `factory-ai/2831b5-java7-rating-engine-repair`                       | recovered platform preflight; Oracle reward `1.0`; one Luna Subject ended `AgentTimeoutError` at 300 seconds with reward `0.0` | provider timeout and unavailable effective-effort evidence remain Simulation/provider concerns                   |
| 4    | orchestration plus fan-out/fan-in and the reusable component-algorithm-research Swarm | exact five-actor Subject scope materialized but no provider-qualified task; receipt remained `not_operated`                    | execution-only assertions on an honest `not_operated` receipt are routed to the Workflow Pattern Execution owner |
| 5    | session control with a nested engineering Loop                                        | no provider-qualified task admitted                                                                                            | no-topology outer scope and topology-bearing nested scope remained separate                                      |

The source owner then compared the five lane records with an independent
current-revision audit. Three related false-allow or state-loss defects were
eligible for one native r7 improvement:

1. multiple material research contributions could still select
   `investigation`, even though that mode owns one accountable contribution;
2. a no-topology mode could silently discard multi-contribution,
   dynamic-membership, or separable-role obligations; and
3. a topology-requirement `hold` with requirement `none` could be reduced to
   `not_required` during Subject scope binding.

The r7 decision chain now behaves as follows:

```text
multiple material research contributions
  -> orchestration candidate
  -> bounded investigation segments may still be composed

no-topology mode + contradictory structural obligation
  -> topologyRequirement: none
  -> status: hold
  -> explicit structural blockers

upstream topology hold
  -> exact Subject scope binding
  -> state: held / disposition: hold
  -> no invented Architecture or Swarm
```

This is a high-level boundary correction across execution routing, topology
requirement resolution, and Subject-operation scope binding. It does not move
Harbor Docker, timeout, verifier, or provider normalization into reusable Loop
Architecture. Exact unit and evaluation cases cover the new boundary, and the
next successor must adopt the r7 fingerprint before comparing route,
Architecture-only, and Architecture-plus-Swarm behavior. Reward improvement
and phase acceptance remain withheld until a changed successor and untouched
holdout settle.

## Acceptance

This phase is accepted only when:

1. the observed Hub inventory count and every dataset id are frozen with
   provider source, time, page, visibility, and task-count evidence;
2. every inventory item has exactly one logical lane and a typed qualification
   state;
3. five Luna `max` workers have effective model/effort launch receipts;
4. at least one settled lane advances to a successor item without waiting for
   all other lanes;
5. the queue frontier passes exact, repeated, immutable, order-invariant,
   schema, and negative-case evaluation;
6. lane settlement normalization passes the same deterministic evaluation and
   binds an opaque terminal receipt, resource settlement, and current versus
   stale framework revision without copying lane-local evaluation fields;
7. changed framework revision handling is demonstrated for idle and active
   lanes;
8. every dispatch carries only an opaque work ref and queue scheduling remains
   separate from rubric, reward, model-effort, Artifact, Architecture, and
   Swarm semantics;
9. all attempted provider resources and worker Dispatches are settled or
   explicitly retained with typed reason; and
10. no statement equates inventory, qualification, provider reward, worker
    completion, or file presence with full Hub execution or source acceptance.
11. every successor workset has complete combination-space coverage and every
    generated dynamic Artifact is boundary-admitted, run-private, expiring,
    validation-bound, and independently dispositioned.
12. concurrent claim proposals are deterministically fenced by exact queue
    revision, event cursor, event head, capacity, and lane/worker/item identity.
13. the current-session orchestrator directly disposes every settled finding;
    current-revision applicability prevents a resolved historical gap from
    reopening an equivalent improvement, and external limitations stay typed.
14. every Subject-operation handoff binds one exact effective-primary or
    segment route scope and explicitly excludes coverage, ambient, and
    Controller topology from Subject operation totals.
15. a drained queue preserves append-only history and final dispositions while
    the successor snapshot is closed with no items or active claims.
16. the reusable hierarchical Agent Architecture and Agent Swarm preserve five
    lane role identities, declare the twelve-Agent capacity envelope, validate
    an independent settlement role, and keep runtime-effective, queue-claim,
    and Harbor-provider concurrency distinct.
