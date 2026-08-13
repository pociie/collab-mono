# AI Execution Mode Operation Roadmap

## Selection

This roadmap is the selected execution contract for the bounded report-only
operation enhancement requested on 2026-08-13. It does not replace the Issue
#42 runtime roadmap and it does not promote any mode rule to runtime
enforcement.

The immutable baseline is `origin/main` at
`95c0e126daa4ee0b33f963dd215676db9a0c30bb`. Mutable Run, Task, Dispatch,
worktree, checkpoint, and validation state remains outside `docs/plan/**`.

## Objective

Turn the existing six AI execution modes into practical engineering operating
profiles by:

- calibrating selection rules against local Orca, Codex, Git, branch, and
  worktree history without reading private transcript bodies;
- defining objective entry, missing-context, completion, transition, and stop
  evidence for every mode;
- binding modes to compatible agent architecture patterns, context policy,
  lifecycle hooks, tool capability families, and safe fallbacks;
- preserving the responsibility boundary between common loop contracts,
  reusable `artifacts/knowledge/**`, project-purpose `docs/reference/**`, and
  mutable `.collab/memory/**`;
- adding report-only checks without changing the current Agent Runtime's
  effective behavior.

## Executable Phases

| Order | Phase                                                                                              | Output contract                                                                                  | Dependency                                    |
| ----- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| 0     | [Local history calibration](phases/phase-0-local-history-calibration.md)                           | bounded, privacy-safe evidence and gap inventory                                                 | immutable Git and installed-tool observations |
| 1     | [Operation contract and knowledge composition](phases/phase-1-operation-contract-and-knowledge.md) | common governance/catalog, reusable tool/operation knowledge, project operating view, and checks | accepted Phase 0 findings                     |

No roadmap row is an executable phase by itself. Each linked phase document
owns its scope, stop conditions, and validation.

## Agent Workflow Architecture

The outer operating shape is `orchestration` because the request combines
several independently reviewable evidence domains and requires explicit
aggregation. The intended research pattern was a read-only
`fan_out_fan_in`, followed by one serialized writer and automated validation.

The Orca worker-completion smoke did not activate that pattern: the worker was
placed correctly but remained in Codex MCP startup, produced no `worker_done`,
and left a stopped Dispatch resource that the current Orca release would not
release. The bounded-lane planner therefore selected its declared
`coordinator_only` fallback. This roadmap records the pattern as selected but
not activated; it does not count the failed startup as a completed research
lane.

Phase 1 uses a local-owner `pipeline` with a nested
`generator_validator` cycle:

```text
Phase 0 evidence
  -> one serialized operation-contract writer
  -> focused catalog/checker tests
  -> knowledge and reference fitness
  -> loop-architecture and repository fitness
```

The writer owns only the paths named by the shared-worktree preflight. The
automated checker suite is the available validation mechanism for this slice;
it is not represented as an independent human or worker acceptance decision.

## Change And Recovery Policy

A new material instruction while Phase 1 is active must run Active Work Change
Impact Review before it changes the objective, path claims, dependency graph,
or acceptance criteria. An accepted change creates a new objective/plan
revision, checkpoints the current child worktree, invalidates only affected
validation, and reruns worktree settlement plus shared-worktree preflight.

Rollback never rewrites history. Recovery must select an explicit checkpoint,
capture a safety checkpoint, choose `resume`, `restore_owned_paths`, or
`fork_from_checkpoint`, and rerun the invalidated validation ladder. Broad
destructive Git cleanup is outside this plan.

## Delivery Boundary

This slice may create one coherent commit on its dedicated child branch after
validation. Cross-worktree integration, push, PR creation, runtime activation,
and enforcement promotion are separate decisions and are not authorized by
this roadmap.
