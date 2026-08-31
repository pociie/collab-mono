# Loop Architecture Artifact Composition Target Completion Roadmap

## Execution Status

Completed as a validated source candidate on 2026-08-26. All seven phases
reached their source-composition exit criteria. Runtime activation, external
effects, acceptance, integration, and destructive compatibility retirement
remain outside this roadmap's authority.

## Selection

This roadmap is the selected executable continuation of the composition
foundation and responsibility cleanup. The six-mode decision is `loop`:

- work purpose: `implement` and `refactor`;
- effect intent: `local_mutation`;
- output shape: `validated_candidate`;
- temporal shape: `multi_phase`;
- contribution shape: `one_owner`;
- uncertainty: `medium`;
- risk: `medium`;
- reversibility: `partially_reversible`;
- primary architecture: `pipeline`;
- execution surface: `local_coordinator_only`;
- authority effect: `none`.

The work creates reusable source artifacts and report-only checks. It does not
activate a runtime Workflow, grant an Agent assignment, open a Gate, invoke an
MCP provider, accept a source change, or promote control strength.

## Objective

Close the semantic gaps between
`docs/architecture/loop-architecture-artifact-composition.md` and the current
repository by making functional-requirement ownership originate from its
primary Loop and by providing concrete reusable Agent, Agent Architecture, Gate,
Contract/Checker, Hook-binding, capability-binding, and checked ownership
relationships.

## Selected Context Boundary

This continuation is an `artifacts/agents/loop-architecture` context refactor.
Its concern catalog, functional-requirement view, reusable Agent Architecture,
Agent profiles, Gate definitions, and context-local consistency checks belong
under that context. Existing framework contracts may be referenced when they
already own a shared record or runtime boundary, but this plan does not create
new generic `artifacts/loop-architecture/package/*-contract` packages merely
to describe the Agent context. Loop-local lifecycle remains in
`artifacts/agent-loop/**`; inter-Loop topology remains in the high-level
Workflow under `artifacts/loop-architecture/workflow/**`.

The target chain is:

```text
functional requirement declaration
  -> exactly one primary owning Loop
       -> Loop-local Workflow
       -> reusable Agent Architecture profile
       -> reusable Agent profiles
       -> exact Gate bindings
       -> Contract / Checker
       -> runtime-evidence contract

several primary owning Loops
  -> one high-level Workflow composition
```

## Baseline Gaps

1. requirement IDs are authored only in the high-level Workflow;
2. no reusable `loop-architecture-requirement-realization` Loop exists;
3. some selected Loop refs point at missing `workflow` members;
4. no Loop Architecture-specific reusable Agent profile set or Agent
   Architecture profile exists;
5. Workflow Gate definitions point at one generic contract anchor rather than
   concrete Agent-context definitions;
6. Agent responsibility and Agent Architecture shapes have no canonical
   reusable specification under `artifacts/agents/**`;
7. twenty-seven non-Hook compatibility files retain their prior semantic body;
8. current checks prove record shape but not cross-owner source convergence.

## Phase Order

1. [Baseline and completion contract](phases/10-baseline-and-completion-contract.md)
2. [Requirement ownership and traceability](phases/20-requirement-ownership-and-traceability.md)
3. [Loop and Loop-local Workflow normalization](phases/30-loop-and-local-workflow-normalization.md)
4. [Agent profiles and Agent Architecture](phases/40-agent-profiles-and-architecture.md)
5. [Reusable Gate definitions and bindings](phases/50-gate-definitions-and-bindings.md)
6. [Hook compatibility semantic retirement](phases/60-hook-compatibility-semantic-retirement.md)
7. [Regeneration, validation, and gap audit](phases/70-regeneration-validation-and-gap-audit.md)

Each phase has one source owner and completion contract. A phase may revise an
earlier candidate only when the gap audit identifies a concrete failed
invariant; passing format or repository fitness alone is not completion.

## Completion Contract

- every catalogued functional requirement is declared by exactly one existing
  `loop.yaml` and maps to one Loop-local Workflow output;
- the high-level Workflow consumes requirement declarations and may not invent
  an uncatalogued requirement or primary owner;
- a reusable requirement-realization Loop exists with bounded iteration,
  checkpoint, recovery, acceptance ordering, and settlement;
- reusable Loop Architecture Agent profiles and one provider-neutral Agent
  Architecture profile exist and are bound by exact refs;
- all reusable Gate IDs in the architecture guide resolve to concrete
  definitions and every selected transition binds an exact definition;
- Contract, Checker, runtime-evidence, Skill, Tool, MCP, and external-capability
  refs remain separate and portable;
- Loop declarations, the Agent-context requirement view, and Workflow
  realization bindings converge directly, without a second generated
  requirement owner;
- non-Hook compatibility files contain navigation only and cannot be classified
  or consumed as Hook protocols;
- the architecture guide contains one explicit target-status table with no
  unresolved semantic gap hidden behind a `completed` disposition label;
- focused checks, central Loop Architecture checks, typecheck, formatting, and
  repository fitness pass.

## Prompt And Instruction Boundary

Reusable Agent profiles follow
`knowledge:ai:prompt-design-quality-engineering` and the Prompt Engineering
Contract. Profiles store responsibility, evidence, output, bounded instruction
refs, method decisions, stop behavior, and validation boundaries. They do not
store prompt bodies, transcripts, private reasoning, credentials, runtime
assignments, provider handles, or mutable execution state.

## Compatibility And Destructive Boundary

Compatibility files may be reduced to short navigation shims after every live
consumer points at a canonical owner. Physical deletion remains a separate
`delete_after_supersession` decision requiring consumer closure, rollback,
independent validation, and owner acceptance. A retained shim does not count as
a semantic target gap when it owns no requirement body and is excluded from the
reusable inventory.

## Reassessment Loop

After phase 70:

1. evaluate every target statement in the architecture guide;
2. classify each as `complete`, `compatibility_only`, or `semantic_gap`;
3. record the exact cause for every `semantic_gap`;
4. return to the earliest owning phase and correct the source or checker;
5. regenerate and re-evaluate until no `semantic_gap` remains;
6. preserve external authority, runtime activation, and destructive-retirement
   exclusions rather than misreporting them as implementation failures.

## Rollback And Stop

Rollback is phase-local and restores the previous complete owner graph. Stop
instead of weakening a checker when an exact owner cannot be selected, a Loop
cannot expose a bounded local Workflow, a Gate would create authority, a
profile would require prompt/runtime-private content, or a compatibility
consumer cannot be migrated without changing its behavior.
