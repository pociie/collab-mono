# Phase 35 Implementation Report

## Placement provenance

`design-editor/placement-provenance/v1` binds the placement session and input
method to the candidate, original target, immutable concept-set revision,
registered drop zone, typed placement intent, layout revision, disposition,
accepted preview evidence, recipe identity when present, and a canonical
SHA-256 integrity hash. Every receipt states `writesSource: false`.

Style variants are retargeted only after both the original provider-shaped
variant and the target-bound clone pass the local closed control/selector
projection. The compiler also rechecks candidate identity, capability, mode,
drop policy, target identity, and layout revision.

## Proposal-only persistence

Proposal-only recipes can enter placement while live preview remains disabled.
A compatible drop creates a blocked high-risk source candidate and edit-history
record carrying the provenance hash. It applies no preview operation, performs
no source write, and releases the comparison baseline after recording the
proposal. Later preview-source refreshes preserve proposal and registered recipe
candidates.

## Visual offset truthfulness

Element movement still uses a CSS transform. Its operation metadata is now
`visual-offset-preview` for every parent layout instead of claiming flex order,
grid placement, or positioned placement. The resulting source candidate is
high-risk preview-only evidence requiring a separate responsive layout
contract.
