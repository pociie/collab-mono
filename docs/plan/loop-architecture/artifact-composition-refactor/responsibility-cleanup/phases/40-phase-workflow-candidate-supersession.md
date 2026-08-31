# Phase 40: Phase Workflow Candidate Supersession

## Owner And Goal

The Workflow composition owner replaces the 547-line
`loop-phase-workflow-candidate/v2` semantic bundle with a small
`phase-workflow-composition/v1` manifest that references narrow owner
contracts.

## Outputs

- provider-neutral schema, example, checker, and negative tests for the small
  ref-based composition;
- current machine and documentation consumers migrated to the new identity;
- `loop-phase-workflow-candidate.md` retained only as a compatibility router
  for historical v2 readers, with no independently owned schema body.

## Validation And Exit

The new checker must enforce distinct Loop, Workflow pattern, Agent
Architecture, Agent profile or dynamic Agent, Gate binding, capability,
Contract/Checker, runtime-evidence, delivery, convergence, and phase-realization
refs. The old identity must not remain in current machine-consumer declarations.
