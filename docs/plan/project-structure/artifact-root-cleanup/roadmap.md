# Artifact Root Cleanup Roadmap

## Objective

Remove the legacy tracked `resources/**` and `.collab.artifact/**` roots after
their active readers and writers converge on package-owned manifests,
runtime-private `.collab` roots, and temporary governance output.

## Selected Phases

1. [Tool And Runtime Roots](./phases/phase-1-tool-and-runtime-roots.md)
2. [Design Editor And Governance Output](./phases/phase-2-design-editor-and-governance-output.md)
3. [Legacy Root Deletion](./phases/phase-3-legacy-root-deletion.md)
4. [Validation And Settlement](./phases/phase-4-validation-and-settlement.md)
5. [Workspace Memory Publication](./phases/phase-5-workspace-memory-publication.md)
6. [Pull Request Delivery](./phases/phase-6-pull-request-delivery.md)

The phase documents are execution contracts. This roadmap provides ordering
only. Mutable phase status remains outside `docs/plan/**`.

## Compatibility

- Public package names and export paths remain stable.
- Historical plan references may retain old path names as historical evidence.
- Active source, tests, generators, and operations must stop reading or writing
  the deleted roots.

## Stop Conditions

- A current consumer cannot operate from the replacement root.
- A tracked legacy artifact contains irreplaceable acceptance evidence.
- Package-scoped validation fails after the owning phase.
- Full fitness regenerates either deleted root.
