# Reusable Plan Operation Extraction

## Status And Purpose

This document is the phase-independent entry binding for reusing
`prompt-driven-engineering-workset-evaluation`. It turns durable plan intent
into one bounded current-structure operation candidate. It is not an executable
phase, a phase successor, mutable runtime state, provider configuration, or an
authority grant.

Use the repository Skill at
`artifacts/agent-loop/document/plan-execution-readiness/skill/reusable-plan-operation-extraction/`
and the deterministic
`reusable-plan-operation-extraction` contract. A report-only resolution may be
created without selecting a phase. Any later material execution still passes
ordinary routing, readiness, ownership, capability, instruction-admission,
effect, validation, and settlement controls.

## Durable Plan Objectives

The roadmap objective is normalized into these stable ids:

| Objective id                             | Durable concern                                                                          |
| ---------------------------------------- | ---------------------------------------------------------------------------------------- |
| `requirement-understanding`              | understand the exact bounded requirement and preserve missing or conflicting facts       |
| `engineering-environment-operability`    | determine whether the current engineering environment can support the goal               |
| `six-mode-routing-and-transition`        | route current scopes and reassess material changes                                       |
| `reasoning-control-suitability`          | observe requested versus effective reasoning policy without storing private reasoning    |
| `workflow-operation`                     | represent and operate the selected Workflow lifecycle                                    |
| `agent-architecture-and-swarm-operation` | represent, select, coordinate, and evidence the current eligible topology                |
| `artifact-lifecycle-quality`             | assess discover, reuse, create, update, split, merge, and reject behavior                |
| `artifact-composition-quality`           | assess reusable and dynamic composition through current Components                       |
| `loop-architecture-quality`              | assess cohesion, determinism, testability, responsibility placement, and structural cost |
| `outcome-quality`                        | validate the final outcome independently and non-compensatorily                          |

A bounded operation selects one or more ids and declares the evidence classes
needed to evaluate them. It does not copy the roadmap as one oversized work
order.

## Extraction Classification

Classify plan material before creating an operation:

| Material                                                                                  | Extraction disposition                        | Durable owner                                               |
| ----------------------------------------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------- |
| objective, non-scope, invariant, rubric dimension, stop/replan rule                       | reusable plan binding                         | this roadmap and its plan-wide bindings                     |
| routing, Artifact reuse, Workflow, topology, coordination, memory, simulation, evaluation | current native owner binding                  | current `artifacts/**` source discovered at extraction time |
| Harbor Hub campaign lane count, Agent ceiling, requested model/effort, timeout ceiling    | selected-plan operation-envelope request       | plan-wide binding plus current capability resolution        |
| Docker, credential, platform, dataset inventory, effective model/effort/timeout           | per-operation provider/capability fact         | qualified adapter and runtime evidence                      |
| phase topology, queue shape, lane labels, implementation sequence                         | historical or candidate supporting evidence   | the exact phase/evidence revision only                      |
| active claims, cursors, prompts, transcripts, private reasoning, handles                  | runtime-private state                         | `.collab/memory/**` binding                                 |
| sanitized settled observations                                                            | prior evidence with applicability disposition | generated evidence lifecycle                                |

Do not promote provider or phase material into a universal reusable default
merely because it once succeeded. The selected plan may independently request
an exact campaign envelope, but a current operation must resolve and verify it;
historical phase evidence cannot satisfy that verification.

## Current-Source Binding

Every extraction re-discovers current owners. At minimum, a Workset operation
binds these responsibility ids to current refs and content digests:

- `execution-routing`;
- `artifact-reuse-resolution`;
- `workflow-pattern-selection`;
- `agent-execution-topology-selection`;
- `working-memory`;
- `engineering-workset-simulation`; and
- `engineering-evaluation`.

Use current structure evidence such as the repository boundary map, current
Loop Architecture Component/Composition descriptors, native Loop contracts,
and the central fitness entrypoint. Exact paths are observations in the request,
not constants owned by this plan. If a responsibility moved or split, update
the binding from current source rather than preserving its old path.

`discoveryComplete: true` means every responsibility required by the bounded
scope has a current native owner and digest. It does not mean the entire
repository was indexed.

## Prior Evidence Applicability

Prior evidence is processed only after the current owner set is fixed.

| Disposition            | Meaning                                                  | Allowed use                                         |
| ---------------------- | -------------------------------------------------------- | --------------------------------------------------- |
| `candidate_supporting` | exact current source revision and owner identities match | bounded support, still independently validated      |
| `historical_only`      | source revision or owner identity changed                | history, regression hypothesis, negative evidence   |
| `require_context`      | applicability identity is incomplete                     | preserve and hold any conclusion that depends on it |

Phase 69B and Round-10 records are therefore historical evidence for their
frozen revisions. They cannot select the current structure. The current
roadmap and plan-wide operating binding now independently request five neutral
lanes, a twelve-Agent admission ceiling, `gpt-5.6-luna` effort `max`, and a
3600-second effective per-task timeout ceiling for Harbor Hub full-inventory
operations. Current capability evidence must still resolve those requested
values; the historical phase record cannot substitute for that evidence.

## Resolution And Handoff

The reusable extraction flow is:

```text
whole-plan durable intent
  + bounded requested objectives
  + current structure/owner discovery
  + classified prior evidence
  -> reusable-plan-operation-resolution/v1
  + selected-plan Harbor campaign request
  + current requested/effective capability evidence
  -> harbor-hub-campaign-operation-envelope/v1
  -> pre-route each bounded requirement scope
  -> current Artifact/Workflow/topology selection
  -> readiness and Working Memory binding
  -> optional provider-qualified Workset operation
  -> independent evaluation and settlement
```

`ready_for_routing` is the successful source extraction status. For a Harbor
Hub full-inventory operation it is necessary but not sufficient: the campaign
operation envelope must also bind five logical lanes, the twelve-Agent ceiling,
Luna `max`, and the 3600-second ceiling. A missing or contradictory effective
capability becomes `require_context` or an item-scoped hold. Neither resolution
grants runtime or source-write effect. `require_current_source` preserves
incomplete discovery or missing-owner blockers and stops before routing.

The resulting operation may use the whole plan as escalation context, but each
worker or evaluator receives only the bounded context capsule needed for its
responsibility. Historical phase prose is not propagated by default.

## Provider-Neutral Operation

When `providerClass` is present, it asks the current Simulation Loop to qualify
that adapter after routing and readiness. It does not make the provider a
semantic owner and has `architectureSelectionEffect: none`.

Harbor can therefore operate a newly resolved current-structure Workset without
using Phase 69B as its base. This selected plan resolves the whole-inventory
campaign into five neutral population lanes and a twelve-Agent admission
ceiling, but those scheduling facts do not select a task topology. A reusable
queue, Agent Architecture, or Swarm is selected only when the current bounded
operation needs it and the current routing, work-queue, topology, capability,
cost, and settlement decisions admit it.

## Validation

```sh
python3 artifacts/agent-loop/document/plan-execution-readiness/reusable-operation-extraction/scripts/test_resolve_reusable_plan_operation.py

node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs --loop \
  artifacts/agent-loop/assessment/engineering-workset-simulation/loop.yaml
```

Also run the current Codex Skill validator against
`artifacts/agent-loop/document/plan-execution-readiness/skill/reusable-plan-operation-extraction/`
when it is available in the operating environment.

## Stop And Re-Extract Conditions

Re-extract from current source when the roadmap or reusable binding digest,
structure digest, native owner, routing policy, Workflow/Component descriptor,
provider adapter, rubric, checker, or requested objective scope changes. Stop
an unchanged missing-owner or evidence-applicability fingerprint rather than
falling back to a historical phase structure.
