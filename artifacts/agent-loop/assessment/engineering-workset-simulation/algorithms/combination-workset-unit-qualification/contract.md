# Combination Workset Unit Qualification

This provider-neutral algorithm converts one candidate matrix unit into an
execution classification only after native routing and topology decisions are
available. It does not route a request, select an Architecture or Swarm, or
operate a provider.

Inputs preserve candidate axes separately from the effective subject binding.
A candidate Swarm may be only a coverage stimulus when the effective
requirement is Architecture-only. A nested segment, saved-primary continuity,
unavailable operation capability, rejected selection, and an exact
Architecture-plus-Swarm binding are therefore distinguishable.

`matrixUnit.bindingEffect` closes the distinction. A native `none` topology
requirement is valid only with `coverage_stimulus_only`; treating populated
coverage references as a candidate Subject binding is an incompatible unit,
not an implicit selection.

Outputs are one of `eligible`, `no_topology`, `nested_segment`,
`expected_hold`, or `incompatible`. Only `eligible` admits model tokens. The
decision is report-only, controller-neutral, and bound to route,
topology-requirement, topology-selection, and operation evidence digests.

For every topology-bearing arm, token eligibility requires the exact candidate
Architecture, coordination policy, and optional Swarm selected for the routed
scope plus at least one digest-bound operation-capability observation. A
provider label or an unsubstantiated `qualified` value is insufficient. This
prevents a generic benchmark Agent from being admitted as though it could emit
the native Subject-operation receipt; benchmark-only execution remains a
separate simulation arm and grants no Architecture or Swarm operation reward.
