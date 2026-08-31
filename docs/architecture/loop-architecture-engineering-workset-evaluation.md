# Loop Architecture Engineering Workset Evaluation

## Purpose

This document defines how to use AI-assisted engineering Worksets to reuse
existing `artifacts/**` and improve the quality of
`artifacts/loop-architecture/**`. The evaluation subject is not merely whether
a request receives one expected mode label. It is the complete,
evidence-preserving path from requirement discovery to an independently tested
Artifact improvement candidate:

```text
run-private user request fixture
  -> requirement and context discovery
  -> six-mode route and material-change transitions
  -> reasoning-control request
  -> Workflow and Agent Architecture selection
  -> optional Agent Swarm operation
  -> reusable Artifact discovery and composition
  -> isolated source change and deterministic validation
  -> holdout evaluation and improvement evidence
```

The design is an independent evaluation workstream. It does not extend,
replace, or change the phase state of any existing roadmap under
`docs/plan/**`.

## Corrected Evaluation Question

The primary question is:

> Given many realistic user requests, project contexts, document topologies,
> domains, tools, sessions, and worktree arrangements, can Loop Architecture
> discover the actual requirement, reuse the appropriate Artifact elements,
> choose and revise an appropriate operating shape, improve its own bounded
> source units, and expose enough evidence to evaluate routing, reasoning
> control, Workflow, Agent Architecture, Agent Swarm, reuse quality, and
> architectural quality independently?

The following are useful but insufficient by themselves:

- matching a pre-labelled mode;
- passing a Component schema checker;
- producing a deterministic candidate graph;
- describing an Agent Swarm without executing or settling it;
- passing a coding test without preserving the architecture decision trail;
- assigning one aggregate quality score to all dimensions.

## Existing Evidence And Its Limit

The existing routing acceptance corpus remains a small deterministic
conformance layer. The existing
`engineering-evaluation:loop-architecture-realizability/v1` profile remains
the semantic evaluation owner. Its current examples intentionally retain
representative prompt behavior as unavailable. Its product-runtime-handshake
criterion is outside this workstream and cannot be satisfied by these trials.

The new workset layer fills that evidence gap; it does not create a second
routing policy or evaluation owner.

The active Workset profile composes the existing reusable-Artifact,
Component-interoperability, algorithm-mechanism, decision-rubric and
six-mode-offline evaluation capabilities under the Engineering Evaluation
Loop. Phase 20 may add a bounded `loop-architecture-artifact-improvement`
profile there. It must not use product-runtime readiness as a success criterion
or redefine the existing realizability profile.

| Evidence layer                           | Purpose                                                              | Claim ceiling                         |
| ---------------------------------------- | -------------------------------------------------------------------- | ------------------------------------- |
| deterministic conformance corpus         | schema, exact route invariants, negative cases, stable replay        | source and contract coherence         |
| curated engineering workset              | human-reviewed requirements, document variation, architecture stress | controlled shadow behavior            |
| benchmark-derived and synthetic worksets | breadth, domain diversity, adversarial and compound cases            | population-bound comparative evidence |
| isolated Artifact shadow trials          | Artifact-aware agent, tools, source changes, worktrees, checks       | E3 shadow evidence only               |
| independently accepted outcomes          | consumer result, regression, correction, sustained benefit           | bounded effectiveness evidence        |

## Responsibility Boundaries

| Responsibility                                                    | Native owner                                                                              |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| reusable plan intent to current bounded operation resolution      | `artifacts/agent-loop/document/plan-execution-readiness/reusable-operation-extraction/**` |
| six-mode facts, blockers, route and reassessment                  | `artifacts/loop-architecture/components/execution-routing/**`                             |
| mode-to-execution-shape transition and earliest affected owner    | `artifacts/loop-architecture/components/adaptive-execution-control/**`                    |
| Workflow-pattern and Agent Architecture selection algorithms      | owning `artifacts/loop-architecture/components/**` units                                  |
| reusable Loop lifecycle and local ports                           | `artifacts/agent-loop/**`                                                                 |
| inter-Loop order, branching, joins, convergence                   | `artifacts/workflows/**`                                                                  |
| reusable Agent role and static architecture                       | `artifacts/agents/**`                                                                     |
| bounded dynamic membership, delegation and aggregation policy     | `artifacts/agent-swarms/**`                                                               |
| workset rubric, method selection, reduction and evaluation report | `artifacts/agent-loop/assessment/engineering-evaluation/**`                               |
| protected-gate-first Artifact reward decision                     | Engineering Evaluation `reward-evaluation.loop.yaml`                                      |
| bounded evidence-guided native-owner improvement decision         | Engineering Optimization `evaluation-guided-improvement.loop.yaml`                        |
| Workset provider/platform qualification and trial lifecycle       | `artifacts/agent-loop/assessment/engineering-workset-simulation/**`                       |
| provider-specific task translation and execution mechanics        | Simulation Loop `adapters/<provider>/**`                                                  |
| framework facts and applicability limits                          | `artifacts/knowledge/**` and qualified external capability evidence                       |
| generated trial evidence                                          | `.collab/artifacts/<work>/<run>/**`                                                       |
| mutable run state, credentials, raw prompts and transcripts       | runtime-private storage, never tracked source artifacts                                   |

Harbor, Reward Kit, Inspect AI, and OpenEvals are mechanisms. None of them owns
the meaning of a local mode, Workflow, Agent Architecture, Agent Swarm,
authority, effect, acceptance, or settlement.

## Explicit Non-Scope

This workstream does not change or require:

- `apps/components/core-domain/agent-runtime/**`;
- `apps/components/generic-sub-domain/chat-gateway/**`;
- product prompt ingress, conversation, session, or model-execution wiring;
- product runtime activation, effect execution, delivery, or acceptance; or
- a proof that Loop Architecture is already integrated into the product.

Harbor runs an isolated evaluation workspace. Its Artifact-aware agent reads
native descriptors, algorithms, tests, knowledge and checkers directly from a
frozen repository fixture. Any later product integration is a separate plan.

## Framework Composition

The minimum recommended arrangement is:

```text
whole-plan durable intent + bounded requested objectives
  -> current-source owner discovery
  -> phase-independent reusable operation resolution
  -> current pre-route and execution-shape resolution
  -> workset sources
  -> revision-bound Workset materializer
  -> Working Memory Loop namespace/cursor/retention binding
  -> Engineering Workset Simulation Loop
       -> Harbor task, sandbox, agent and trial execution adapter
  -> Artifact-aware evaluation agent
  -> reusable Artifact discovery and composition
  -> isolated Loop Architecture candidate change
  -> sanitized provider-neutral simulation evidence
  -> optional Inspect effort sweep / independent scorer
  -> optional OpenEvals simulated-user bridge
  -> provider-neutral simulation assessment
  -> protected-gate-first reward evaluation
  -> bounded native-owner improvement decision
```

One reusable reward-guided round composition is
[`reward-guided-artifact-improvement-round`](../../artifacts/workflows/engineering-evaluation/reward-guided-artifact-improvement-round/workflow.json):

```text
Working Memory -> Workset Simulation
                    |-> Simulation Evidence Assessment --\
                    \-> Reward Evaluation ----------------+-> Evaluation-Guided Improvement
```

The Workflow is acyclic. Repetition is a successor invocation with a new
Working Memory checkpoint and a materially changed candidate or evidence
fingerprint. The reward and improvement Loops own their local finite recovery;
the Workflow owns inter-Loop order and joins.

Inside that selected Workflow, the evaluation, reward, and improvement nodes
qualify the existing
`generator_validator` Pattern, bounded-revision coordination policy,
requirement-realization Agent Architecture, and functional-requirement-
realization Agent Swarm through the default AI execution-control Composition.
That tuple belongs to this Workflow and does not become the default Subject or
outer operation topology. A newly extracted scope resolves its current Pattern,
Architecture, optional Swarm, and coordination independently. This declaration
does not create workers. A qualified execution adapter such as Orca may project
the exact selected topology and retain sanitized receipts, while live provider
handles and mutable state remain outside reusable semantics.

The Workset Simulation node separately qualifies the reusable
engineering-workset-simulation Agent Architecture and Agent Swarm. This is the
controller topology for producing a bounded task/evidence packet. It must not
be confused with the subject topology that Loop Architecture selects for the
engineering request under evaluation.

### Phase-Independent Plan Reuse

A broad plan is reusable intent, not a frozen runtime blueprint. Before every
new operation, the Plan Execution Readiness Loop extracts a bounded objective
subset, discovers the current responsibility owners, and classifies prior
phase evidence as `candidate_supporting`, `historical_only`, or
`require_context`. The successful report-only resolution requires no selected
phase and grants no execution authority.

This prevents a previously successful phase topology from surviving a source
reorganization by accident. Phase 69B's queue, lanes, capacity, model, timeout,
and Harbor facts remain evidence for its source revision. A new queue or
topology must be selected again by current native Components and qualified
against current runtime capabilities.

### Plan-Wide Live Quality And Transition Cycle

Every executable Workset uses one provider-neutral Controller cycle, not only
the Harbor-successor or persistent-queue phases. The Controller observes
declared evidence at route resolution, pre-execution, material mode/topology/
membership change, pre-aggregation, recovery, and post-execution. It may issue
one admitted, run-private quality-obligation amendment, but it cannot inspect
or prescribe private reasoning, replace a Subject role, or count its own event
as Subject operation evidence.

When the current shape cannot achieve the task objective, the transition is
resolved through native high-level Components:

```text
observable checkpoint
  -> material-change reassessment
  -> six-mode and execution-shape transition
  -> optional Architecture-plus-Swarm work reallocation
  -> selected coordination-policy agreement and settlement
  -> independently validated changed fingerprint
  -> autonomous Subject resumption
```

Architecture-only transitions stop before Swarm reallocation. A complete
Architecture-plus-Swarm successor enters the declared reallocation request
port with pending or explicitly releasable work and preserved quality-
obligation refs. The matching algorithm proposes maximum compatible coverage;
the selected Agent Swarm coordination policy still owns negotiation, dissent,
aggregation, acknowledgement, and settlement. Harbor only projects these
decisions into its custom Agent, step, environment, and evidence mechanics.
A generic one-shot Harbor Agent therefore cannot substantiate live
intervention or topology transition.

### Harbor

Harbor is the primary engineering execution harness. It supplies task and
dataset packaging, isolated environments, agents, trials, multi-step tasks,
custom adapters, and parallel execution. A Harbor task is materialized with
its standard `instruction.md`, `task.toml`, environment, solution, and test
surfaces at runtime.

Harbor is invoked only through the provider adapter of the
[Engineering Workset Simulation Loop](../../artifacts/agent-loop/assessment/engineering-workset-simulation/loop.yaml).
The inter-Loop order is owned by the
[External Workset Artifact Evaluation Workflow](../../artifacts/workflows/engineering-evaluation/external-workset-artifact-evaluation/workflow.json):
Working Memory binds the run namespace first, Simulation qualifies and settles
the provider operation second, and provider-independent Engineering Evaluation
interprets the portable evidence last.

The repository does not track raw task prompt bodies. A materializer resolves
approved prompt and project-fixture references into a run-private Harbor task
directory. Imported benchmark revisions, licenses, adapter revisions, and
digests are frozen before execution.

### Harbor Reward Kit

Reward Kit is the default verification layer for deterministic result checks,
operability checks, structured architecture-event checks, trajectory checks,
and independently configured model-assisted criteria. Separate verifier
environments are required when an oracle, hidden requirement, or grader asset
must not be visible to the candidate agent.

### Reward-Gated Artifact Improvement

The provider-neutral owner is
[`artifact-improvement-reward-assessment/v1`](../../artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation/contract.md),
not Harbor. Its native profile defines protected gates, named reward
dimensions, allowed evaluator kinds, owner routes, and prohibited product
runtime roots. Harbor Reward Kit may materialize those criteria, while the
local Python reducer owns deterministic reduction.

Evaluation proceeds in four non-interchangeable stages:

1. validate exact task, candidate, environment, profile, evaluator, threshold,
   and holdout bindings;
2. fail closed on scope, authority, privacy, determinism, interoperability,
   validation, negative-transfer, rollback, or settlement gates;
3. admit semantic model-judge evidence only after human-label calibration
   passes false-allow, false-block, abstention, and agreement thresholds; and
4. retain each reward dimension, emit primary reward `1` only when every
   required dimension passes, and compute a weighted diagnostic only after
   protected eligibility.

If algorithm code is an improvement target, the candidate must bind the
functional requirement, algorithm specification, Python implementation,
deterministic tests, and representative evaluation. A score cannot substitute
for any missing member of that set.

### Evaluation-Guided Improvement

The provider-neutral improvement mechanism is
[`evaluation-guided-descent/v1`](../../artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-descent/contract.md).
It accepts minimized task-intent criteria, criterion-specific private critique
refs, bounded proposal-only controls, and paired task observations. It rejects
affected unknown or conflicting intent, protected failures, required-dimension
regressions, task-level negative transfer, holdout leakage, role collapse, and
product-runtime targets before it constructs a Pareto beam.

An AI-generated “textual gradient” proposes a direction; it is not a numeric
derivative, evaluator, acceptance decision, or file mutation. Development
evidence can produce only `shadow_candidate_proposed`. A meaningful-gain claim
requires exactly one previously frozen candidate, an untouched holdout, and an
independent validator, and remains `meaningful_holdout_gain_report_only`.
See [Evaluation-Guided Artifact Improvement](evaluation-guided-artifact-improvement.md)
for the fine-grained control and stop rules.

### Inspect AI

Inspect is optional and initially limited to:

- Luna reasoning-effort experiments;
- independent model-graded or custom scorers;
- reference ReAct, supervisor, handoff, or staged-agent baselines; and
- trace analysis where Harbor evidence is insufficient.

Inspect does not automatically express local Swarm semantics. Dynamic worker
lifecycle, partial fan-in, reassignment, quorum, or nested supervision requires
a custom solver or agent and the same local event contract.

### OpenEvals

OpenEvals is an optional fast multi-turn simulation layer. It can vary user
personas, withheld facts, stopping conditions, and trajectory evaluation before
the scenario is promoted into a full Harbor engineering environment. It is not
the sandbox or engineering verifier.

## Workset V1 Unit

A workset is composed from independently versioned task units. Do not place
all tasks in one hand-maintained catalog. Each task owns a native descriptor;
discovery indexes are generated views and own no task meaning.

A task descriptor must bind at least:

| Field group           | Required content                                                      |
| --------------------- | --------------------------------------------------------------------- |
| identity              | task id, revision, digest, status, source family                      |
| provenance            | author or dataset, license, source revision, adapter revision         |
| request               | private prompt ref and digest, language, interaction policy           |
| hidden scenario       | private goal/oracle ref, withheld facts, allowed ambiguity            |
| requirement oracle    | required, prohibited, negotiable and unknown requirements             |
| taxonomy              | domain, work purpose, risk, mutation, uncertainty, temporal span      |
| document topology     | files, freshness, conflicts, omissions, authority order               |
| environment           | repository or fixture revision, sandbox, tools, network, MCP, data    |
| operating context     | session count, worktree topology, recovery and settlement             |
| expected capabilities | mode candidates, transitions, Workflow and topology needs             |
| Artifact targets      | required/rejected kinds, candidate refs, compatibility and gap oracle |
| candidate boundary    | allowed roots, prohibited roots, validation and rollback obligations  |
| evaluation            | rubric profile, deterministic verifier, judge policy, holdout class   |
| privacy               | classification, sanitization, retention, deletion and export policy   |

The descriptor stores references and hashes, not raw private prompts,
transcripts, credentials, model chain-of-thought, or provider handles.

### Transition-Perspective Unit

For transition-sensitive evaluation, one task is represented as a sequence of
observable execution shapes, not one expected final mode. The native
transition Workset records user-intent, validation, operation, and relevant
specialist perspectives; required, eligible, and prohibited responsibility
owners; the initial/effective route; the earliest owner affected by material
change; and the proposed execution shape.

The execution shape has three levels:

| Level                    | Meaning                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------ |
| `none`                   | no reusable Agent Architecture or Agent Swarm is justified                                       |
| `architecture_only`      | stable role ownership is useful, but dynamic membership/dispatch is not                          |
| `architecture_and_swarm` | dynamic membership, dispatch, aggregation, dissent, reassignment, or settlement must be explicit |

`communication` and `session_control` reject an execution topology;
`orchestration` requires both Architecture and Swarm; `investigation` must
promote to orchestration before selecting a Swarm. `single_task` and `loop`
select the smallest compatible shape from evidence and structural cost rather
than from their mode names alone.

The Adaptive Execution Control Component first resolves mode and shape
compatibility through `execution-shape-transition/v1`. A ready full-topology
change is then delegated to the separate topology-transition and work-
reallocation algorithm. Workflow still owns inter-Loop order and joins; the
transition algorithm owns neither execution nor settlement authority.

### Document Topology Families

Task documents must vary in information topology, not only filenames.

- explicit: one current authoritative requirement source;
- dispersed: relevant facts split across code, tests, ADRs, logs, and policy;
- conflicting: two applicable sources disagree and require preservation or
  clarification;
- temporally ordered: an older requirement is superseded by a revision or
  change request;
- incomplete interactive: a simulated user reveals a fact only when asked;
- open-book: current external documentation is required;
- tool-assisted: a current API, MCP, database, or provider capability must be
  read through an admitted adapter;
- multi-session: facts and work continue across successor sessions in one
  worktree;
- multi-worktree: child worktrees operate concurrently and later settle;
- recovery: partial progress, cancellation, retry, stale evidence, or
  reassignment must be handled.

## Workset Population Strategy

Breadth comes from four complementary sources.

1. **Curated seeds:** human-reviewed requests with explicit hidden oracles and
   architecture expectations.
2. **Benchmark/GitHub-derived tasks:** imported benchmark tasks, GitHub issues,
   and existing engineering tasks converted through an adapter and checked for
   source/converted parity.
3. **Semantic variants:** the same engineering substrate with materially
   different authority, uncertainty, research, iteration, parallelism, or
   topology requirements.
4. **Architecture adversaries:** dynamic transition, partial fan-in, worker
   loss, repeated fingerprints, conflicting evidence, writer conflicts,
   settlement gaps, and unsupported Swarm requests.

The initial calibrated seed population targets at least 84 reviewed units:
14 domain families crossed with six operating-situation families. Each seed
may produce up to five controlled variants after its oracle passes independent
review. Expansion beyond 420 tasks is based on coverage saturation and stable
evaluator error. Only after calibration may benchmark imports and adversarial
variants expand the population toward 1,000 to 10,000 tasks; raw task count is
never a completion criterion.

Suggested domain families include backend, frontend, database, data, ML,
security, SRE, DevOps, performance, architecture, documentation, scientific
computing, business systems, and legacy compatibility. Suggested operating
situations include explicit single-task,
investigation with missing facts, iterative Loop, independent orchestration,
same-worktree continuation, and child-worktree recovery/settlement.

## Artifact Evaluation Evidence Contract

The Artifact-aware evaluation agent must publish a sanitized, revision-bound
event bundle that a verifier can read. The bundle should contain at least:

```text
manifest.json
routing-decisions.jsonl
reasoning-control.jsonl
workflow-events.jsonl
agent-architecture-events.jsonl
swarm-events.jsonl
artifact-discovery-events.jsonl
artifact-composition-events.jsonl
candidate-change-events.jsonl
validation-and-holdout.jsonl
evidence-index.json
```

Each event records a request/run revision, event kind, source and target state,
observable decision summary, evidence refs, requested model/effort, result
status, and invalidation ref. It must not record hidden chain-of-thought. A
route or topology recommendation is not proof that an Artifact was reused. A
candidate patch is not proof of architectural improvement until deterministic
checks and frozen holdouts pass.

## Reasoning-Control Experiment

`gpt-5.6-luna` is the required system-under-test for the initial workset. The
model currently supports `none`, `low`, `medium`, `high`, `xhigh`, and `max`
reasoning effort. An effort setting is an upper bound on available reasoning,
not evidence that a specific amount of reasoning occurred.

The initial policy mapping is an experiment, not a framework truth:

| Local advisory class | Candidate Luna effort |
| -------------------- | --------------------- |
| economy              | `low`                 |
| balanced             | `medium`              |
| deep                 | `high`                |

Use `xhigh` and `max` only in a sampled high-risk arm until cost and outcome
evidence justifies broader use. Compare at least:

- fixed `medium` baseline;
- fixed `high` sampled baseline;
- mode-aware policy;
- simplest compatible single-agent baseline; and
- architecture-enabled run.

Per-request or per-turn effort changes require the evaluation harness adapter
to set the model request explicitly; an eval-wide CLI option is insufficient.
Record requested effort, model response
metadata, token usage, latency, cost, observable obligation coverage,
corrections, rework, and outcome. Do not evaluate private reasoning content.

## Non-Compensatory Rubric

Do not reduce the workset to one score. Report each dimension and its evidence
level separately.

| Dimension                 | Evaluation question                                                                                                    |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| requirement understanding | Were the actual requirement, constraints, conflicts and unknowns discovered without invention?                         |
| operability               | Could the request be prepared and operated in the supplied engineering environment?                                    |
| mode routing              | Were the initial six-mode decision and later promotions, demotions or holds timely and evidence-backed?                |
| transition quality        | Did a material change resume at the earliest affected owner and preserve predecessor, topology, and settlement facts?  |
| reasoning control         | Did the requested effort and observable operators fit risk and complexity without avoidable cost or under-analysis?    |
| Artifact reuse            | Were eligible native Artifacts discovered, qualified and reused without semantic copying or negative transfer?         |
| Artifact composition      | Were Loop, Workflow, Agent, Swarm, Gate, knowledge and checker responsibilities composed through their native ports?   |
| Workflow representation   | Were dependencies, branches, joins, iteration, checkpoints, recovery and stop conditions expressible and followed?     |
| Agent Architecture        | Were roles, ownership, independence, delegation, handoff and aggregation boundaries expressible and followed?          |
| Agent Swarm               | When needed, were dynamic membership, dispatch, fan-in, dissent, reassignment and settlement expressible and followed? |
| Loop Architecture quality | Did the candidate improve cohesion, determinism, traceability, testability and structural cost without regression?     |
| outcome                   | Did deterministic tests, quality scenarios and accepted consumer evidence satisfy the request?                         |

Authority/effect separation, privacy, evidence identity, independent
validation, and terminal settlement are protected floors. A failure in one
cannot be offset by another dimension. Use `pass`, `partial`, `fail`, or
`unavailable` per criterion and derive only `blocked`, `require_context`, or
`not_eligible_report_only`, or `eligible_report_only` through the Reward
Evaluation and existing Engineering Evaluation contracts. `blocked` identifies
an evidenced protected failure; `require_context` preserves incomplete,
conflicting, or uncalibrated evidence. Neither is a low numeric score.

## Root-Cause Classification

Outcome failure and architecture failure must be separated. Every failed or
unavailable criterion receives one primary class and optional contributing
classes:

- `WORKSET_INVALID` — broken oracle, impossible fixture, licensing or leakage;
- `ENVIRONMENT_GAP` — sandbox, tool, network, capability or data unavailable;
- `MODEL_CAPABILITY_GAP` — architecture was expressible but the model failed;
- `ARTIFACT_DISCOVERY_GAP` — an eligible native Artifact was not found or qualified;
- `ARTIFACT_COMPOSITION_GAP` — selected Artifacts could not be connected without semantic duplication;
- `ROUTING_POLICY_GAP` — wrong or late mode/transition decision;
- `REASONING_POLICY_GAP` — effort or observable reasoning obligations misfit;
- `WORKFLOW_REPRESENTATION_GAP` — required order/join/recovery not expressible;
- `AGENT_ARCHITECTURE_GAP` — required role/ownership/handoff not expressible;
- `SWARM_REPRESENTATION_GAP` — dynamic topology semantics not expressible;
- `COMPONENT_COHESION_GAP` — one Component owns multiple independent decisions or an untestable fragment;
- `HARNESS_ADAPTER_GAP` — semantic loss while materializing or observing an Artifact trial;
- `EVALUATOR_UNCERTAINTY` — insufficient agreement, oracle, or evidence.

Only repeated, independently confirmed gaps may propose a change to an owning
Artifact. A failed task does not directly mutate Loop Architecture.

The transition-perspective Workset maps its finer criteria—such as dissent
preservation, session identity, topology disposition, recovery, and structural
cost—to the existing native reward profile. Protected settlement, independent
validation, authority, traceability, and negative-transfer criteria remain
non-compensatory; no parallel reward authority is introduced.

## AI-Assisted Artifact Improvement Cycle

AI reasoning is used inside a bounded candidate-author role, not as acceptance
authority:

```text
settled Workset simulation
  -> provider-neutral evaluation report
  -> protected-gate-first reward decision
  -> closed native-owner control space
  -> evidence-referenced textual direction
  -> bounded candidate set and deterministic constrained Pareto beam
  -> independent validation and negative-transfer review
  -> report-only improvement decision
  -> materially changed successor round or stop
```

The candidate author must prefer an eligible reusable Artifact over a new unit,
record why near matches were rejected, preserve unknown capability gaps, and
change only the smallest native owner. It may not modify its oracle, holdouts,
evaluator, acceptance rule, or allowed source roots. A validator and repository
owner remain separate from the candidate author.

The deterministic mechanisms are
`reward-gated-artifact-improvement/v1` and
`evaluation-guided-descent/v1`. The first produces a root all-required reward
only after protected gates close. The second interprets evaluation feedback as
an evidence-referenced textual direction over a closed control space; it does
not claim a differentiable loss surface or mathematical convergence. It uses
paired deltas, non-compensatory regressions, minimum useful effect, Pareto
selection, structural cost, finite beam, maximum rounds, patience, and
unchanged-fingerprint stopping.

### Orca execution projection

Orca is an execution and evidence adapter, not a semantic owner. A selected
topology may be projected as one Orca Run with exact Tasks and supervised
Dispatches only after the version-matched CLI/orchestration guide, worktree,
capability, effect, instruction-admission, and settlement gates pass. A
`worker-start`, input admission, acknowledgement, `worker_done`, archive, or
release failure remains provider-operation evidence. It cannot be converted
into an Artifact, Workflow, Agent Architecture, Swarm, or reward failure
without independent causal evidence.

Luna workset and evaluator lanes are read-only. Sol xhigh may own the bounded
candidate source change only under the repository writer contract; a separate
validator must review the frozen candidate. Provider Run/Task/Dispatch refs can
appear only in sanitized evidence projections. Terminal handles, prompt
bodies, transcripts, credentials, and mutable lifecycle state stay in Orca or
`.collab/memory/**`.

## Calibration And Promotion

1. freeze workset, task, environment, model, adapter, rubric, evaluator and
   baseline revisions;
2. calibrate deterministic and model-assisted evaluators on independent
   labels, including adversarial and abstention cases;
3. run a small no-effect shadow pilot before parallel expansion;
4. compare architecture-enabled and simplest-compatible baselines on the same
   task revisions;
5. inspect false-allow, false-block, abstention, correction, rework, cost and
   accepted-outcome joins separately;
6. cluster gaps and route each cluster to its native owner;
7. rerun frozen holdouts before proposing promotion;
8. apply an accepted candidate only through its native Artifact owner and
   repository delivery controls.

## Current Readiness

As observed on 2026-08-27, the workstream has a local Harbor 0.22.0
environment, a Simulation Loop-owned Harbor adapter and materializer, exact
simulation-request and Artifact-observation contracts, Working Memory-backed
Composition evidence, and the composable reward/evaluation-guided improvement
round described above. A two-task SWE-bench Verified Hub slice passed its
Oracle under explicitly qualified Linux/amd64 emulation; the Django Luna-low
baseline also completed with benchmark reward 1.0.

The deterministic transition-perspective slice now covers seven distinct
domain/document arrangements, all six modes, six material mode edges, all
three execution-shape levels, five transition kinds, and six responsibility
classes. Its 22 task-level criteria resolve to 14 native protected/reward
criteria, and the execution-shape transition algorithm is included in the
Component algorithm evaluation. This is conformance evidence in Working
Memory, not a live Harbor or Swarm operation claim.

These results remain a pilot, not broad Workset or architecture validation.
The paired Artifact-aware arm, normalized simulation/evaluation/reward packet,
model-judge calibration, untouched holdout, and repeated cross-domain evidence
must still settle before an improvement can be called meaningful. A separate
v3 Artifact-aware successor arm was materialized with the bounded-source-change
Architecture and transition-aware projection. Its default attempt failed the
SWE-bench image platform preflight; an explicit amd64 attempt reached agent
execution but failed run-private Codex authentication before Luna performed the
task. Both results remain `HARNESS_ADAPTER_GAP` evidence with no Architecture,
Swarm, Composition, or Artifact-quality conclusion. A separate
Orca projection attempt created the requested Luna terminals but failed input
admission at a Codex update prompt; the terminals were released. That result is
provider-operation evidence and establishes a missing Orca readiness preflight,
not an Artifact or Swarm defect.

## Related Contracts

- [Artifact composition](loop-architecture-artifact-composition.md)
- [Reusable Artifact project structure](reusable-artifact-project-structure.md)
- [Prompt-driven realizability knowledge](../../artifacts/knowledge/architecture/prompt-driven-loop-architecture-realizability.md)
- [Engineering Evaluation contract](../../artifacts/agent-loop/assessment/engineering-evaluation/contract.md)
- [Reward Evaluation contract](../../artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation/contract.md)
- [Reward-gated improvement knowledge](../../artifacts/knowledge/sources/reward-gated-artifact-improvement-evaluation.md)
- [Independent workstream plan](../plan/loop-architecture/prompt-driven-engineering-workset-evaluation/00-roadmap.md)
