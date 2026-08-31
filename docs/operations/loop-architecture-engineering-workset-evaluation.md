# Operating A Loop Architecture Engineering Workset

## Scope

This runbook operates the independent prompt-driven Engineering Workset
evaluation described in
[Loop Architecture Engineering Workset Evaluation](../architecture/loop-architecture-engineering-workset-evaluation.md).
It does not select or advance another roadmap and grants no runtime, effect,
acceptance, or promotion authority.

This runbook operates only on frozen `artifacts/**` fixtures and isolated
candidate worktrees. It does not use or change Agent Runtime, Chat Gateway, or
other product runtime components.

New work starts from the plan-wide
[reusable operation extraction](../plan/loop-architecture/prompt-driven-engineering-workset-evaluation/03-reusable-plan-operation-extraction.md),
not from the latest phase document. A phase is required only when the user or a
separate lifecycle decision explicitly selects phase execution.

## Required Preconditions

Do not start a trial until all of the following are frozen:

- one `reusable-plan-operation-resolution/v1` with
  `status: ready_for_routing`, current structure digest, and current native
  owner bindings;
- the resulting bounded-scope route, Workflow, topology, and readiness
  decisions;
- task descriptor, private prompt ref, hidden oracle ref, fixture and adapter;
- source license, benchmark revision and conversion parity where imported;
- environment image, tool/network/MCP policy and verifier isolation mode;
- Artifact source, Loop Architecture and evaluation-harness adapter revisions;
- model id, requested reasoning policy and provider response metadata policy;
- rubric, deterministic verifiers, model judge and human holdout;
- Working Memory Loop namespace, cursor, checkpoint, retention, expiry and
  invalidation binding;
- output, privacy, retention, rollback and settlement locations.

Real user prompts, transcripts, credentials, provider handles and private
reasoning stay outside the repository. A tracked task descriptor contains only
sanitized metadata, references and digests. Runtime material is assembled in a
run-private directory and sanitized immutable evidence is published only to the
generated-evidence root selected by the repository lifecycle contract.

## Current-Structure Reusable Operating Binding

Use the plan-wide
[current-structure operating binding](../plan/loop-architecture/prompt-driven-engineering-workset-evaluation/01-default-reusable-operating-structure.md).
It defines responsibilities and resolution order, not a fixed outer topology.
Resolve the simplest compatible Workflow Pattern, Agent Architecture, optional
Agent Swarm, and coordination policy from current source for every bounded
scope.

Keep configured Swarm capacity, runtime-effective Agent capacity, queue claim
concurrency, and provider trial concurrency separate. No five-lane,
twelve-Agent, model, effort, timeout, or provider default is inherited from a
historical phase. If the current operation needs repeated lanes or a queue,
select and qualify them through current native owners.

## Global Quality Intervention And Adaptive Transition

Every operated Workset also uses the plan-wide
[quality intervention and adaptive transition binding](../plan/loop-architecture/prompt-driven-engineering-workset-evaluation/02-global-quality-intervention-and-adaptive-transition.md).
The Workset manager observes declared evidence at route resolution,
pre-execution, material topology change, pre-aggregation, recovery, and
post-execution. An unmet protected or required rubric may yield one bounded
run-private `engineering-workset-quality-obligation-amendment/v1`; an ordinary
manager message is not an admitted Subject instruction.

When the requested outcome becomes difficult under the current shape, do not
patch Harbor task logic or merge Agent roles. Apply the native chain:

```text
observable-quality-intervention
  -> material-change-reassessment
  -> execution-shape-transition
  -> topology-transition-and-work-reallocation
  -> selected coordination-policy closure
  -> independently validated changed fingerprint
  -> resume Subject work
```

The shape transition may retain or change the six-mode route, Workflow
Pattern, Architecture-only/Architecture-plus-Swarm level, Agent Architecture,
Swarm, and coordination policy. Work reallocation covers only pending or
explicitly releasable work and must preserve in-flight ownership, dissent,
exclusive resources, capability, capacity, acknowledgement, aggregation, and
settlement. The selected Swarm policy owns agreement semantics; the high-level
algorithm owns compatible transition and maximum-coverage allocation only.

If reusable source cannot express the responsibility, the Controller may
materialize and independently validate one run-private communication,
managed-file, Workflow, topology, algorithm, or environment candidate. The
current-session orchestrator alone later decides and applies a native-owner
tracked-source improvement from settled evidence.

## Operating Sequence

### 0. Extract the current operation and bind working memory

Read the whole plan's roadmap and plan-wide bindings, then re-discover the
current native owners required by the bounded objective. Materialize and
validate `reusable-plan-operation-extraction-request/v1`. Stop on
`require_current_source`; do not substitute a phase-local path, topology, queue,
or provider setting.

For `ready_for_routing`, route every bounded requirement scope through current
pre-route resolution and complete current readiness. Then run the reusable
Working Memory Loop before provider materialization. Bind one objective-scoped
namespace under `.collab/memory/**`, session cursor, checkpoints, retention,
expiry and invalidation policy. Provider jobs, raw trials and mutable evidence
must remain inside that binding; an ad hoc Harbor output directory does not
replace it.

### 1. Qualify the framework

Record installed versions and local help output for Harbor, Reward Kit,
Inspect, OpenEvals and the Luna adapter. Verify one inert task in an isolated
environment. Confirm whether hidden verifiers are isolated from the agent.

If a capability is documented but not reproduced locally, mark it
`unavailable`; do not infer availability from an official feature list.

### 2. Freeze a workset slice

Select a bounded population by task ids and revisions. Record coverage across
domain, requirement shape, document topology, operating context, expected
architecture and risk. Keep calibration, development, temporal holdout,
adversarial holdout and human-audit sets disjoint.

### 3. Materialize Harbor tasks

Resolve each task's private references into a run-private Harbor directory.
Use Harbor's native task structure. Do not assume an arbitrary `workdir/` or
`hidden-evaluation/` directory has framework semantics. Put sensitive graders
in a separately configured verifier environment.

The materializer emits a manifest containing source digests, produced files,
environment identity, private-reference classes and deletion obligations. It
must be reproducible without exposing the private bodies in the manifest.

Before materialization, run the transition-perspective checker when the slice
contains a mode, Workflow, Architecture, Swarm, or session transition:

```sh
python3 artifacts/agent-loop/assessment/engineering-evaluation/workset-transition-evaluation/scripts/check_transition_workset.py \
  --output .collab/memory/prompt-driven-engineering-workset-evaluation/worksets/transition-perspective-v1/coverage-report.json
```

The output is a generated discovery and conformance view. It is not accepted
Harbor evidence. Materialization must identify controller topology separately
from the subject topology expected inside the task.

### 4. Run the simplest compatible baseline

Start with an Artifact-blind single-agent or simple ReAct baseline that
receives the same workspace and validation boundary but no curated Artifact
discovery projection. Then run an Artifact-aware agent that can discover and
compose native `artifacts/**` descriptors. Add multi-agent or Swarm execution
only when the task oracle requires it or Loop Architecture selects it through
the governed path.

### 5. Run reasoning-policy arms

The first calibrated comparison uses fixed `medium` and mode-aware Luna effort.
Use fixed `high`, `xhigh`, or `max` only for a bounded sampled arm. A per-turn
effort transition requires a custom API adapter and a corresponding event; an
eval-wide setting cannot substantiate it.

### 6. Collect evidence

Collect deterministic outputs, selected and rejected Artifact refs, candidate
patches, architecture events, checker results, holdout results and worktree
settlement. Record decision summaries and evidence refs, not chain-of-thought.
For a material change, retain the prior/effective mode, changed fact paths,
earliest resumed Component, current/proposed execution-shape refs, predecessor
disposition, qualification, resource settlement, decision digest, and any
delegation to topology reallocation.
Harbor or Inspect trajectory files are supporting observations; they do not
replace local semantic events.

Normalize provider execution through
`engineering-workset-simulation-evidence/v1` and validate it with the
Simulation Loop checker. Provider/platform/Oracle qualification and complete
resource settlement determine benchmark eligibility. Architecture
interpretation additionally requires an Artifact-aware observation; reward
alone cannot create it.

For an Artifact-aware Composition operation, use the reusable
`artifacts/workflows/loop-assurance/memory-backed-composition-operability/`
Workflow. Bind its `working-memory-binding/v1` first, then retain the exact
Pattern–policy–Agent Architecture–Agent Swarm tuple, per-contributor Task and
Dispatch refs, coordination closure, Workflow frontier, checker results, and
per-resource settlement in `composition-operability-evidence/v1`. A provider
Run, worker completion, memory checkpoint, Git state, or file presence is only
an observation and never acceptance or settlement authority.

### 7. Evaluate independently

Run deterministic verifiers first, then architecture-event and trajectory
checks, then blinded model-assisted criteria, then sampled human audit. The
candidate agent must not author its oracle, validate itself, decide promotion,
and activate its own change.

Materialize provider-specific criteria from the native
[Reward Evaluation profile](../../artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation/profiles/loop-architecture-artifact-improvement.reward-profile.json).
Run protected criteria in a separate verifier when they depend on a hidden
oracle. Keep `reward-details.json`, grader prompts, raw judge outputs, and
disagreement traces run-private; publish only sanitized criterion states,
scores, evaluator revisions, limitations, and evidence refs.

Resolve transition Workset criterion aliases through
`workset-transition-evaluation/vocabularies/reward-criterion-binding.json`.
Do not add a second reward profile for transition detail or let a passing task
outcome compensate for wrong routing, missing validation, topology collapse,
or unsettled resources.

A separate verifier does not inherit the candidate environment's source tree.
Transfer the exact qualified Pattern, coordination policy, Agent Architecture,
Agent Swarm, Workflow, Composition algorithm, and deterministic test refs as
verifier inputs, or transfer a digest-bound deterministic receipt. Transferring
only the candidate's result files cannot prove Composition operability.

Apply the deterministic reducer before routing an improvement candidate:

```sh
python3 artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation/algorithms/reward-gated-improvement/implementation.py \
  --profile <frozen-reward-profile.json> \
  --input <sanitized-assessment.json> \
  --pretty
```

Treat the root reward as an `all-pass` eligibility signal. Preserve dimension
rewards individually; use any weighted diagnostic only to order already
complete evidence. A reward, diagnostic, rank, or model judgment never adopts,
integrates, promotes, or activates the candidate.

When development failures have stable criterion and owner routes, construct a
sanitized `evaluation-guided-improvement-round/v1`. Keep critique and prompt
bodies run-private; the tracked or sanitized round contains only refs, digests,
task ids, criterion ids, proposed controls, and paired observations. Then run:

```sh
python3 artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-descent/implementation.py \
  --input <sanitized-development-round.json> \
  --pretty
```

Use `shadow_candidate_proposed` only to run another development shadow. Freeze
one candidate before a separate `review_frozen_holdout` round. Never feed
holdout failures back into textual-gradient generation; after disclosure, that
population is no longer untouched.

### 7a. Compose one reward-guided round

Use the reusable
`artifacts/workflows/engineering-evaluation/reward-guided-artifact-improvement-round/`
Workflow instead of calling the two algorithms as an unowned script sequence.
It joins Working Memory, Workset Simulation, Simulation Evidence Assessment,
Artifact Improvement Reward Evaluation, and Evaluation-Guided Artifact
Improvement through declared Loop ports.

Validate the composition before projecting it:

```sh
node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs --loop \
  artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation.loop.yaml

node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs --loop \
  artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-improvement.loop.yaml

node artifacts/workflows/spec/scripts/check_workflow_composition_v2.cjs \
  artifacts/workflows/engineering-evaluation/reward-guided-artifact-improvement-round/workflow.json
```

The evaluation, reward, and improvement nodes use the exact
`generator_validator` Pattern, bounded-revision coordination policy,
requirement-realization Agent Architecture, and functional-requirement-
realization Agent Swarm. Do not replace this tuple with an arbitrary worker
count. If qualification or coordination closure fails, hold the node.

One invocation is one round. Persist its input fingerprint, evaluation digest,
reward decision, improvement decision, selected/rejected candidates, next
action, and settlement checkpoint. Start a successor invocation only after a
material candidate or evidence change. Stop on an unchanged rejected
fingerprint, exhausted maximum rounds or patience, protected regression,
holdout disclosure, or unsettled state.

### 7b. Project the selected topology through Orca

Before an Orca operation, load the version-matched `orca-cli` and
`orchestration` guides and check runtime status. Use the existing Tool
Capability Resolution Orca adapter; do not put Orca commands, Run ids, Tasks,
Dispatches, or terminal state into the reusable Workflow or Loop descriptors.

For supervised evaluation lanes, create one Run and exact Tasks, then project
the selected role graph with `worker-start`. Keep Luna evaluator lanes
run-private; tracked source writing remains with the current-session
improvement owner and a separate validation decision. Confirm Dispatch creation
before claiming the Swarm was operated. After every terminal result, either
reuse that exact terminal for its immediate successor Task or release or
explicitly retain the exact resource before waiting again.

Codex update, authentication, readiness, prompt-admission, acknowledgement,
completion, archive, and release are independent provider stages. For example,
`worker-start` can create a terminal yet fail at `agent_prompt_blocked` when an
update screen intercepts input. Record the failed stage, release the resource,
and classify it as `HARNESS_ADAPTER_GAP` or provider readiness evidence. Do not
retry it as an Artifact mutation or claim that the Agent Swarm operated.

### 7c. Operate a repeated Workset frontier when selected

Do not assume that a new operation needs a queue. Select repeated frontier
coordination only when the current bounded scope, contribution dependencies,
provider inventory, and settlement policy require it. Resolve its Workflow
Pattern, Agent Architecture, optional Agent Swarm, coordination policy, and
capacity through current native owners.

When selected, freeze stable item identities and provider inventory before
dispatch. Bind the queue to Working Memory and use the current
`work-queue-coordination` Component algorithms for immutable frontier
calculation, atomic claim admission, settlement normalization, drain, and
revision propagation. The queue owner compare-and-swaps exact revision, cursor,
and event-head facts. Queue coordination sees only opaque work and terminal
receipt identities; each item-owned Workflow retains model, effort, rubric,
reward, Artifact, Architecture, Swarm, provider, and outcome meaning.

Derive shard count, role count, configured Swarm capacity, runtime-effective
capacity, queue concurrency, provider concurrency, model, effort, and timeout
from the current operation and qualified environment. Keep those controls
independent and store them as operation evidence. Never copy Phase 69B's five
lanes, twelve-Agent ceiling, Luna settings, Harbor inventory, or timeout into a
new operation by default.

When reusable source changes, active claims finish or settle under their frozen
revision. Idle or successor claims re-run reusable operation extraction and
current routing before adoption. Append revision events, preserve prior
evidence, and rematerialize affected pending work; never rewrite an old result
as current.

After every item receives a final disposition, append the dispositions and a
drain event and publish a closed successor snapshot. Historical Phase 69B queue
records may be used as regression evidence only after the reusable operation
resolver classifies their current applicability.

### 8. Classify and route gaps

Assign a primary root-cause class from the architecture document. Route only
confirmed discovery, composition, representation, cohesion or policy gaps to
the native Artifact owner. Model, environment, harness adapter, evaluator and
invalid-workset failures remain with those owners. Preserve dissent and
unavailable evidence.

### 9. Settle the run

Reconcile active tasks, evaluation agents, candidate worktrees and verifier
resources.
Delete run-private prompt and credential material according to policy. Publish
only sanitized, immutable reports and evidence indexes. An unsettled run is
not eligible for promotion evidence.

## Run Evidence Layout

```text
<generated-evidence-root>/<work>/<run>/
  manifest.json
  working-memory-binding.ref.json
  simulation-evidence.json
  workset-snapshot.json
  transition-perspective-coverage-report.json
  environment-snapshot.json
  artifact-selection/
  architecture-events/
  execution-shape-transition-events/
  contributor-packets/
  composition-operability-evidence.json
  candidate-change/
  verifier-results/
  evaluation-report.json
  reward-assessment.json
  reward-decision.json
  improvement-round.json
  improvement-decision.json
  round-fingerprint.json
  queue-snapshot.json
  queue-events.jsonl
  lanes/<lane-id>/cursor.json
  lanes/<lane-id>/settlement.json
  orca-operation-evidence.json
  root-cause-report.json
  settlement.json
```

The layout is generated evidence, not reusable source. Runtime-private task
material, raw transcripts and credentials must not be copied into it.

Keep mutable delivery, retry, cursor, checkpoint, and private contributor state
under `.collab/memory/<work>/<run>/`. Publish the composition-operability file
only after its deterministic checker passes and all referenced resources are
reconciled. A failed or held envelope remains useful evidence with root reward
zero; never rewrite it into a passing record. The checker recomputes the
top-level canonical envelope digest, so any later metadata change requires a
new digest and invalidates the earlier receipt.

The simulation-evidence file follows the same publication ceiling: it contains
only metadata and digests, points back to its Working Memory binding, and must
pass
`artifacts/agent-loop/assessment/engineering-workset-simulation/scripts/check_simulation_evidence.py`
before Engineering Evaluation consumes it.

The Orca operation file is a sanitized provider projection. It may retain
opaque Run/Task/Dispatch refs, requested/effective model and effort, exact
stage classifications, archive/release dispositions, and evidence refs. It
must not retain terminal handles, prompt bodies, transcripts, credentials,
private reasoning, or replayable capabilities. Provider success does not prove
Pattern qualification, reward eligibility, candidate acceptance, source
integration, or settlement.

## Stop Conditions

Stop and emit `require_context` or `hold` when any of these conditions applies:

- task or oracle revision cannot be frozen;
- a real prompt or hidden grader would be published into tracked source;
- benchmark license, provenance or adapter parity is unknown;
- the agent can observe a protected verifier asset;
- environment, tool, network, MCP or provider capability is unqualified;
- model, effort or adapter metadata cannot be bound to the run;
- evaluation events cannot distinguish candidate selection, Artifact reuse,
  source change, validation, holdout result and worktree settlement;
- evaluator agreement or false-allow calibration is below its population-bound
  threshold;
- a model judge grades a protected criterion, lacks a frozen human-labeled
  calibration population, or is the candidate's sole validator;
- a changed algorithm lacks requirement, specification, implementation, test,
  or representative-evaluation evidence;
- an AI critique proposes an undeclared control, affects unknown or conflicting
  intent, or attempts to use product-runtime source in this workstream;
- candidate selection observes holdout evidence or a holdout round reviews
  more than one previously frozen candidate;
- a trial repeats the same rejected fingerprint without a material change;
- active candidate worktree, writer or verifier state is unsettled.

## Initial Pilot Exit

The first pilot is complete only when the same frozen task slice can be run
through both Artifact-blind and Artifact-aware agents, all protected criteria
are independently evaluable, private material remains untracked, and each
failed criterion can be assigned to a native owner without relying on one
aggregate score.
