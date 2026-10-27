# Loop Architecture Operating Router

## Purpose

This is the single authored entry point for Loop Architecture. It routes one
intent to an exact semantic owner; it does not restate owner contracts, select
a phase, activate a runtime, grant an effect, or accept an outcome.

Generated registry views and compatibility routers have authority effect
`none`. They must terminate at an authored owner or a typed `owner_pending` or
`unavailable` result.

## Resolve Before Composition

Before material work:

1. resolve the current six-mode decision through
   [Pre-Route Workflow Resolution](./components/execution-routing/pre-route-workflow-resolution.md) and
   the native
   [six-mode routing policy](./components/execution-routing/patterns/six-mode-execution-routing/routing-policy.json)
   and its checked Python decision engine;
2. preserve missing, conflicting, stale, and unavailable facts;
3. keep ownership, capability, authority, admission, validation, acceptance,
   delivery, and settlement separate;
4. stop on an unknown material owner, unresolved authority, stale binding, or
   missing translation boundary.

Routing evidence has no authority effect. Material execution still requires
its separate ownership, phase, capability, effect, instruction-admission, and
settlement decisions.

After routing, `loop` and `orchestration` must pass
[Execution Plan Admission](./components/execution-plan-admission/README.md)
before material execution. `orchestration` must additionally select both an
Agent Architecture and Agent Swarm and later produce actual operation evidence;
no mode name or baseline pattern forces one of the six Workflow patterns.

## Choose One Primary Owner

| Intent                                                                                                                 | Primary owner                                                                                                                                                                                           |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| define one cohesive functional requirement, Loop lifecycle, local ports, roles, Gates, and completion                  | [Reusable Agent Loop Specification](../agent-loop/spec/README.md) and its native Loop unit                                                                                                              |
| compose two or more reusable Loops through ordering, branching, handoff, join, and convergence                         | [Workflow Specification](../workflows/spec/README.md) and its native Workflow unit                                                                                                                      |
| define a reusable Agent Profile, Agent Architecture, or Agent Context                                                  | [Reusable Agent Artifact Specification](../agents/spec/README.md)                                                                                                                                       |
| define bounded dynamic role selection, dispatch, aggregation, and resource settlement                                  | [Reusable Agent Swarm Specification](../agent-swarms/spec/README.md)                                                                                                                                    |
| package exact native Skills, Tools, MCPs, and Apps for reusable host projection and distribution                       | [Artifact Plugins](../plugins/README.md), while native owners, Plugin Capability Resolution, and Tool Capability Resolution remain authoritative                                                        |
| discover a cohesive Loop conformance, governance, operation-modeling, or architecture-validation capability package    | `architecture/loop-architecture-assurance`; its reports remain non-authoritative and every selected Tool still requires native Tool resolution                                                          |
| compose reusable or dynamic Agent responsibilities                                                                     | [Agent Composition Governance](../agents/spec/agent-composition-governance.md)                                                                                                                          |
| define reusable Gate meaning and native Gate unit                                                                      | [Reusable Gate Specification](../gates/spec/README.md)                                                                                                                                                  |
| define reusable Hook timing and attach it to reusable Gate evaluation                                                  | [Reusable Gate Hook Protocols](../gates/hooks/README.md) and the owning native Gate definition                                                                                                          |
| bind Gate meaning to an exact Loop or Workflow transition                                                              | the consuming Loop or Workflow, constrained by [Engineering Gate Governance](../gates/spec/engineering-gate-governance.md)                                                                              |
| classify framework, team, or personal Loop scope                                                                       | [Loop Scope Hierarchy Knowledge](../knowledge/architecture/loop-scope-hierarchy-governance.md)                                                                                                          |
| define or operate a rubric across definition, contextual profile, exact evidence application, observation, and lineage | [Cross-domain Rubric Management Loop](../agent-loop/assessment/rubric-management/loop.yaml); domain semantics remain with the consuming Loop                                                            |
| assess reuse, external qualification, composition, or construction                                                     | [Reusable Artifact Improvement Governance](../agent-loop/improvement/reusable-artifact-capability-lifecycle/reusable-artifact-improvement-governance.md)                                                |
| use sanitized provider or external-domain facts                                                                        | `artifacts/external/**`                                                                                                                                                                                 |
| govern generated runtime evidence                                                                                      | [Runtime Artifact Governance](./spec/runtime-artifact-governance.md) and runtime artifact boundaries                                                                                                    |
| define reusable routing, Workflow-pattern, or coordination policy                                                      | its owning [Loop Architecture Component](./components/README.md), with the policy body under that Component's `patterns/**`                                                                             |
| project task-domain meaning into Workflow, topology, coordination, and reusable-pattern-gap requirements               | [Work Pattern Context Resolution](./components/work-pattern-context-resolution/README.md); business truth remains with Knowledge or the product-domain owner                                            |
| implement deterministic selection, closure, or reassessment inside its high-level responsibility                       | the owning [Loop Architecture Component](./components/README.md) and its local `algorithms/**` unit                                                                                                     |
| inject patterns, Agent Architecture, Agent Swarm, and local mechanisms into a high-level controller                    | [Loop Architecture Components](./components/README.md) and [Compositions](./compositions/README.md)                                                                                                     |
| author a prompt-derived engineering request and inspect reference-only positive/negative examples                      | [Prompt Authoring Guide](../../docs/architecture/loop-architecture-prompt-authoring-guide.md) and the [Default AI Execution Control Composition](./compositions/default-ai-execution-control/README.md) |
| assess prompt-to-engineering-context, runtime-adapter, settlement, and migration realizability                         | [Loop Architecture Realizability Assessment](../../docs/architecture/loop-architecture-realizability-assessment.md) and its Engineering Evaluation profile                                              |

To prove that one request revision explicitly represents every request semantic
unit and closed Composition surface, use the
[Request Execution Expression Contract](./compositions/default-ai-execution-control/request-execution-expression-contract.md).
It is a report-only exact-partition projection, not a semantic or runtime owner.

The former `package/**` and `core/**` compatibility roots are removed.
Cross-family invariants live under [Framework Specifications](./spec/README.md),
reusable claims and decision context live under `artifacts/knowledge/**`, and
deterministic routing lives with its owning Component. Functional requirements,
checks, policies, and examples belong to their native artifact family.

## Engineering Decision-Support Boundary

Material engineering tradeoffs remain owned by the
[Engineering Operating Model](../../docs/architecture/engineering-operating-model.md).
Loop contracts may carry an accepted decision ref but do not choose stakeholder
value or acceptance criteria.

## Composition Boundaries

A functional requirement has one primary owning Loop. The high-level Workflow
composes Loops and typed port handoffs. The primary Loop retains its local
lifecycle, Agent Architecture, Agent profiles or dynamic Agent binding, Gate
bindings, recovery, completion, and settlement criteria.

Within Loop Architecture, use the default Composition's domain-concern view
for coarse-grained configuration and navigation. It groups selected stages into
intent and reasoning control, capability and work-pattern resolution,
execution structure and coordination, and execution lifecycle and adaptation.
The grouping references native Components; it does not merge their meaning or
admit task-specific extracted artifacts into the framework.

Task-domain language is runtime input, not a reason to grow a global pattern
catalog. Work Pattern Context Resolution uses a staged decision rubric to
preserve purpose, outcomes, invariants, collaborators, contribution shape,
dependency, ownership, agreement, and recovery requirements. Existing
Workflow, Architecture, Swarm, coordination, Loop, Skill, Plugin, and dynamic
composition coverage is tested first. A residual pattern remains a bounded
dynamic Artifact until repeated cross-context evidence and the native owner's
independent lifecycle decision qualify it.

Reusable Agent Architecture defines static role topology. Reusable Agent Swarm
policy may define bounded dynamic selection and operation over that topology;
the consuming Loop still owns activation, authority narrowing, and runtime
settlement evidence.

For plan-bound domain work, Work Pattern Context Resolution maps the active
phase's domain questions to material contributions, expected artifacts,
capability-evidenced expert roles, independent validators, and one aggregation
contract. Agent Architecture Coordination then compares the selected topology
with actual participants and content-bound operation receipts. Expert titles,
declared roles, or selected descriptors are not evidence that a Swarm ran.

An Agency-aware Agent remains the bounded objective-owning execution subject.
Architecture and Swarm coordinators may coordinate, aggregate, and settle
resources but do not replace subject-local planning, qualified capability
selection, material-change reassessment, or outcome accountability.
When that Subject materially inspects, composes, or changes a high-level
Component or another reusable Artifact, bind its effective Agency to the exact
native unit through `reusable-artifact-operation-request/v2`. The request
narrows outcome, discovery, lifecycle intent, validation, and termination; it
does not prescribe the Subject's method or grant authority.

When declarative artifacts cannot realize a requirement, first consider a
qualified Plugin that packages compatible native refs, then bind a qualified
Skill, Tool, MCP surface, or external capability through an application port.
Plugin selection is packaging/reuse evidence, not a fallback kind or Tool
admission.
Use `architecture/loop-architecture-control` for semantic routing, reusable
coverage, work-pattern, and Tool-need decisions; use the independently
versioned `architecture/loop-architecture-assurance` only for conformance,
governance-baseline, explicit operation-modeling, or high-level validation
discovery. Neither package replaces the native Component, Composition, Loop,
Skill, or Checker owner.
The binding supports execution but never supplies assignment, permission,
availability, acceptance, or authority. Provider facts belong under
`artifacts/external/**`; credentials, sessions, mutable availability, raw
responses, and effect attempts remain runtime-private.

## Navigation

Use the generated
[reusable artifact inventory](./registry/reusable-artifact-inventory.json) and
[by-kind view](./registry/by-reusable-artifact-kind.md) only as report-only
discovery projections. They are not catalogs, routing owners, compatibility
indexes, or independently reusable responsibility owners. Resolve an artifact
through its native family and authored contract.

## Safety And Validation

Tracked reusable artifacts must not contain prompt bodies, transcripts, private
reasoning, credentials, personal data, absolute local paths, or mutable runtime
handles. Current phase state, runtime consumers, provider availability,
worktree facts, reviews, acceptance, and settlement are discovered evidence and
must be refreshed from their owners.

New artifacts use the checker owned by their native family specification.
Component-owned native algorithms additionally require their Python unit tests,
structured research trace, and exact deterministic evaluation cases to pass.
The new pattern, component, algorithm, and composition surfaces do not use
package-era checkers or generators.
Passing a schema, checker, generated-view, or registry test proves only its
declared structural boundary; it grants no execution, effect, acceptance,
integration, publication, or settlement authority.

For a prompt-driven runtime claim, also require the
[realizability profile](../agent-loop/assessment/engineering-evaluation/profiles/loop-architecture-realizability.profile.json).
Source conformance does not prove that product prompt ingress supplies the
declared engineering context or that runtime preparation consumes Composition
outputs.
