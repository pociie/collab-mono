# External Workset Artifact Evaluation Workflow

This Workflow owns the order between the reusable Working Memory Loop, the
provider-facing Engineering Workset Simulation Loop, and the
provider-independent Engineering Evaluation Loop.

The memory node first binds the objective-scoped namespace, cursor,
checkpoints, retention, expiry, and invalidation rules. Harbor-specific
failures then stop and settle in the simulation node. Only a
portable `engineering-workset-simulation-evidence/v1` packet crosses the edge.
The evaluation node can then assess a reusable Artifact or Loop Architecture
subject without importing Harbor task, CLI, job, container, or RewardKit
semantics.

Artifact improvement is intentionally not part of this Workflow. A report-only
evaluation may be handed to the reusable Artifact capability lifecycle only
through a separately admitted improvement Workflow and owner decision.
