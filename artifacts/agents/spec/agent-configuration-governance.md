# Agent Configuration Governance

## Purpose

This document defines how framework defaults, reusable project agent profiles,
loop-local agents, user runtime selections, and active assignments compose
without blurring responsibility or authority.

The basic reusable unit is the agent composition declared by one loop package.
An agent name alone is not a composition and does not grant runtime authority.

## Configuration Layers

| Layer                  | Location                                                          | Owns                                                                                          | Must not own                                                         |
| ---------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Framework default      | `artifacts/loop-architecture/`                                    | responsibility classes, authority modes, gates, composition contract                          | project-specific roles or provider bindings                          |
| Project profile        | `artifacts/agents/`                                               | reusable project capabilities, evidence, skills, output contracts, default authority envelope | one loop run, live worker identity, or current claims                |
| Loop-local profile     | `artifacts/agent-loop/<context>/agents/`                          | context-specific specialization, local output, communication and stop rules                   | authority wider than framework or project policy                     |
| User runtime selection | personal settings projected under `.collab/memory/configuration/` | concrete agent/provider choice and narrower tool or autonomy preference                       | reusable instructions, widening project authority or bypassing gates |
| Runtime assignment     | `.collab/memory`                                                  | one execution identity, objective, claims, dependencies, output, validation and handoff facts | reusable configuration or implicit peer ownership                    |
| Generated run artifact | `.collab/artifacts/<work>/<run>/`                                 | sanitized immutable blueprints, outputs, validation, settlement and improvement review        | active state, reusable source, credentials, prompts or authority     |

Resolve a composition in that order. Each later layer may select, specialize,
or narrow an earlier contract. It must not silently widen decision, write,
delegation, commit, tool, or integration authority.

## Universal Semantic Boundary

Agent configuration does not assign a permanent home Bounded Context and does
not embed task-specific Ubiquitous Language into a Profile, Agency,
Architecture, or Swarm. Before an Agent consumes a user or Agent message, use
the pattern-independent
[Requirement Context Handoff Meta Loop](../../agent-loop/meta/requirement-context-handoff/contract.md)
and
[semantic-context-fidelity Gate](../../gates/execution-preparation/semantic-context-fidelity/gate.json).
Apply the same boundary at request ingress, assignment, direct handoff,
contribution, aggregation, material change, reassessment, and final response,
regardless of execution mode or coordination topology.

HITL uses an explicitly identified `human_agent` as another interaction
subject under the same requirement, language, correction, conflict, unknown,
translation, and acknowledgement contract. Human participation does not imply
decision authority; a separate authority receipt must name that effect when
one exists. Delivery or a coordination acknowledgement does not permit
semantic consumption until the receiver acknowledges the exact resolved
digest and the Gate opens.

## Loop Scope Crosswalk

Reusable loop scope and configuration layer are related but not identical:

- framework scope selects `framework_default`;
- team scope selects a `project_profile` and may add bounded `loop_local`
  specialization;
- personal scope selects an identity-free source template and applies live
  `user_runtime_selection` only under `.collab/memory/configuration/`; and
- `runtime_assignment` remains one execution identity, not a reusable scope.

Use [Loop Scope Hierarchy Governance](../../knowledge/architecture/loop-scope-hierarchy-governance.md) and
its machine-readable contract before composing a scoped loop. A child scope
may narrow an earlier configuration but cannot widen authority, tool effects,
budget, privacy, or retention.

## Responsibility Classes

Use the framework catalog in
[`agent-responsibility-catalog.json`](../../agents/spec/policy/agent-responsibility.policy.json).

| Responsibility      | Default ownership                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------- |
| `builder`           | bounded implementation choices and local validation inside accepted claims                              |
| `domain_lead`       | one domain or component outcome, child decomposition, bounded contract decisions and subtree acceptance |
| `validator`         | independent rubric-based acceptance or rejection; no implementation self-approval                       |
| `orchestrator`      | workflow DAG, global invariants, cross-boundary routing, budgets and escalation                         |
| `integration_owner` | accepted subtree integration, final branch or PR delivery within its explicit boundary                  |
| `specialist`        | bounded evidence or expert decision named by the assignment contract                                    |

Human gates own product direction, security exceptions, destructive operations,
data migrations, and other decisions named by project policy. A human gate is
not represented as a reusable agent profile.

## Authority Envelope

Every binding must name:

- responsibility class and authority mode;
- owned outcome and output contract;
- decision scopes and explicit non-authority;
- write and mutable-resource policy;
- local acceptance and independent validator when required;
- delegation depth, child count, and task-claim policy;
- commit or integration boundary;
- escalation and human-gate triggers.

Responsibility is outcome ownership, not permission to edit every related
resource. Runtime claims remain the write authority boundary.

## Delegated Ownership

A `domain_lead` may decompose and accept a bounded subtree when its binding
freezes child budgets, output contracts, dependency edges, claims, validation,
and escalation triggers. Accepted child evidence may move directly between
peers through a published handoff; it need not be restated by the orchestrator.

The orchestrator verifies composition, cross-boundary invariants, ownership,
required evidence, and integration readiness. It should not reimplement or
re-review every accepted local decision. Use a risk or contract trigger to
escalate from manifest verification to full review.

`worker_done`, a peer message, or a local commit does not prove subtree
acceptance or parent integration. Keep contribution, validation, acceptance,
commit and integration facts separate.

## Composition Resolution

Each `artifacts/agent-loop/**/loop.yaml` must declare `agentComposition`, even
when every binding is dynamic. The declaration references the framework
catalog, lists reusable project sources, binds fixed or conditional agents, and
states the coordinator mode and human gates.

Resolution rules:

1. Load the framework responsibility and gate catalog.
2. Load only project profile packages named by the loop.
3. Apply loop-local profiles for context-specific responsibilities.
4. Apply user runtime selection only after the authority envelope is frozen.
5. Materialize selected bindings as `.collab/memory` assignments with claims.
6. Record the resolved source chain and any narrowed fields.
7. Bind the accepted Knowledge Projection, persona, instruction assembly,
   decision policy, and independent validation contract before dispatch.

If a profile is missing, duplicated, wider than its parent contract, or has no
distinct output, keep the binding `composition_unresolved` and do not dispatch.

If no registered profile covers the outcome, use
[Agent Knowledge-role Governance](agent-knowledge-role-governance.md) and the
[Dynamic Agent Composition Contract](../../agents/spec/dynamic-agent-composition/contract.md).
An ad hoc prompt is not a resolved configuration.

If reusable loops or their bounded composition do not cover the required phase
topology, use the
[Dynamic Loop Composition Contract](../../agent-loop/spec/dynamic-loop-composition/contract.md).
Store the validated blueprint in the current runtime artifact bundle; keep its
live assignment and worker identity in runtime memory.

Reusable instructions, skill refs, MCP adapter refs and initialization assets
follow the
[Source-Managed Agent Capability Package Contract](../../agents/spec/capability-package/contract.md).
They belong under `artifacts/agents/`, not in a mutable runtime projection.
User and team projections may select or narrow those assets, but must not copy
them into a retired runtime artifact root or turn an MCP declaration into
authority.

## Coordinator Modes

Coordinator mode answers who may coordinate and integrate. It is independent
from the high-level AI participation mode and the execution surface described
by [AI Execution Governance](../../agent-loop/execution-preparation/ai-execution-governance.md). Never infer tools,
writes, delegation, commits, or session-control authority from any of these
labels.

- `local_owner`: appropriate for one small, single-owner slice.
- `coordination_and_integration`: coordinates work and owns the named final
  integration boundary, but not delegated implementation.
- `coordination_only`: manages DAG, messages, gates and recovery; named leads
  and integration owners perform source work and acceptance.

When delegated output repeatedly gets rewritten by the coordinator, either the
authority/output contract is incomplete or the wrong responsibility class was
selected. Fix the contract or reassign ownership instead of normalizing the
rewrite.

## Guardrails

- One profile may serve several loops, but each loop binding supplies its own
  outcome, context capsule and authority envelope.
- One runtime assignment uses one resolved profile chain; it does not merge
  unrelated project profiles opportunistically.
- Loop-local profiles may narrow reusable project behavior, not copy and fork
  it without a distinct context contract.
- User settings may choose a concrete implementation and reduce autonomy; they
  cannot grant additional tools, writes, delegation, commits or approvals.
- Peer-to-peer communication carries evidence, not ownership.
- A builder does not validate its own high-risk output as the only authority.
- A coordinator in `coordination_only` mode does not make delegated source
  edits unless a recorded transfer or recovery decision changes the binding.
- Parallel capacity follows review and integration capacity.

## Relationship To Other Documents

Use [Agent Composition Governance](agent-composition-governance.md) for
evidence-first role selection, [Runtime Work Session Governance](../../agent-loop/work/session-handoff-resume/runtime-work-session-governance.md)
for assignment and claim facts, and
[Agent Composition Binding Contract](../../agents/spec/agent-composition-binding-contract.md)
for the structured loop declaration.
