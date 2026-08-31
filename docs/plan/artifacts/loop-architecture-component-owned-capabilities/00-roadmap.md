# Loop Architecture Component-Owned Capabilities Roadmap

## Selection

- Status: completed on 2026-08-26
- Objective: make each high-level Loop Architecture component the cohesive
  owner of its compliance contract, research trace, deterministic algorithm,
  schemas, evaluation cases, and unit tests while keeping common validators as
  non-semantic tools.
- Predecessor: `docs/plan/artifacts/loop-architecture-high-level-components/00-roadmap.md`
- Write owner: current integration session only
- Authority effect: none
- Runtime effect: none

This roadmap orders the bounded phase records below. It is planning history,
not mutable phase state or acceptance evidence.

## Six-Mode Routing Packet

- work purpose: `refactor` + `implement` + `validate`
- effect intent: `local_mutation`
- output shape: `validated_candidate`
- temporal shape: `multi_phase`
- contribution shape: `one_owner`
- uncertainty: `medium`
- novelty: `adjacent`
- risk: `high`, because descriptors, executable algorithms, composition refs,
  documentation, and central fitness entrypoints move together
- reversibility: `partially_reversible`
- validation separability: `same_owner`, with deterministic negative fixtures
- capability readiness: `verified`
- lifecycle readiness: `verified`
- selected mode: `loop`
- selected architecture: ordered pipeline with bounded validation feedback

Routing grants no phase, effect, acceptance, integration, or settlement
authority.

## Target Structure

```text
artifacts/loop-architecture/components/
  spec/
    schemas/                     component and compliance contracts
    algorithms/                  shared algorithm descriptor contract
    scripts/                     structural component checks
    tools/                       common deterministic evaluator and test runner
  <component>/
    component.json               ports and high-level responsibility
    README.md                    responsibility and extension router
    compliance/requirements.json required ports, invariants, checks, refusals
    research/<algorithm>.research.json
    algorithms/<algorithm>/
      algorithm.json
      implementation.py
      schemas/{input,output}.schema.json
      evaluation/cases.json
      tests/test_implementation.py
```

`patterns/**` remains a set of independently injectable framework policies.
`compositions/**` wires component ports. There is no separate
`loop-architecture/algorithms/**` semantic owner after migration.

## Ordered Phases

1. [Component ownership and compliance contract](phases/10-component-ownership-and-compliance-contract.md)
2. [Component-local algorithm and tool migration](phases/20-component-local-algorithm-and-tool-migration.md)
3. [Research-to-evaluation traceability](phases/30-research-to-evaluation-traceability.md)
4. [Reference reconciliation and validation](phases/40-reference-reconciliation-and-validation.md)

## Completion Contract

The selected scope is complete only when:

1. every high-level component owns a README, compliance descriptor, research
   descriptor, and its deterministic algorithm unit;
2. algorithm descriptors identify the owning component and trace every
   implementation requirement to research sources and evaluation cases;
3. common evaluators remain under `components/spec/tools` and own no routing,
   Workflow, coordination, or adaptation meaning;
4. patterns, compositions, central checks, and durable docs resolve only the
   component-local algorithm paths;
5. the former top-level `artifacts/loop-architecture/algorithms/**` tree and
   duplicate design-source map are removed;
6. focused checks, deterministic Python evaluations, unit tests, typecheck, and
   relevant repository fitness run, with unrelated historical failures recorded
   rather than silently resealed.

## Implementation Record

The selected structure is complete:

- four high-level components now each own `component.json`, `README.md`, one
  `compliance/requirements.json`, one structured research descriptor, and one
  deterministic Python algorithm unit;
- the algorithm units retain their local input/output schemas, 16 exact
  evaluation cases, and 16 Python unit tests;
- common algorithm schemas and structural checkers moved to
  `components/spec/algorithms`, while the meaning-neutral evaluator and isolated
  test runner moved to `components/spec/tools`;
- algorithm descriptors no longer duplicate component domain/owner, research
  source lists, or identical input/output contract refs;
- component descriptors no longer duplicate compliance invariants;
- patterns, the default composition, central native-check commands, durable
  docs, and generated reusable-artifact inventory now reference the
  component-owned paths;
- the former `artifacts/loop-architecture/algorithms/**` source files and its
  duplicate design-source map were removed.

## Validation Record

Passed:

- 13 native pattern descriptors and 3 pattern checker tests;
- 4 component-owned algorithm descriptors and 5 structural/research negative
  tests;
- 16 deterministic evaluation cases: 12 positive and 4 typed negative;
- 16 isolated Python unit tests;
- 4 component descriptors and 5 component/compliance negative tests;
- 1 default component composition and 4 composition tests;
- reusable-artifact inventory generation parity;
- repository `npm run typecheck`.

Repository-wide checks were also run and remain red for a separate active
migration boundary:

- the central Loop Architecture checker reports 689 issues because its
  required-file list and compatibility registries still point to already moved
  or removed `artifacts/loop-architecture/package/**` files and old generated
  links;
- `npm run fitness` fails first in harness and documentation governance because
  plan packets, tests, examples, and generated evidence still target the same
  retired package/operation paths or compute repository roots from their former
  locations.

Those failures predate and lie outside the four native component surfaces. They
must be resolved by a separate compatibility-registry, harness-consumer, and
historical-evidence migration. Restoring the removed package tree, weakening
fitness, or silently resealing accepted evidence is not part of this plan.
