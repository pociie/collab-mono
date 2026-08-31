# Prompt-Driven Loop Architecture Composition Roadmap

## Selection

- Status: completed for the current request
- Objective: evolve the default Loop Architecture composition into one
  prompt-driven high-level Workflow that activates route-specific stages,
  resolves reusable artifacts by functional concern, selects a compatible Agent
  Architecture/Agent Swarm pair, coordinates it, and reassesses on material
  change without copying member semantics into the composition.
- Predecessor: `docs/plan/artifacts/loop-architecture-component-owned-capabilities/00-roadmap.md`
- Write owner: current integration session only
- Authority effect: none
- Runtime effect: none

## Six-Mode Routing Packet

- purpose: `refactor` + `implement` + `validate`
- effect intent: `local_mutation`
- output shape: `validated_candidate`
- temporal shape: `multi_phase`
- contribution shape: `one_owner`
- uncertainty: `medium`
- risk: `high`, because composition, components, algorithms, schemas, and
  generated inventory change together
- selected mode: `loop`
- selected architecture: ordered pipeline with bounded validation feedback

Routing grants no execution, effect, phase, acceptance, or settlement
authority.

## Target Flow

```text
runtime-only prompt envelope
  -> six-mode route activation
  -> reusable artifact coverage resolution
  -> Workflow-pattern qualification
  -> Agent Architecture + Agent Swarm pair selection
  -> coordination closure
  -> material-change reassessment
```

The composition owns assembly order, stage eligibility, typed handoffs, and
fallback. Each referenced artifact retains its own semantic ownership.

## Ordered Phases

1. [Prompt and assembly contract](phases/10-prompt-and-assembly-contract.md)
2. [Artifact reuse resolution](phases/20-artifact-reuse-resolution.md)
3. [Agent topology selection](phases/30-agent-topology-selection.md)
4. [Composition integration and validation](phases/40-composition-integration-and-validation.md)

## Completion Contract

1. raw prompt bodies remain runtime-private while a typed prompt envelope enters
   the composition;
2. route selection activates only compatible stages and grants no authority;
3. reusable Loop, Workflow, Gate, Agent, Swarm, knowledge, external, Skill,
   Tool, and MCP candidates are handled through distributed descriptors rather
   than a central semantic catalog;
4. uncovered functional concerns produce explicit capability gaps or hold;
5. Agent Architecture and Agent Swarm are selected as a compatible pair and
   dynamically injected into coordination;
6. every component has compliance, research, deterministic implementation, and
   evaluation coverage where it owns an algorithm;
7. focused checks and typecheck pass, while unrelated repository migration
   failures are recorded separately.

## Completion Evidence

- phases 10 through 40 are complete;
- the default composition is upgraded to
  `loop-architecture-component-composition/v2`;
- six component descriptors and six component-owned Python algorithms pass
  structural checks, exact evaluation, and 25 focused unit tests;
- the composition checker and nine adversarial composition tests pass;
- native Agent, Agent Swarm, Agent Loop, Workflow, Gate, and External artifact
  checks pass;
- repository TypeScript typecheck passes; and
- repository-wide governance fitness remains blocked by the separate active
  harness/package-to-native-family migration recorded in
  [validation-report.md](validation-report.md).
