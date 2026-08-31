# Reusable Artifact Family Structure Roadmap

## Selection

- Status: completed planning record; implementation evidence is recorded below
- Objective revision: remove implementation-framework naming from reusable
  `agents`, `gates`, `workflows`, and `agent-swarms` families and give each
  artifact a responsibility-aligned source owner.
- Write owner: current integration session only
- Authority effect: none
- Runtime effect: none

This roadmap orders the bounded phases below. It is not mutable phase state or
acceptance evidence.

## Six-Mode Routing Packet

- work purpose: `refactor`
- effect intent: `local_mutation`
- output shape: `validated_candidate`
- temporal shape: `multi_phase`
- contribution shape: `one_owner`
- uncertainty: `medium`
- novelty: `adjacent`
- risk: `high`, because source refs and generated indexes cross artifact families
- reversibility: `partially_reversible`
- validation separability: `same_owner`, with deterministic repository checks
- context partitionability: `medium`
- capability and lifecycle readiness: `verified`
- selected mode: `loop`
- selected architecture: ordered pipeline
- rejected escalation: orchestration is unnecessary because no independent
  contributor lanes or separate write ownership were requested.

Routing grants no phase, effect, acceptance, integration, or settlement
authority. Material objective or write-scope change requires reassessment.

## Target

The target placement rule is `family/domain/unit/native descriptor`. The four
families use the provider-neutral domain `requirement-realization`; the
`loop-architecture` name remains only where Loop Architecture is the actual
semantic consumer or framework owner.

```text
artifacts/
  agents/requirement-realization/
  gates/requirement-realization/<gate-unit>/gate.json
  workflows/requirement-realization/functional-requirement-realization/
  agent-swarms/requirement-realization/functional-requirement-realization/
```

Loop-owned requirement catalogs, bindings, and operating instructions remain
with their owning Loop package. A Requirement, Concern, or Gate owns one native
descriptor per unit. A manifest may list refs, but it may not duplicate those
descriptors' policy or requirement meaning. Generated registries remain
projections.

Closed vocabularies may remain one file when their entries have one owner and
one lifecycle. Existing cross-profile authority maps are compatibility
classifiers, not target semantic catalogs; they may not become the sole owner
of new Agent responsibility meaning.

## Ordered Phases

1. [Baseline and completion contract](phases/10-baseline-and-completion-contract.md)
2. [Family responsibility standard](phases/20-family-responsibility-standard.md)
3. [Responsibility-aligned migration](phases/30-responsibility-aligned-migration.md)
4. [Consumer and projection reconciliation](phases/40-consumer-and-projection-reconciliation.md)
5. [Validation and target audit](phases/50-validation-and-target-audit.md)

## Completion Contract

The selected scope is complete only when:

1. none of the four reusable families uses `loop-architecture` as its domain
   directory;
2. Agent profiles and Agent Architecture remain under `artifacts/agents/**`;
3. Gate definitions, Workflow composition, and Agent Swarm policy each have a
   distinct native descriptor under their own family;
4. Requirement, Concern, and Gate meaning is not accumulated in one catalog
   document; optional manifests contain refs only;
5. Loop-owned requirement units, Gate bindings, and operating procedures are not
   retained under the Agent family;
6. all authored consumers resolve the new refs and obsolete source paths are
   absent;
7. scoped checks, the central Loop Architecture checker, TypeScript checking,
   and repository fitness pass, or an exact pre-existing failure is recorded.

## Completion Evidence

The selected scope converged on 2026-08-26.

- Path audit: no `loop-architecture` domain directory remains below
  `artifacts/{agents,gates,workflows,agent-swarms}` and no active authored ref
  points to the former Agent, Workflow, Requirement/Concern catalog, or Gate
  catalog paths.
- Distributed ownership: 6 Requirement descriptors, 15 Concern descriptors,
  and 11 Gate descriptors are independently owned. Their manifests and Gate
  set contain refs and envelope metadata only.
- Native checks: Agent spec reports 62 profiles, 1 architecture, and 1 context;
  Requirement, Gate, Agent Swarm, and Workflow checks and negative fixtures
  pass.
- `python3 artifacts/loop-architecture/scripts/check_loop_architecture.py`:
  passed with 0 issues and 0 warnings.
- `npm run typecheck`: passed.
- `npm run fitness`: passed, including governance fitness, strict module
  documentation, plugin runtime validation, and package fitness routing.

The first repository-fitness pass exposed a stale ten-class assumption in the
engineering decision rubric after `agent_swarm` became a first-class reusable
responsibility. The final candidate adds an Agent Swarm RSI profile,
positive/negative/ambiguous responsibility cases, a reuse case, and refreshed
transitive bindings; the rubric, six-mode offline evaluation, follow-up
routing, central checker, and final fitness all pass afterward.

`artifacts/agents/agent-authority-map.json` remains a compatibility
classification projection for the current shared checker. It does not own
Agent Profile semantics and is not an exception permitting new responsibilities
to be declared only in one central file.
