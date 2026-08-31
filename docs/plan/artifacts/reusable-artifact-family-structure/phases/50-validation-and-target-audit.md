# Phase 50: Validation And Target Audit

## Objective

Prove the migrated structure against its native contracts and compare the
result with the architecture target.

## Validation

1. run Agent, Gate, Workflow, Agent Swarm, and requirement-ownership checks;
2. run their focused tests;
3. run the central Loop Architecture checker on the repository Node version;
4. run `npm run typecheck` and `npm run fitness` because refs cross module
   boundaries;
5. audit old paths, missing refs, generated drift, and the target matrix in
   `docs/architecture/loop-architecture-artifact-composition.md`.

## Exit Evidence

- commands and outcomes are recorded in the roadmap completion section;
- every unmet target is classified as current-scope gap, external blocker, or
  explicitly deferred successor;
- the plan is marked complete only after the exact selected scope converges.
