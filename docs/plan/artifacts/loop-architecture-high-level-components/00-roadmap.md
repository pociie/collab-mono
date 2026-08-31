# Loop Architecture High-Level Component Roadmap

## Selection

- Status: completed; superseded only for component-local capability placement by
  `docs/plan/artifacts/loop-architecture-component-owned-capabilities/00-roadmap.md`
- Objective: separate routing, Workflow-pattern, coordination, and algorithm
  meaning into consistent internal Loop Architecture slices, then let checked
  high-level components inject those elements together with reusable Agent
  Architecture and Agent Swarm artifacts.
- Write owner: current integration session only
- Authority effect: none
- Runtime effect: none

This roadmap orders the bounded phase records below. It is planning history,
not mutable phase state or acceptance evidence.

## Six-Mode Routing Packet

- work purpose: `design` + `refactor` + `implement`
- effect intent: `local_mutation`
- output shape: `validated_candidate`
- temporal shape: `multi_phase`
- contribution shape: `one_owner`
- uncertainty: `medium`
- novelty: `adjacent`
- risk: `high`, because semantic ownership and checker registration cross
  artifact-family boundaries
- reversibility: `partially_reversible`
- validation separability: `same_owner`, with deterministic negative fixtures
- context partitionability: `medium`
- capability readiness: `verified`
- lifecycle readiness: `verified`
- selected mode: `loop`
- selected architecture: ordered pipeline with bounded validation feedback

Routing grants no phase, effect, acceptance, integration, or settlement
authority.

## Target Structure

```text
artifacts/
  loop-architecture/
    patterns/<domain>/<unit>/<native descriptor>
    algorithms/<domain>/<unit>/
      algorithm.json
      implementation.py
      schemas/{input,output}.schema.json
      evaluation/cases.json
      tests/test_implementation.py
    components/<unit>/component.json
    compositions/<unit>/composition.json
  agents/<domain>/architectures/<architecture>.json
  agent-swarms/<domain>/<unit>/swarm.json
```

`loop-architecture/patterns` owns framework routing, Workflow, and coordination
patterns. `loop-architecture/algorithms` owns selection, qualification, closure,
and reassessment mechanisms plus their realization boundary. Components own
ports, injected artifact bindings, high-level ordering, typed fallback, and
reassessment edges. Reusable Agent Architecture and Agent Swarm meaning stays
in `artifacts/agents/**` and `artifacts/agent-swarms/**` and is injected by ref.

## Ordered Phases

1. [Ownership and expression-gap audit](phases/10-ownership-and-expression-gap-audit.md)
2. [Reusable pattern and algorithm standard](phases/20-reusable-pattern-and-algorithm-standard.md)
3. [Native descriptor implementation](phases/30-native-descriptor-implementation.md)
4. [High-level component injection](phases/40-high-level-component-injection.md)
5. [Compatibility, validation, and target audit](phases/50-compatibility-validation-and-target-audit.md)

## Completion Contract

The selected scope is complete only when:

1. routing, six Workflow patterns, and their coordination policies have
   independent native descriptors under `artifacts/loop-architecture/patterns`;
2. selection, qualification, coordination closure, and material-change
   reassessment have independent descriptors, deterministic Python decision
   engines, local input/output schemas, evaluation cases, and unit tests;
3. Loop Architecture components reference internal pattern/algorithm
   descriptors and external Agent Architecture/Agent Swarm descriptors instead
   of embedding their policy bodies;
4. one checked high-level composition orders routing, pattern selection,
   coordination, and bounded reassessment;
5. algorithm qualification runs exact expected-output, repeatability, input
   immutability, negative-input, and unit-test evaluation without importing
   `artifacts/loop-architecture/package/**`;
6. no new pattern, algorithm, component, or composition depends on the previous
   package-based deterministic-generator/checker pattern;
7. focused checks, the central Loop Architecture checker, typecheck, and
   repository fitness pass, or an exact pre-existing failure is recorded.

## Implementation Record — 2026-08-26

The selected native scope is implemented:

- 1 routing, 6 Workflow, and 6 matching coordination pattern units;
- 4 algorithm units, each with `algorithm.json`, pure Python
  `implementation.py`, local input/output schemas, exact evaluation cases, and
  local tests;
- 4 typed high-level components;
- 1 default AI execution-control composition;
- exact injection of the requirement-realization Agent Architecture and its
  matching reusable Agent Swarm;
- no `artifacts/loop-architecture/package/**` ref in any new pattern,
  algorithm, component, or composition descriptor.

The Python qualification evidence is:

- 4 structure-conforming algorithms;
- 16 algorithm unit tests passed;
- 16 evaluation cases passed: 12 positive and 4 typed negative;
- exact output digest, repeated-run, input-immutability, schema-conformance,
  and relevant input-order invariance checks passed.

Focused pattern, component, composition, Agent Architecture, and Agent Swarm
checks passed. `npm run typecheck` passed. Generated reusable inventory and
artifact-improvement projections were regenerated and their focused parity
checks passed.

## Target Comparison And Remaining Repository Failures

The target of package-independent deterministic algorithms and high-level
Agent Architecture/Agent Swarm injection is complete. Full repository central
fitness is not complete for independent legacy reasons:

1. Phase 00 semantic IR, final-evaluation, and documentation-coverage examples
   bind older accepted source populations and integrity digests.
2. Operation-order and multi-turn mode examples bind older immutable candidate
   bytes.
3. Artifact package migration tries to read a newly moved
   prompt-assistance path from a historical base commit where that path did not
   exist.
4. Runtime-parity evidence retains an older composed-evidence digest.
5. The six-mode Phase 40 offline example rejects the current tree because its
   accepted structural-skeleton binding is immutable.

Those records cannot be silently resealed: doing so would convert historical
acceptance evidence into generated current-state evidence. They require their
own candidate revision, source-population migration, independent validation,
and acceptance. Physical removal of unrelated package files likewise remains
consumer-closure work; the new algorithm and component surfaces do not depend
on it.
