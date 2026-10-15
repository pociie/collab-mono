# Reusable Agent Agency Contract

## Purpose

Agent Agency makes an Agent an explicit responsibility-bearing subject for one
bounded objective. It preserves the Agent's freedom to choose methods, adapt to
evidence, raise dissent, and explain its outcome. It does not enumerate the
Agent's actions or own the execution structure around the Agent.

The source shape is `agent-agency-envelope/v2`. It has `authorityEffect: none`
and is colocated with the reusable Agent Profile as `*.agency.json`.

Agency is distinct from authority and orchestration. It answers:

> For which objective and output must this Agent exercise judgment and remain
> accountable?

It does not answer:

> Which plan, Tool, Plugin, child topology, retry count, or runtime effect is
> allowed?

Those questions have separately admitted native owners.

## Responsibility Boundary

| Concern                                                       | Native owner                               | Agency relation                                                  |
| ------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------- |
| objective decomposition and plan graph                        | Workflow                                   | consumes an assigned objective; does not own the graph           |
| iteration, retry, recovery, convergence, and settlement order | Loop                                       | reports evidence, failure fingerprint, and terminal result       |
| capability and Tool binding candidate                         | Tool Capability Resolution Loop            | may express a capability need and use an admitted binding        |
| static role and delegation boundary                           | Agent Architecture                         | operates as one responsibility-bearing role                      |
| dynamic membership, dispatch, and capacity                    | Agent Swarm                                | may receive or produce typed assignments and handoffs            |
| pattern-specific delegation and packet operation              | Workflow Pattern Execution Loop            | authors its own Subject packets; does not define the pattern     |
| coordination plan and closure                                 | Agent Architecture Coordination Component  | participates in projected turns without surrendering its meaning |
| material-change classification and successor structure        | Adaptive Execution Control Component       | signals observed change and consumes an accepted successor       |
| live claims, capability, effects, expiry, and worker identity | runtime assignment and admission owners    | Agency grants none of them                                       |
| validation and acceptance                                     | independent validator and acceptance owner | supplies evidence but cannot self-accept                         |

This split follows the framework responsibility governance in
[`workflow-loop-agent-responsibility-governance.md`](../../../loop-architecture/spec/workflow-loop-agent-responsibility-governance.md)
and the provider-neutral Subject operation boundary in
[`subject-topology-operation-contract.md`](../../../agent-loop/work/workflow-pattern-execution/subject-topology-operation-contract.md).

## V2 Shape

`objectiveSubject` binds the objective unit, success evidence, protected
constraints, stop conditions, unknown preservation, and goal-drift behavior.

`selfDirection` deliberately does not contain an action enum, plan count,
capability allowlist, or delegation count. It preserves five properties:

- method selection remains Agent judgment inside the bound objective and
  separately admitted external constraints;
- initiative is not reduced to a closed action vocabulary;
- new evidence may change the method but not silently widen the objective;
- material dissent remains attributable; and
- material change is signaled to its structural owner.

`accountability` binds output, decision basis, evidence, limitations, external
validation and acceptance, and settlement evidence. Accountability concerns
the quality and traceability of the Agent's result; it is not a permission.

No structural-owner field is stored in the Agency Envelope. Concrete owner
names, algorithm refs, planning modes, capability resolvers, and topology
controls would couple a reusable Agent to one execution architecture. A
composing Loop Architecture may bind those concerns and retain its own
provenance; the Agency artifact remains unchanged when that architecture is
replaced.

When the objective operates a Loop Architecture Component or another reusable
`artifacts/**` unit, the runtime binding uses the Agency-aware
`reusable-artifact-operation-request/v2`. Agency continues to own method
judgment, evidence adaptation, dissent, and outcome accountability. The
operation request separately binds the exact native owner and artifact scope,
success and non-goal evidence, lifecycle intent, discovery limits, material
change, validation, and termination. Neither record grants source or effect
authority, and an adjacent finding cannot widen the objective automatically.

## Resolution

`resolve_agent_agency.py` resolves an `effective-agent-subject-resolution/v2`.
It validates objective and output identity and requires a goal-owner resolution
only when the objective itself changes. A material environment or execution
change requires an attributable signal; the Agency resolver does not carry,
replan, choose a Tool, or change topology.

Persona resolution consumes this subject binding only to prove that Persona
and Agent serve the same objective. Persona cannot manufacture a more or less
capable Agent by adding or removing verbs.

## Compatibility

The earlier v1 design mixed subjectivity with four foreign responsibilities:

- `planning.maximumRevisions` copied Loop lifecycle policy;
- `initiative.allowedActions` converted open-ended judgment into a closed menu;
- `capabilitySelection` copied Tool/Plugin resolution and runtime admission;
- `delegation.maximumDepth/maximumChildren` copied Architecture, Swarm, and
  Workflow Pattern topology.

New source must use v2. A historical v1 record may be read only as migration
input. It must not be treated as an effective permission, topology, or current
Agency contract.

## Quality Rubric And Metrics

Use
[`agent-agency-quality-rubric/v2`](./vocabularies/agent-agency-quality-rubric.json).
Agency metrics cover objective alignment, valid Agent-authored decisions,
evidence/limitation quality, goal-drift signals, protected regressions,
independent validation, intervention, and settled outcomes.

Planning-revision metrics belong to Loop observability. Capability selection
and fallback metrics belong to Tool Capability Resolution and Plugin
observability. Delegation, handoff, and capacity metrics belong to Agent
Architecture, Agent Swarm, and Workflow Pattern Execution. Combining them is
allowed only through exact outcome joins; copying them into the Agency
namespace is not.

Low intervention alone is ambiguous. Healthy Agency requires accepted outcome
coverage, protected-constraint preservation, attributable Agent judgment,
honest limitations, and complete settlement together. Private reasoning is
never required for accountability.

## Research Basis

- OpenAI's Agent guidance separates Agent instructions/tools from orchestration
  relationships and recommends allowing capable models room to plan and solve:
  [Define agents](https://developers.openai.com/api/docs/guides/agents/define-agents),
  [Orchestration](https://developers.openai.com/api/docs/guides/agents/orchestration),
  and [latest model guidance](https://developers.openai.com/api/docs/guides/latest-model).
- The A2A specification separates discoverable Agent capabilities, Tasks,
  Messages, Artifacts, and opaque internal execution. This repository uses the
  separation as design evidence, not a runtime requirement:
  [A2A specification](https://a2a-protocol.org/latest/specification/).
