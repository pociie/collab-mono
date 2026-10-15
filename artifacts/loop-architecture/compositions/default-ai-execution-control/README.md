# Default AI Execution Control Composition

## Responsibility

This unit is the report-only high-level controller Workflow for one
prompt-derived request. It assembles independently owned Loop Architecture
components and reusable artifacts; it does not become the semantic owner of
the prompt, functional requirements, Agent roles, Swarm members, Gate policy,
provider facts, runtime assignment, or execution evidence.

## Assembly Flow

```text
user/software-Agent/human-Agent message
  -> Requirement Context Handoff Meta Loop
       -> receiver-produced interpretation and alignment decision
       -> semantic-context-fidelity Gate
       -> resolved requirement-context decision digest

compound-work-request typed obligations
  -> ordered mode-journey decision
  -> owning Workflow expands each selected scope into one bounded invocation

prompt-work-request/v2 engineering context + artifact-candidate-projection/v2
  + rubric-bounded work-pattern-assessment
  + absent-or-exact mode-user-support-delivery-binding/v1
  + immutable workflow-execution-snapshot when an execution stage is eligible
  -> route-decision
  -> execution-plan-admission decision
       -> loop | orchestration: exact roadmap, executable phase, readiness review, revision, and digests
       -> every other mode: explicit not-required
  -> mode-reasoning-control decision
       -> create | use | supersede | observe one Meta Loop envelope
       -> preserve exact support ref | digest | consumer binding | expiry
  -> artifact-reuse-plan
  -> work-pattern-context decision
       -> domain purpose, outcomes, invariants, collaborators, and unknowns
       -> contribution, dependency, ownership, validation, agreement, and recovery requirements
       -> existing-structure coverage | dynamic composition | bounded residual hypothesis
  -> phase-domain-expertise decision for loop | orchestration
       -> current domain questions and source evidence
       -> material contributions, dependencies, output contracts, and independent validation
       -> capability-evidenced expert roles, non-responsibilities, and one aggregation owner
  -> topology-requirement decision
       -> none | Architecture-only | Architecture-plus-Swarm
  -> conditional Agentic Architecture decision
       -> selected Workflow-pattern policy and coordination policy
  -> qualified reusable Agent Swarm candidate projection when required
  -> selected Agent Architecture and optional matching Agent Swarm
  -> Subject-operation scope binding
       -> effective-primary | segment
       -> coverage/ambient/Controller excluded | exact Subject candidate | not-required
  -> pattern-specific communication plan
  -> provider-neutral human communication projection
       -> normalized narrative
       -> plain-text | Markdown | semantic HTML views
       -> delivery, acknowledgement, alignment, application, verification, acceptance, ownership, and settlement kept distinct
  -> digest-bound bounded Swarm agreement when a Swarm is selected
  -> actual Swarm-operation decision when Architecture-plus-Swarm is required
       -> acknowledged runtime members and contribution packets
       -> attributed inter-Agent delivery and acknowledgement receipts
       -> independent validation, aggregation, dissent disposition, and settlement
       -> digest-bound agent-swarm-operation receipt
  -> delivery and settlement closure result
  -> Workflow ready frontier, holds, and convergence disposition
  -> material-change reassessment
  -> propagated-work understanding against current work-item state
       -> per-work-item impact and disposition
       -> affected Component closure
       -> conditional current-structure view
  -> compatible successor-topology and pending-work reallocation candidate
  -> component-successor | coordination-plan | Workflow-ready-frontier control
  -> propagation continuation
       -> qualified algorithm and complete input closure
       -> invoke | bounded retry | refresh | fallback | reconcile | fail fast
  -> provider-neutral runtime operation and receipt re-entry
  -> post-outcome domain/work-pattern observation
       -> responsibility-family classification
       -> existing coverage | task-local hypothesis | require-context
```

The final observational output is
`work-pattern-post-outcome-observation/v1`. It is supplied only after the
owning Workflow has settled provider, Subject, verifier, and outcome evidence.
The Composition exposes the evidence port but does not execute the assessor,
join independent Workset contexts, or promote a discovered pattern.

A compound user instruction is not collapsed into one blended route. The
Requirement Context Handoff Meta Loop first emits typed, ordered obligations
and isolated concern/context slices without retaining the raw prompt in
tracked artifacts. `execution-routing` consumes that exact decision digest,
then resolves every obligation against the evolving outer continuity and emits
one exact reasoning envelope requirement for each selected primary or nested
segment. The owning Workflow invokes this Composition once per eligible scope,
preserving holds and dependency order. Workflow branching, joins, parallel
readiness, and recovery remain outside routing.

The pre-route use is only one invocation of the semantic-boundary contract.
The same Meta Loop, receiver-understanding alignment algorithm, Gate, and Hook
run again at every direct or structured
Agent handoff, `human_agent` HITL exchange, contribution, aggregation input,
material change, and final response. They are not components of this
Composition and do not require its coordination stage.

User understanding is also an explicit typed edge rather than a generic
context ref. The Composition accepts `mode-user-support-delivery-binding/v1`,
passes it to Mode Reasoning Control, exposes the checker-validated binding, and
requires the downstream Mode Reasoning request/envelope to repeat the exact
consumer row. The binding keeps individual context and team shared context
separately sourced. A missing projection is explicit `null` at the Mode
Reasoning request boundary; a present, stale, consumer-mismatched, or changed
binding cannot be silently dropped or replaced.

The routing decision only makes stages eligible. All six modes receive an
explicit topology-requirement and Subject-operation scope disposition.
`communication`, `investigation`, and `session_control` resolve to a
`not_required` Subject binding rather than inheriting an ambient Controller or
coverage topology. `single_task`, `loop`, and `orchestration` resolve topology
need explicitly. A one-owner `single_task` or `loop` continues with `none`;
only observable static role separation activates Architecture selection, and
dynamic membership or `orchestration` activates Architecture-plus-Swarm
selection.

`loop` and `orchestration` also receive an exact plan-admission decision before
their phase/domain work is eligible. `loop` may retain one objective owner and
the least sufficient topology, but it cannot execute without the admitted
roadmap and current phase document. `orchestration` additionally requires a
qualified Agent Architecture, matching Agent Swarm, and a ready actual-
operation receipt. A selected pattern, Architecture, Swarm descriptor, or
coordination plan is pre-operation evidence only and cannot satisfy that
receipt.

## Domain Concern Model

The Composition exposes four cohesive concerns instead of asking consumers to
coordinate ten stage identities directly. The grouping changes navigation and
composition use; it does not merge Component contracts or transfer their
semantic ownership.

| Domain concern                         | Stages                                                                       | Stable responsibility                                                                                   |
| -------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| intent and reasoning control           | routing, plan admission, mode reasoning control                              | decide the bounded route, admit its exact plan/phase when required, and bind its reasoning lifecycle    |
| capability and work-pattern resolution | artifact reuse, work-pattern context                                         | resolve reusable coverage and project domain-grounded work-shape requirements                           |
| execution structure and coordination   | topology requirement, Agentic Architecture, topology selection, coordination | select the least execution structure and bind provider-neutral coordination and communication semantics |
| execution lifecycle and adaptation     | Workflow coordination, adaptive control                                      | interpret readiness and convergence, then derive a bounded successor after material change              |

Only stages selected by this Composition are eligible for a domain concern.
Task-specific extracted artifacts, generated run evidence, optional unselected
Components, and provider adapters remain with their native owners. A provider-
neutral communication projection may be used by the coordination concern,
while a provider-specific UI or transport mapping stays outside this
Composition until separately qualified and selected.

## Meaningful Observations

Use the generated reusable-artifact inventory for exact unit identity, owner,
scope, source digest, consumers, validation refs, and relationships. Use the
artifact portfolio and semantic consumer graph for bounded consumer,
dependency, owner-coverage, history, and closure observations. Treat file,
reference, change, and co-change counts as discovery signals only; they do not
prove reuse value, semantic cohesion, zero consumers, or eligibility to merge
or remove an Artifact.

For this Composition, the most useful stable observations are exact domain
stage coverage, duplicate or missing membership, active modes per stage,
typed inter-Component edges, native owner coverage, validation coverage, and
whether an Artifact is selected by the Composition. Runtime lineage,
accepted-outcome joins, and worktree settlement remain separate observations;
when unavailable, the disposition stays `require_context` rather than being
inferred from repository structure.

## Pre-Route Ownership Split

This Composition is the canonical owner of the order and connections across
the pre-route Components, not of their internal decisions:

| Stage                           | Component-owned result                                                                                                                                                                           | Composition-owned meaning                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| semantic boundary (external)    | resolved requirement-context digest, receiver-produced projection/alignment digest, and semantic-consumption Gate disposition                                                                    | required precondition, never a Composition-owned interpretation                                        |
| routing                         | one six-mode route or an ordered compound mode journey with explicit holds                                                                                                                       | first internal stage, bounded scope expansion, and mode-activation source                              |
| plan admission                  | exact selected plan, executable phase, readiness review, revision/digests, downstream evidence obligations, or explicit not-required                                                             | non-compensatory precondition for Loop and Orchestration material execution                            |
| mode reasoning control          | create, use, supersede, observe, or hold one Meta Loop envelope plus validate an exact user-support delivery binding                                                                             | bind exact route, mode-state, support digest, consumer, and expiry without selecting a model or effort |
| artifact reuse                  | compatible artifact refs and gaps                                                                                                                                                                | route-to-reuse connection                                                                              |
| work-pattern context            | rubric-bounded domain facts, plan-phase questions, material contributions, capability-evidenced expert roles, current-structure coverage, unknowns, conflicts, and a bounded residual hypothesis | joins plan, route, reuse, and domain evidence before topology and Pattern qualification                |
| topology requirement            | none, Architecture-only, or Architecture-plus-Swarm                                                                                                                                              | conditional activation source for topology stages                                                      |
| Agentic Architecture            | qualified Workflow pattern and coordination policy                                                                                                                                               | activation only for execution-bearing modes                                                            |
| topology selection              | compatible Architecture-only or Architecture-plus-Swarm topology                                                                                                                                 | input joins from route, reuse, and pattern results                                                     |
| Subject-operation scope binding | exact primary/segment binding and explicit coverage, ambient, Controller, and Subject dispositions                                                                                               | expose only the selected Subject candidate to the operation handoff                                    |
| coordination                    | pattern-specific plan, expert-role bindings, human communication projection, Swarm agreement, actual-operation evidence, closure, runtime evidence                                               | selected policy/topology connections plus proof that required Swarm contributions actually operated    |
| Workflow coordination           | ready frontier, holds, convergence disposition                                                                                                                                                   | exact topology binding or `not_required` interpretation                                                |
| adaptive control                | reassessment, work-item impact, conditional structure view, successor topology, work matching, portable next operation, qualified continuation, recovery, and receipt re-entry                   | successor-only resume and runtime-operation exposure                                                   |

`reassessment` is a successor-control edge, not a normal component edge. It
applies to all six modes and binds two distinct runtime-only inputs: the
execution-shape transition request and, only for a ready
Architecture-plus-Swarm shape, the topology-transition/work-reallocation
request. It also binds a work-change propagation request that compares the
changed work with the receiving environment's actual current work-item state.
That comparison derives the affected work, disposition, Component closure, and
conditional structure view before selecting a control surface. It does not
require a coordination plan or mailbox when a direct Component successor or
Workflow ready frontier is sufficient. The resulting successor is handed to
`artifacts/workflows/agentic-execution/prompt-driven-subject-operation/`;
adding a cyclic normal edge back into routing or Subject execution is
prohibited.

The separately bound propagation-continuation request consumes the receiver-
understanding alignment digest, candidate algorithm/input contracts, attempt
state, failure classification, and recovery policy. It emits no effect. A
runtime owner may invoke only the reported portable operation, then must return
the resulting receipt to propagation resolution.

Actual Workflow and Agent operation, delivery, acknowledgement, validation,
acceptance, and settlement effects remain outside this report-only Composition
with their native Loops, Workflows, Gates, Agents, and runtime adapters. The
Composition now consumes those runtime observations and deterministically
resolves whether required Swarm operation evidence is complete; the resulting
receipt reports evidence and grants no effect, acceptance, or settlement
authority. The provider-neutral operation handoff is assembled by
`artifacts/workflows/agentic-execution/prompt-driven-subject-operation/workflow.json`.
That Workflow first operates the native Mode-Aware Prompt Assistance Meta Loop,
then passes its validated envelope together with exact exposed decisions to
Workflow Pattern Execution. The Subject runtime instantiates and coordinates
selected reusable Agent profiles and returns content-bound packets and a v2
operation receipt. Evaluation Controllers and provider adapters only consume
and observe that receipt.

Composition operability is demonstrated separately by
`scripts/test_research_topology_operability.py`. It traverses the injected
research tuple through Pattern qualification, reusable Swarm extraction,
topology selection, coordination planning, coordination closure, and Workflow
frontier convergence. Memory binding and retained run evidence remain owned by
`artifacts/workflows/loop-assurance/memory-backed-composition-operability/` and
its observation Loop; this Composition does not store or reinterpret them.

Field-level examples for composing runtime-private instructions are in
`examples/plan-bound-loop-and-swarm-instruction-contracts.example.json`. They
state outcomes, evidence, constraints, non-goals, output contracts, retry
limits, material-change signals, and stop conditions without storing prompt
bodies or provider-specific commands. Pattern qualification counterexamples
are in
`../../components/agentic-architecture/examples/plan-bound-pattern-qualification.example.json`.

## Runtime Adapter Boundary

Before invoking a component algorithm, a runtime adapter must materialize its
complete normalized input:

1. retain the raw message only in runtime memory, invoke the Requirement
   Context Handoff Meta Loop, and bind its exact resolved decision digest and
   receiver-understanding alignment decision, and open semantic-context-
   fidelity Gate disposition;
2. derive the typed envelope in `schemas/prompt-work-request.v2.schema.json`
   from the resolved context slices, including the engineering objective,
   beneficiaries, quality scenarios, constraints, environment snapshot, and
   acceptance-evidence obligations; never parse the raw message inside
   routing;
3. resolve current routing facts without erasing missing, stale, or conflicting
   facts;
4. when one instruction contains multiple responsibilities, project typed
   obligations and dependency order to the compound journey input, then let
   the owning Workflow materialize one bounded scope per selected journey
   entry; never treat the journey as one merged mode or infer Workflow branches
   inside routing;
5. for `loop` or `orchestration`, materialize the selected roadmap, current
   executable phase document, readiness review, exact request revision, and
   content digests; run execution plan admission and stop on a missing, stale,
   blocked, or rescope-required binding; for every other mode preserve the
   explicit `not_required` result;
6. bind each exact route and mode-state revision plus the explicit absent-or-
   exact `mode-user-support-delivery-binding/v1` to the
   `mode-reasoning-control` decision; validate current objective, consumer,
   digest, expiry, individual/team scope, and minimum disclosure; invoke the
   Mode-Aware Prompt Assistance Meta Loop with the same binding when required,
   and keep the resulting prompt body, model choice, provider effort,
   transcript, and private reasoning runtime-private;
7. discover reusable candidates from each native family, run that family's
   qualification checker, and bind the resulting runtime-only
   `artifact-candidate-projection/v2` input with producer, revision, digest,
   observation/freshness, applicability, compatibility, invalidation, and
   qualification evidence;
8. apply the injected domain/work-pattern rubric only at its declared
   `semantic_facts`, `pre_topology_requirement`, `pre_subject_binding`, and
   `post_outcome_observation` stages; keep task-domain truth and task-local
   hypotheses in runtime evidence, then pass the normalized assessment through
   Work Pattern Context Resolution without treating a rubric score as a
   topology or promotion decision;
9. for `loop` or `orchestration`, map every plan-phase domain question to a
   material contribution, exact expected artifact kind, dependency, owner,
   validator, and aggregation contract; bind each expert role to current
   capability evidence, question context, output contracts, and explicit non-
   responsibilities; hold on uncovered questions, title-only expertise, stale
   or conflicting sources, dependency cycles, or missing aggregation;
10. materialize observable contribution shape, dependency and ownership,
    role separation, validation, agreement, recovery,
    dynamic membership, execution surface, and actual Architecture/Swarm
    operation capability; resolve the least topology requirement before
    Workflow-pattern qualification;
11. only for `architecture_and_swarm`, project native Agent Swarm descriptors
    with current availability and qualification evidence, then normalize the
    remaining candidates for topology selection;
12. load the selected Workflow-pattern policy, Agent Architecture, optional
    Agent Swarm, and coordination policy as one exact compatible tuple; when a
    Swarm is selected, project its pattern-local agreement policy with a
    normalized digest rather than inventing participants or thresholds; when a
    human-readable inter-Agent instruction, correction, or handoff is required,
    materialize the provider-neutral communication request and keep transport
    or UI mapping outside the Composition;
13. bind the exact effective-primary or segment scope, preserve coverage,
    ambient, and Controller identities as non-Subject scopes, and pass only a
    `ready` content-bound Subject topology to the operation Workflow;
14. materialize the bounded agreement snapshot with attributed decisions,
    evidence, dissent, timeout, and finite-round state; treat the resulting
    decision as aggregation eligibility only, never acceptance or authority;
15. when `architecture_and_swarm` is required, materialize actual acknowledged
    participants, plan/phase-bound contribution packets, independent validation
    records, communication delivery and acknowledgement receipts, aggregation
    evidence, dissent disposition, and member/resource settlement; accept only
    a ready `agent-swarm-operation-receipt/v1`, never selection metadata alone;
16. materialize the selected reusable Workflow graph and normalized node,
    topology-binding, acknowledgement, and settlement observations without
    rewriting its nodes or edges; and
17. hand the reasoning-control decision to the native Mode-Aware Prompt
    Assistance Meta Loop, and admit Subject execution only with its current,
    independently validated envelope;
18. hand the exposed route, plan-admission, reasoning-control, reasoning-envelope, reuse,
    work-pattern context, Pattern, topology, coordination, and Workflow
    decisions to the native
    Workflow Pattern Execution operation request; and
19. on a material change, invoke the Requirement Context Handoff Meta Loop for
    the changed message/boundary before routing or another subject consumes it;
    then materialize digest-bound execution-shape and optional
    topology-reallocation requests; materialize the exact propagated-work
    semantics, current work-item snapshot, declared relations, active Component
    set, qualified successor, selected control surface, and existing receipts
    as `work-change-propagation-request`; consume only qualified successor and
    propagation decisions; project the exact receiver-produced interpretation
    through the non-compensatory alignment rubric; then materialize candidate
    algorithms, required/available inputs, validation evidence, attempt state,
    failure class, replay safety, retry budgets, and one retry-layer owner as a
    `propagation-continuation-request`; invoke only its reported portable
    operation against a new successor Subject-operation Workflow revision;
20. on transient failure, use only a reported replay-safe bounded retry;
    refresh stale revisions, reconcile unknown/partial effects, select only a
    qualified fallback, and honor fast failure without adding a second retry
    layer; after success, re-enter the same propagation algorithm with
    a digest-bound structure-resolution, owner-acceptance, application,
    verification, or accepted-outcome receipt; never advance from delivery or
    worker completion alone; and
21. keep assignments, capabilities, provider handles, transport
    acknowledgements, and
    mutable evidence outside tracked composition source.

Repository presence is not runtime availability. A successful composition
check proves reference and topology consistency only.

The v1 request and projection schemas remain accepted compatibility inputs.
They do not make the new engineering-context or candidate-validity facts
optional for a v2 producer: missing, stale, conflicting, inapplicable, or
incompatible facts must remain explicit and resolve to `require_context`,
`hold`, or an unqualified candidate rather than being inferred.

## Reusable Artifact Handling

| Family      | Contribution to assembly                                       | Boundary kept by this composition                                   |
| ----------- | -------------------------------------------------------------- | ------------------------------------------------------------------- |
| Loop        | primary functional requirement, local lifecycle, ports         | bind by ref; do not copy requirement or stages                      |
| Workflow    | inter-Loop ordering, branches, joins, Gates, convergence       | reuse from `artifacts/workflows/**`; do not copy into the framework |
| Gate        | reusable transition/effect condition                           | bind by ref; evaluation is not approval                             |
| Agent       | stable responsibility and static Agent Architecture            | selection is not assignment or capability grant                     |
| Agent Swarm | bounded dynamic role operation over one Agent Architecture     | pair-check before coordination; no live worker state                |
| Knowledge   | contextual evidence, provenance, limitations                   | consuming owner evaluates freshness and conflicts                   |
| External    | sanitized provider/domain facts and refresh rules              | no credentials, mutable availability, handles, or effects           |
| Plugin      | qualified cross-owner capability packaging and host projection | preserve native owners; separately admit exact Tool and effects     |
| Skill       | bounded repeatable procedure for a Loop-owned capability gap   | procedure does not become requirement or policy owner               |
| Tool        | deterministic transformation or validation                     | invoke only through a separately admitted capability port           |
| MCP         | discoverable remote capability                                 | external facts, trust, permissions, and effects stay separate       |

Candidate discovery is distributed and descriptor-driven. The composition
declares family roots and handling rules, not a central catalog of units.
Every Knowledge page is normalized to candidate kind `knowledge`; its source
Knowledge type remains in `knowledgeMetadata`. A Knowledge candidate is
`qualified` only when it has a stable Knowledge ID, `current` source status,
matching content/candidate revisions, a content digest, current freshness,
applicable objective/environment evidence, compatible consumer contracts, and
explicit qualification evidence. Directory membership or a Markdown filename
is never sufficient qualification. The Knowledge Context contract at
`artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context/contract.md`
remains the semantic owner of task-purpose Knowledge projection; this
composition schema only normalizes a candidate view for reuse selection.

The exact Agent Architecture and Agent Swarm refs injected by this tracked
profile are bootstrapping defaults with
`candidateSetSemantics: non_exhaustive_snapshot`. They are revision-bound
examples of compatible source candidates, not the universe of discoverable
architectures or swarms; a producer may project additional qualified native
descriptors and must preserve unavailable, stale, or incompatible results.
`artifacts/workflows/**` may bind exact Pattern–coordination-policy–Architecture
tuples with an explicit topology requirement and an optional exact Swarm ref,
plus the required coordination, frontier, and transition outputs, to one Loop
node through `executionTopologyBindings`; that binding owns neither member
policy nor runtime assignment.

## Hold And Reassessment

Missing route facts or reusable coverage return `require_context`. No eligible
Agentic Architecture policy, unknown Swarm qualification, incompatible exact
topology, unresolved Workflow predecessor or join, or incomplete coordination
closure returns `hold`. Transition matching preserves in-flight work and holds
unmatched pending work rather than manufacturing capacity. Only a successor
revision with material changes may resume from the earliest affected component;
an unchanged blocker is not retried.

For `loop` and `orchestration`, missing or stale plan/phase bindings, an
unready readiness review, uncovered domain questions, title-only expert roles,
or unresolved source conflicts are non-compensatory holds. For
`orchestration`, missing actual participant acknowledgements, contribution
artifacts, communication receipts, independent validations, aggregation, or
settlement evidence also holds completion. Aggregate rubric scores, worker
counts, and passing schema checks cannot compensate for those gaps.
