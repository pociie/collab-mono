# Loop Governance Management And Inspection Roadmap

## Selection

- Status: completed
- Objective: move universal Loop governance operation and exact Loop diagnosis
  out of `loop-architecture/core`, root `scripts`, and misleading Hook routes
  into reusable `management` and `inspection` Agent Loops.
- Authority effect: none
- Runtime effect: none

## Target Responsibility Model

```text
high-level architecture semantics
  -> artifacts/loop-architecture/core

rules applying to a bounded Loop set
  -> management/loop-governance-management
       -> applicability + control strength + exception + drift baseline

one exact Loop revision diagnosis
  -> inspection/loop-conformance-inspection
       -> local deterministic Checker + independent validation

lifecycle timing
  -> Loop-local hookBindings -> actual hooks only

inter-Loop order
  -> governance-managed-loop-inspection Workflow
```

Checker output, Hook receipts, and Gate states remain evidence or conditions;
none creates authority, acceptance, promotion, integration, or runtime effect.

## Phases

1. [Purpose classes and native bindings](phases/10-purpose-classes-and-bindings.md)
2. [Management and inspection Loops](phases/20-management-and-inspection-loops.md)
3. [Core, scripts, and Hooks cleanup](phases/30-core-scripts-hooks-cleanup.md)
4. [Consumer migration and validation](phases/40-consumer-migration-and-validation.md)

## Completion Contract

1. `agent-loop/v2` distinguishes `management` and `inspection` responsibilities;
2. new management/inspection Loops own functional requirements, policies,
   roles, Agent Architectures, Gates, local Checkers, Hooks, and settlement;
3. a reusable Workflow composes governance baseline resolution and exact Loop
   inspection by typed ports;
4. universal governance compatibility paths route to the management Loop;
5. Hook compatibility routes cannot be selected as reusable Hook bindings;
6. the root scripts surface is documented as compatibility-only and new
   checkers are Loop-local;
7. focused checks, source schemas, architecture checks, and repository fitness
   pass or retain exact unrelated pre-existing failures.

## Completion Evidence

- Agent, Agent Architecture, Gate, Agent Loop, Workflow, Python Checker, Skill,
  link, schema, and TypeScript checks pass for the selected slice.
- Repository `npm run fitness` reaches unrelated pre-existing reorganization
  failures in harness paths, plan-path roots, deleted operation paths, scope
  registry coverage, and reusable-artifact generated fixtures. None references
  the new management/inspection owners as the failing subject.
- The legacy central `loop_fitness.py` composition cannot complete because the
  pre-existing `test_check_artifact_package_migration.cjs` command does not
  terminate when run independently; Loop-local focused checks pass.
