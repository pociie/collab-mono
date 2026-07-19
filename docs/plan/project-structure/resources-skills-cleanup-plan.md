# Resources Skills Cleanup Plan

## Purpose

This document plans the cleanup of root `resources/skills/`.

The target state is:

- reusable agent skills and their references live under `artifacts/agents/**`
  or `artifacts/loop-architecture/**`;
- root `resources/skills/` is not used as a live skill or guideline surface;
- existing skill knowledge is analyzed and re-expressed in the current
  loop-architecture artifact structure before the old files are deleted;
- active code, runtime evidence settings, and current plan references point to
  the new artifact locations.

This is a project-structure execution plan. It does not move files verbatim only
to remove the directory.

## Cleanup Mode

This cleanup is skill knowledge conversion, not directory relocation.

Each file under `resources/skills/` must be reviewed for:

- whether it is reusable skill behavior, supporting reference material, or
  project-history context;
- whether the same guidance already exists under `artifacts/agents/**`;
- which current skill package should own the knowledge;
- which active code or plan references still point to the former path;
- whether the original file can be deleted after the new expression is linked.

The old `resources/skills/` file is removable only after its useful content is
represented in the target artifact package and active references have been
rewritten or explicitly classified as historical.

## Execution Record

Status: completed.

The root `resources/skills/` directory has been removed as a live skill surface.
Its useful guidance was re-expressed under the current `artifacts/` skill
packages before deletion.

Converted ownership:

| Former source                                                                    | Current expression                                                                                                                                                                                                 |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `resources/skills/hexagonal-module-design/SKILL.md`                              | `artifacts/agents/refactor/skill/hexagonal-project-structure/references/hexagonal-module-design.md`                                                                                                                |
| `resources/skills/hexagonal-module-design/references/operational-checkpoints.md` | `artifacts/agents/refactor/skill/hexagonal-project-structure/references/operational-checkpoints.md`                                                                                                                |
| `resources/skills/concept-modeling.md`                                           | `artifacts/agents/refactor/skill/domain-collaboration-refactor/references/collaboration-first-modeling.md`                                                                                                         |
| `resources/skills/refactoring-guidelines.md`                                     | `artifacts/agents/refactor/skill/hexagonal-project-structure/references/structure-drift-patterns.md` and `artifacts/agents/engineering/skill/deprecation-and-migration/references/legacy-structure-refactoring.md` |
| `resources/skills/typescript-interface-usecase-design.md`                        | `artifacts/agents/engineering/skill/source-driven-development/references/typescript-interface-usecase-design.md`                                                                                                   |
| `resources/skills/project/programming/typescript-idiom-guideline.md`             | `artifacts/agents/engineering/skill/source-driven-development/references/typescript-idiom-guidelines.md`                                                                                                           |
| `resources/skills/project/architecture/*.md`                                     | `artifacts/agents/engineering/references/`                                                                                                                                                                         |
| `resources/skills/communication-convention.md`                                   | `artifacts/agents/agent-operation/skill/context-engineering/references/collaboration-communication-protocol.md`                                                                                                    |
| `resources/skills/subject-plan-wrting.md`                                        | `artifacts/agents/agent-operation/skill/planning-and-task-breakdown/references/plan-writing-protocol.md`                                                                                                           |
| `resources/skills/project/process/feature-implementation-workflow.md`            | `artifacts/agents/agent-operation/skill/incremental-implementation/references/feature-implementation-workflow.md`                                                                                                  |

Skill links updated:

- `hexagonal-project-structure/SKILL.md` now links design guidance,
  operational checkpoints, and structure drift patterns.
- `domain-collaboration-refactor/SKILL.md` now links collaboration-first
  modeling.
- `source-driven-development/SKILL.md` now links TypeScript interface/use-case
  and idiom references.
- `deprecation-and-migration/SKILL.md` now links legacy structure refactoring.
- `context-engineering`, `planning-and-task-breakdown`, and
  `incremental-implementation` now link their converted operation references.
- engineering and agent-operation governance documents now describe
  `artifacts/` as the current package root.

Active references updated:

- code/runtime references now point to
  `artifacts/agents/engineering/skill/source-driven-development/references/typescript-interface-usecase-design.md`;
- loop-architecture skill extraction and skill improvement guidance now points
  to `artifacts/**/skill/` and the current skill-shape checker path;
- current refactor and observer operating plans no longer rely on
  `resources/skills` paths;
- artifact package docs and scripts now use `artifacts/` instead of the former
  `resources/artifacts/` root.

Validation completed:

```sh
test ! -e resources/skills
git ls-files resources/skills | wc -l
rg "resources/skills" package.json Makefile apps config e2e governance artifacts --glob '!node_modules/**' --glob '!dist/**' --line-number
rg "resources/skills" docs/plan --glob '!docs/plan/project-structure/resources-skills-cleanup-plan.md' --glob '!docs/plan/observer/visual-design-loop/**' --line-number
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agents/refactor
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agents/refactor
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agents/engineering
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agents/engineering
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agents/agent-operation
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agents/agent-operation
python3 artifacts/loop-architecture/scripts/check_loop_registry.py
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
```

## Current Branch And Worktree

- Branch: `agent/project-structure-reorg-loop`
- Worktree:
  `/Users/judangs/project/personal/front/collab-mono-project-structure-reorg`
- Current plan root: `docs/plan/`
- Current reusable artifact root: `artifacts/`
- Source-control posture: this worktree contains broad project-structure
  changes. Do not revert unrelated changes while executing this plan.

## Current Inventory

Root `resources/skills/` currently contains:

```text
resources/skills/communication-convention.md
resources/skills/concept-modeling.md
resources/skills/hexagonal-module-design/SKILL.md
resources/skills/hexagonal-module-design/references/operational-checkpoints.md
resources/skills/project/architecture/architecture-characteristics-guidelines.md
resources/skills/project/architecture/architecture-decision-guidelines.md
resources/skills/project/architecture/component-design-guidelines.md
resources/skills/project/process/feature-implementation-workflow.md
resources/skills/project/programming/typescript-idiom-guideline.md
resources/skills/refactoring-guidelines.md
resources/skills/subject-plan-wrting.md
resources/skills/typescript-interface-usecase-design.md
```

The current artifact skill system already includes these likely owners:

```text
artifacts/agents/agent-operation/skill/context-engineering/
artifacts/agents/agent-operation/skill/incremental-implementation/
artifacts/agents/agent-operation/skill/planning-and-task-breakdown/
artifacts/agents/engineering/skill/deprecation-and-migration/
artifacts/agents/engineering/skill/source-driven-development/
artifacts/agents/refactor/skill/domain-collaboration-refactor/
artifacts/agents/refactor/skill/hexagonal-project-structure/
artifacts/agents/project-structure/skill/project-structure-reorg/
artifacts/loop-architecture/skill/skill-extraction/
```

## Active Reference Snapshot

Known current references to `resources/skills` include:

| Referrer                                                                                                            | Current Reference                                                                                                                               | Handling                                                                                    |
| ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `apps/web/metrix-observer/scripts/context-evidence-report.mjs`                                                      | `resources/skills/typescript-interface-usecase-design.md`                                                                                       | update to the new engineering/source-driven reference                                       |
| `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-context-evidence-settings.ts` | `resources/skills/typescript-interface-usecase-design.md`                                                                                       | update to the new engineering/source-driven reference                                       |
| `artifacts/loop-architecture/skill/skill-extraction/SKILL.md`                                                       | `resources/skills/<skill-name>/`                                                                                                                | update skill-extraction guidance to use `artifacts/**/skill/<skill-name>/`                  |
| `artifacts/loop-architecture/skill/skill-extraction/references/extraction-checklist.md`                             | `resources/skills`                                                                                                                              | update extraction criteria to target artifact skill packages                                |
| `artifacts/loop-architecture/skill/loop-skill-improvement/SKILL.md`                                                 | `resources/skills/skill-extraction/scripts/check_skill_shape.py`                                                                                | update to `artifacts/loop-architecture/skill/skill-extraction/scripts/check_skill_shape.py` |
| current refactor/architecture plans                                                                                 | `resources/skills/concept-modeling.md`, `resources/skills/refactoring-guidelines.md`, `resources/skills/typescript-interface-usecase-design.md` | update active plans to the new artifact references                                          |
| historical observer/design plans                                                                                    | `resources/skills/personal/**`, `resources/skills/design/**`                                                                                    | classify as historical unless the referenced skill still exists elsewhere                   |

Historical plan text may retain former paths when it is clearly an archive or
run record. Active instructions, runtime settings, and current operating plans
should use the new paths.

## Target Ownership Map

### Hexagonal Module Design

Source:

```text
resources/skills/hexagonal-module-design/SKILL.md
resources/skills/hexagonal-module-design/references/operational-checkpoints.md
```

Target:

```text
artifacts/agents/refactor/skill/hexagonal-project-structure/
  SKILL.md
  references/hexagonal-module-design.md
  references/operational-checkpoints.md
```

Conversion notes:

- Keep `hexagonal-project-structure` as the executable skill for structure
  refactors.
- Re-express `hexagonal-module-design` as design guidance for layer
  responsibilities, public surfaces, collaboration-first modeling, composition
  roots, and migration posture.
- Re-express `operational-checkpoints.md` as the rule-to-governance escalation
  guide for when design guidance becomes a fitness check.
- Avoid creating a second live skill with overlapping triggers unless the
  refactor package explicitly needs separate design and execution skills.

### Collaboration-First Domain Modeling

Source:

```text
resources/skills/concept-modeling.md
```

Target:

```text
artifacts/agents/refactor/skill/domain-collaboration-refactor/
  SKILL.md
  references/collaboration-first-modeling.md
```

Conversion notes:

- Preserve the idea that collaboration is identified before aggregate classes.
- Keep use-case need, collaboration name, participants, entry point, state
  transition authority, and outbound dependency as the modeling inventory.
- Keep "this collaboration only does X; it does not do Y" as a split criterion.
- Update `domain-collaboration-refactor/SKILL.md` to load this reference during
  collaboration and bounded-context planning.

### Refactoring Guidelines

Source:

```text
resources/skills/refactoring-guidelines.md
```

Targets:

```text
artifacts/agents/engineering/skill/deprecation-and-migration/
  references/legacy-structure-refactoring.md

artifacts/agents/refactor/skill/hexagonal-project-structure/
  references/structure-drift-patterns.md
```

Conversion notes:

- Split the old document by purpose instead of copying it wholesale.
- Move consumer migration, old surface removal, and compatibility guidance into
  `deprecation-and-migration`.
- Move structural drift patterns, god gateway/controller signals, public facade
  drift, and discriminator-switch anti-patterns into `hexagonal-project-structure`.
- Keep any path examples as examples only, not as current source locations,
  because the project has moved to `apps/components/**`.

### TypeScript Interface And Use-Case Design

Source:

```text
resources/skills/typescript-interface-usecase-design.md
```

Target:

```text
artifacts/agents/engineering/skill/source-driven-development/
  references/typescript-interface-usecase-design.md
```

Conversion notes:

- Preserve the rule that interfaces represent collaboration contracts, not DTO
  decoration.
- Preserve use-case construction guidance: use cases depend on interfaces,
  policies, planners, ports, and domain collaborators rather than concrete
  implementations.
- Link this reference from `source-driven-development/SKILL.md` as local
  project engineering guidance that complements official-source checks.
- Update active runtime/code references after this target exists.

### Architecture Decision And Component Guidelines

Sources:

```text
resources/skills/project/architecture/architecture-characteristics-guidelines.md
resources/skills/project/architecture/architecture-decision-guidelines.md
resources/skills/project/architecture/component-design-guidelines.md
```

Targets:

```text
artifacts/agents/engineering/references/architecture-characteristics.md
artifacts/agents/engineering/references/architecture-decision-guidelines.md
artifacts/agents/engineering/references/component-design-guidelines.md
```

Conversion notes:

- Keep these as package-level references because they may be used by multiple
  engineering skills.
- Link the references from `engineering-loop-governance-structure.md`.
- Add targeted links from `source-driven-development` or
  `code-review-and-quality` only where they materially improve skill routing.

### TypeScript Idiom Guidelines

Source:

```text
resources/skills/project/programming/typescript-idiom-guideline.md
```

Target:

```text
artifacts/agents/engineering/skill/source-driven-development/
  references/typescript-idiom-guidelines.md
```

Conversion notes:

- Preserve immutable value object guidance, discriminated union usage,
  exhaustive checks, readonly structures, and compile-time invariant patterns.
- Keep framework-specific API guidance subordinate to official source evidence.

### Communication Convention

Source:

```text
resources/skills/communication-convention.md
```

Target:

```text
artifacts/agents/agent-operation/skill/context-engineering/
  references/collaboration-communication-protocol.md
```

Conversion notes:

- Preserve when to proceed autonomously and when to stop for user/domain input.
- Reframe the old "always explain plan before editing" rule to match current
  Codex operating constraints: plan first when the user asks for a plan,
  design, review, or broad migration; execute directly when the request clearly
  asks for implementation.
- Link from `context-engineering/SKILL.md` as a context and ambiguity handling
  protocol.

### Subject Plan Writing

Source:

```text
resources/skills/subject-plan-wrting.md
```

Target:

```text
artifacts/agents/agent-operation/skill/planning-and-task-breakdown/
  references/plan-writing-protocol.md
```

Conversion notes:

- Preserve evidence collection order, collaboration identification, design
  question rules, and plan structure.
- Correct the old filename typo in the target name.
- Link from `planning-and-task-breakdown/SKILL.md` as the detailed plan-writing
  reference.

### Feature Implementation Workflow

Source:

```text
resources/skills/project/process/feature-implementation-workflow.md
```

Target:

```text
artifacts/agents/agent-operation/skill/incremental-implementation/
  references/feature-implementation-workflow.md
```

Conversion notes:

- Preserve phased implementation flow only where it supports slice execution.
- Remove stale assumptions such as mandatory `resources/skills` updates during
  feature work.
- Link from `incremental-implementation/SKILL.md` as an optional workflow
  reference for broad feature implementation.

## Target Directory Proposal

```text
artifacts/agents/agent-operation/
  skill/
    context-engineering/
      references/collaboration-communication-protocol.md
    incremental-implementation/
      references/feature-implementation-workflow.md
    planning-and-task-breakdown/
      references/plan-writing-protocol.md

artifacts/agents/engineering/
  references/
    architecture-characteristics.md
    architecture-decision-guidelines.md
    component-design-guidelines.md
  skill/
    deprecation-and-migration/
      references/legacy-structure-refactoring.md
    source-driven-development/
      references/typescript-interface-usecase-design.md
      references/typescript-idiom-guidelines.md

artifacts/agents/refactor/
  skill/
    domain-collaboration-refactor/
      references/collaboration-first-modeling.md
    hexagonal-project-structure/
      references/hexagonal-module-design.md
      references/operational-checkpoints.md
      references/structure-drift-patterns.md
```

## Slice 1: Verify Current Skill Inventory And Consumers

Status: completed.

Purpose:

Refresh the inventory immediately before migration and separate active
references from historical plan records.

Commands:

```sh
find resources/skills -maxdepth 4 -type f | sort
rg "resources/skills" package.json Makefile apps config e2e governance artifacts docs/plan --glob '!node_modules/**' --glob '!dist/**' --line-number
git status --short resources/skills artifacts docs/plan apps config governance package.json Makefile
```

Acceptance criteria:

- every `resources/skills` file has a target owner or deletion decision;
- active code/runtime references are separated from historical plan references;
- no target artifact package is invented when an existing package can own the
  guidance.

Stop condition:

- a skill document contains live behavior whose owner cannot be determined from
  existing artifact packages.

## Slice 2: Convert Hexagonal Module Design

Status: completed.

Purpose:

Make `hexagonal-project-structure` the single live owner for hexagonal module
structure guidance.

Steps:

- read the old `hexagonal-module-design` skill and operational checkpoints;
- compare them with existing `hexagonal-project-structure` rules and references;
- add missing guidance to new reference files under
  `artifacts/agents/refactor/skill/hexagonal-project-structure/references/`;
- update `hexagonal-project-structure/SKILL.md` to mention the new references;
- do not duplicate rules already covered by `structure-rules.md` or
  `validation-checks.md`.

Validation:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agents/refactor
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agents/refactor
```

## Slice 3: Convert Collaboration And Refactor Modeling Guidance

Status: completed.

Purpose:

Move collaboration-first domain modeling and structural drift guidance into the
refactor and engineering skill packages.

Steps:

- convert `concept-modeling.md` into
  `domain-collaboration-refactor/references/collaboration-first-modeling.md`;
- update `domain-collaboration-refactor/SKILL.md` so the workflow points to the
  new modeling reference;
- split `refactoring-guidelines.md` into:
  - migration/compatibility guidance under `deprecation-and-migration`;
  - structural drift patterns under `hexagonal-project-structure`;
- preserve examples as examples and rewrite stale paths only when they are
  presented as current commands or current source locations.

Validation:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agents/refactor
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agents/engineering
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agents/refactor
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agents/engineering
```

## Slice 4: Convert Engineering And TypeScript Guidance

Status: completed.

Purpose:

Represent TypeScript interface/use-case, idiom, architecture decision, and
component design guidance under engineering-owned artifacts.

Steps:

- create or update engineering package-level architecture references;
- create source-driven TypeScript references for interface/use-case design and
  TypeScript idioms;
- update `source-driven-development/SKILL.md` to treat these references as
  local project engineering guidance;
- update `engineering-loop-governance-structure.md` if package-level
  references should be guaranteed for all engineering skills;
- keep official-source evidence requirements intact.

Validation:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agents/engineering
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agents/engineering
```

## Slice 5: Convert Agent Operation Guidance

Status: completed.

Purpose:

Move communication, plan-writing, and feature implementation workflow guidance
into agent-operation skills.

Steps:

- convert `communication-convention.md` into a context-engineering reference;
- adjust the old "plan before editing" guidance so it does not conflict with
  current execution-mode instructions;
- convert `subject-plan-wrting.md` into a planning reference with the corrected
  filename `plan-writing-protocol.md`;
- convert `feature-implementation-workflow.md` into an incremental
  implementation reference;
- update `context-engineering`, `planning-and-task-breakdown`, and
  `incremental-implementation` `SKILL.md` files to point to the new references.

Validation:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agents/agent-operation
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agents/agent-operation
```

## Slice 6: Update Active References

Status: completed.

Purpose:

Remove live references to `resources/skills` after the new artifact references
exist.

Steps:

- update active code references in:
  - `apps/web/metrix-observer/scripts/context-evidence-report.mjs`;
  - `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-context-evidence-settings.ts`;
- update loop-architecture skill-extraction and skill-improvement references
  so new skills are created under `artifacts/**/skill/`;
- update current operating plans that still cite `resources/skills` as active
  guidance;
- leave historical observer/design records unchanged unless the text currently
  claims to be an active command or active skill location.

Validation:

```sh
rg "resources/skills" package.json Makefile apps config e2e governance artifacts --glob '!node_modules/**' --glob '!dist/**' --line-number
rg "resources/skills" docs/plan --glob '!docs/plan/observer/visual-design-loop/**' --line-number
```

The first command should return no live references. The second command may
return historical references only when they are clearly archived.

## Slice 7: Delete `resources/skills`

Status: completed.

Purpose:

Remove the old root skill surface after content and references have been
converted.

Preflight:

```sh
find resources/skills -maxdepth 4 -type f | sort
rg "resources/skills" package.json Makefile apps config e2e governance artifacts docs/plan --glob '!node_modules/**' --glob '!dist/**' --line-number
git ls-files resources/skills
```

Deletion:

```sh
git rm -r resources/skills
```

Acceptance criteria:

```sh
test ! -e resources/skills
git ls-files resources/skills | wc -l
rg "resources/skills" package.json Makefile apps config e2e governance artifacts --glob '!node_modules/**' --glob '!dist/**' --line-number
```

## Validation Plan

Run narrow validation after each slice and broader validation after deletion.

Recommended checks:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agents/refactor
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agents/engineering
python3 artifacts/loop-architecture/scripts/check_loop_package.py artifacts/agents/agent-operation
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agents/refactor
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agents/engineering
python3 artifacts/loop-architecture/scripts/check_loop_skills.py artifacts/agents/agent-operation
npx prettier --check artifacts/agents docs/plan/project-structure/resources-skills-cleanup-plan.md
```

If these loop checks fail because existing artifact packages predate the latest
architecture shape, record whether the failure is caused by this cleanup or by
pre-existing package drift.

## Completion Criteria

This cleanup is complete when:

- every old `resources/skills` file has a recorded conversion, replacement, or
  deletion decision;
- useful guidance is represented in the appropriate `artifacts/agents/**`
  skill or reference package;
- active code and loop-architecture references no longer point to
  `resources/skills`;
- current operating plans use new artifact paths or explicitly mark old paths
  as historical;
- `resources/skills/` is removed;
- loop package and skill checks pass or have bounded follow-up notes unrelated
  to this cleanup.

## Non-Goals

- Do not migrate the root harness directory in this plan.
- Do not migrate or delete all root `resources/` content in this plan.
- Do not rewrite generated RAG corpus or historical observer visual-loop
  archives only to replace old path strings.
- Do not create duplicate skills when an existing `artifacts/agents/**/skill`
  package can absorb the guidance as a reference.
- Do not change public package names, runtime entrypoints, or application
  behavior.
