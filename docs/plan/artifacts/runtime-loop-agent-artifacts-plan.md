# Runtime Loop And Agent Artifacts Plan

## Plan Identity

- Plan role: single-phase execution contract
- Owner: loop-architecture and artifact-governance owners
- Selected baseline: `main@cf72044b6d879cf9cc8e0603d85e593ecf49620a`
- Entry evidence: shared-worktree preflight decision `allow_single_writer`
- Related report: [Runtime Loop And Agent Artifact Boundary](../../report/runtime-loop-agent-artifact-boundary/problem.md)

This document selects one bounded repository-governance phase. It is not a
mutable Run board and does not authorize commit, push, integration, provider
effects, or automatic agent dispatch.

## Outcome

Define and exercise a provider-neutral path that:

1. reuses registered `artifacts/agent-loop/**` and `artifacts/agents/**`
   components before synthesis;
2. represents a proven task-specific workflow gap as a validated dynamic loop
   blueprint and a proven responsibility gap as an existing
   `dynamic-agent-blueprint/v1`;
3. materializes sanitized, immutable, repository-tracked run artifacts under
   `.collab/artifacts/<work-id>/<run-id>/` while keeping mutable state under
   `.collab/memory/**`;
4. records worktree, authority, topology, evidence, sensitivity, lifecycle,
   settlement, retention, and promotion views independently;
5. closes each completed bundle with a reuse/improvement review rather than
   automatically promoting one task's loop or agent;
6. removes the tracked `.agents/**` discovery copy and keeps task-assignment
   procedure plus provider metadata canonical under `artifacts/agents/**`;
7. traces every generated output through workflow, branch, worktree, loop,
   agent/assignment, and mutable-state references without retaining worker
   handles or private runtime content.

## Owned Scope

| Surface                                   | Planned change                                                                                                 |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `artifacts/knowledge/**`                  | Add reusable knowledge for runtime-generated loop/agent composition and artifact retention.                    |
| `artifacts/loop-architecture/core/**`     | Define runtime artifact ownership and compose it with loop/agent/extraction governance.                        |
| `artifacts/loop-architecture/package/**`  | Add dynamic-loop and runtime-artifact-bundle contracts, schemas, checkers, fixtures, and examples.             |
| `artifacts/loop-architecture/hooks/**`    | Add the post-completion composition improvement review checkpoint.                                             |
| `artifacts/{agent-loop,agents}/README.md` | Clarify reusable, loop-local, dynamic, assignment, and generated-artifact boundaries.                          |
| `docs/{architecture,operations}/**`       | Route future runs to the new boundary without expanding `AGENTS.md`.                                           |
| `governance/**`                           | Treat `.collab/artifacts/**` as generated output and prevent source imports or reusable-agent ownership there. |
| `.collab/artifacts/**`                    | Materialize one tracked, sanitized bundle for this task after contracts validate.                              |

No application module, workspace manifest, TypeScript project reference,
public package export, Git ref, provider Issue, or Orca Task is changed.

## Boundary Decisions

| Concern                            | Decision                                                                                        |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| reusable loop                      | source-managed `artifacts/agent-loop/**/loop.yaml`                                              |
| reusable agent                     | source-managed `artifacts/agents/**` profile/capability package                                 |
| loop-local reusable specialization | owning loop's `agents/` directory                                                               |
| dynamic loop                       | run-scoped validated blueprint under `.collab/artifacts/**/loops/`                              |
| dynamic agent                      | run-scoped validated blueprint under `.collab/artifacts/**/agents/`                             |
| mutable assignment/session/claim   | `.collab/memory/**` only                                                                        |
| generated evidence/output          | `.collab/artifacts/**` bundle with sanitized manifest and digest                                |
| reusable promotion                 | separate report-only candidate after evidence threshold and independent review                  |
| `.agents/**`                       | retired; no tracked discovery copy or generated runtime output                                  |
| legacy `.collab.artifact/**`       | compatibility or historical evidence only; do not place new loop/agent composition output there |

## Execution Steps

1. Freeze repository, Orca worktree, branch-history, current artifact catalog,
   dynamic-agent contract, and prompt-engineering boundaries as sanitized
   evidence.
2. Publish the knowledge page and stable problem report.
3. Add the dynamic-loop blueprint and runtime-artifact bundle contracts with
   deterministic schema and semantic checks.
4. Update framework, context-loop, project-agent, structure, workflow, registry,
   and generated-output boundaries.
5. Generate one task bundle, validate it, record the improvement/promotion
   disposition, and run targeted plus central fitness.

## Completion Contract

- A valid example dynamic loop is accepted and negative fixtures reject an
  uncovered-gap violation and unbounded termination.
- A valid runtime bundle is accepted and negative fixtures reject source-root
  confusion, unsanitized content, missing settlement, or automatic promotion.
- A generated local bundle contains a manifest, loop blueprint, composition
  selection, validation record, settlement record, and improvement review.
- The bundle explicitly records whether loop and agent entries are reusable or
  dynamic; origin is never inferred from a path alone.
- The improvement review reports `reuse_existing`, `improve_existing`,
  `promotion_candidate`, or `retain_task_specific` independently for loops,
  agents, and skills.
- no `.agent` or `.agents` root remains; task-assignment source and provider
  metadata are validated directly under `artifacts/agents/**`.
- output provenance resolves workflow, branch, worktree topology, loop,
  agent/assignment, artifact path, and mutable state without path inference.

## Validation

```sh
node --test artifacts/loop-architecture/package/dynamic-loop-composition-contract/scripts/test_check_dynamic_loop_blueprint.cjs
node --test artifacts/loop-architecture/package/runtime-artifact-bundle-contract/scripts/test_runtime_artifact_bundle.cjs
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/artifacts/runtime-loop-agent-artifacts-plan.md
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/report/runtime-loop-agent-artifact-boundary
node governance/documentation/artifact-knowledge-fitness.mjs
node governance/module-boundaries/generated-artifact-boundary-fitness.mjs --strict
npm run fitness
```

## Retry, Stop, And Rollback

- One bounded correction is allowed for each unique schema/checker failure.
- Stop on a repeated unchanged failure, ownership conflict, dirty-path overlap,
  instruction/authority contradiction, or a requirement to make runtime or
  provider effects not selected here.
- Roll back by removing the new report-only packages and their links together;
  never leave a manifest format advertised without its validator.
- The tracked `.collab/artifacts` bundle may be retained as immutable execution
  evidence or superseded by a successor bundle. It is never restored into
  `.collab/memory` and never treated as reusable source.
