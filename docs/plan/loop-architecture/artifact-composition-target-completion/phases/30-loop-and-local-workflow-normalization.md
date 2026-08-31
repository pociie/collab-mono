# Phase 30: Loop And Loop-Local Workflow Normalization

## Owner And Goal

Each primary Loop owns bounded lifecycle behavior and a named local Workflow;
the high-level Workflow owns only inter-Loop topology.

## Outputs

- a reusable `loop-architecture-requirement-realization` Loop package;
- requirement-ownership declarations in every primary Loop manifest;
- explicit local Workflow stages, outputs, failure, checkpoint, recovery, and
  settlement declarations where missing;
- no high-level Workflow copy of Loop-local stages.

## Validation And Exit

Every catalog owner Loop exists, exposes the declared local Workflow member,
produces the requirement output contract, and retains finite entry, terminal,
retry, checkpoint, recovery, and settlement semantics.
