# Workflow, Loop, And Agent Responsibility Governance

## Purpose

This document separates five concepts that are often collapsed into one
"agent workflow":

- a **Workflow** owns a bounded control-flow topology, either among reusable
  Loops or among stages inside one Loop;
- a **Loop** owns repeatable lifecycle, iteration, convergence, and settlement;
- an **Agent Architecture** owns responsibility collaboration, independence,
  handoff, aggregation, and correlation semantics;
- an **Agent** owns one bounded responsibility and output contract inside an
  assignment; and
- a **Gate** owns a reusable decision rule whose placement is bound separately.

The separation prevents a role label from becoming orchestration authority, a
workflow manifest from becoming mutable runtime state, or an iteration loop
from silently accepting its own output.

## Canonical Definitions

### Workflow

A Workflow is a revision-bound graph of nodes, transitions, handoffs, Gate
bindings, and typed inputs and outputs used to pursue one outcome. A high-level
Workflow uses reusable Loops as nodes. A Loop-local Workflow uses bounded
stages as nodes. Both forms declare their scope explicitly and may be
deterministic or permit a bounded model-selected route.

A Workflow owns:

- Loop-node or stage-node and edge semantics;
- input and output contracts;
- dependency, branching, fan-in, and handoff rules;
- stage-local validation and failure transitions;
- the declared relationship between deterministic and model-backed stages.

A Workflow does not own:

- reusable role meaning or default authority;
- one worker's identity, write claim, or mutable state;
- unbounded retry, recovery, promotion, or final acceptance;
- provider-specific execution handles.

### Loop

A Loop is the operational lifecycle that starts, observes, iterates, pauses,
resumes, terminates, settles, and improves one or more workflow executions. A
loop may contain a workflow, and a workflow may contain an explicitly bounded
iteration edge, but the two identities remain separate.

A Loop owns:

- entry, continuation, exit, and terminal conditions;
- iteration and retry budgets keyed by failure fingerprint;
- checkpoints, recovery, convergence, and no-progress policy;
- validation, acceptance, integration, and settlement ordering;
- operational observation and post-completion improvement disposition.

A Loop does not own:

- product direction or an agent's reusable responsibility semantics;
- hidden indefinite execution;
- implicit authority expansion from progress or completion events;
- mutable state in a reusable `loop.yaml` or governance document.

### Agent Architecture

An Agent Architecture is a revision-bound collaboration topology for distinct
responsibilities inside a Loop. It selects the smallest sufficient structure
for independence, capability, isolation, latency, or aggregation needs and is
separate from the Workflow graph and live assignments.

An Agent Architecture owns:

- responsibility partitions and eligible role-profile bindings;
- builder/validator independence and delegation boundaries;
- handoff, fan-in, aggregation, correlation, and settlement expectations;
- deterministic coordinator versus model-backed participant boundaries.

An Agent Architecture does not own:

- Loop entry, retry, convergence, or terminal semantics;
- reusable Agent-profile meaning or live worker identity;
- tool grants, write claims, effect permission, acceptance, or integration;
- topology justified only by agent count or role-name diversity.

### Agent

An Agent is a responsibility-bearing model-backed participant. A reusable
profile describes the responsibility and evidence contract; a runtime
assignment binds the exact task, authority intersection, capabilities, claims,
validator, and expiry.

An Agent profile owns:

- one stable purpose and output contract;
- required evidence, supporting skills, and reporting obligations;
- stop and escalation conditions;
- provider-neutral model and cost bounds;
- conditional persona, knowledge, decision, validation, and dynamic-reuse
  contracts when the responsibility needs them.

An Agent profile does not own:

- the workflow graph or global loop lifecycle;
- a live worker, tool grant, write claim, commit, or integration decision;
- acceptance merely because its output completed;
- authority inferred from title, persona, knowledge rank, or model class.

### Gate

A Gate is a reusable decision rule for an exact transition, resource, effect,
candidate, acceptance, activation, or postcondition subject. The Gate
definition owns policy meaning and normalized outcomes; a Gate binding places
that definition on one exact Workflow edge or Loop boundary.

A Gate does not fabricate evidence, create authority, activate an effect,
accept a candidate, or infer runtime placement from its definition. Evaluation,
qualification, permission, activation, postcondition, and settlement remain
separate evidence and authority decisions.

## Reusable Composition Matrix

| Component               | Stable responsibility                                                                              | Must remain outside                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| high-level Workflow     | reusable Loop-node graph, inter-Loop handoffs, requirement output mapping and Workflow convergence | Loop-local retry, Agent instructions, Gate policy bodies and runtime state |
| Loop                    | entry/continuation/exit, bounded iteration, recovery, convergence and settlement ordering          | inter-Loop orchestration and live assignment                               |
| Loop-local Workflow     | stages, edges, branching, fan-in, typed handoffs and stage failure transitions                     | unbounded retry, role authority and provider handles                       |
| Agent Architecture      | responsibility collaboration, independence, delegation, aggregation and correlation                | live workers, write claims, permission and acceptance                      |
| Agent profile           | one purpose, output, evidence, skill, stop and reporting contract                                  | Workflow graph, live assignment and inferred authority                     |
| Gate definition/binding | reusable rule plus exact placement on an edge or boundary                                          | evidence fabrication, implicit authority and activation                    |

## Responsibility Matrix

| Concern                 | Workflow                     | Loop                                | Agent profile                       | Runtime assignment             | Acceptance/integration owner           |
| ----------------------- | ---------------------------- | ----------------------------------- | ----------------------------------- | ------------------------------ | -------------------------------------- |
| objective decomposition | stages and dependencies      | activation boundary                 | bounded contribution                | exact assigned slice           | accepts selected plan only             |
| control flow            | owns graph and transitions   | starts or resumes graph             | follows assigned stage              | binds current stage            | no topology invention                  |
| iteration               | declares eligible edge       | owns budget and termination         | reports failure fingerprint         | records current attempt        | authorizes replan or stop              |
| authority               | declares required mode       | intersects gates and policy         | states non-authority                | binds exact effective envelope | owns protected decision only           |
| tools and writes        | declares capability need     | runs pre/post gates                 | states capability categories        | owns exact claims and receipts | verifies effect evidence               |
| validation              | declares stage evidence      | orders independent validation       | may implement or validate, not both | binds exact validator          | accepts or rejects candidate           |
| mutable state           | references state contract    | owns lifecycle semantics            | owns none                           | stores current facts           | records immutable decision receipt     |
| observability           | emits typed stage events     | owns progress/convergence view      | reports bounded outcome             | binds provenance               | cannot infer acceptance from telemetry |
| settlement              | declares handoff outputs     | owns resource and lifecycle closure | emits terminal result               | releases claims/resources      | reconciles delivery and integration    |
| reuse/promotion         | identifies reusable topology | owns improvement checkpoint         | supplies profile observations       | expires or retains assignment  | separately accepts promotion           |

## Required Responsibility Handshake

Every material model-backed execution must preserve this chain:

```text
accepted objective
  -> high-level Workflow revision and requirement ownership
  -> primary Loop revision and lifecycle boundary
  -> Loop-local Workflow revision and stage contract
  -> Agent Architecture revision
  -> reusable profile or validated dynamic-agent blueprint
  -> exact runtime assignment and authority intersection
  -> exact Gate bindings and separately owned decisions
  -> contract/checker results plus output provenance
  -> runtime evidence
  -> independent validation
  -> acceptance/integration decision
  -> settlement and improvement disposition
```

No link is inferred from a neighboring link. In particular:

- profile selection is not assignment;
- assignment is not tool or write authority;
- output completion is not validation;
- validation is not acceptance;
- acceptance is not integration;
- integration is not settlement or reusable promotion.

## Reusable Artifact Placement

| Artifact             | Canonical source surface                                                         | Runtime/generated surface                                                                              |
| -------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| high-level Workflow  | `artifacts/workflows/**/workflow.json`                                           | exact run selection and progress under runtime boundaries                                              |
| Loop-local Workflow  | `artifacts/agent-loop/**/loop.yaml` or validated dynamic-loop blueprint contract | sanitized blueprint under `.collab/artifacts/**`; mutable selection under `.collab/memory/**`          |
| loop lifecycle       | `artifacts/loop-architecture/**` and context loop governance                     | checkpoints, attempts, convergence, and settlement under runtime boundaries                            |
| Agent Architecture   | project composition binding and reusable architecture profile                    | exact role/worker allocation under `.collab/memory/**`                                                 |
| agent responsibility | `artifacts/agents/**/agents/*.yaml` and the authority map                        | resolved assignment under `.collab/memory/**`; sanitized blueprint/output under `.collab/artifacts/**` |
| Gate                 | Gate definition contract plus exact source-managed binding                       | evaluation, authority, activation and postcondition receipts                                           |
| skill/procedure      | source-managed `SKILL.md` or reference                                           | invocation and result evidence only                                                                    |
| rubric management    | common shapes/checks in the assessment Rubric Management Loop; definition/profile semantics with the consuming Loop | exact evidence application, stage receipts, observations, corrections, and outcome joins under `.collab/artifacts/**` |
| external capability  | `artifacts/external/**/external-artifact.json` and its fact files                | refreshed availability, credentials, sessions and raw responses under private runtime boundaries       |
| prompt contract      | digest-bound prompt contract without prompt body                                 | runtime-private materialization and evaluation evidence                                                |

## Profile Conformance Levels

All reusable project profiles have two levels of conformance.

### Core responsibility contract

Every profile must declare lifecycle ownership, one purpose, one output
contract, evidence, skills, stops, provider-neutral model/cost bounds, and
reporting. The project authority map must bind it to one framework
responsibility class and default authority mode.

### Conditional operating contract

Add the complete conditional bundle when the role performs the corresponding
work:

| Trigger                                                 | Required bundle                                                                                            |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| selects or transforms reusable knowledge                | persona, instruction contract, knowledge use, decision policy, validation contract                         |
| authors a dynamic blueprint                             | the knowledge bundle plus dynamic reuse and independent validation                                         |
| validates material output                               | validation contract with independence and acceptance-owner boundary                                        |
| issues qualification or accepts delegated residual risk | external authority/delegation evidence, exact subject/scope/expiry, conflict rules, receipt and revocation |

Partial conditional bundles are non-conformant because they make one axis, such
as persona or retrieved knowledge, appear to carry the missing authority or
validation meaning.

## Workflow And Loop Selection Rules

1. Use a high-level Workflow when two or more reusable Loops must be ordered,
   branched, joined, or converged for one functional outcome.
2. Keep one primary Loop owner for each functional requirement and represent
   cross-cutting constraints through referenced contracts, capabilities, or
   exact Gate bindings.
3. Use deterministic code paths when the stages and checks are known.
4. Use a model-selected route only for a named classification, decomposition,
   or destination uncertainty and retain a deterministic authority ceiling.
5. Add parallel agents only for distinct output, independence, isolation,
   latency, or capability value with an owned fan-in.
6. Use an iteration only when feedback is grounded, the candidate identity is
   stable, and a finite stop policy exists.
7. Use a dynamic loop or agent only after registered coverage is evaluated and
   the exact remaining gap is recorded.
8. Prefer deterministic lifecycle routing after dispatch. An AI coordinator
   does not remain live merely to poll, acknowledge events, or perform effects.

## Prompt And Knowledge Boundary

Material instructions follow the prompt-engineering contract after objective,
responsibility, authority ceiling, Knowledge Projection, output, validator, and
runtime boundaries are known. Prompt methods, personas, retrieved text, and
model settings have `authorityEffect: none`.

Store only instruction refs, digests, method decisions, budgets, evaluation
evidence, and limitations in tracked reusable artifacts. Prompt bodies,
transcripts, credentials, private reasoning, and runtime handles remain outside
tracked source.

## Validation And Acceptance

- A builder may run focused checks but does not independently accept its own
  material output.
- A validator owns rubric application and evidence, not repair or integration.
- An integration owner consumes an independently accepted immutable candidate
  and must stop when content edits are needed.
- A coordinator owns routing and convergence, not every delegated output or
  protected owner decision.
- Agent agreement, vote count, or evaluator score cannot compensate for failed
  authority, privacy, security, ownership, or material-conflict gates.

## Lifecycle And Promotion

New profile fields and conformance checks begin report-only. Promotion to a
strict repository gate requires:

1. all mapped profiles migrated or explicitly grandfathered with expiry;
2. representative loop pilots and runtime parity evidence;
3. false-positive and false-negative review;
4. independent validation and owner acceptance;
5. migration and rollback instructions;
6. a separate lifecycle transition record.

A role, workflow, or loop is promoted independently. Repeated success of one
does not automatically promote the others.

## Stop Conditions

Stop dispatch, iteration, or integration when any of these cannot be resolved:

- objective, high-level Workflow revision, primary Loop owner, Loop-local
  Workflow revision, or output contract;
- Agent Architecture, Agent profile, exact Gate binding, or required external
  capability qualification;
- responsibility class, authority intersection, or non-authority;
- exact assignment, claims, validator, acceptance owner, or expiry;
- input/output provenance, failure fingerprint, or retry budget;
- current worktree, lifecycle, convergence, or settlement evidence.

Return to pre-route resolution for topology or responsibility gaps, to the
authority owner for protected decisions, and to replan for repeated unchanged
failures.

## Related Governance

- [Loop Governance Management](../../agent-loop/management/loop-governance-management/governance.md)
- [Agent Composition Governance](../../agents/spec/agent-composition-governance.md)
- [Agent Knowledge-role Governance](../../agents/spec/agent-knowledge-role-governance.md)
- [Pre-Route Workflow Resolution](../components/execution-routing/pre-route-workflow-resolution.md)
- [Runtime Artifact Governance](runtime-artifact-governance.md)
- [Reusable Agent Artifact Specification](../../agents/spec/README.md)
- [Prompt Engineering Contract](../../agent-loop/execution-preparation/prompt-assistance/README.md)
