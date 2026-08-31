# Workflow, Loop, And Agent Responsibility Architecture

## Knowledge Identity

- Knowledge ID: `knowledge:operation:workflow-loop-agent-responsibility-architecture`
- Knowledge type: `system`
- Status: `current`
- Scope: `Collab reusable workflow, loop, agent-profile, runtime-assignment, validation, integration, and settlement boundaries`
- Owners: `loop-architecture and project-agent profile owners`
- Tags: `workflow, loop, agent, responsibility, profile, orchestration, validation, lifecycle`
- Last reviewed: `2026-08-17`
- Review cadence: `90 days or on responsibility catalog, profile contract, loop manifest, prompt contract, or runtime-binding change`
- Content revision: `baseline 2e3058916971951bc979347bcd417186736ff89b plus primary external sources observed 2026-08-17`
- Projection profile ref: `projection:workflow-loop-agent-responsibility/current`

## Summary

Collab needs three separate architectural identities. A Workflow specifies how
typed work moves. A Loop governs how execution starts, repeats, stops,
converges, settles, and improves. An Agent profile specifies one reusable
responsibility and output, while a runtime assignment supplies exact authority,
claims, tools, validator, and expiry. Completion, validation, acceptance,
integration, and settlement remain distinct facts.

The baseline audit found all 39 reusable project profiles registered in the
authority map, but only 14 declared profile lifecycle metadata and 16 declared
model/cost bounds. This indicates contract-adoption drift, not missing runtime
authority: absent fields must be migrated or reported, never inferred.

## Scope And Applicability

This page supports loop/package design, profile review, dynamic composition,
pre-route planning, and runtime-pilot selection. It does not select a concrete
provider, activate a checker, dispatch a worker, grant writes/tools, accept a
candidate, integrate a branch, or promote a report-only policy.

The inventory is a baseline observation at the named commit. Refresh it before
using the counts as current state.

## Composition Purpose

- Objective: provide one project-purpose view that maps external agent-system
  patterns to current Collab ownership and migration gaps.
- Intended consumers and use: loop designers, profile owners, validators,
  integration owners, and plan authors selecting responsibility boundaries.
- Target refs and revisions: loop architecture, project profiles, authority
  map, executable loop manifests, engineering operating model, and agent
  workflow at baseline `2e305891...`.
- Risk class and failure concerns: high; authority conflation, self-acceptance,
  unbounded iteration, stale runtime state in reusable artifacts, or decorative
  roles without outputs.
- Context budget: direct owner documents, two reusable knowledge items, five
  external source families, one repository inventory; preserve contradiction
  and unknown reserve.
- Work kind and phase: architecture research and planning; execution and
  validation consumers must derive narrower contexts.
- Required consumer capabilities: repository read, profile/catalog inspection,
  link validation, and current runtime/worktree preflight for mutation.

## Projection Binding

- Record kind: `knowledge-projection/v1` profile; material consumers instantiate
  an exact machine record.
- Projection identity and revision policy:
  `projection:workflow-loop-agent-responsibility/current`, refreshed on any
  owner-source or inventory change.
- Authority policy and governing scope: engineering Tier 0 authority,
  recoverability, semantic correctness, and independent validation constraints
  are non-overridable.
- Source snapshots: local owner documents at the selected commit; external
  sources observed 2026-08-17.
- Phase view: definitions, baseline observation, claims, responsibility matrix,
  migration requirements, unknowns.
- Integrity evidence: produced by the consuming knowledge-context packet; this
  page does not embed mutable runtime digests.

## Knowledge Claims

| Claim ID                               | Origin             | Epistemic kind   | Project roles               | Source authority           | Normativity      | Lifecycle/freshness            | Overrideability       | Statement                                                                                                                                                  | Confidence | Source/input refs                                                                                               |
| -------------------------------------- | ------------------ | ---------------- | --------------------------- | -------------------------- | ---------------- | ------------------------------ | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------- |
| `claim:wla:workflow-control-flow`      | external and local | inference        | loop designer               | owner and primary external | normative        | current at baseline            | owner-only            | Workflow owns stages, edges, typed handoffs, and stage gates; it does not own live assignment or global settlement state.                                  | high       | `source:local:pre-route`, `source:openai:orchestration`, `source:google:adk`, `source:langgraph:workflow-agent` |
| `claim:wla:loop-lifecycle`             | external and local | inference        | loop owner                  | owner and primary external | normative        | current at baseline            | owner-only            | Loop owns bounded iteration, termination, convergence, recovery, settlement, and improvement around workflow execution.                                    | high       | `source:local:loop-governance`, `source:anthropic:effective-agents`, `source:google:adk`                        |
| `claim:wla:agent-responsibility`       | external and local | inference        | profile owner               | owner and primary external | normative        | current at baseline            | owner-only            | An Agent profile owns purpose, evidence, output, stops, and operating bounds; exact runtime authority belongs to the assignment intersection.              | high       | `source:local:agent-role`, `source:openai:agents`, `source:local:binding`                                       |
| `claim:wla:human-control`              | external and local | inference        | authority owner             | owner and primary external | normative        | review on control-model change | prohibited            | Plans and autonomy remain bounded by human/policy control, explicit protected gates, intervention, and transparent state.                                  | high       | `source:anthropic:trustworthy-agents`, `source:nist:ai-rmf-core`, `source:local:eom`                            |
| `claim:wla:validation-separate`        | external and local | inference        | validator, acceptance owner | owner and standards body   | normative        | current at baseline            | prohibited            | Material validation needs independence and cannot be inferred from agent completion, agreement, or self-review.                                            | high       | `source:nist:ai-rmf-core`, `source:local:agent-composition`, `source:local:eom`                                 |
| `claim:wla:baseline-registration`      | repository audit   | observation      | profile owner               | repository observation     | informative      | baseline only                  | allowed after refresh | The authority map registers 39 reusable project profiles across five packages.                                                                             | high       | `source:audit:profiles`                                                                                         |
| `claim:wla:baseline-lifecycle-gap`     | repository audit   | observation      | profile owner               | repository observation     | decision context | baseline only                  | allowed after refresh | 14 of 39 profiles declare `profile` lifecycle metadata; 25 require migration or explicit grandfathering.                                                   | high       | `source:audit:profiles`                                                                                         |
| `claim:wla:baseline-cost-gap`          | repository audit   | observation      | profile owner               | repository observation     | decision context | baseline only                  | allowed after refresh | 16 of 39 profiles declare `model_cost_bounds`; 23 require migration or explicit disposition.                                                               | high       | `source:audit:profiles`                                                                                         |
| `claim:wla:candidate-core-conformance` | repository audit   | observation      | profile owner               | repository observation     | informative      | selected candidate only        | allowed after refresh | The selected candidate brings lifecycle metadata and model/cost bounds to 39 of 39 mapped profiles and the report-only composition check returns no issue. | high       | `source:audit:candidate`                                                                                        |
| `claim:wla:report-only-migration`      | local synthesis    | decision-context | governance owner            | owner documents            | normative        | until promotion                | owner-only            | New profile checks must remain report-only until migration, runtime parity, false-positive review, rollback, and owner acceptance complete.                | high       | `source:local:profile-contract`, `source:local:fitness`                                                         |

## Sources And Provenance

| Source ID                             | Authority           | Locator                                                                                                                                 | Revision or observation                     | Supports                                                                     | Limitations                                                                                      |
| ------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `source:local:eom`                    | owner-document      | [Engineering Operating Model](../../architecture/engineering-operating-model.md)                                                        | baseline revision                           | Tier 0 quality and decision ordering                                         | Decision support; not runtime authority.                                                         |
| `source:local:loop-governance`        | owner-document      | [Loop Governance Management](../../../artifacts/agent-loop/management/loop-governance-management/governance.md)                         | baseline revision                           | rule applicability, control strength, exception, and drift                   | Does not define one agent profile or execution order.                                            |
| `source:local:pre-route`              | owner-document      | [Pre-Route Workflow Resolution](../../../artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)                             | baseline revision                           | workflow pattern selection                                                   | Selected pattern still needs binding and activation evidence.                                    |
| `source:local:agent-composition`      | owner-document      | [Agent Composition Governance](../../../artifacts/agents/spec/agent-composition-governance.md)                               | baseline revision                           | role/output and validation separation                                        | Does not create a worker.                                                                        |
| `source:local:agent-role`             | owner-document      | [Agent Role, Persona, And Dynamic Composition](../../../artifacts/knowledge/operations/agent-role-persona-and-dynamic-composition.md)   | current at baseline                         | agent definition axes and orchestration selection                            | Reusable knowledge; project owners retain decisions.                                             |
| `source:local:binding`                | owner-document      | [Agent Composition Binding Contract](../../../artifacts/agents/spec/agent-composition-binding-contract.md)                              | baseline revision                           | responsibility and authority intersection                                    | Runtime assignment remains separate.                                                             |
| `source:local:profile-contract`       | owner-document      | [Reusable Agent Artifact Specification](../../../artifacts/agents/spec/README.md)                                                       | current specification                       | reusable Agent Profile, Agent Architecture, and Agent Context fields         | Loop binding and runtime assignment remain separate.                                             |
| `source:local:assurance-workflow`     | owner-workflow      | [Governance-Managed Loop Inspection Workflow](../../../artifacts/workflows/loop-assurance/governance-managed-loop-inspection/README.md) | baseline revision                           | management-to-exact-inspection execution order                               | Does not accept promotion or own the rules it composes.                                          |
| `source:audit:profiles`               | runtime-observation | `find`/`rg` audit of project `agents/*.yaml` excluding skill-provider metadata                                                          | baseline `2e305891...`, observed 2026-08-17 | profile counts and field coverage                                            | Counts become stale on profile changes.                                                          |
| `source:audit:candidate`              | runtime-observation | profile field recount plus `check_agent_composition.cjs --json`                                                                         | selected candidate, observed 2026-08-17     | candidate core conformance                                                   | Report-only shape and mapping check; it does not prove runtime use or optional semantic quality. |
| `source:openai:agents`                | primary-external    | [OpenAI Agents SDK: Agents](https://openai.github.io/openai-agents-python/agents/)                                                      | observed 2026-08-17                         | agent configuration axes                                                     | SDK semantics do not define project authority.                                                   |
| `source:openai:orchestration`         | primary-external    | [OpenAI Agents SDK: Agent orchestration](https://openai.github.io/openai-agents-python/multi_agent/)                                    | observed 2026-08-17                         | flow ownership, manager, handoff, code orchestration                         | Provider patterns need local ownership and settlement.                                           |
| `source:anthropic:effective-agents`   | primary-external    | [Building Effective AI Agents](https://www.anthropic.com/engineering/building-effective-agents)                                         | observed 2026-08-17                         | workflow/agent distinction, grounded iteration, stop conditions              | Practice guidance, not project acceptance policy.                                                |
| `source:anthropic:trustworthy-agents` | primary-external    | [Trustworthy agents in practice](https://www.anthropic.com/research/trustworthy-agents)                                                 | published 2026-04-09; observed 2026-08-17   | human control, tool permissions, plans, intervention                         | Product examples do not prove local runtime behavior.                                            |
| `source:google:adk`                   | primary-external    | [Google Agent Development Kit](https://developers.googleblog.com/agent-development-kit-easy-to-build-multi-agent-applications/)         | observed 2026-08-17                         | sequential, parallel, loop, and adaptive routing distinction                 | Framework terminology is translated into Collab concepts.                                        |
| `source:langgraph:workflow-agent`     | primary-external    | [LangGraph workflows and agents](https://langchain-ai.github.io/langgraph/agents/tools/)                                                | observed 2026-08-17                         | predetermined workflows versus dynamic agents                                | Framework docs; no local authority effect.                                                       |
| `source:nist:ai-rmf-core`             | primary-external    | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                             | observed 2026-08-17                         | role differentiation, task/limit/oversight documentation, independent review | Voluntary risk framework, not a Collab conformance claim.                                        |

## Verification Record

- Decision: `revise`
- Verified by: `author migration pre-review; independent knowledge, privacy, and architecture review pending`
- Method: `owner/source correlation, responsibility-boundary review, baseline-count limitation review, and structural publication fitness`
- Residual uncertainty: `candidate profile conformance is report-only and does not prove runtime use, strict-gate promotion, or independent acceptance`

## Baseline Inventory

The project profile population excludes `skill/**/agents/openai.yaml` provider
metadata and includes only reusable package profiles matched by
`artifacts/agents/*/agents/*.yaml`.

| Package             | Profiles | Lifecycle metadata | Model/cost bounds | Primary disposition                                                   |
| ------------------- | -------: | -----------------: | ----------------: | --------------------------------------------------------------------- |
| `agent-operation`   |       13 |                  9 |                 9 | migrate legacy context, plan, skill, and publication roles first      |
| `assurance`         |        5 |                  5 |                 0 | add provider-neutral cost bounds without changing assurance authority |
| `engineering`       |        5 |                  0 |                 0 | add core contract to builder, validator, and integration profiles     |
| `project-structure` |        9 |                  0 |                 0 | migrate after shared profile checker proves compatibility             |
| `work-area`         |        7 |                  0 |                 7 | add lifecycle metadata; retain existing cost bounds                   |
| total               |       39 |                 14 |                16 | report-only staged migration                                          |

Richer conditional fields are intentionally less common: five profiles declare
persona, three declare knowledge use, and five declare validation contracts at
the baseline. The correct goal is not to copy those fields everywhere; it is to
require the complete bundle when a responsibility selects knowledge, authors a
dynamic blueprint, validates material output, or issues authority-sensitive
assurance.

## Candidate Conformance Result

The selected candidate preserves all 39 profile ids, output-contract ids, and
authority-map mappings while bringing both lifecycle metadata and model/cost
bounds to 39 of 39 profiles. The extended composition checker reports 14 loop
manifests, 39 project profiles, and zero core-contract issues.

This closes the baseline core-shape gap only. Conditional knowledge, decision,
dynamic-agent, validator, and assurance semantics remain report-only review
work, and runtime parity plus strict-gate promotion remain Phase 3 concerns.

## Responsibility Architecture

| Component          | Owns                                                                       | Must not own                                                | Current source                                        |
| ------------------ | -------------------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------- |
| Workflow           | stages, edges, typed handoffs, branching, fan-in, stage gates              | reusable role meaning, live assignment, final settlement    | `loop.yaml`, workflow candidate, pre-route resolution |
| Loop               | start/continue/exit, retry, recovery, convergence, settlement, improvement | product direction, agent persona, hidden indefinite polling | loop governance and lifecycle contracts               |
| Agent profile      | purpose, evidence, output, skills, stops, model/cost bounds                | graph, live claims, tool grant, self-acceptance             | `artifacts/agents/**/agents/*.yaml`                   |
| Runtime assignment | exact objective, authority intersection, tools, writes, validator, expiry  | reusable semantics or automatic promotion                   | `.collab/memory/**`                                   |
| Validator          | rubric, evidence, accept/reject recommendation                             | candidate rewrite, hidden threshold change, integration     | validator binding and output contract                 |
| Acceptance owner   | protected decision against exact candidate                                 | implementation or evidence fabrication                      | owner policy and decision receipt                     |
| Integration owner  | accepted commit/output integration and delivery reconciliation             | content edit or unaccepted contribution                     | integration binding and source-control governance     |

## Required Improvements

1. Add one common responsibility-governance document and machine-readable
   component boundary catalog.
2. Divide profile conformance into universal core fields and complete
   responsibility-triggered conditional bundles.
3. Extend the existing composition checker rather than introduce a second
   competing profile registry.
4. Migrate the core lifecycle and model/cost contract across all mapped
   profiles in one compatibility-preserving candidate; prioritize
   agent-operation and engineering for deeper conditional-contract review.
5. Review project-structure, work-area, and assurance conditional bundles in
   bounded follow-ups without copying optional fields indiscriminately.
6. Pilot exact Workflow → Loop → profile → assignment → validation → acceptance
   → integration → settlement handshakes before any strict-gate proposal.
7. Keep prompt contracts downstream of objective, authority, Projection,
   output, validator, and runtime-boundary resolution.

## Relationships

- Reuses `knowledge:operation:agent-role-persona-dynamic-composition` for agent
  axes and composition choices.
- Reuses `knowledge:ai:prompt-design-quality-engineering` for instruction,
  evaluation, tool, privacy, and stopping controls.
- Routes execution through the Agent Workflow, shared-worktree coordination,
  runtime convergence, and settlement contracts.
- The active roadmap is
  [Workflow, Loop, And Agent Responsibility Architecture Roadmap](../../plan/agent-operation/workflow-loop-agent-responsibility-architecture/00-roadmap.md).

## Retrieval Cues

Search for workflow versus loop, loop versus agent, agent responsibility,
profile lifecycle, role contract, orchestrator responsibility, validator
independence, assignment authority, bounded iteration, agent profile migration,
or runtime responsibility handshake.

## Execution-context Boundary

Portable context may select responsibility identities, output contracts,
source/profile revisions, candidate findings, limitations, and stop conditions.
It excludes prompts, transcripts, private reasoning, credentials, absolute
paths, runtime assignments, model/provider configuration, and mutable handles.
Composition or retrieval cannot grant live assignment, validation independence,
acceptance, integration, settlement, or profile-promotion authority.

## Unknowns And Conflicts

- The baseline does not prove which declared optional profile fields are
  consumed by the current runtime.
- Profile metadata migration does not prove model quality, cost compliance, or
  effective enforcement.
- External frameworks use overlapping terms such as workflow agent and loop
  agent. This page preserves Collab meanings rather than importing provider
  class names.
- Strict-gate promotion thresholds and pilot population remain owner decisions.

## Evaluation And Feedback

- Evaluate definition clarity, profile coverage, checker false positives,
  runtime parity, and operator recovery separately.
- Feed repeated responsibility overlap or missing-output findings into the
  profile contract or deterministic checker only after owner review.
- A successful single pilot cannot promote the Workflow, Loop, Agent, or check.

## Invalidation And Refresh

Refresh on any change to the responsibility catalog, authority map, profile
contract, profile population, loop manifest shape, dynamic composition,
prompt-engineering contract, runtime assignment, or acceptance/integration
semantics. Re-run the inventory instead of editing counts from memory.

## Non-Authority Boundary

This maintained Projection provides architecture decision support. It does not
grant work scope, source ownership, tool/write/commit authority, validation
independence, acceptance, integration, runtime activation, or profile
promotion.

## Change History

- 2026-08-17: established the project responsibility model, baseline profile
  audit, external comparison, migration route, and promotion boundary.
