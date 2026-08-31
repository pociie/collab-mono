# Component Algorithm Research Swarm

This reusable Swarm extracts the role operation already implied by
`components/*/research/*.research.json`: bound research planning, local-first
context discovery, gap-qualified external evidence, source-to-requirement
synthesis, independent validation, and settlement.

The research files remain beneath their owning Loop Architecture Components
because they are implementation evidence for those algorithms. This Swarm
owns only how qualified research roles may be activated and coordinated to
produce or refresh such a file. Its static role topology is owned by the
referenced Agent Architecture, while Workflow ordering and exact topology
activation remain owned by `artifacts/workflows/**`.

Supported Workflow patterns are `pipeline`, `expert_pool`,
`fan_out_fan_in`, and `generator_validator`, each bound to the matching Loop
Architecture coordination policy. Runtime provider discovery, assignments,
source access, publication, acceptance, and effects are deliberately absent.
