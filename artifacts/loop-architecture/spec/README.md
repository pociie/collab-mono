# Loop Architecture Framework Specifications

This directory owns cross-family architectural invariants that cannot be
reduced to one deterministic Component, one Composition, or one functional
artifact family.

| Specification                                                                                             | Responsibility                                                                                                        |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| [Workflow, Loop, And Agent Responsibility Governance](./workflow-loop-agent-responsibility-governance.md) | separation of Workflow, Loop, Agent Architecture, Agent, Gate, assignment, authority, and acceptance responsibilities |
| [Runtime Artifact Governance](./runtime-artifact-governance.md)                                           | separation of reusable source, runtime state, generated evidence, preservation, and promotion                         |

These specifications constrain composition but do not own functional Loop
operation, deterministic routing, Knowledge publication, runtime activation,
authority, effect permission, acceptance, or settlement. Deterministic
decisions live with their owning `components/**` unit; order and injection live
under `compositions/**`; reusable decision context lives under
`artifacts/knowledge/**`.
