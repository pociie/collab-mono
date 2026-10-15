# Loop Architecture Control Plugin

This package exposes a cohesive, report-only route to repository-owned
requirement routing, reusable-Artifact coverage, work-pattern rubric, and
Tool-resolution capabilities. Native meaning remains under
`artifacts/loop-architecture/**` and the owning `artifacts/agent-loop/**`
units.

## Boundary

- `required` capability members define the minimum viable package and must all
  qualify together.
- `conditional` members are loaded only when the current work requirement
  needs them.
- The package-local Skill routes instructions; listed repository Tools remain
  reference-only until Tool Capability Resolution and effect admission.
- Loop conformance, governance-baseline, operation-modeling, Component,
  Composition, and algorithm validation are independently packaged by
  `architecture/loop-architecture-assurance`.
- Package selection creates no consumer binding and grants no execution,
  authority, acceptance, promotion, or settlement effect.

Use `plugin.md` for cheap discovery, then the descriptor and rubric, then only
the selected native capability. Mutable runtime state belongs in
`.collab/memory/**`; sanitized immutable evidence may be published by the work
owner under `.collab/artifacts/**`. No `generated/` directory belongs here.

Task-relative discovery is operated by
`artifacts/agent-loop/execution-preparation/plugin-capability-resolution/loop.yaml`.
Package qualification and version lifecycle remain with
`artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml`.

## Validation

```sh
node artifacts/plugins/architecture/loop-architecture-control/scripts/check-artifact-plugin.cjs
node artifacts/plugins/architecture/loop-architecture-control/scripts/test-check-artifact-plugin.cjs
node governance/artifacts/artifact-plugin-fitness.mjs
```
