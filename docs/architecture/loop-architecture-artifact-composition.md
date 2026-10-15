# Loop Architecture Artifact Composition Model

## Status And Purpose

- Status: implemented composition guidance; package retired
- Scope: reusable `Loop`, `Workflow`, `Agent`, `Agent Architecture`, `Agent
Swarm`, `Gate`, and `Hook` artifacts used to express Loop Architecture
  requirements
- Authority effect: none
- Runtime effect: none

This document defines how Loop Architecture requirements should be owned by
purpose-specific reusable artifacts instead of being repeated in the
`artifacts/loop-architecture/**` documentation surface. It also identifies
which current surfaces may later be removed, relocated, reduced, generated, or
reclassified after replacement owners and consumer migrations are proven.

This is not an active implementation plan, a lifecycle transition, or deletion
authorization. No file named as a removal candidate may be deleted solely
because it appears here.

## Current Workflow Landscape

![Current Workflow artifact landscape](assets/workflow-artifact-landscape.jpg)

The image shows the reusable `workflow-composition/v2` landscape, the
seven-stage Loop Architecture control plane that supplies their topology and
coordination decisions, and the reusable artifact families they consume. It is
a non-authoritative documentation projection; exact graphs, bindings, and
counts remain owned by their native descriptors. See
[Workflow Artifact Landscape](workflow-artifact-landscape.md) for the reading
guide and direct source links.

For the prompt-derived request boundary, six-mode branch conditions, reusable
artifact selection, exact Agent Architecture/Agent Swarm pairing, Workflow
frontier, and material-change path in separate detailed views, see
[Loop Architecture Prompt Execution Detail](loop-architecture-prompt-execution-detail.md).

## Decision Summary

Treat Loop Architecture as one framework capability that repeatedly realizes
bounded functional requirements. Do not turn every concern into a mandatory
phase and do not make the `artifacts/loop-architecture/` directory itself a
runtime Loop instance.

The target model is:

```text
Loop Architecture framework semantics
  -> one high-level Workflow
       -> one or more reusable Loop nodes
            -> one Loop-local Workflow topology
            -> one Agent Architecture binding
                 -> bounded Agent role bindings
            -> Gate definitions with reusable Hook attachments
                 -> exact Gate bindings select Hook attachments by id
            -> exact output, validation, acceptance, and settlement boundaries
       -> typed inter-Loop handoffs and Workflow-level convergence
       -> qualified Plugin composition of exact native capability refs when reusable packaging adds value
       -> Skill, Tool, MCP, or external-capability bindings when required
```

Cross-family framework invariants remain under
`artifacts/loop-architecture/spec/**`; reusable terminology and scope decision
context remain under `artifacts/knowledge/**`; deterministic framework
decisions remain under `artifacts/loop-architecture/components/**`. Governance
operation that applies rules
to a bounded set of Loops belongs to a reusable `management` Loop, and exact
target diagnosis belongs to an `inspection` Loop. Reusable artifact kinds are
not nested below the framework context. An
executable Loop and its functional requirements belong under
`artifacts/agent-loop/**`; reusable Agent, Workflow, Gate, and Agent Swarm
artifacts belong under their corresponding top-level families. Provider and
external-domain capability facts belong under `artifacts/external/**`.
Cross-owner capability packaging, honest host projections, execution profiles,
supply-chain evidence, lifecycle, and observability belong under
`artifacts/plugins/**`; native capability semantics and Tool selection do not
move there.

`artifacts/loop-architecture/package/**` was a bounded compatibility surface,
not a target semantic owner. Its source requirements have been relocated to
native artifact families and the directory is removed. New artifact designs
must not recreate package-owned contracts; historical references remain
history only.

The initial reusable domain is `execution-preparation`. Its context,
working-memory, tool-capability, and prompt-assistance Loops each own a cohesive
functional requirement and typed ports. Agent profiles and Agent Architecture
own reusable responsibility; Workflow owns only the inter-Loop graph, port
handoffs, joins, and convergence; each Gate owns one policy; Agent Swarm owns
bounded dynamic role operation. Mutable assignments, current execution state,
and sanitized immutable run evidence remain under the private runtime-state
and generated-output boundaries defined by Runtime Artifact Governance.

## Canonical Responsibility Model

`Loop`, `Workflow`, `Agent Architecture`, `Agent`, `Gate`, and `Hook` are
related but not interchangeable artifact classes.

| Artifact or runtime identity            | Owns                                                                                                                                                                                                                       | Must not own                                                                                                                               |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `Loop`                                  | entry, continuation, bounded iteration, pause/resume, checkpoint, recovery, convergence, acceptance ordering, and settlement                                                                                               | stage-local work, reusable Agent meaning, live assignment state, or final owner decisions                                                  |
| `Management Loop`                       | rule applicability, control strength, exceptions, drift disposition, invalidation, and governance-baseline settlement                                                                                                      | managed Loop execution, target inspection, rule promotion, acceptance, or runtime effects                                                  |
| `Inspection Loop`                       | one exact target revision, read-only checks, attributable findings, limitations, reproducibility, and report settlement                                                                                                    | target repair, cross-target policy management, acceptance, promotion, or runtime effects                                                   |
| `Simulation Loop`                       | external workset source/population freeze, provider/platform qualification, task materialization, Oracle and trial operation, normalized evidence, and provider-resource settlement                                        | reusable Artifact meaning, Loop Architecture algorithms, benchmark interpretation, user-task acceptance, or improvement effect             |
| `Workflow`                              | inter-Loop nodes, edges, branching, fan-in, typed port handoff, terminal output, and convergence                                                                                                                           | Loop-local stages/retry/recovery, settlement, role authority, or provider handles                                                          |
| `Agent Architecture`                    | responsibility topology, independence, parent/validator relationships, handoff, aggregation, dissent, correlation, and per-resource settlement                                                                             | individual output content, authority inferred from agent count, or live worker identity                                                    |
| `Agent Swarm`                           | bounded role eligibility, qualification, dispatch, concurrency, aggregation, dissent, stop, recovery, and per-resource settlement policy                                                                                   | Agent responsibility, static topology, live workers, Workflow/Loop lifecycle, or implicit authority                                        |
| `Agent profile`                         | one stable responsibility, evidence input, output contract, skills, decision bounds, stop/escalation, and reporting                                                                                                        | workflow topology, live assignment, tool grants, self-acceptance, commit, or integration authority                                         |
| `Agent Agency`                          | one bounded objective subject, self-directed judgment, evidence, dissent, limitations, accountability, and material-change signaling                                                                                       | planning, capability selection, delegation, authority or effects, widened task scope, self-validation, self-acceptance, or live assignment |
| `Agent Persona`                         | goal-conditioned stance, communication, epistemic/collaboration posture, correction, adaptation, and drift behavior inside effective Agency                                                                                | biography, worker/user identity, expertise, permission, truth, authority, validation, or acceptance                                        |
| `Requirement Context Handoff Meta Loop` | source-attributable requirements, concern and semantic-context slices, correction/conflict/unknown preservation, cross-context translation, and receiver acknowledgement at every user/software-Agent/human-Agent boundary | Agent home-domain field, Workflow Pattern, Agent Architecture, Swarm, transport, human authority, acceptance, or effects                   |
| `Plugin`                                | versioned native capability refs, host projections, execution profiles, supply-chain verification, lifecycle, compatibility, and observability                                                                             | referenced Skill/Tool/MCP/App semantics, live install, Tool selection, credentials, effects, acceptance, or authority                      |
| `Gate definition`                       | reusable subject, evaluator/policy, normalized states, lifetime, failure, exception, authority requirements, and ref-only compatible Hook attachments                                                                      | placement on a particular run, embedded Hook procedure, evidence fabrication, permission, or activation                                    |
| `Gate binding`                          | exact edge, stage entry, phase exit, resource, effect, candidate, successor, and invalidation boundary                                                                                                                     | member policy meaning or authority creation                                                                                                |
| `Check`                                 | deterministic or model-backed evidence result                                                                                                                                                                              | permission, approval, or acceptance                                                                                                        |
| `Rubric`                                | criteria, applicability, anchors, and bounded aggregation support                                                                                                                                                          | effect or successor activation                                                                                                             |
| `Gate Hook`                             | reusable Gate-evaluation timing, trigger, failure constraints, evidence/receipt role, and side-effect policy                                                                                                               | exact consumer placement, Gate resolution, authority, activation, or retroactive prevention                                                |
| Runtime assignment                      | exact selected profile, authority intersection, capability, claim, validator, expiry, and mutable state                                                                                                                    | reusable source meaning or automatic promotion                                                                                             |

### Gate And Hook Composition

Gate Hooks are native reusable artifacts under `artifacts/gates/hooks/**`.
A Gate definition attaches compatible Hooks by ref, and the consuming Loop or
Workflow selects the required attachment ids on its exact Gate binding:

```text
gate-hook/v1
  -> gate-definition/v1 hookAttachments[]
       -> Gate binding hookAttachmentIds[]
            -> exact stage/edge, subject, timing, and protected successor
```

The attachment is part of reusable Gate composition, but the Hook procedure is
not embedded in `gate.json`. A Gate ref alone does not execute its Hooks. The
exact binding must select them, after which a runtime adapter resolves timeout,
order, idempotency, destination, and invocation evidence.

The Hook may request a Checker or provide a receipt used as Gate evidence, but
it cannot resolve the Gate. Gate evaluation, Hook receipt, authority,
activation, acceptance, and postcondition settlement remain distinct.

The reusable portfolio has three protocol classes:

| Gate Hook class       | Protocols                                                            | Native semantic owner                                                                                              |
| --------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| boundary timing       | harness PreHook/PostHook                                             | Gate Hook owns reusable before/after timing; exact Gate binding owns placement                                     |
| checkpoint capture    | session checkpoint, slice-delivery checkpoint                        | Gate Hook owns capture timing/receipt; the session or delivery Loop owns substantive state                         |
| Gate evidence adapter | shared-worktree preflight, worktree settlement, lifecycle transition | functional Loop/Checker owns evaluation; attached Gate owns normalized decision; Hook owns evidence-request timing |

### Management And Inspection Loops

Rules that every Loop may need are not copied into every functional Workflow.
The reusable
[Loop Governance Management Loop](../../artifacts/agent-loop/management/loop-governance-management/loop.yaml)
selects their applicable subset for an exact target scope and emits a
source-referenced `loop-governance-baseline/v1`. It owns governance fit,
control strength, Checker and Hook refs, exceptions, drift, and invalidation;
it does not execute managed Loops.

Diagnosis of one target belongs to the
[Loop Conformance Inspection Loop](../../artifacts/agent-loop/inspection/loop-conformance-inspection/loop.yaml).
It consumes the exact target revision and governance baseline, invokes a local
deterministic Checker, preserves findings and limitations, and emits a
`loop-conformance-report/v1`. It does not repair or accept the target.

The reusable
[Governance-Managed Loop Inspection Workflow](../../artifacts/workflows/loop-assurance/governance-managed-loop-inspection/workflow.json)
orders baseline management before inspection through typed Loop ports. This
separation keeps four concepts distinct:

```text
core architecture semantics
  != management policy and baseline
  != inspection evidence
  != lifecycle Hook timing
```

`agent-loop/v2` therefore supports Loop-local `checkerBindings` and Gate
bindings that select `hookAttachmentIds`. A Checker remains beneath its Loop's
`scripts/**`; reusable Hook protocols are owned beneath `artifacts/gates/hooks/**`.
Checker output, Hook receipt, and Gate state create no authority.

#### Core, Scripts, And Hooks Disposition

The cleanup boundary is responsibility-based rather than file-type-based:

| Current concern                                                                                                                 | Native owner                                                                                                    | Core/scripts/hooks disposition                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workflow/Loop/Agent responsibility split, scope, six-mode routing, Agent Architecture selection, and framework interoperability | framework specification, reusable Knowledge, or high-level Loop Architecture Component                          | use `spec/**` for cross-family invariants, Knowledge for reusable decision context, `components/**` for deterministic decisions, and Workflows for order |
| rules intended to apply across a bounded set of Loops, governance fit, control strength, exceptions, and drift                  | `management/loop-governance-management`                                                                         | old universal core routers are removed; express the active baseline through the management Loop                                                          |
| structural diagnosis of one exact Loop revision                                                                                 | `inspection/loop-conformance-inspection`                                                                        | keep the deterministic mechanism beneath the inspection Loop; do not add diagnosis algorithms to `core` or pretend validation is Hook                    |
| engineering evaluation, Gate assessment, calibration, optimization, observability, reconciliation, or successor work            | existing `assessment/**`, `improvement/**`, `observation/**`, or `work/**` Loop matching the functional outcome | canonical documents now live with those owners; do not recreate core compatibility copies                                                                |
| lifecycle boundary timing                                                                                                       | native Gate Hook plus Gate `hookAttachments` and exact binding selection                                        | retain only timing and receipt semantics as Gate Hooks; bind substantive conditions through their native Loop/Checker and Gate                           |
| source-package, documentation, Skill, and registry checks                                                                       | matching native specification, document Loop, or reusable-artifact lifecycle                                    | remove the root command layer; let the assurance Workflow compose bounded operations without taking over Checker meaning                                 |

The functional-core extraction applied these tests per document: requirement
parity, exact native owner, consumer closure, negative-case parity, and
generated projection parity. Engineering evaluation, for example, belongs to
the assessment Loop rather than the generic inspection Loop because its
functional outcome is an engineering assessment.

#### Harness Engineering Placement Boundary

`artifacts/loop-architecture/components/harness-engineering/**` is a temporary
compatibility collection, not a Loop Architecture Component. The evidence is
structural and semantic: it has no `component.json`, no component-owned typed
decision algorithm, and its own governance says it owns report-only plan
packet checks, evidence-intake and next-action procedures, Hook-set contract
validation, and assessment support. Component discovery therefore excludes it
intentionally; the directory name grants no Component status.

Do not add a cosmetic Component descriptor. New responsibility must follow its
native owner: plan/evidence assessment goes to the matching
`agent-loop/assessment/**` or work Loop, lifecycle timing and receipts go to
`artifacts/gates/hooks/**`, a reusable procedure becomes a Skill beneath the
narrowest owning Loop, and deterministic validation remains a Tool/Checker
beneath that owner. The current directory is frozen to compatibility fixes and
consumer-preserving references until a separately selected migration records
exact consumer closure, path mapping, checker parity, rollback, and settlement;
this source-gap change performs no broad move.

#### Current Core, Hook, And Script Cleanup State

The current repository retains only high-level core semantics. Native Hook,
root-script, lifecycle, and domain-named functional ownership transitions are
complete:

| Surface                                                                        | Current native meaning                                          | What remains at the old surface                                 | Removal state                                                            |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------ |
| former universal governance and execution-guardrail core routers               | management baseline plus exact-target inspection                | nothing                                                         | removed after active-consumer closure                                    |
| framework composition, routing, scope, and runtime-artifact boundary documents | Loop Architecture framework                                     | authoritative high-level semantics                              | retain                                                                   |
| assessment, improvement, observation, work, and Agent-responsibility documents | matching native Loop, Gate, Agent, Workflow, or Knowledge owner | nothing at the old core paths                                   | relocated after consumer migration                                       |
| seven native Gate Hook protocols                                               | reusable Gate evaluation timing and evidence capture            | `artifacts/gates/hooks/**` descriptors plus protocol companions | attach by ref to Gate definitions and select through exact Gate bindings |
| former Loop Architecture Hook root                                             | native `artifacts/gates/hooks/**` family                        | nothing                                                         | removed after active-consumer migration                                  |
| framework shape and package checks                                             | `agent-loop/spec/scripts/**`                                    | no root compatibility command                                   | native ownership complete                                                |
| link checks                                                                    | `agent-loop/document/documentation-surface/scripts/**`          | no root compatibility command                                   | native ownership complete                                                |
| Skill and registry checks                                                      | reusable-artifact lifecycle assessment and Skill scripts        | no root compatibility command                                   | native ownership complete                                                |
| functional Checker commands                                                    | native Loop or Agent specification                              | no root compatibility command                                   | native ownership complete                                                |

Three policy-heavy core documents have completed native-owner migration and
are removed rather than converted into Skills:

| Former core concern                                                          | Canonical native owner                                                                                 | Why this is not Skill meaning                                                                                                                          |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| user understanding, individual/team context delivery, and persona governance | `agent-loop/meta/mode-aware-prompt-assistance/user-understanding`                                      | schemas, evidence ceilings, exact consumer/digest/expiry bindings, timely rubrics, privacy, lifecycle, and non-authority policy are contract semantics |
| distributed collaboration and consensus governance                           | `agent-loop/meta/agent-coordination-policy/distributed-collaboration`                                  | collaboration topology, owner epochs, fencing, dissent, and recovery are reusable contract semantics                                                   |
| adaptive agent architecture transition governance                            | `agent-loop/improvement/reusable-artifact-capability-lifecycle/adaptive-agent-architecture-transition` | transition state, redistribution policy, safety gates, and anti-oscillation are Loop-owned semantics                                                   |

Their native packages include records, policy vocabularies, fixtures, and
deterministic validation. A future Skill is eligible only if repeated operation
evidence justifies a narrower preparation or Checker-running procedure; it
must reference these contracts and cannot recreate their meaning.

The native functional Checker ownership implemented by the current cleanup
slice is distributed rather than declared in one catalog:

| Functional Checker                                 | Native owner                                                       |
| -------------------------------------------------- | ------------------------------------------------------------------ |
| plan execution readiness                           | `agent-loop/document/plan-execution-readiness/scripts/**`          |
| portable documentation                             | `agent-loop/document/documentation-surface/scripts/**`             |
| Git operation readiness                            | `agent-loop/work/shared-worktree-coordination/scripts/**`          |
| runtime operation convergence                      | `agent-loop/observation/post-completion-reconciliation/scripts/**` |
| semantic contribution reconciliation               | `agent-loop/work/semantic-contribution-reconciliation/scripts/**`  |
| completion/successor reconciliation                | `agent-loop/work/successor-activation/scripts/**`                  |
| work-history, checkpoint, and recovery consistency | `agent-loop/work/session-handoff-resume/scripts/**`                |
| ubiquitous-language consistency                    | `agent-loop/management/loop-governance-management/scripts/**`      |
| reusable Agent Composition                         | `agents/spec/scripts/**`                                           |

Each owning Loop references its Checker through its native descriptor's
`toolBindings` or `checkerBindings` where that descriptor version supports the
field. The former root CLI and Python/CJS import surface has been removed.
Inter-Loop assurance order is expressed by the exact-target Workflow, not by a
replacement combined script or framework-wide inspection Loop.

### Native Pattern, Algorithm, And Component Layer

Loop Architecture now also owns a framework-internal high-level control layer:

```text
components/<unit>/
       component.json
       patterns/<policy-unit>/<native descriptor>
       compliance/requirements.json
       research/<algorithm>.research.json
       algorithms/<algorithm>/
         algorithm.json
         implementation.py
         schemas/{input,output}.schema.json
         evaluation/cases.json
         tests/test_implementation.py
  -> compositions/<unit>/composition.json
       + injected artifacts/agents/** Agent Architecture
       + injected artifacts/agent-swarms/** Agent Swarm
```

The Pattern owns independently injectable declarative policy. The Component
owns typed ports, compliance, implementation research, and the pure
deterministic `resolve(payload)` mechanism that realizes its high-level
responsibility. Common tools under `components/spec` validate those units but
own no decision meaning. The Composition binds every port, projects a
prompt-derived route into stage eligibility, orders the components, describes
how distributed artifact families are consumed, and defines one bounded
material-change reassessment and tool-neutral work-propagation edge.

Every pattern descriptor has an exact `componentRef`: routing policies bind
`execution-routing`, Workflow-pattern policies bind `agentic-architecture`,
and coordination policies bind `agent-architecture-coordination`. A pattern
unit owns its policy body, while the referenced component owns the framework
capability that selects and realizes it. Pattern units are therefore colocated
under that Component's `patterns/**` root and do not form another high-level
component family.

The Agentic Architecture component is also distinct from a reusable
inter-Loop `Workflow`. It decides the prompt-specific execution shape and
emits the selected Workflow-pattern and coordination-policy refs. Reusable
inter-Loop graphs remain under `artifacts/workflows/**`; the retired empty
`artifacts/loop-architecture/workflow/**` path has no semantic owner role.

This layer does not move Agent roles or swarm membership into Loop Architecture.
The default composition injects reusable Agent Architecture and Agent Swarm
candidates into topology selection. A deterministic extraction step reads the
native Swarm compatibility surface together with separately observed
availability and qualification; repository presence alone is rejected as reuse
evidence. Coordination receives only the selected pair. A checker rejects a
candidate swarm whose `agentArchitectureRef` is not one of the injected
architecture candidates, whose Workflow pattern lacks the selected coordination
policy, or whose coordination binding bypasses topology selection.
The tracked exact-ref lists are revision-bound bootstrapping defaults with
`candidateSetSemantics: non_exhaustive_snapshot`, not an exhaustive architecture
or swarm catalog; discovery may add other qualified native descriptors.

The current qualified Python algorithm set includes:

| Algorithm                        | Decision                                                                                                                                                               | Stability evidence                                                                           |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| six-mode route resolution        | blockers, eligibility, least-cost mode, reassessment triggers                                                                                                          | exact digest cases, repeated runs, malformed-input tests                                     |
| mode-reasoning control           | exact route/mode-state binding and create/use/supersede/observe/hold envelope lifecycle                                                                                | exact digest cases, all-six-mode coverage, boundary and stale-envelope negatives             |
| artifact-reuse resolution        | functional-concern coverage, qualification, compatibility, residual capability gaps                                                                                    | exact digest cases and candidate-order invariance                                            |
| execution-topology requirement   | `none`/Architecture-only/Architecture-plus-Swarm need from mode, roles, and operation capability                                                                       | exact digest cases and role-order invariance                                                 |
| Agentic Architecture selection   | activation evidence, disqualifiers, compatibility, structural-cost tie-break                                                                                           | exact digest cases and candidate-order invariance                                            |
| reusable Agent Swarm extraction  | native descriptor/Architecture integrity, qualification, pattern-policy compatibility, normalized agreement-policy digest                                              | exact digest cases and native-order invariance                                               |
| Agent execution topology         | Architecture/Swarm relationship, responsibility, pattern, policy, agreement-policy digest, and mode fit                                                                | exact digest cases and candidate-order invariance                                            |
| coordination-plan resolution     | six pattern-specific participant, communication, aggregation, bounded closure plans                                                                                    | exact digest cases and participant-order invariance                                          |
| role-context projection          | digest-bound least-context role capsules, dependency waves, and bounded aggregation replay                                                                             | exact digest cases and role-order invariance                                                 |
| Swarm agreement resolution       | exact pattern-policy binding, thresholds, veto, abstention, evidence, dissent, timeout                                                                                 | exact digest cases, policy-order invariance, typed negatives                                 |
| coordination closure             | exact topology binding, acknowledgement, agreement, dissent, timeout, settlement                                                                                       | exact digest cases and participant-order invariance                                          |
| Workflow frontier resolution     | immutable graph predecessors, joins, topology readiness, holds, convergence                                                                                            | exact digest cases and node-order invariance                                                 |
| material-change reassessment     | material paths, unchanged blocker, earliest affected component, successor revision                                                                                     | exact digest cases and path-order invariance                                                 |
| execution-shape transition       | mode change, `none`/Architecture/Swarm shape, predecessor disposition, settlement                                                                                      | exact digest cases and material-change-order invariance                                      |
| topology transition/reallocation | compatible successor, prior disposition, retained work, maximum-capacity matching                                                                                      | exact digest cases and work/role-order invariance                                            |
| work-change propagation          | propagated-work/current-work semantic relations, per-item disposition, affected Component closure, conditional structure view, portable next operation                 | exact digest cases, work-order invariance, structure and conflict counterexamples            |
| propagation continuation         | receiver-understanding alignment, operation/algorithm/input qualification, bounded retry, refresh, fallback, effect reconciliation, fast failure, and receipt re-entry | exact digest cases, candidate-order invariance, replay and permanent-failure counterexamples |

Work-change propagation does not begin with a fixed relocation, split, merge,
or Component mapping class. It compares the propagated successor work with the
receiving environment's current work items across objective, outcome,
requirement, concern, Bounded Context, responsibility, dependency, contract,
capability, effect, acceptance, structure, lifecycle-state, and evidence. The
resulting work-item decisions derive the affected Component closure. Structure
is then activated as a concern-specific view only when affected work or the
observed environment requires it. The algorithm emits one provider-neutral
runtime operation; transport delivery remains optional evidence and cannot
satisfy owner acceptance, application, verification, or accepted-outcome join.

The next operation is not executable merely because it was propagated. The
receiver first projects its interpretation of the exact semantic-resolution
digest. A Meta Loop algorithm compares sender and receiver statement coverage,
meaning, Bounded Context, context slice, excluded meanings, uncertainty, and
next action with a stage-local non-compensatory rubric. Missing facts request
bounded clarification; changed or introduced meaning returns to the source or
meaning owner; an unchanged unresolved fingerprint or exhausted round budget
stops the handoff.

Only an aligned projection enters propagation continuation. That Component
algorithm then qualifies exact operation support, required-input closure, and
validation evidence. Retry additionally requires a retryable failure,
replay-safe semantics, finite attempt/retry/same-fingerprint budgets, a backoff
policy, and one retry-layer owner. Unknown or partial effects require
reconciliation before replay; permanent semantic, contract, authorization,
application, or verification failures fail fast. Invocation success re-enters
the propagation receipt chain and cannot imply verification or accepted
outcome.

These implementations do not read files, clocks, randomness, process state,
network state, or provider state. Adapters must materialize a complete input
record before calling them. Their qualification has `authorityEffect: none`
and does not admit a runtime effect.

### Reliability And Research Admission

Algorithm development is source-traceable rather than prose-to-code by
intuition. Every algorithm descriptor names a structured research record; every
research requirement maps exact source ids to `implementation.py#resolve` and
evaluation case ids. The common evaluator checks exact output digests, repeated
execution, input immutability, permutation equivalence, typed negative cases,
schema conformance, and research traceability. A requirement without an
implementation path and counterexample remains unqualified.

Swarm descriptors now declare an `agreementPolicy` per compatible Workflow
pattern. The declaration owns participants, required roles, decision owner,
approval threshold, veto roles, abstention, evidence, dissent, and timeout
disposition. The `agent-architecture-coordination` Component consumes a
normalized digest-bound projection of that declaration. It first resolves the
communication plan, then resolves one finite agreement round, and finally
checks delivery and settlement closure. A runtime adapter may observe and
deliver role decisions but cannot invent or weaken the declared agreement
policy.

Agent agreement remains distinct from semantic truth, user acceptance, task
allocation, ownership transfer, replicated-control consensus, and effect
authority. Rejection, objection, abstention, veto, pending state, missing
evidence, dissent, and timeout remain separately attributable even when a
declared owner or quorum may continue to aggregation.

Coordination, Workflow frontier, transition, and reallocation methods use the
source synthesis in
`artifacts/knowledge/sources/agent-workflow-orchestration-transition-and-reallocation.md`.
It relates explicit graph orchestration, typed handoff, task lifecycle,
Contract Net, maximum bipartite matching, and work-stealing limitations to the
repository's ownership model. The mapping is deliberately conservative:
provider state is normalized outside source artifacts; `input-required` and
`authorization-required` never prove completion or authorization; matching
optimizes compatible coverage only; and in-flight work is retained rather than
stolen.

Reusable research operation is represented by
`artifacts/agent-swarms/research/component-algorithm-research/swarm.json`. Its
Agent Architecture separates coordination, local demand planning, context
curation, conditional external scouting, synthesis, and independent source
validation. External scouting activates only for a typed local evidence gap.
The Swarm may produce a research candidate, but source count, Agent agreement,
or validator success cannot publish knowledge, accept an algorithm, or grant a
runtime effect.

### Prompt-Driven Default Composition

The tracked composition never stores the user prompt. A runtime adapter parses
the prompt into a typed envelope containing an opaque `promptRef`, objective
revision, engineering objective, beneficiaries, quality scenarios, constraints,
a revision/digest-bound environment snapshot, acceptance-evidence obligations,
functional concerns, routing-fact reference, artifact-reuse policy, and
responsibility requirements. The envelope explicitly declares
`promptRetention: runtime_only` and `promptBodyStored: false`; prompt bodies,
private reasoning, transcripts, and runtime handles stay outside source.

```text
prompt-derived work request + distributed artifact-candidate projection
  + immutable Workflow graph and normalized observations when eligible
  -> execution-routing
  -> mode-reasoning-control
       -> native mode-aware prompt-assistance Meta Loop
  -> artifact-reuse-resolution
  -> agentic-architecture
  -> reusable-agent-swarm-extraction
  -> agent-execution-topology-selection
  -> agent-architecture-coordination
  -> workflow-execution-coordination
  -> adaptive-execution-control
```

Routing controls stage eligibility only:

| Route mode      | Activated responsibility                                                                 |
| --------------- | ---------------------------------------------------------------------------------------- |
| communication   | route, communication reasoning envelope, and relevant explanatory or knowledge artifacts |
| investigation   | route, investigation reasoning envelope, evidence, knowledge, and external facts         |
| single_task     | bounded selection, coordination, Workflow frontier, and transition path                  |
| loop            | iterative selection, coordination, Workflow frontier, and transition path                |
| orchestration   | multi-Agent topology, coordination, Workflow frontier, and transition path               |
| session_control | route and session-control reasoning envelope; no reusable execution topology is inferred |

Artifact assembly does not enumerate every unit in a global catalog. It names
the native family roots and their specifications. A runtime adapter discovers
and qualifies native descriptors and supplies an
`artifact-candidate-projection/v2` carrying producer and projection revision,
digest, observed-at/freshness, target applicability, consumer compatibility,
qualification evidence, and invalidation conditions; the reuse resolver
consumes its normalized candidate subset. The v1 schemas remain compatibility
inputs, while v2 producers must preserve missing or conflicting facts rather
than infer them. Family handling is intentionally distinct:

- a Loop remains the primary functional-requirement and local-lifecycle owner;
- a Workflow composes Loop ports, branches, joins, Gate refs, and convergence;
- a Gate is bound by reference to an exact transition and never implies
  approval;
- Agent profiles supply stable responsibility and Agent Architecture supplies
  static role topology;
- Agent Swarm supplies bounded dynamic coordination over one referenced Agent
  Architecture and declares its compatible Workflow-pattern-to-coordination-
  policy bindings without claiming runtime availability;
- Knowledge is normalized to candidate kind `knowledge` while its source
  Knowledge type remains metadata; qualification requires stable Knowledge ID,
  current source status and freshness, matching content/candidate revisions,
  digest, applicable objective/environment evidence, compatible consumer
  contracts, and explicit qualification evidence, while the native Knowledge
  Context contract remains the projection-semantics owner;
- external artifacts supply sanitized provider/domain facts and refresh
  boundaries; and
- Skill, Tool, and MCP bindings fill declared capability gaps through the
  primary Loop or external-domain owner without becoming requirement owners.

An uncovered material concern, incompatible route, or missing Architecture/
Swarm pair remains an explicit `require_context` or `hold` result. The
composition does not manufacture a substitute artifact, role, capability, or
authority.

When a reusable Workflow activates a Swarm-operated Loop node, its
`executionTopologyBindings` declares exact Workflow-pattern, coordination-
policy, Agent Architecture, and Agent Swarm tuples. Separate pattern and Swarm
allowlists are prohibited because their cross-product can admit an undeclared
pair. The binding requires component outputs for coordination planning and
closure, Workflow frontier resolution, and successor-topology disposition.
The Workflow checker proves static satisfiability and exact reference wiring;
the runtime adapter must still prove current qualification, activation,
delivery, and per-resource settlement. Inter-Loop execution order remains owned
only by `artifacts/workflows/**`.

### High-level Workflow Over Reusable Loops

A high-level Workflow is a reusable Loop-composition component. It owns the
acyclic or explicitly bounded graph that connects multiple reusable Loops to
one functional outcome. Each Loop remains independently reusable and retains
its own iteration, recovery, convergence, Agent Architecture, and local Gate
bindings.

```text
functional requirement set
  -> high-level Workflow
       -> Loop A
       -> typed handoff + Gate binding
       -> Loop B
       -> branch or fan-in
       -> Loop C
       -> Workflow terminal output and convergence
```

The high-level Workflow owns:

- Loop-node identities and immutable Loop refs;
- inter-Loop dependency edges, branching and fan-in;
- typed handoff contracts and requirement-to-output traceability;
- Workflow-level entry, terminal, failure, compensation, and convergence;
- Gate bindings on exact inter-Loop edges;
- supporting capability bindings that cannot be expressed by a Loop alone.

It must not copy Loop-local stages, Agent instructions, provider commands,
Gate policy bodies, mutable assignments, or runtime evidence. A Workflow
composition is not execution evidence and does not activate its referenced
Loops.

The canonical machine-readable owner for new compositions is
`workflow-composition/v2`. Version 2 binds Loop-owned input/output ports and
requirement refs without importing package-owned semantic contracts.
Historical `workflow-composition/v1` records are evidence inputs only.
Reusable local topology remains in each Loop's finite
`localWorkflow`; it is not centralized in a pattern catalog and is not a
substitute for an inter-Loop Workflow composition.

The framework consumes a reusable Workflow only through its exact
`artifacts/workflows/**/workflow.json` ref. It must not copy the Workflow graph
into `components/agentic-architecture` or treat a Workflow-pattern policy as
that graph. The component-owned policy answers _which execution shape fits_;
the reusable Workflow answers _which Loops and handoffs realize the functional
outcome_.

### Functional Requirement Ownership

Each functional requirement has exactly one primary owning Loop, even when a
high-level Workflow composes several Loops. Cross-cutting requirements may be
consumed by several Loop nodes, but their semantic owner remains singular.

```text
functional requirement
  -> primary owner Loop
       -> Loop-local Workflow
       -> Agent Architecture
       -> Agent profiles
       -> Agent Swarm when bounded dynamic coordination is required
       -> Gate bindings
       -> contracts and checkers
       -> runtime evidence

several owner Loops
  -> one high-level Workflow composition
```

`agent-loop/v2` makes requirement ownership and Loop ports explicit, while
`workflow-composition/v2` audits only the requirement ref, node, port binding,
edge, join, and convergence chain. Agent Architecture, Agent profiles, local
Gate bindings, iteration, recovery, and completion remain inside the owning
Loop. Legacy `workflow-composition/v1.realizationBindings` records are
historical inputs only and are not an active authoring or ownership model.

Each v2 functional Requirement owns one descriptor below its primary Loop and
is referenced directly by that Loop and any composing Workflow. No membership
catalog, Agent-context catalog, Concern catalog, or second generated
traceability owner is required. Package-era manifests and Concern descriptors
have been removed from active source.

### Declarative Coverage And Capability Fallback

Prefer the smallest reusable representation that owns the requirement without
manufacturing a Loop:

| Requirement shape                               | Reusable representation | Required boundary                                                                                           |
| ----------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| lifecycle, retry, recovery, convergence         | `Loop`                  | finite entry/exit and settlement                                                                            |
| multi-Loop ordering, branching, fan-in          | high-level `Workflow`   | typed inter-Loop handoff                                                                                    |
| stable responsibility and output                | `Agent profile`         | authority-neutral runtime binding                                                                           |
| responsibility topology and aggregation         | `Agent Architecture`    | independence and settlement                                                                                 |
| bounded dynamic role operation                  | `Agent Swarm`           | finite selection, dispatch, stop, settlement                                                                |
| transition or effect condition                  | `Gate`                  | exact binding and separate authority                                                                        |
| bounded repeatable human/agent procedure        | `Skill`                 | inputs, outputs, stop and failure                                                                           |
| deterministic transformation or validation      | `Tool`                  | application port and typed result                                                                           |
| remotely discoverable multi-consumer capability | `MCP binding`           | trust, schema, qualification and revocation                                                                 |
| provider or external-domain capability/fact     | `External artifact`     | freshness, adapter and fallback                                                                             |
| reusable cross-owner capability packaging       | `Plugin`                | native owner closure, honest host projection, execution profile, supply chain, lifecycle, and observability |
| bounded external engineering experiment         | `Simulation Loop`       | provider adapter, frozen population, Oracle-first admission, privacy, and settlement                        |

A Plugin, Skill, Tool, MCP surface, or External artifact supports a Loop; it does not
silently become a Loop, Agent, Gate, or authority. The high-level Workflow
binds such support through an application port, capability requirement,
qualification reference, effect class, fallback, and failure policy.

Plugin is a native Artifact family candidate, not a fourth capability fallback
kind. The reuse resolver may select a qualified Plugin to package exact native
refs, after which an exact Tool still passes Tool Capability Resolution and
runtime admission separately.

### External Artifact Boundary

`artifacts/external/**` owns source-managed, sanitized and versioned knowledge
about externally owned providers and domains that Loop Architecture consumes.
Examples include model capability and price snapshots, CLI/API/MCP capability
profiles, adapter compatibility, supported effects, known limitations, and
refresh triggers.

```text
artifacts/external/<domain>/<artifact>/
  external-artifact.json       identity, owner, evidence and lifecycle
  <provider-fact-files>        versioned capability snapshots
  references/                  optional owner documentation pointers
```

Loop Architecture owns the provider-neutral contract and application-port
semantics. The external artifact owns volatile provider facts. Runtime adapters
own exact API, CLI, MCP, authentication, retry and response translation.
Skills may own version-matched operating procedures. Mutable locators,
credentials, sessions, raw provider payloads and effect attempts remain in the
local runtime envelope, never in tracked external artifacts.

An external artifact has `authorityEffect: none`. Filesystem presence,
registration, qualification, or a connected MCP server does not grant
capability use or effect authority.

### External Simulation Provider Boundary

An external simulation provider is also not a Loop Architecture component.
Harbor, Inspect AI, or a future benchmark service may package tasks, construct
sandboxes, invoke models, run protected verifiers, export rewards, and clean up
provider resources. Those mechanics belong to the reusable
[Engineering Workset Simulation Loop](../../artifacts/agent-loop/assessment/engineering-workset-simulation/loop.yaml)
and its provider adapter. Harbor-specific contracts therefore live under
`adapters/harbor/**`, not under `artifacts/loop-architecture/**` and not inside
the reusable Artifact being evaluated.

```text
user engineering objective
  -> Requirement Context Handoff Meta Loop
       -> typed requirement statements, concern/context slices, translation
       -> receiver-produced interpretation and non-compensatory alignment
       -> semantic-consumption Gate
  -> reusable Artifact and Loop Architecture composition
  -> Prompt-Driven Subject Operation Workflow
       -> native Mode-Aware Prompt Assistance Meta Loop
            -> exact six-mode profile, purpose-bound context, rubric and advisory envelope
       -> native Workflow Pattern Execution Work Loop
       -> Subject-owned Agent-profile activation and typed cooperation packets
       -> content-bound Subject topology operation receipt
  -> optional external-workset evaluation Workflow
       -> Working Memory Loop
            -> objective-scoped namespace, cursor, checkpoint and retention binding
       -> Engineering Workset Simulation Loop
            -> provider adapter (Harbor)
            -> run-private task, model, verifier and container operation
            -> validate and project the Subject receipt without creating it
            -> settled simulation evidence
       -> Engineering Evaluation Loop
            -> provider-independent rubric and evidence ceiling
            -> report-only disposition
       -> separately admitted Artifact improvement owner
```

The Requirement Context Handoff Meta Loop runs before routing and again at
every direct or structured user/software-Agent/human-Agent semantic boundary.
It is independent of Workflow Pattern, Agent Architecture, Agent Swarm, and
transport. Its semantic-context-fidelity Gate opens context consumption only
for an exact resolved digest whose receiver-produced interpretation aligns on
statement meaning, Bounded Context, exclusions, uncertainty, and next action.
Message delivery and a scalar acknowledgement are insufficient. The
Mode-Aware Prompt Assistance Meta Loop owns selected-mode observable
reasoning obligations, purpose-bound context filtering, ordered rubric layers,
and an advisory budget envelope. Workflow Pattern Execution owns the
provider-neutral Subject operation request, reusable profile activation, typed
packet, Workflow record, and operation receipt meaning. The simulation Loop
owns source/license/population freeze, provider/platform qualification,
Oracle-first admission, paired-arm identity, normalized observations, privacy,
and provider-resource settlement. It consumes the Subject receipt and cannot
create Agent actors or packets. Engineering Evaluation owns rubric meaning and
interpretation. Reusable Artifact owners own their responsibility and contract.
Loop Architecture owns routing, composition, Workflow-pattern and coordination
algorithms. A benchmark reward cannot cross these boundaries as acceptance or
improvement authority.

Mutable simulation evidence is retained only inside the namespace supplied by
the reusable Working Memory Loop. The memory Loop owns namespace, cursor,
checkpoint, retention, expiry, and invalidation meaning; the Simulation Loop
owns the provider evidence lifecycle inside that binding. Neither ownership is
replaced by an ad hoc Harbor output directory.

The canonical Subject-operation order is
[Prompt-Driven Subject Operation Workflow](../../artifacts/workflows/agentic-execution/prompt-driven-subject-operation/workflow.json).
The optional evaluation successor is
[External Workset Artifact Evaluation Workflow](../../artifacts/workflows/engineering-evaluation/external-workset-artifact-evaluation/workflow.json),
which consumes the exact v2 Subject receipt. Together they prevent a Harbor
environment failure from being mislabeled as an Artifact or Loop Architecture
gap and prevent unsettled provider evidence from entering evaluation.

The canonical responsibility separation is owned by:

- [Workflow, Loop, And Agent Responsibility Governance](../../artifacts/loop-architecture/spec/workflow-loop-agent-responsibility-governance.md)
- [Agent Composition Governance](../../artifacts/agents/spec/agent-composition-governance.md)
- [Engineering Gate Governance](../../artifacts/gates/spec/engineering-gate-governance.md)

## Framework Loop And Requirement Instances

Use one reusable framework Loop, provisionally named
`loop-architecture-requirement-realization`, to realize one bounded functional
requirement at a time.

Its objective class is:

> Classify one Loop Architecture requirement, resolve reusable coverage,
> compose the smallest sufficient Loop/Workflow/Agent Architecture/Agent/Gate
> set, realize one candidate, validate it independently, route owner acceptance
> and integration separately, settle resources, and record improvement evidence.

Its conceptual lifecycle is:

```text
requirement intake
  -> concern classification
  -> reusable coverage and residual-gap resolution
  -> composition selection
  -> candidate realization
  -> deterministic validation
  -> independent semantic review
  -> owner acceptance and integration
  -> postcondition, settlement, and improvement
```

These are evidence-oriented stages, not a selected multi-phase implementation
plan. A concrete execution activates only the stages required by the selected
concern profile and risk/effect class.

## Requirement Classification Axes

Every requirement should be classified independently on four axes. Combining
the axes prevents directory placement, artifact kind, lifecycle, and authority
from being inferred from one another.

### Concern Axis

| Concern ID                                       | Functional responsibility                                                                                    | Typical reusable owners                                               |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| `architecture_language_and_boundaries`           | preserve terms, identities, invariants, responsibility separation, and context-map edges                     | core governance, native specifications, and owned descriptors         |
| `scope_and_ownership`                            | bind framework/team/personal scope, parent, owner, ceilings, feedback, and retirement                        | owning Loop descriptor and core scope governance                      |
| `routing_and_pattern_selection`                  | select six-mode structure and the smallest evidence-supported Agentic Architecture policy                    | execution-routing and agentic-architecture components                 |
| `workflow_loop_and_dynamic_composition`          | compose topology, bounded iteration, recovery, and finite residual-gap blueprints                            | native Loop, Workflow, and Agent Swarm descriptors                    |
| `agent_responsibility_and_instruction_quality`   | bind purpose, output, evidence, skill, prompt, knowledge, decision, and stop behavior                        | native Agent Profile and supporting capability refs                   |
| `agent_architecture_and_collaboration`           | bind role independence, delegation, validation, aggregation, handoff, and settlement topology                | Agent Architecture profile and composition binding                    |
| `knowledge_context_and_memory`                   | select claims, preserve provenance/conflict, project bounded context, and isolate memory                     | knowledge/context/memory contracts                                    |
| `authority_admission_and_assurance`              | separate evidence, qualification, permission, HITL, acceptance, activation, and postcondition                | Gate, authority, admission, HITL, and assurance contracts             |
| `runtime_capability_tools_and_environment`       | qualify execution surfaces, tools, MCP, providers, filesystem, and effect reconciliation                     | capability profile and provider/tool adapters                         |
| `work_coordination_and_phase_control`            | bind objective revisions, dependencies, phase state, Tasks, ownership, and change propagation                | work/phase coordination contracts                                     |
| `execution_handoff_synthesis_and_review`         | execute bounded lanes and retain accepted, rejected, deferred, dissenting, and unresolved outputs            | execution, handoff, fan-in, and review contracts                      |
| `runtime_state_lifecycle_and_recovery`           | preserve selected, activated, completed, accepted, converged, interrupted, recovered, and settled identities | runtime session, ledger, checkpoint, and recovery contracts           |
| `worktree_source_control_and_delivery`           | protect bases, ownership, contributions, integration, external delivery, read-back, and retirement           | worktree, source-control, contribution, and delivery contracts        |
| `artifact_privacy_retention_and_publication`     | separate reusable source, generated evidence, mutable state, history, privacy, and publication               | runtime artifact, memory, retention, and publication contracts        |
| `quality_evaluation_observation_and_improvement` | validate contracts, evaluate outcomes, observe joins, improve, promote, supersede, and retire                | checker, rubric, evaluation, observability, and improvement contracts |

One concern is `primary`. Other affected concerns are `cross_cutting`. A
cross-cutting concern adds a required contract, reviewer, or Gate; it does not
automatically add another Loop or execution phase.

### Lifecycle Purpose Axis

Classify the requested operation as one of these Loop purposes:

| Loop purpose           | Starts when                                                                    | Terminal output                                                |
| ---------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| `define`               | a stable meaning, invariant, vocabulary, policy, or Gate definition is missing | reviewable definition/contract candidate                       |
| `compose`              | registered artifacts may jointly cover the requirement                         | composition candidate or exact residual-gap record             |
| `execute_and_converge` | one composition has been selected and execution is authorized separately       | validated output, handoff, delivery, and settlement evidence   |
| `evaluate_and_improve` | exact candidate or settled observations exist                                  | assessment and reuse/improve/retain/retire disposition         |
| `promote_or_retire`    | representative evidence and an explicit owner decision are available           | separately authorized lifecycle transition or no-change result |

### Scope Axis

Use the scope order in
[Loop Scope Hierarchy Governance](../../artifacts/knowledge/architecture/loop-scope-hierarchy-governance.md):

```text
framework -> optional team -> optional personal template -> runtime instance
```

- Framework artifacts own common semantics, compatibility, ceilings, and
  lifecycle rules.
- Team artifacts narrow one durable workstream or context.
- Personal artifacts are identity-free templates and may only narrow parent
  policy.
- A runtime instance is not a fourth reusable scope.

### Control-Strength Axis

Keep lifecycle status and enforcement strength separate:

- lifecycle: `candidate`, `pilot`, `operating`, `deprecated`, `retired`;
- control strength: `documentation`, `report_only`, `strict`, `hard_gate`.

A checker passing, an Agent completing, or a Gate evaluation returning `open`
does not promote either axis automatically.

## Agent Responsibility Set For This Loop

The reusable Loop should bind the smallest applicable set of native Agent
Profiles. The classes below are explanatory role shapes, not a source catalog;
each selected profile remains the owner of its own purpose and output.

| Responsibility class   | Owned output                                                                           | Explicit non-authority                                    |
| ---------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `orchestrator`         | requirement classification, selected composition, stage routing, and final aggregation | semantic truth, policy approval, acceptance, integration  |
| `domain_lead`          | concern-specific invariant and boundary decision candidate                             | final source or lifecycle acceptance                      |
| `builder`              | exact artifact candidate and implementation trace                                      | independent validation and self-acceptance                |
| `validator`            | exact-candidate validation report bound to criteria revision                           | repair, acceptance, integration                           |
| `specialist`           | bounded finding packet for one capability or concern                                   | global composition decision                               |
| `governance_steward`   | policy-fit, control-strength, migration, and promotion recommendation                  | runtime activation or protected effect                    |
| `qualification_issuer` | exact capability or reviewer-eligibility receipt                                       | capability invocation or effect authority                 |
| `integration_owner`    | accepted-candidate integration or explicit no-integration receipt                      | mutation of the reviewed candidate or validation criteria |

Reusable profiles state purpose, input evidence, output, skills, stop behavior,
authority ceiling, validation, lifecycle owner, and retirement. A runtime
assignment supplies current identity, claims, capabilities, and expiry.

## Agent Architecture Selection

The default architecture for one bounded requirement is a `pipeline` with a
nested `generator_validator` boundary:

```text
orchestrator
  -> concern owner or domain lead
  -> artifact builder
  -> independent validator
  -> acceptance/integration owner
```

Select another pattern only when its distinguishing evidence exists:

| Evidence shape                    | Architecture pattern      | Required additional evidence                                            |
| --------------------------------- | ------------------------- | ----------------------------------------------------------------------- |
| independent concern reviews       | `fan_out_fan_in`          | shared input, bounded lanes, finding packets, fan-in owner and rule     |
| capability-specific route choice  | `expert_pool`             | candidate capabilities, selected reason, rejected reasons               |
| bounded author/validator revision | `generator_validator`     | exact criteria, separate bindings, attempt limit and stop policy        |
| runtime-discovered assignments    | `supervisor`              | dynamic assignment rule, worker cap, interruption and settlement policy |
| multiple durable ownership levels | `hierarchical_delegation` | non-overlapping subareas, local synthesis, escalation and global fan-in |

Agent count, role names, worktree lineage, or a coordinator label are not Agent
Architecture evidence.

## Reusable Gate Units And Placement

Gate definitions are reusable. Gate bindings are exact to a requirement,
candidate, transition, resource, or effect.

| Gate definition            | Typical binding                               | Required result before successor                                                                   |
| -------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `requirement_admission`    | Loop entry                                    | objective, requested output, scope and unknowns are explicit                                       |
| `scope_owner_authority`    | classification to composition                 | scope, owner, parent and ceilings are resolved or held                                             |
| `reuse_resolution`         | composition to new construction               | reuse, compose and improve alternatives were evaluated before residual-gap creation                |
| `responsibility_boundary`  | composition result                            | Loop, Workflow, Agent Architecture, Agent, Gate, Hook and runtime responsibilities do not collapse |
| `contract_completeness`    | candidate to validation                       | required vocabulary, schema, examples, failure semantics, compatibility and validation exist       |
| `deterministic_validation` | validation entry/exit                         | exact candidate and criteria revisions pass or produce typed findings                              |
| `independent_review`       | validated candidate to acceptance             | non-author validator reviews the frozen candidate and preserves dissent/unknowns                   |
| `authority_acceptance`     | protected source/lifecycle/effect boundary    | exact positive authority or decision receipt exists                                                |
| `integration_activation`   | accepted candidate to direct successor/effect | candidate, base, environment, locks, authority and validity are fresh                              |
| `postcondition_settlement` | attempted effect to Loop completion           | read-back, recovery, delivery, resource release and ledger convergence are reconciled              |
| `improvement_disposition`  | settled outcome to close                      | reuse, improve, retain, promote, supersede or retire disposition is recorded                       |

Preserve `unresolved`, `open`, `closed`, `held`, `routed_to_hitl`, `expired`,
`unavailable`, and `not_applicable`. Evaluation, authority, activation, and
postcondition receipts remain distinct.

### Current Reusable Gate Hook Placement

| Reusable Gate               | Attached Gate Hooks                                   | Reusable purpose                                                                                                                                                    | Example consumer selection                                        |
| --------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `loop-governance-baseline`  | harness PreHook, harness PostHook                     | capture the baseline-evaluation boundary and post-evaluation receipt                                                                                                | management Loop and loop-assurance Workflow                       |
| `loop-conformance-evidence` | harness PreHook, session checkpoint, harness PostHook | capture exact-target inspection evidence around Gate evaluation                                                                                                     | conformance-inspection Loop                                       |
| `worktree_write_admission`  | worktree settlement, shared-worktree preflight        | gather current settlement and conflict evidence before write admission                                                                                              | any Loop or Workflow proposing a repository writer                |
| `postcondition_settlement`  | slice-delivery checkpoint, worktree settlement        | expose optional delivery/resource settlement evidence for completion                                                                                                | effectful or delivery-oriented Loop                               |
| `improvement_disposition`   | lifecycle transition                                  | capture lifecycle evidence before improve/promote/retire disposition                                                                                                | reusable-artifact improvement Loop                                |
| `semantic_context_fidelity` | semantic-context handoff                              | capture proposal, receiver projection, alignment decision, clarification/rejection checkpoint, and consumption disposition without sending or rewriting the message | any direct or structured user/software-Agent/human-Agent boundary |

These attachments make common Hook protocols reusable with the Gate, but they
remain inert until the exact consumer binding selects their attachment ids.
Required versus optional receipt semantics remain on each Gate attachment.

## Requirement Ownership And Placement

Do not add one more central requirement list when a stable artifact class can
own the requirement directly.

| Requirement kind                                          | Canonical owner                                                                                                                |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Loop lifecycle invariant                                  | Loop governance/contract                                                                                                       |
| stage/edge/handoff invariant                              | Workflow kernel or Workflow contract                                                                                           |
| role purpose/output/stop invariant                        | Agent profile                                                                                                                  |
| independence/delegation/fan-in invariant                  | Agent Architecture profile or composition binding                                                                              |
| transition/resource/effect condition                      | Gate definition and exact binding                                                                                              |
| reusable routing/selection/closure/reassessment algorithm | owning high-level component's local algorithm unit with Python implementation, research trace, schemas, evaluations, and tests |
| record shape or deterministic invariant                   | native family schema and checker                                                                                               |
| reusable Gate-evaluation timing and evidence capture      | native Gate Hook descriptor, Gate attachment, and exact Gate-binding selection                                                 |
| current candidate, assignment, receipt or state           | runtime memory/evidence, never reusable source                                                                                 |

Every requirement should be expressed once by its semantic owner and referenced
by Loop composition. A generated registry or router may project the
requirement, but it must not restate or own it.

## Target Source Layout

The current responsibility layout follows
`family/domain/unit/native descriptor`:

```text
artifacts/
  loop-architecture/
    spec/                         cross-family framework invariants
    components/<unit>/
      component.json              typed high-level responsibility and injection ports
      patterns/<policy-unit>/     Component-owned routing, Workflow-pattern, or coordination policy
      compliance/                 required ports, invariants, checks, and refusals
      research/                   source-to-requirement-to-evaluation trace
      algorithms/<unit>/          Python decision engine, schemas, evaluations, and tests
    components/spec/              common schemas, Pattern envelope/checker, and meaning-neutral tools
    compositions/<unit>/          checked ordering, bindings, outputs, and reassessment
    skill/                        framework-wide bounded reusable procedures only
    registry/                     generated/disposable projections

  agent-loop/
    spec/                         package-independent Loop, requirement, and port shapes/checks
    management/<loop>/            cross-Loop policy baseline and drift management
    inspection/<loop>/            exact-target read-only diagnosis
    <domain>/<loop>/
      loop.yaml                   reusable Loop, local lifecycle, ports, roles, and Gate bindings
      governance.md               responsibility, invariants, guardrails, and invalidation
      policy/*.policy.json        machine-readable functional policy owned by this Loop
      requirements/<unit>.requirement.json
      skill/*/SKILL.md             bounded repeatable operating procedure
      schemas/, examples/, scripts/ optional Loop-local deterministic support assets
    assessment/engineering-workset-simulation/
      loop.yaml                   provider-neutral simulation lifecycle and ports
      adapters/<provider>/        provider-specific qualification, materialization, observation, and cleanup translation
    meta/requirement-context-handoff/
      loop.yaml                   pattern-independent user/software-Agent/human-Agent semantic-boundary Meta Loop
      algorithms/                requirement and Ubiquitous Language reconciliation
      policy/, requirements/, skill/, research/, vocabularies/

  agents/<domain>/
    agents/                       reusable role profiles and colocated *.agency.json envelopes
    architectures/                reusable responsibility topology and subject-Agency policy

  agents/spec/
    README.md                     reusable Agent artifact responsibility standard
    schemas/                      Agent Profile, Architecture and Context shapes
    scripts/                      shared source-conformance checks

  workflows/<domain>/<unit>/
    workflow.json                 Loop refs, port handoffs, joins, and convergence only

  workflows/spec/                canonical workflow-composition/v2 shape and checks

  gates/<domain>/
    <gate-unit>/gate.json         one independently owned Gate definition
    execution-preparation/semantic-context-fidelity/gate.json
                                  reusable semantic-consumption condition

  gates/hooks/<hook-unit>/
    hook.json                     reusable Gate Hook timing/evidence protocol
    protocol.md                   authored procedure and receipt guidance
    semantic-context-handoff/     pattern-independent semantic-boundary checkpoint protocol

  gates/spec/                    reusable Gate and Gate Hook shapes/checks

  agent-swarms/<domain>/<unit>/
    swarm.json                    bounded dynamic role operation policy

  agent-swarms/spec/             reusable Agent Swarm shape and checks

  plugins/<domain>/<unit>/
    plugin.md                     discovery front matter
    artifact-plugin.json          provider-neutral capability composition
    artifact-plugin.schema.json   package-local descriptor contract
    plugin-use-rubric.json        package-local use and lifecycle judgment
    plugin-operation-policy.md    package-local operation and output boundary
    .codex-plugin/plugin.json     optional honest Codex host projection
    skills/                       thin host routing Skills; native semantics remain at owner refs
    scripts/                      package-local validation only

  agent-loop/management/artifact-plugin-lifecycle/
    loop.yaml                     report-only portfolio and lifecycle operation
    rubrics/                      boundary-timing judgment, not package use semantics

  ../governance/artifacts/artifact-plugin-fitness.mjs
                                  repository-wide Plugin invariant fan-in

  external/<domain>/<artifact>/
    external-artifact.json        owner, evidence, freshness and qualification
    <fact-files>                  sanitized versioned external facts
```

The common root does not own live model/provider selection, current work
assignment, run state, credentials, sessions, raw provider payloads, or
generated finding packets.

### Package Retirement Direction

The package tree is retired by moving each responsibility to its native
artifact family, not by recreating the same central contract tree elsewhere:

| Package-era responsibility                                                | Target owner                                                                                |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Loop lifecycle, functional requirement, local ports, recovery, completion | `artifacts/agent-loop/spec/**` and the owning Loop                                          |
| Agent profile and topology                                                | `artifacts/agents/spec/**` and native Agent artifacts; each profile owns its responsibility |
| reusable Gate definition, normalized decision states, and attached Hooks  | `artifacts/gates/spec/**`, native Gate units, and `artifacts/gates/hooks/**`                |
| inter-Loop ordering, branching, handoff, join, convergence                | `artifacts/workflows/spec/**` and native Workflow compositions                              |
| bounded dynamic role operation                                            | `artifacts/agent-swarms/spec/**`                                                            |
| routing, Workflow-pattern, and coordination policy                        | owning `artifacts/loop-architecture/components/<component>/patterns/**` unit                |
| deterministic selection, closure, and material-change logic               | owning `artifacts/loop-architecture/components/<component>/algorithms/**` unit              |
| high-level component responsibility, compliance, research, and injection  | `artifacts/loop-architecture/components/**`                                                 |
| inter-component ordering and binding                                      | `artifacts/loop-architecture/compositions/**`                                               |
| provider/domain facts and capability observations                         | `artifacts/external/**`                                                                     |
| reusable knowledge                                                        | `artifacts/knowledge/**`                                                                    |
| mutable state and immutable run evidence                                  | `.collab/memory/**` and `.collab/artifacts/**`                                              |

Historical records may retain a package-era ref as evidence. Active source and
generated projections must not use such a ref as the owner of a Loop,
requirement, Agent, Gate, Workflow, policy, or operational contract.

## Removal And Reduction Model

There are four different meanings of "remove". Every migration must state
which one applies.

1. `remove_from_reusable_inventory`: keep a file as navigation/history but stop
   treating it as an independently reusable responsibility.
2. `reduce_to_router`: retain a short entry document while moving semantic
   requirements to their actual owners.
3. `relocate`: preserve content under the correct source owner and remove the
   old path after consumer migration.
4. `delete_after_supersession`: remove source only after semantic parity,
   consumer closure, rollback and acceptance are proven.

An incoming-reference count of zero is discovery evidence only. It is not
deletion authority or proof that runtime consumers do not exist.

## Completed Disposition Group A: Plan History

The implementation history formerly stored at:

```text
artifacts/loop-architecture/plans/workflow-pattern-extensibility-v2/**
```

It contains one task- and commit-bound implementation plan plus four phase
documents. That is planning/execution history rather than reusable framework
semantics. Its durable pattern decisions now have owners in the Workflow
Pattern Registry, execution record, documentation surface, and related
contracts.

has been relocated to:

```text
docs/plan/loop-architecture/workflow-pattern-extensibility-v2/**
```

Completed disposition:

- extract any still-unique invariant into its owning contract;
- preserve implementation history under `docs/plan/**`;
- remove all five plan files from the reusable artifact inventory;
- remove the `artifacts/loop-architecture/plans/` root when it becomes empty.

The relocation is complete when the final checks confirm:

- no unique invariant remains only in the plan;
- every live consumer references the owning contract or retained history path;
- generated registry and documentation projections no longer classify the
  plan as `contract_checker` or framework governance;
- strict links, registry checks, and relevant Workflow registry tests pass.

## Completed Disposition Group B: Generated Views And Routers

The former multi-view registry has been reduced to two report-only discovery
projections and is no longer classified as multiple semantic artifacts:

```text
artifacts/loop-architecture/registry/reusable-artifact-inventory.json
artifacts/loop-architecture/registry/by-reusable-artifact-kind.md
```

The files remain committed generated outputs for native artifact discovery and
drift checking. They are not a membership catalog, compatibility router,
semantic owner, or execution-order source. The exhaustive compatibility index
and facet-specific registry views are removed after active consumers migrate;
execution order remains owned by `artifacts/workflows/**`.

The inventory generator removes these false responsibility identities:

- `governance:loop-architecture` when it represents only the root router;
- `hook:readme` for compatibility or family README routes;
- phase-plan documents classified as `contract_checker`;
- generated view files classified as owner contracts.

It records authored non-reusable routers and compatibility paths separately
from disposable generated projections. They participate in source routing and
drift checks without acquiring reusable ownership.

## Completed Disposition Group C: Gate Hook Responsibility Reclassification

The former `artifacts/loop-architecture/hooks/**` root is removed. Native
reusable protocols live as `gate-hook/v1` units under
`artifacts/gates/hooks/**`. Gate definitions attach compatible protocols by
ref, and exact Loop or Workflow Gate bindings select attachment ids.

This is not a global ordered list. A Gate reference does not implicitly run
every attached Hook, and a Hook receipt does not resolve its Gate.

The implemented semantic reclassification is:

| Current hook-like surface                                                                                                                                                      | Target responsibility                     | Candidate action                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `loop-start.md`, `context-selection.md`, `knowledge-discovery.md`, `pre-route-workflow-resolution.md`, `agent-composition.md`, `model-cost-selection.md`, `slice-execution.md` | Workflow activity or application use case | remove from Hook catalog after the requirement-realization Workflow owns the stage and exact Hook bindings, if any, are separate |
| `package-review.md`, `plan-readiness-review.md`, `validation.md`, `phase-acceptance-gate.md`                                                                                   | Check/Rubric/Gate definition plus binding | move reusable condition semantics to Gate/check owner; retain only a timing adapter if runtime invocation is still required      |
| `session-handoff.md`, `session-resume-acceptance.md`, `checkpoint-recovery.md`, `workspace-memory-operation.md`                                                                | nested Loop or lifecycle use case         | bind as nested Loop/Workflow activity; remove the misleading claim that the procedure itself is only a Hook                      |
| `github-work-item-reconciliation.md`, `semantic-contribution-reconciliation.md`, `lifecycle-ledger-reconciliation.md`                                                          | reconciliation Loop/use case              | keep the domain contract and replace the Hook file with an exact lifecycle binding or short compatibility shim                   |
| `skill-improvement.md`, `composition-improvement-review.md`                                                                                                                    | improvement Loop/use case                 | represent outputs and termination in the improvement Loop; retain post-settlement Hook only if exact timing remains valuable     |
| harness Pre/Post, session checkpoint, slice-delivery checkpoint                                                                                                                | Gate boundary/checkpoint protocol         | own as `artifacts/gates/hooks/<unit>/hook.json`; attach by ref and keep Gate policy meaning outside the Hook                     |
| shared-worktree preflight, worktree settlement, lifecycle transition                                                                                                           | Gate evidence adapter                     | own timing/receipt under `artifacts/gates/hooks/**`; resolve evaluation through native Loop/Checker and decision through Gate    |

The compatibility surfaces represented by the first five rows are removed.
Their native owners remain; the final two rows are the seven native Gate Hook
units. Their protocol companions are narrowed to timing and receipt behavior
so they do not copy reconciliation, supervision, acceptance, or successor
Workflow order. Historical refs do not restore the removed Loop Architecture
Hook root or semantic ownership there.

The former `artifacts/loop-architecture/skill/**` root is also removed.
Functional procedures now live beneath their consuming Loop or Agent context;
the general Loop-operation procedure belongs to
`artifacts/agent-loop/work/workflow-pattern-execution/skill/loop-operation/`.
Framework Components may be consumed by a Skill, but they do not own Skill
packages.

## Completed Disposition Group D: Reusable Loop Lifecycle

The former `artifacts/loop-architecture/lifecycle/loop-lifecycle.md` combined
four different lifecycles:

1. reusable Loop package lifecycle;
2. generated plan execution readiness;
3. runtime work-session lifecycle;
4. task-specific dynamic composition lifecycle.

Its reusable Loop package lifecycle is now owned at
`artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/lifecycle/loop-package-lifecycle.md`.
The other sections were routed to their exact owners:

- generated plan readiness belongs to `harness-phase-contract` and phase
  acceptance governance;
- runtime work-session lifecycle belongs to runtime work-session governance
  and session/ledger contracts;
- dynamic composition lifecycle belongs to dynamic Loop/Agent composition and
  runtime artifact bundle contracts.

The native lifecycle document is the small source-lifecycle reference for
candidate, pilot/draft, operating, improving, hardening, merging, deprecated,
and retired reusable Loops. No independent `loop-architecture/lifecycle`
surface remains.

## Completed Disposition Group E: Monolithic Workflow Candidate Supersession

`package/loop-phase-workflow-candidate.md` previously bundled pattern selection, Agent
roles, communication, hooks, skills, tools, provenance, dispatch, delivery,
validation, observations, and configuration into one large candidate shape.

Under the target responsibility model those concerns already have narrower
owners:

- Workflow topology: Workflow Pattern Registry and execution contract;
- Loop/phase lifecycle: Harness Phase Contract;
- Agent responsibilities and reusable source shapes: Reusable Agent Artifact
  Specification and Agent profiles;
- Agent Architecture: Reusable Agent Artifact Specification plus exact Agent
  Composition Binding;
- Gate placement: Engineering Gate Contract;
- execution surface and provenance: execution binding/provenance contracts;
- delivery and settlement: delivery adapter and convergence contracts.

The semantic replacement is the small
[Phase Workflow Composition Contract](../../artifacts/workflows/spec/phase-workflow-composition/contract.md),
which contains exact refs to those owners. Current machine and documentation
consumers use `phase-workflow-composition/v1`. The old path was removed after:

- every consumer accepts the replacement version;
- v2 compatibility input is either migrated or explicitly retired;
- tool-adapter and agent-review consumers no longer require the old shape;
- documentation projections and generated views were regenerated;
- positive, negative, migration, and stale-ref tests pass.

## Completed Disposition Group F: Provider-Specific Facts

`artifacts/external/model-provider/openai-gpt-5-6/provider-catalog.json`
contains provider identity, model IDs, endpoint compatibility, observed limits,
and pricing. These are not common Loop semantics.

The provider-neutral model execution policy and cost contract remain in Loop
Architecture. The OpenAI snapshot and its external-artifact manifest are owned
under `artifacts/external/**` and consumed through the qualified catalog
adapter used by `apps/components/core-domain/agent-runtime`.

The relocation remains valid only while:

- the current Agent Runtime catalog adapter reads the new canonical source;
- pricing/capability freshness and replacement ownership are explicit;
- historical decisions retain their exact snapshot refs;
- a compatibility alias or bounded migration handles existing consumers;
- focused Agent Runtime tests and catalog parity checks pass.

The same rule applies to future provider-specific model, SDK, endpoint, price,
or host facts: common policy remains here; exact provider facts belong behind
an adapter or versioned capability-knowledge boundary.

## Completed Disposition Group G: Router And Governance Repetition

Several surfaces repeat purpose, authority non-effect, lifecycle separation,
and related-contract lists. Repetition should be removed only where it is not
an invariant required at the point of use.

The implemented reduction keeps:

- root `README.md`: one operating router and safety boundary;
- `spec/**`: cross-family invariants that no one Component or functional
  family owns;
- `artifacts/knowledge/**`: reusable terminology, decision context, and
  machine-readable Knowledge projections;
- `agent-loop/management/**`: universal governance applicability,
  control-strength, exception, and drift operation;
- `agent-loop/inspection/**`: exact-target diagnostic operation and local
  deterministic Checker, never one framework-wide inspection owner;
- native family specifications under `agent-loop/spec/**`, `agents/spec/**`,
  `gates/spec/**`, `workflows/spec/**`, and `agent-swarms/spec/**`;
- generated registry: derived navigation only.

The root README is a short router instead of a target catalog. The former Loop
Architecture Hook README is removed; the native Gate Hook README is a family
contract, not a global execution sequence.
The reusable Loop package lifecycle document now lives only beneath its native
improvement Loop; there is no root lifecycle router. Core owns framework
architecture semantics, while `artifacts/workflows/**` exclusively owns
inter-Loop execution order. Management and exact-target inspection Loops own
their bounded functional operations; native artifact families own reusable
records and their checks. Repository fitness is an execution entrypoint, not
an ordering or semantic owner. Package-era records must be migrated or
replaced, not promoted back into permanent ownership.

## Completed Disposition Group H: Policy-Heavy Core Migration

User-understanding/persona projection, distributed collaboration, and adaptive
architecture transition were policy-heavy functional contracts, not
framework-wide composition semantics and not operating procedures. Their
schemas, policy vocabularies, examples, negative checks, and report-only
authority boundaries are now co-located with their native Agent Loops.

Active component research, knowledge, interoperability assessment, and
cross-contract references point directly to those native owners. Generated
inventory, documentation, portfolio, and semantic-consumer projections are
regenerated from the new paths. The removed core paths may remain only in
immutable historical evidence; such text does not restore ownership or create
a compatibility alias.

## Completed Disposition Group I: Pre-Route Component Decomposition

The former pre-route document combined six-mode routing, reusable-artifact
selection, Workflow-pattern selection, topology selection, coordination,
execution evidence, delivery, observations, and reassessment. Those meanings
do not form one Component.

The active decomposition is:

| Decision                                                                                                                                                                    | Native owner                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| six-mode route                                                                                                                                                              | `components/execution-routing`                                      |
| selected-mode reasoning-envelope lifecycle control                                                                                                                          | `components/mode-reasoning-control`                                 |
| reusable-artifact plan                                                                                                                                                      | `components/artifact-reuse-resolution`                              |
| initial `none`/Architecture-only/Architecture-plus-Swarm requirement                                                                                                        | `components/execution-topology-requirement`                         |
| Workflow-pattern qualification                                                                                                                                              | `components/agentic-architecture`                                   |
| Agent Architecture and Agent Swarm selection                                                                                                                                | `components/agent-execution-topology-selection`                     |
| selected topology communication plan, bounded Swarm agreement, and lifecycle closure                                                                                        | `components/agent-architecture-coordination`                        |
| immutable Workflow ready frontier, holds, and convergence                                                                                                                   | `components/workflow-execution-coordination`                        |
| material-change reassessment, semantic work-impact analysis, conditional structure view, topology transition, bounded work reallocation, and portable propagation operation | `components/adaptive-execution-control`                             |
| stage order, mode activation, connections, injections, and exposed outputs                                                                                                  | `compositions/default-ai-execution-control`                         |
| actual pattern activation, Subject packets, execution evidence, delivery, acknowledgement, acceptance ordering, and settlement                                              | `agent-loop/work/workflow-pattern-execution` and composed Workflows |

`components/execution-routing/pre-route-workflow-resolution.md` is the stable
AGENTS entrypoint and ownership router because pre-route classification belongs
to the execution-routing Component. Component descriptors and research do not
use that router as their typed contract or primary policy source. This removes
the mixed `core/**` surface without relocating operational authority into the
framework Composition.

The similarly named component-interoperability rubric is not a Component. It
is a cross-artifact assessment contract, so its canonical owner is
`agent-loop/assessment/engineering-evaluation/component-interoperability`; the
duplicate core governance document is removed.

## Completed Disposition Group J: Functional Core Extraction

The remaining domain-named core documents were decomposed by functional
outcome and moved without retaining compatibility copies:

| Functional concern                                                                            | Canonical native location                                                                 | Disposition rationale                                                                       |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Agent composition, configuration, and knowledge role                                          | `artifacts/agents/spec/**`                                                                | reusable Agent and Agent Architecture semantics                                             |
| execution preparation, execution mode, and distributed coordination                           | `artifacts/agent-loop/execution-preparation/**` and `artifacts/agent-loop/meta/**`        | Loop-owned execution and coordination policy                                                |
| model-cost selection                                                                          | `artifacts/loop-architecture/components/execution-routing/policies/**`                    | supporting policy of the deterministic routing Component                                    |
| engineering evaluation, rubric operation, and calibration                                     | `artifacts/agent-loop/assessment/**`                                                      | assessment outcome and evidence policy                                                      |
| engineering and phase-acceptance Gates                                                        | `artifacts/gates/**`                                                                      | reusable Gate meaning, including Gate-attached Hook contracts                               |
| optimization, RSI, recursive improvement, extraction, and realization                         | `artifacts/agent-loop/improvement/**`                                                     | improvement lifecycle, protected criteria, and settlement                                   |
| provenance and operational/delivery observability                                             | `artifacts/agent-loop/observation/**` and the delivery Loop                               | observation normalization and no-effect reporting                                           |
| Git, worktree, session, semantic integration, GitHub work item, HITL, and successor operation | `artifacts/agent-loop/work/**`                                                            | bounded work lifecycle and effect coordination                                              |
| plan readiness and shared documentation                                                       | `artifacts/agent-loop/document/**`                                                        | document outcome and publication/readiness policy                                           |
| knowledge governance                                                                          | `artifacts/knowledge/governance/**`                                                       | reusable knowledge applicability and evolution                                              |
| Loop composition procedure                                                                    | `artifacts/agent-loop/work/workflow-pattern-execution/skill/loop-operation/references/**` | bounded operating guidance consumed by the existing Skill; it owns no topology or authority |

Active consumers now reference these native paths. Disposable inventory,
documentation, portfolio, and semantic-consumer projections are regenerated
from them; immutable historical records may preserve the former path as
provenance only.

## Retained Framework, Knowledge, And Routing Surfaces

The following are not general removal candidates:

- `loop-architecture/spec/workflow-loop-agent-responsibility-governance.md`;
- `loop-architecture/spec/runtime-artifact-governance.md`;
- `loop-architecture/components/execution-routing/pre-route-workflow-resolution.md`
  as the stable ownership router;
- `knowledge/architecture/loop-scope-hierarchy-governance.md`;
- `knowledge/governance/ubiquitous-language-governance.md` and its governed
  `governance/vocabularies/**` projection;
- `agent-loop/spec/**` Loop, functional requirement, and port specification;
- `artifacts/agents/spec/**` Agent Profile, Agent Architecture, and Agent
  Context specification;
- native Profile responsibility boundaries and reusable ubiquitous-language
  governance;
- native Workflow, Agent, Gate, Agent Swarm, external-artifact, and Loop
  specifications that replace package-era contracts;
- schemas, negative fixtures, checkers, and tests that jointly implement an
  accepted contract responsibility;
- actual PreHook/PostHook and lifecycle receipt contracts.

These are the foundations required to express the new composition. Package
compatibility files are intentionally absent because their responsibilities
now have native owners.

## Removal Admission Criteria

Every proposed removal, relocation, or merge must satisfy all applicable
criteria:

1. `replacement_owner`: one exact semantic owner exists.
2. `requirement_parity`: every invariant is mapped to the replacement.
3. `consumer_closure`: source, generated, test, runtime, and documentation
   consumers are inventoried and migrated.
4. `identity_migration`: stable IDs, versions, aliases, and historical refs have
   a bounded compatibility decision.
5. `negative_parity`: invalid, missing, stale, unavailable, conflict, and
   attempted-authority-widening cases still reject or hold correctly.
6. `runtime_parity`: where runtime enforcement exists, replacement adapters and
   receipts implement the same semantics.
7. `generated_projection_parity`: routers, catalogs, inventories, and views can
   be regenerated without the old source.
8. `rollback`: the prior complete routing state can be restored without dual
   ownership or dual write.
9. `independent_validation`: a non-author validates the exact migration
   candidate.
10. `owner_acceptance`: removal is accepted separately from validation.

Missing consumer or runtime facts select `require_context`; they do not count
as zero consumers.

## Migration Progress And Remaining Work

The following list records migration progress; it is not an executable
sequence. Executable inter-Loop order must be declared by a Workflow under
`artifacts/workflows/**`.

1. Split requirements into Loop-owned unit descriptors and check their direct
   refs against primary Loop declarations — completed without a central
   manifest or Concern catalog.
2. Define the high-level Workflow composition contract and one canonical
   Loop-composition instance.
3. Normalize reusable Loop packages and their Loop-local Workflows.
4. Add reusable Agent profiles and Agent Architecture bindings.
5. Split Gate meaning into one unit descriptor per Gate, then define a ref-only
   Gate set and exact Workflow bindings.
6. Add reusable Agent Swarm policy distinct from Agent Architecture and bind it
   by ref where dynamic coordination is required.
7. Add package-independent Pattern, Python Algorithm, Component, and
   Composition units for high-level routing, coordination, Workflow frontier,
   successor transition, and bounded work reallocation — completed for the
   default AI execution control composition.
8. Generate responsibility and consumer inventories from the new model —
   generated views exist, but they remain compatibility projections and need
   refresh after each native-owner migration.
9. Reclassify routers, generated views, plans, and non-Hook procedures —
   completed; Gate Hook, functional Checker, Skill procedure, and functional
   policy ownership are native.
10. Migrate live consumers and retire package compatibility aliases — completed
    for active artifact consumers; immutable historical evidence retains old
    path text only as provenance.
11. Remove duplicated prose and misplaced lifecycle sections — completed for
    root/Gate-Hook routing, Checker implementation, and domain-named core
    functional policies.
12. Relocate remaining plan history and provider-specific facts — completed for
    Workflow Pattern Extensibility v2 history and the OpenAI GPT-5.6 catalog.
13. Delete superseded package compatibility files after validation, rollback
    readiness, and repository-wide active-consumer closure — completed.

Do not combine these steps into one broad deletion change. Each migration
slice should remove one responsibility or one compatibility surface at a time.

The bounded foundation phase recorded in
`docs/plan/loop-architecture/artifact-composition-refactor/bounded-composition-and-external-artifact-foundation.md`
implements item 2, the Gate reusable-artifact identity needed by item 5, the
inventory classifier foundation needed by item 7, and the first provider-fact
relocation from item 10. The responsibility-cleanup roadmap under
`docs/plan/loop-architecture/artifact-composition-refactor/responsibility-cleanup/**`
implements items 8 through 11 without treating compatibility reduction as
deletion authority.

The target-completion roadmap under
`docs/plan/loop-architecture/artifact-composition-target-completion/**`
implements the earlier Agent-context candidate. The active reusable-family
roadmap under `docs/plan/artifacts/reusable-artifact-family-structure/**`
supersedes its placement decision by distributing meaning to the owning Loop,
Agent, Workflow, Gate, and Agent Swarm families.

## Worked Requirement Example

For a requirement such as "add a new Agentic Architecture pattern policy":

```text
primary concern:
  routing_and_pattern_selection

cross-cutting concerns:
  workflow_loop_and_dynamic_composition
  agent_architecture_and_collaboration
  authority_admission_and_assurance
  runtime_capability_tools_and_environment
  quality_evaluation_observation_and_improvement

Loop purpose:
  define -> compose -> evaluate_and_improve

Agent Architecture:
  pipeline
    + generator_validator
    + fan_out_fan_in only for independent schema/runtime/documentation review

Agents:
  orchestrator
  pattern domain lead
  artifact builder
  runtime compatibility specialist
  independent validator
  integration owner

Gates:
  requirement admission
  reuse resolution
  responsibility boundary
  contract completeness
  deterministic validation
  independent review
  authority/acceptance
  integration
  postcondition/settlement
```

The functional requirement is provided by the composition. No single Agent,
Gate, or central architecture document owns the entire outcome.

## Runtime Realizability Boundary

The source architecture and its product runtime are distinct evaluation
subjects. Component, Composition, Workflow, Gate, Hook, Agent, and inventory
checks prove source ownership, closed shape, exact references, deterministic
algorithm behavior, and declared no-authority boundaries. They do not prove
that a live user prompt is converted into the declared inputs, that current
engineering goals and environment facts constrain selection, or that product
runtime preparation consumes the outputs without semantic loss.

Evaluate that end-to-end claim with
[`engineering-evaluation:loop-architecture-realizability/v1`](../../artifacts/agent-loop/assessment/engineering-evaluation/profiles/loop-architecture-realizability.profile.json).
The current [pre-adoption assessment](loop-architecture-realizability-assessment.md)
is `require_context`: source request meaning and candidate validity now have
revisioned contracts, while named runtime discovery, representative prompt
evidence, environment-to-capability scenarios, settlement, and migration remain
under-level. The Chat Gateway-Agent Runtime adapter criterion is intentionally
inactive at `pre_adoption`; it becomes an evaluated mandatory criterion only in
`shadow` and `post_adoption`, where an adapter and contract evidence can exist.

Therefore, `complete` in the following source-status table means that the
source responsibility and checked bindings exist. It does not mean runtime
activation, prompt-outcome fitness, migration acceptance, or production
readiness. Those require their own producer-consumer contracts,
representative no-effect shadow evidence, settlement, independent review, and
separate owner decisions.

External workset simulation is a third, separate subject. It can test source
Artifact and Loop Architecture behavior without importing Agent Runtime or Chat
Gateway, but only after its provider, task population, Oracle, environment, and
settlement fences pass. A Harbor build failure is simulation applicability
evidence; a task reward is benchmark outcome evidence; neither is automatically
product-runtime or architecture-quality evidence.

## Target Completion Status

This table compares the source candidate to the target responsibility model.
`complete` means the semantic owner and its checked bindings exist;
`not_selected` means the concern requires a separate authority or lifecycle
decision and is not a source-composition gap.

| Target                                                                                | Status                                                | Source evidence and boundary                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prompt work request preserves engineering meaning                                     | `complete`                                            | `prompt-work-request/v2` requires objective, beneficiary, quality-scenario, constraint, environment-snapshot, validation, acceptance-evidence, and privacy bindings while v1 remains a compatibility input.                                                                                                                                                                                  |
| Candidate projection preserves validity boundaries                                    | `complete`                                            | `artifact-candidate-projection/v2` requires producer/revision/digest, observation/freshness, applicability, compatibility, qualification, invalidation, and non-exhaustive completeness; its checker normalizes Knowledge to `knowledge`.                                                                                                                                                    |
| One primary Loop owns each functional requirement through native ports                | `complete`                                            | `artifacts/agent-loop/spec/**` and the native requirement checker validate 14 Loop-local requirements across nine purpose classes without a central manifest.                                                                                                                                                                                                                                |
| Context, working-memory, tool-capability, and prompt concerns are cohesive Loops      | `complete`                                            | `artifacts/agent-loop/execution-preparation/**` separates the four concerns and co-locates governance, functional policy, Skill, typed ports, and deterministic support without executing provider effects.                                                                                                                                                                                  |
| Reusable Loops compose one high-level Workflow                                        | `complete`                                            | `artifacts/workflows/execution-preparation/default-ai-execution-preparation/workflow.json` owns only nodes, handoffs, fan-out, join, output, and convergence.                                                                                                                                                                                                                                |
| External benchmark operation is separated from Artifact and Loop Architecture meaning | `complete`                                            | `artifacts/agent-loop/assessment/engineering-workset-simulation/**` owns the provider-neutral lifecycle, `adapters/harbor/**` owns Harbor mechanics, and `artifacts/workflows/engineering-evaluation/external-workset-artifact-evaluation/workflow.json` gates settled evidence before provider-independent evaluation.                                                                      |
| New Workflow composition is package-independent                                       | `complete`                                            | `workflow-composition/v2` rejects package-owned semantic refs and validates Loop-owned requirement and port bindings.                                                                                                                                                                                                                                                                        |
| Agent responsibility and independent validation are reusable                          | `complete`                                            | `artifacts/agents/execution-preparation/**` provides curator and validator profiles plus a bounded generator-validator topology.                                                                                                                                                                                                                                                             |
| Gate definitions and Loop-local bindings are exact                                    | `complete`                                            | `artifacts/gates/execution-preparation/**` owns one report-only condition per functional concern; each Gate references the owning Loop policy and is bound to an exact transition.                                                                                                                                                                                                           |
| Provider facts, runtime state, authority, and acceptance remain outside composition   | `complete`                                            | reusable artifacts carry refs and guardrails only; they grant no runtime, effect, acceptance, or settlement authority.                                                                                                                                                                                                                                                                       |
| Generated views are not semantic owners                                               | `complete`                                            | registry, documentation, portfolio, and semantic-consumer views are regenerated derived navigation; their old paths create no compatibility ownership.                                                                                                                                                                                                                                       |
| Universal Loop governance is a management responsibility                              | `complete`                                            | `management/loop-governance-management` owns applicability, control strength, exceptions, drift, and local Checker bindings; its Gate binding selects reusable Gate Hook attachments.                                                                                                                                                                                                        |
| One exact Loop can be diagnosed without mutation                                      | `complete`                                            | `inspection/loop-conformance-inspection` owns exact-target report-only diagnosis and independent validation.                                                                                                                                                                                                                                                                                 |
| Management and inspection compose through typed Loop ports                            | `complete`                                            | `workflows/loop-assurance/governance-managed-loop-inspection` connects the governance baseline output to the inspection input and retains authority effect `none`.                                                                                                                                                                                                                           |
| Framework patterns are independent native units                                       | `complete`                                            | one routing, six Workflow, and six matching coordination descriptors are checked without a meaning-owning catalog.                                                                                                                                                                                                                                                                           |
| Framework algorithms are deterministic component-owned Python units                   | `complete`                                            | fifteen `implementation.py#resolve` engines are co-located with their owning component, local schemas, deterministic tests, exact evaluation cases, and source-to-case research traceability.                                                                                                                                                                                                |
| Component compliance and implementation research are structurally traceable           | `complete`                                            | each component has one compliance descriptor; every algorithm requirement resolves through a structured research source to local implementation and exact evaluation case IDs.                                                                                                                                                                                                               |
| Agent Architecture and Agent Swarm are injected, not copied                           | `complete`                                            | the default high-level composition marks its exact refs as a non-exhaustive snapshot, injects both functional-requirement and component-research Swarms, binds matching reusable refs, and rejects Architecture, Workflow-pattern, coordination-policy, or agreement-policy mismatch.                                                                                                        |
| Six-mode reasoning control is connected without exposing private reasoning            | `structurally complete; operational evidence pending` | `components/mode-reasoning-control` binds exact route and mode-state revisions; `agent-loop/meta/mode-aware-prompt-assistance` is now a native Agent Loop v2; and `workflows/agentic-execution/prompt-driven-subject-operation` orders the validated envelope before Subject operation. Model and provider effort remain runtime owned.                                                      |
| Swarm operation is bound to an exact reusable Workflow node                           | `complete`                                            | `workflow-composition/v2` checks exact Pattern–coordination-policy–Architecture–Swarm tuples against the target Loop, injected candidates, communication plan, bounded agreement, lifecycle closure, Workflow frontier, and transition outputs.                                                                                                                                              |
| Actual Subject topology operation is provider-neutral and content-bound               | `structurally complete; operational evidence pending` | `agent-loop/work/workflow-pattern-execution` owns the v1 request, profile-application v2, typed packet, Workflow execution record, and operation receipt v2 contracts; the canonical Workflow supplies a validated mode envelope first; Simulation and Harbor only validate and project the receipt. An actual Architecture-only and Architecture-plus-Swarm provider run is still required. |
| Workflow orchestration and topology adaptation are deterministic and fail closed      | `complete`                                            | Workflow frontier resolution preserves graph ownership and holds unresolved lifecycle states; successor transition retains in-flight work and uses deterministic maximum compatible coverage only for pending or explicitly releasable work.                                                                                                                                                 |
| New high-level components and composition are package-independent                     | `complete`                                            | nine components and one composition reject package refs, inline semantic bodies, missing injections, incompatible kinds, and cyclic default edges.                                                                                                                                                                                                                                           |
| Active package consumers are migrated                                                 | `complete`                                            | active native Loops and four v2 Workflows reference Loop-owned requirements and ports; package-era refs remain only in historical evidence, migration tests, and explicit rejection fixtures.                                                                                                                                                                                                |
| `artifacts/loop-architecture/package/**` is physically removed                        | `complete`                                            | functional requirements and support assets are owned by native Agent Loop, Agent, Workflow, Gate, External, Pattern, Component, and Composition families; active refs are migrated.                                                                                                                                                                                                          |
| Functional Checker implementations have native artifact owners                        | `complete`                                            | functional Checkers and their tests are owned by native Loops or `agents/spec`; no root compatibility command owns their meaning.                                                                                                                                                                                                                                                            |

Package retirement is complete only because native ownership, direct
requirement refs, active-consumer closure, generated projection refresh, and
negative guardrails are all checked; physical deletion alone is not parity.

## Future Work Boundaries

The v2 Loop and Workflow foundations express execution preparation,
requirement realization, and governance-managed inspection without package
ownership. Future evolution should stay in separate lifecycle slices:

1. keep historical package references out of active source and generated
   projections;
2. migrate any newly discovered active v1 Workflow or Loop consumer to native
   v2 forms without recreating central ownership;
3. prove schema, negative-case, runtime, and historical-reference parity;
4. reject reintroduction of package compatibility ownership in active source;
5. generate exhaustive compatibility views from distributed semantic
   owners without promoting a generated index into a semantic owner;
6. relocate any additional provider-specific facts discovered later;
7. separately admit runtime activation or external-effect implementation,
   if a future work item requires one.

Each slice requires its own exact owner, changed artifacts, compatibility
impact, validation, rollback, and stop condition before source mutation.

## Related References

- [Loop Architecture Operating Router](../../artifacts/loop-architecture/README.md)
- [High-Level Component Injection](loop-architecture-high-level-component-injection.md)
- [Loop Architecture Components](../../artifacts/loop-architecture/components/README.md)
- [Component-Owned Algorithm Specification](../../artifacts/loop-architecture/components/spec/algorithms/README.md)
- [Default AI Execution Control Composition](../../artifacts/loop-architecture/compositions/default-ai-execution-control/composition.json)
- [Loop Governance Management](../../artifacts/agent-loop/management/loop-governance-management/governance.md)
- [Loop Conformance Inspection](../../artifacts/agent-loop/inspection/loop-conformance-inspection/governance.md)
- [Governance-Managed Loop Inspection Workflow](../../artifacts/workflows/loop-assurance/governance-managed-loop-inspection/workflow.json)
- [Reusable Agent Loop Specification](../../artifacts/agent-loop/spec/README.md)
- [Reusable Agent Artifact Specification](../../artifacts/agents/spec/README.md)
- [Reusable Agent Swarm Specification](../../artifacts/agent-swarms/spec/README.md)
- [Workflow Specification](../../artifacts/workflows/spec/README.md)
- [Reusable Gate Specification](../../artifacts/gates/spec/README.md)
- [Execution Preparation Loops](../../artifacts/agent-loop/execution-preparation/README.md)
- [Default AI Execution Preparation Workflow](../../artifacts/workflows/execution-preparation/default-ai-execution-preparation/README.md)
- [Requirement Realization Agent Context](../../artifacts/agents/requirement-realization/requirement-realization-governance-structure.md)
- [Engineering Gate Governance](../../artifacts/gates/spec/engineering-gate-governance.md)
- [External Artifacts](../../artifacts/external/README.md)
- [Reusable Artifact Improvement Governance](../../artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/reusable-artifact-improvement-governance.md)
- [Runtime Artifact Governance](../../artifacts/loop-architecture/spec/runtime-artifact-governance.md)
- [Prompt-Driven Loop Architecture Realizability](../../artifacts/knowledge/architecture/prompt-driven-loop-architecture-realizability.md)
- [Loop Architecture Realizability Assessment](loop-architecture-realizability-assessment.md)
