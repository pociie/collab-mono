# Plugin Capability Resolution

## Purpose

This execution-preparation Loop resolves whether one work requirement needs an
exact Artifact Plugin package, should discover a compatible package, or should
use an already selected native capability directly. It applies package-local
front matter and rubrics with progressive disclosure and emits a report-only
resolution. It does not manage Plugin versions, invoke capabilities, admit
effects, or create a consumer binding contract.

## Responsibility Boundary

| Owner                                | Owns                                                                                                                                                                             | Does not own                                                                                      |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| this Loop                            | requirement-relative Plugin need, bounded front-matter discovery, package-rubric application, required-member closure, ownership-class validation, conditional capability selection, and resolution evidence | package lifecycle, native capability meaning, Tool invocation, effects, acceptance, or settlement |
| Plugin package                       | discovery metadata, capability membership, local rubric, host projection, qualification, and lifecycle policy                                                                    | task requirement, runtime binding, or native semantics                                            |
| Artifact Reuse Resolution            | cross-family coverage and the final reusable-Artifact plan                                                                                                                       | Plugin package lifecycle or Tool admission                                                        |
| Tool Capability Resolution           | least-sufficient Tool binding and effect boundary                                                                                                                                | Plugin discovery, package membership, or qualification                                            |
| Artifact Plugin Lifecycle Management | package authoring, qualification, update, improvement, rollback, deprecation, retirement, and portfolio collisions                                                               | task execution selection or invocation                                                            |
| active Workflow                      | inter-Loop handoff, branch, join, and convergence                                                                                                                                | Loop-local rubric meaning or package source                                                       |

## Dependency Decision

Use one non-compensatory path:

1. `required_plugin`: an accepted upstream requirement explicitly needs host
   packaging and binds one exact package id and version. Require passing
   package-local Checker evidence and validate required-member closure; do not
   infer this from a native Loop back-reference.
2. `discoverable_plugin`: packaging is material but no exact package is bound.
   Inspect only `plugin.md` front matter, disclose plausible descriptors,
   require passing Checker evidence, apply each package-local rubric, and
   select the smallest compatible capability set.
3. `native_capability_direct` or `not_required`: one exact native Skill or Tool
   is already sufficient, or packaging adds no material capability. Do not load
   Plugin descriptors merely because a package exists.

An unresolved packaging need, host, version, native-artifact or external-surface owner, required member, or
mandatory rubric criterion produces `require_context` or `reject`. A weighted
score cannot compensate for a mandatory failure.

## Progressive Disclosure And Runtime Boundary

The read order is front matter, plausible descriptor, selected package rubric,
selected capability, native contract, and finally runtime context. Discovery
inventory, selection observations, and retry state remain in the active
`.collab/memory/**` namespace. Sanitized immutable evidence may be published by
the Workflow owner under `.collab/artifacts/**`. No catalog or `generated/`
directory is written under `artifacts/plugins/**`.

The resolution is candidate evidence for Artifact Reuse Resolution. A selected
Tool remains reference-only until Tool Capability Resolution and separate
effect admission. Plugin selection grants no authority, invocation,
acceptance, promotion, integration, or settlement effect.

## Validation

```sh
python3 artifacts/agent-loop/execution-preparation/plugin-capability-resolution/scripts/check_plugin_capability_resolution.py \
  --request artifacts/agent-loop/execution-preparation/plugin-capability-resolution/examples/plugin-capability-resolution-request.example.json \
  --result artifacts/agent-loop/execution-preparation/plugin-capability-resolution/examples/plugin-capability-resolution.example.json
python3 artifacts/agent-loop/execution-preparation/plugin-capability-resolution/scripts/test_check_plugin_capability_resolution.py
node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs --loop \
  artifacts/agent-loop/execution-preparation/plugin-capability-resolution/loop.yaml
```
