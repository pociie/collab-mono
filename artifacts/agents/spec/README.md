# Reusable Agent Artifact Specification

## Purpose

This specification defines the source-managed reusable artifacts allowed under
`artifacts/agents/**`. It makes an Agent's stable responsibility and an Agent
Architecture's collaboration topology independently reusable without turning
either artifact into a live assignment, Workflow, Loop, Gate decision, or
authority grant.

The specification has five source forms:

| Form               | Canonical shape                                      | Owns                                                                                                                                                                                       |
| ------------------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Agent Profile      | `schemas/agent-profile.schema.json`                  | one purpose, output, evidence, skill, stop, reporting, lifecycle, and bounded instruction/decision behavior                                                                                |
| Agent Agency       | `agency/schemas/agent-agency-envelope.schema.json`   | one bounded objective subject, self-directed judgment, evidence, dissent, limitations, accountability, and material-change signaling without planning, capability, or delegation structure |
| Agent Persona      | `persona/schemas/agent-persona-envelope.schema.json` | goal-conditioned stance, communication, epistemic/collaboration posture, correction, adaptation, and drift behavior inside effective Agency                                                |
| Agent Architecture | `schemas/agent-architecture.schema.json`             | role topology, parent/validator relations, handoff, aggregation, independence, dissent, and per-role settlement                                                                            |
| Agent Context      | `schemas/agent-context.schema.json`                  | one cohesive profile/architecture namespace and references to supporting Loop, Workflow, Agent Swarm, Gate set, manifest, knowledge, Skill, Tool, MCP, or external artifacts               |

These shapes are project-level reusable source specifications. Each Agent
Profile owns its responsibility through its purpose, evidence, output, stops,
and reporting fields; Agent Architecture owns only how those profiles relate.
Responsibility and authority labels in the optional project authority map are
checked compatibility projections, not required registration and not a second
semantic catalog. Exact use remains in a consuming Loop's Agent binding.
Concrete workers, narrowed capabilities, claims, receipts, and mutable state
remain in runtime memory.

## Standard Layout

```text
artifacts/agents/
  spec/
    README.md
    schemas/
    scripts/
    agency/
    persona/
  <context>/
    composition.json                 optional Agent Context manifest
    <context>-governance-structure.md
    agents/<role-name>.yaml          Agent Profiles
    agents/<role-name>.agency.json   v3+ Agent Agency envelopes
    agents/<role-name>.persona.json  v4 Agent Persona envelopes
    architectures/<name>.json       Agent Architectures
    references/                      stable bounded procedures
    skill/                           optional supporting Skills
```

An Agent Context is not required to own Loop lifecycle or Workflow topology.
It references those owners when its profiles and architecture are intended for
one reusable composition.

## Agent Profile Responsibility

Every profile owns exactly one stable responsibility and one primary output.
It must express:

- lifecycle owner, review triggers, replacement and removal gate;
- for new native `agent-profile/v2` profiles, explicit
  `responsibility.owns` and
  `responsibility.must_not_own` boundaries in the profile itself;
- for `agent-profile/v3`, one colocated Agency Envelope that makes the Agent an
  explicit bounded objective-owning execution subject without granting
  authority;
- for `agent-profile/v4`, the Agency Envelope plus one colocated Agent Persona.
  Persona stays goal-conditioned and inside Agency. Task language is resolved
  at each semantic boundary by the architecture-neutral Requirement Context
  Handoff Meta Loop instead of fixing a home domain on the Profile;
- purpose and output contract;
- required evidence and supporting skills;
- stop conditions and required reporting;
- provider-neutral model, service, attempt, escalation, and cost bounds;
- when material reasoning or knowledge use is involved, the complete persona,
  instruction, knowledge, decision, validation, and optional dynamic-reuse
  boundary.

A profile must not own a stage graph, Loop retry/recovery, live assignment,
tool grant, write/commit authority, self-validation, acceptance, integration,
or settlement merely because its role name suggests those powers.

The effective Agency is the objective and output subject contract shared by a
Profile and its task binding. It preserves method judgment and outcome
accountability without encoding planning, capability selection, coordination,
delegation, or runtime effects. Those concerns remain with their selected
architecture-neutral owners; the Agent cannot validate or accept its own
material result.

The effective Persona is resolved after the exact objective and Agency. It may
narrow communication, collaboration, focus, uncertainty, and reporting for the
task, but it cannot widen initiative or imply identity, expertise, truth,
permission, independent validation, or acceptance. It is distinct from an
engineering-user persona projection and from the runtime worker identity.

Agent language is task- and boundary-scoped rather than Profile-scoped. The
[Requirement Context Handoff Meta Loop](../../agent-loop/meta/requirement-context-handoff/contract.md)
binds each requirement statement to one concern and Knowledge-owned semantic
identity and applies the same acknowledged handoff contract to software and
human Agents. This works for direct communication as well as any selected
Workflow or Swarm. A transport message alone is not semantic consumption.

## Agent Architecture Responsibility

An Agent Architecture owns relationships between profile-backed roles. It must
express:

- one provider-neutral collaboration pattern and any nested pattern;
- exact profile refs and output contracts for every role;
- parent and validator relationships;
- typed handoff edges;
- one aggregation owner and explicit dissent/unresolved policies;
- author/validator independence;
- per-role terminal settlement and finite selection/disqualification signals.

The architecture does not copy profile instructions or create assignments.
Role count, graph position, or validator output does not create authority,
acceptance, or integration permission.

`agent-architecture-profile/v2` additionally identifies objective-owning
subject roles. Its coordinator boundary is coordination, aggregation, and
resource settlement; subject planning, capability choice, material-change
reassessment, and outcome accountability are not centralized.

`agent-architecture-profile/v3` retains only the objective-subject relation and
does not embed Persona, vocabulary, Context Map, or semantic-translation
policy. A consuming Meta Loop and Gate reconcile every actual communication
boundary, so direct Agent messages and human-Agent handoffs receive the same
protection without making one Architecture the universal language owner.

Multiple role instances may reference the same reusable Agent Profile when
their responsibilities differ only by runtime narrowing such as lane id,
population shard, stress perspective, revision, or work reference. The
Architecture preserves those role identities; the Agent Swarm owns bounded
activation and capacity policy. A runtime slot shortage may schedule the role
instances sequentially, but it must not merge them or rewrite the reusable
Profile.

## Agent Context Responsibility

An Agent Context is a cohesive navigation and composition boundary. It lists
the profiles and architectures it owns and classifies supporting artifact refs
without copying their semantics. Supporting kinds are `loop`, `workflow`,
`agent_swarm`, `gate_set`, `knowledge`, `skill`, `tool`, `mcp`, `plugin`,
`external`, `requirement`, and `validation`.

The context manifest has `authorityEffect: none`. Its presence does not select
an architecture, activate a Loop, resolve a Gate, connect a provider, or admit
an effect.

Agent Swarm operation policy is intentionally owned by
`artifacts/agent-swarms/spec/`. Agent Architecture defines static role
topology; Agent Swarm defines bounded dynamic selection and coordination over
that topology.

## Binding And Runtime Separation

```text
Agent Profile + Agent Architecture + Agent Context
  -> reusable source meaning

Agent Agency + Persona
  -> bounded objective subjectivity and goal-conditioned expression

Agent Agency + reusable-artifact-operation-request/v2
  -> method autonomy bound to one native Artifact owner, outcome, discovery
     surface, material-change return, validation, and terminal evidence

Requirement Context Handoff Meta Loop + semantic-context-fidelity Gate
  -> task-bound concern and bounded-context meaning at every message boundary

Loop agentComposition binding
  -> exact responsibility, authority ceiling, activation, delegation,
     validator, commit, escalation, and human-Gate narrowing

runtime assignment
  -> concrete worker, task, claims, capabilities, expiry, receipts, and state
```

The project authority map may classify legacy profiles for compatibility. A
native profile does not need central registration: its descriptor owns its
meaning, and the consuming Architecture owns its relationship to other roles.
The map does not replace profile meaning or activate a profile.

## Validation

Agent Composition across reusable Loop bindings is checked by the native
`scripts/check_agent_composition.cjs` command. Loop Architecture does not
expose a duplicate compatibility command.

```sh
node artifacts/agents/spec/scripts/check_agent_spec.cjs
node --test artifacts/agents/spec/scripts/test_agent_spec.cjs
node artifacts/agents/spec/scripts/check_agent_composition.cjs
python3 artifacts/agents/spec/persona/scripts/test_resolve_agent_persona.py
```

The Agent specification checker validates reusable source only. The Loop
composition checker separately validates how a Loop narrows and binds those
artifacts. Both remain report-only.
