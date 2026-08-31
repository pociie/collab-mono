# Project Agent Profiles

## Purpose

`artifacts/agents/` contains the reusable Agent artifact specification,
project Agent Profiles, Agent Architectures, Agent Contexts, and supporting
skills. These artifacts may be selected by several `artifacts/agent-loop/`
packages when their output and authority contracts match the active context.

This directory does not own framework responsibility classes, loop-local
specialization, concrete provider selection, or live assignment state.

## Responsibility Boundary

| Component                      | Responsibility                                                                                                    |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `artifacts/loop-architecture/` | framework responsibility classes, authority modes and binding contract                                            |
| `artifacts/agents/`            | Agent artifact spec, reusable profiles/architectures/contexts, skills and compatibility classification projection |
| `artifacts/agent-loop/`        | context loop composition, local profiles and project-profile selection                                            |
| `.collab/memory`               | resolved runtime assignments, claims, decisions, outputs and validation                                           |
| `.collab/artifacts`            | sanitized immutable task blueprints, outputs, settlement and reuse review                                         |
| user agent settings            | concrete runtime agent choice and narrower preferences                                                            |

Use [Agent Configuration Governance](spec/agent-configuration-governance.md)
and [Agent Composition Binding Contract](spec/agent-composition-binding-contract.md)
before binding a profile into a loop.
Also bind the loop's framework, team, or personal parent and ceilings through
the [Loop Scope Hierarchy Contract](../agent-loop/spec/loop-scope-hierarchy/contract.md).
When a profile consumes a Knowledge Projection or a task needs dynamic
composition, also use
[Agent Knowledge-role Governance](spec/agent-knowledge-role-governance.md)
and the
[Dynamic Agent Composition Contract](spec/dynamic-agent-composition/contract.md).

## Project Packages

- [spec](./spec/README.md): reusable Agent Profile, Agent Architecture, and
  Agent Context source specification and report-only conformance checks.
- [agent-operation](./agent-operation/agent-operation-governance-structure.md):
  context curation, atomic shared-document publication, plan slicing, skill
  routing, issue-to-worktree orchestration, semantic integration review and
  incremental execution.
- [engineering](./engineering/engineering-loop-governance-structure.md):
  source evidence, migration compatibility and quality validation.
- [evidence-governance](./evidence-governance/evidence-governance-structure.md):
  representative collection-readiness curation and content-free managed-record
  custody metadata validation before owner authorization.
- [successor-governance](./successor-governance/successor-governance-structure.md):
  explicit post-completion successor classification, bounded actor composition,
  non-impersonating engineering-user persona projection, and actual self-pilot
  response facilitation.
- [assurance](./assurance/assurance-agent-governance-structure.md):
  independent knowledge verification, reviewer-eligibility issuance,
  safety/architecture review and bounded governance delegation.
- [project-structure](./project-structure/project-structure-governance-structure.md):
  repository structure and manifest responsibility review.
- [requirement-realization](./requirement-realization/requirement-realization-governance-structure.md):
  reusable requirement classification, construction, capability review,
  validation, and integration responsibilities plus their static Agent
  Architecture. Requirement, Workflow, Gate, and Swarm meaning remains with
  those artifact families.
- [refactor](./refactor/refactor-loop-governance-structure.md): reusable
  refactor skills; it currently declares no standalone agent profiles.
- [work-area](./work-area/work-area-agent-governance-structure.md):
  source-managed capability packages for the back, front, plan, test, data,
  design, and devops work-area profiles formerly generated under
  `.collab.artifact/agents/personal`.

The [project authority map](./agent-authority-map.json) is a compatibility
classification projection for the current shared checker. It does not own an
Agent Profile's purpose, output, evidence, stop, or authority semantics and
must not be used as the sole declaration point for a new reusable
responsibility. A loop must still supply its own outcome, activation, decision
scopes, non-authority, delegation budget, validator and escalation triggers.

Every mapped project profile conforms to the
[Reusable Agent Artifact Specification](./spec/README.md):
lifecycle owner, review and retirement triggers, one purpose and output,
evidence, skills, stops, provider-neutral model/cost bounds, and reporting.
Roles that select reusable knowledge, author dynamic blueprints, validate
material output, issue qualification, or accept bounded risk also require the
complete conditional bundle for that behavior. The report-only composition
checker audits core shape; it does not activate a profile or grant authority.

An Agent Architecture additionally conforms to the shared topology shape and
an optional `composition.json` conforms to the Agent Context shape. These
artifacts express reusable responsibility and collaboration; the consuming
Loop still owns activation and exact authority narrowing.

## Use From Agent Loops

An agent loop names only the project packages it needs in `projectSources` and
binds individual profiles through `agentComposition.bindings`. Do not load the
every project profile into each worker context.

Project profiles are reusable configuration, not proof of execution. After
readiness, materialize the selected binding as an explicit `.collab/memory`
assignment before dispatch.

If registered profiles do not cover one responsibility, validate an ephemeral
dynamic-agent blueprint and store its sanitized form in the current
`.collab/artifacts/**` bundle. The live assignment remains in memory. After the
bundle settles, record whether to reuse or improve an existing profile, retain
the blueprint as task-specific evidence, or propose a report-only promotion
candidate.

A project profile may advertise bounded capabilities and the evidence output it
can produce for an accepted binding. It must not select the request's AI
execution mode, evidence tier, coordinator mode, architecture pattern, or
execution surface. Those are resolved by the loop and owning policies under
[AI Execution Governance](../agent-loop/execution-preparation/ai-execution-governance.md).

## User Runtime Selection

User or personal agent settings may choose a concrete agent implementation for
an accepted binding and may reduce tools, autonomy or delegation. They cannot
widen the project profile, loop binding, ownership claims, commit authority or
human gates.

Mutable settings projections belong under `.collab/memory/configuration/`.
Reusable instructions, skills, MCP adapter refs, and initialization assets
belong in a validated source-managed package under this directory; do not
regenerate them into `.collab.artifact/agents`.

Classify capability assets by responsibility before reuse: agent capability
packages own profiles and source-managed assets; skills own bounded
procedures; tool capability profiles own version-matched capability knowledge;
tool adapters own exact effects and read-back; MCP bindings own trust,
allowlist, approval and disclosure selection only. No capability declaration
grants its effect authority.

Do not create tracked `.agents/**` discovery copies. Repository-owned reusable
profiles, skills, and provider metadata live under `artifacts/agents/**`.
Task-specific, sanitized agent blueprints and outputs live in a digest-bound
`.collab/artifacts/**` bundle, while live assignments, claims, worker handles,
and recovery state remain under `.collab/memory/**`.

Chat-originated engineering work binds the minimized
`work-orchestration-coordinator` to a separate
`worktree-loop-delivery-owner`. The former emits
`work-execution-binding/v1`; the latter owns one top-level Task Root through
Draft PR delivery. Delegated children remain contribution-only.

An assurance DAG additionally binds separate verifier, issuer, safety reviewer,
architecture reviewer and governance-delegate assignments. The coordinator may
route those assignments and their decision gates, but its Task or worker
completion events have no qualification, review, phase-acceptance or
risk-acceptance effect.

A representative-calibration operation first binds the separate
`representative-collection-readiness-curator` and
`managed-record-custody-verifier` profiles. The curator proposes a minimized
closed scope and the verifier checks custody metadata; neither may issue the
collection-owner decision, start observation, provision storage, qualify a
reviewer, or publish evidence. After an owner decision and an exact freeze, the
operation reuses the assurance DAG rather than creating a calibration-specific
reviewer.

Post-completion work first reuses the `successor-activation-coordinator`. It
distinguishes status inspection and generic continuation from an explicit
outcome, then composes the smallest existing persona, collection, assurance,
or delivery profiles. The coordinator cannot select itself as an effect owner,
and a persona profile cannot answer for a human or establish reviewer
independence.

An authorized self-pilot next reuses `self-pilot-session-facilitator` for the
actual participant response and `self-pilot-analysis-settlement-curator` for
within-person analysis and rights reconciliation. The profiles are
participant-neutral; their bindings may change language, route, task and scope,
but never fabricate consent/answers or promote a result beyond
`descriptive_single_user`.

## Guardrails

- Do not duplicate a project profile inside a loop unless the loop-local role
  has a distinct context-specific outcome or stricter authority.
- Do not use a project profile by name without a binding and output contract.
- Do not store live worker ids, current task state, credentials or provider
  configuration in this directory.
- Do not infer write authority from `builder`, `lead` or `coordinator` labels.
- Do not merge profiles from unrelated packages into one runtime assignment.
- Do not treat persona, instructions, retrieved knowledge, model class, or tool
  availability as authority.
- Do not create a dynamic agent from an ad hoc prompt; record a coverage gap,
  inherited archetype, narrowed authority, Projection binding, independent
  validator, and expiry in a versioned blueprint.
- Do not let a profile absorb Workflow control flow, Loop lifecycle, runtime
  assignment, independent acceptance, integration, or settlement merely to
  make one role appear end-to-end.
