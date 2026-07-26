# Legacy Artifact Skill Migration

## Purpose

This document records how former root agent skill bundles are represented
inside loop-aware agent architecture after the root artifact directory is
removed.

Loop-aware target root:

```text
artifacts/agents/agent-operation/
```

## Conversion Policy

- Convert common loop operation guidance into local `skill/` packages.
- Convert reusable role participation into `agents/*.yaml` role profiles.
- Move broadly applicable rules into `artifacts/loop-architecture/`.
- Keep unconverted bundle names as historical migration records only.
- Do not depend on root artifact files for current loop operation.

## Converted Skills

| Former Bundle                 | Loop Representation                                                | Status    |
| ----------------------------- | ------------------------------------------------------------------ | --------- |
| `context-engineering`         | `skill/context-engineering/` and `agents/context-curator.yaml`     | converted |
| `planning-and-task-breakdown` | `skill/planning-and-task-breakdown/` and `agents/plan-slicer.yaml` | converted |
| `incremental-implementation`  | `skill/incremental-implementation/` and `agents/plan-slicer.yaml`  | converted |

## Deferred Agent Skills

| Former Bundle              | Suggested Handling                                                             | Reason                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `using-agent-skills`       | Consider common `agent-skill-selection` guidance or extend `skill-router.yaml` | overlaps with role and skill selection; needs deduplication against agent composition governance |
| `doubt-driven-development` | Consider validation or review loop guidance                                    | useful across contexts, but output contract is not selected yet                                  |
| `idea-refine`              | Removed from current loop operation                                            | discovery-oriented and not required for current project-structure/refactor loops                 |
| `interview-me`             | Removed from current loop operation                                            | conversation workflow, not a loop execution role yet                                             |
| `shipping-and-launch`      | Consider release or branch-operation package later                             | delivery-focused and should not be mixed into agent-operation first slice                        |

## Next Slice Candidates

- Add a report-only checker for `agents/*.yaml` profile shape.
- Convert `using-agent-skills` only after confirming it does not duplicate
  [Agent Composition Governance](../../../loop-architecture/core/agent-composition-governance.md).
- Map remaining code-oriented migration records into refactor or engineering
  contexts without moving design/template skills.
