# Reusable Artifact Capability Lifecycle Governance Structure

## Purpose

This package operates the report-only lifecycle that connects an engineering
goal to reusable context, knowledge, workspace-memory metadata, artifacts,
Agents, Skills, tools, and MCP candidates. It produces bounded evidence and an
advisory disposition; it never turns discovery into authority or adoption.

## Artifact Layout

```text
artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/
  loop.yaml
  reusable-artifact-capability-lifecycle-governance-structure.md
  references/
    external-capability-and-internal-build-disposition.md
```

The operation Skill and deterministic selector are common reusable
responsibilities referenced from this package. Run reports and mutable state
belong under caller-selected `.collab/artifacts/**` and `.collab/memory/**`
namespaces, not here.

## When To Use

Use this loop for creation, discovery, improvement, qualification, validation,
promotion review, supersession review, or retirement review of reusable
artifacts under `artifacts/**`. Use a smaller existing loop when the task only
needs context disclosure, workspace-memory inventory, external-tool surface
curation, dynamic composition, or one already-covered specialist outcome.

## Operating Flow

1. Resolve six-mode routing, objective, effect, authority, scope, output, and
   success criteria.
2. Bind the exact generated inventory digest and run deterministic candidate
   selection.
3. Separate concrete plan, phase, commit/tree, repository, person, and runtime
   bindings from reusable definitions. Route them to a sanitized example, a
   named preserved record, immutable runtime evidence, or mutable runtime state.
4. Fan out only required evidence branches: context, knowledge, workspace-
   memory metadata, local Skill, or external Skill/tool/MCP surface.
5. Fan in frozen packets through the reusable-capability assessor. Mandatory
   gates run before qualifying and comparative criteria; observations remain
   separate.
6. Prefer reuse, composition, and improvement. When a residual gap is proven,
   qualify external adoption/wrapping before internal construction.
7. For internal construction, use generator-validator with a frozen digest and
   independent review.
8. Settle one report-only disposition plus counterevidence, unresolved facts,
   rollback, refresh triggers, and next lifecycle owner.

## Workflow Pattern Boundaries

- Pipeline owns intake, ordered gates, and settlement.
- Fan-out/fan-in owns independent evidence collection and lossless synthesis.
- Conditional expert pool activates only for a material context, knowledge,
  memory, Skill, tool, MCP, security, or compatibility gap.
- Generator-validator owns proposed internal artifacts and independent review.
- Supervisor is reserved for an unbounded candidate family that has first been
  narrowed by policy; it is not the default.
- Hierarchical delegation is used only for an exact framework/team/personal
  parent-child ownership relation, never to infer hierarchy from paths or
  current assignments.

## Framework, Team, And Personal Scope

Framework artifacts own reusable defaults and common contracts. Team artifacts
may specialize framework responsibilities only with an explicit team owner and
consumer boundary. Personal source is an identity-free template; live personal
preference and memory remain runtime-private. A child may narrow purpose,
capability, context, effect, budget, or authority but cannot widen its parent.

Unknown scope stays `unresolved`. Directory position, an agent name, a current
worktree, or one consumer does not prove team or personal scope.

## Role Separation

Context, knowledge, memory, artifact, Skill, and external-surface curators own
only their bounded evidence packets. The assessor owns advisory fan-in. The
orchestrator owns ordering and settlement. The source-evidence reviewer owns
independent validation of the frozen packet. Product, security, tool,
integration, and lifecycle owners retain their existing authority.

## External Capability Boundary

An Agent Skills package shape, Registry entry, MCP protocol revision, available
CLI, or tool descriptor is discovery evidence. Before adoption, bind current
publisher, maintainer, license, version, digest, compatibility, dependencies,
instruction/executable surface, filesystem/network/secret/disclosure/effect
requirements, authorization, observability, failure, fallback, rollback, and
retirement.

This candidate implementation does not install, connect, authenticate, invoke,
publish, share, or accept an external capability. See
[the disposition record](references/external-capability-and-internal-build-disposition.md).

## Context And Memory Boundary

Progressively disclose inventory descriptor, responsibility card, and selected
source. Keep protected constraints at intake and settlement. Workspace memory
is metadata-only and source-namespaced; peer content is never merged into the
active root. Prompt bodies, transcripts, private reasoning, credentials,
personal state, raw tool results, and mutable runtime handles stay outside
tracked artifacts.

## Governance And Guardrails

Governance defines the ordering, responsibility split, evidence packets,
rubric layers, lifecycle vocabulary, and reporting contract. Guardrails stop
stale digests, workspace escape, unsafe disclosure, missing mandatory facts,
unbounded graphs or contexts, self-validation, score masking, external effects,
and automatic creation/adoption/promotion.

## Guaranteed And Discovered References

Guaranteed:

- [loop manifest](loop.yaml)
- [operation contract](contract.md)
- [assessment contract](assessment/contract.md)
- [work-item binding separation policy](policy/work-item-binding-separation.policy.json)
- [operation Skill](../../../agents/agent-operation/skill/reusable-artifact-lifecycle-management/SKILL.md)
- [lifecycle knowledge](../../../knowledge/operations/reusable-artifact-lifecycle-and-capability-admission.md)

Discovered at runtime:

- current request, plan, inventory, source revision, and owner instructions;
- responsibility cards, source members, consumers, validation, and relationship
  edges selected within budget;
- workspace-memory metadata and current external owner sources when required;
- frozen generator output, independent validation, lifecycle and settlement
  evidence.

## Governance Fitness

Initial strength is report-only. Run focused contract tests, Skill validation,
agent composition, loop fitness, inventory parity, and repository governance
fitness. Strict promotion requires representative parity, false-positive and
false-negative review, privacy/security review, rollback, named owner
acceptance, and a separate lifecycle transition.

```sh
python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/scripts/test_reusable_artifact_capability_lifecycle.py
python3 artifacts/agent-loop/spec/scripts/check_loop_package.py artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle
python3 artifacts/agent-loop/document/documentation-surface/scripts/check_loop_links.py artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle
python3 artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/skill/skill-extraction/scripts/check_loop_skills.py artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle
node artifacts/agents/spec/scripts/check_agent_composition.cjs
```

## Reporting

Report exact request/inventory/candidate digests; selection tiers and graph
distance; selected, rejected, and unresolved evidence; context budgets;
rubric-layer results; external non-adoption or internal build rationale;
validator, rollback, lifecycle owner, refresh trigger, and authority non-effect.

## Completion Criteria

The package is ready as a report-only candidate when all references resolve,
the selector is deterministic and adversarially tested, agent responsibilities
do not overlap, Skill validation and loop fitness pass, generated inventory is
current, external effects remain absent, and an independent reviewer can
reconstruct the disposition without conversation history.
