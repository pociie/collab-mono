# Artifact Skill Loop Migration Plan

## Purpose

This document plans the staged cleanup of the root `artifacts/` directory so its
reusable skill content can be represented inside loop architecture.

The goal is not to copy every legacy skill into `resources/artifacts/agents/`.
The goal is to classify legacy artifact content, promote common loop guidance
into `resources/artifacts/loop-architecture/`, and convert context-specific
skills into agent loop packages that can be selected by reusable role profiles.

This is an execution plan, not reusable governance.

## Supersession

This plan's earlier cleanup posture has been superseded by
[Root Artifacts Deletion Plan](./root-artifacts-deletion-plan.md).

Read the `artifacts/**` paths below as pre-deletion historical source
identifiers, not live references. Current loop operation must use the converted
packages under `resources/artifacts/`.

## Current Branch And Worktree

- Branch: `agent/project-structure-reorg-loop`
- Worktree:
  `/Users/judangs/project/personal/front/collab-mono-project-structure-reorg`
- Source-control posture: use the current dirty worktree as source evidence;
  do not revert unrelated user changes.
- Cleanup posture: delete root `artifacts/` after replacement references,
  compatibility notes, historical migration records, and validation evidence
  prove that canonical loop packages no longer depend on it.

## Source Evidence Snapshot

Root legacy source:

```text
artifacts/
  routing_map.md
  skills/
    agent/
    code/
    design/
    cache/
    marketplaces/
    design_backup/
```

Current rough inventory:

| Category        | Count | Initial Handling                                        |
| --------------- | ----: | ------------------------------------------------------- |
| `agent`         |     8 | convert common loop operation guidance first            |
| `code`          |    12 | convert engineering/refactor support skills             |
| `design`        |   140 | inventory separately before conversion                  |
| `cache`         |     2 | remove unless a future owner creates a separate archive |
| `marketplaces`  |     2 | remove unless a future owner creates a separate archive |
| `design_backup` |     1 | remove after design conversion decisions are recorded   |

Legacy skill shape:

```text
manifest.json
prompt.md
output_format.md
README.md
```

Loop skill shape:

```text
SKILL.md
agents/openai.yaml
references/
scripts/
```

## Target Architecture

Common loop guidance belongs in:

```text
resources/artifacts/loop-architecture/
```

Context-specific agent loop packages belong in:

```text
resources/artifacts/agents/
```

Design-tool runtime evidence belongs outside reusable loop packages, such as:

```text
.collab.artifact/
```

Root `artifacts/` is a deletion target after each category is converted,
superseded, or recorded as intentionally not promoted.

## Guaranteed References

Use these references during this migration:

- [Agent Composition Governance](../../artifacts/loop-architecture/core/agent-composition-governance.md)
- [Agent Role Profile Contract](../../artifacts/loop-architecture/package/agent-role-profile-contract.md)
- [Pre-Route Workflow Resolution](../../artifacts/loop-architecture/core/pre-route-workflow-resolution.md)
- [Loop Package Standard](../../artifacts/loop-architecture/package/loop-package-standard.md)
- [Loop Context Contract](../../artifacts/loop-architecture/package/loop-context-contract.md)
- [Agent Operation Governance Structure](../../artifacts/agents/agent-operation/agent-operation-governance-structure.md)
- [Legacy Artifact Skill Migration](../../artifacts/agents/agent-operation/references/legacy-artifact-skill-migration.md)

## Migration Principles

- Promote common rules only when they apply across multiple loop packages.
- Convert context-specific execution behavior into `skill/<name>/SKILL.md`.
- Express loop participation as `agents/<role-name>.yaml` only when the role has
  a distinct output contract.
- Keep role profiles small; detailed procedure belongs in skills or references.
- Treat unconverted root `artifacts/skills/**` paths as historical migration
  identifiers only.
- Delete legacy content only after replacement packages and deletion records are
  validated.
- Preserve runtime/design evidence boundaries already established under
  `.collab.artifact/tools/design-editor/`.

## Completed Slice: Agent Operation Foundation

Status: completed.

Created common agent-composition architecture:

- `resources/artifacts/loop-architecture/core/agent-composition-governance.md`
- `resources/artifacts/loop-architecture/package/agent-role-profile-contract.md`
- `resources/artifacts/loop-architecture/hooks/agent-composition.md`

Created agent-operation context package:

```text
resources/artifacts/agents/agent-operation/
  agent-operation-governance-structure.md
  agents/
    context-curator.yaml
    plan-slicer.yaml
    skill-router.yaml
  skill/
    context-engineering/
    planning-and-task-breakdown/
    incremental-implementation/
  references/
    legacy-artifact-skill-migration.md
```

Converted legacy sources:

- `artifacts/skills/agent/context-engineering/`
- `artifacts/skills/agent/planning-and-task-breakdown/`
- `artifacts/skills/agent/incremental-implementation/`

Validation completed:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agents/agent-operation
python3 resources/artifacts/loop-architecture/scripts/check_loop_skills.py resources/artifacts/agents/agent-operation
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_registry.py
python3 resources/artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 resources/artifacts/loop-architecture/scripts/loop_fitness.py resources/artifacts/agents/agent-operation
npx prettier --check <changed-docs>
```

## Slice 1: Engineering Package For Code Skills

Status: completed.

Purpose:

Create an engineering agent context package from the most reusable
`artifacts/skills/code/` guidance.

Proposed target:

```text
resources/artifacts/agents/engineering/
  engineering-loop-governance-structure.md
  agents/
    source-evidence-reviewer.yaml
    migration-compatibility-reviewer.yaml
    quality-reviewer.yaml
  skill/
    source-driven-development/
    deprecation-and-migration/
    code-review-and-quality/
  references/
    legacy-code-skill-migration.md
```

Legacy sources to inspect:

- `artifacts/skills/code/source-driven-development/`
- `artifacts/skills/code/deprecation-and-migration/`
- `artifacts/skills/code/code-review-and-quality/`

Created package:

```text
resources/artifacts/agents/engineering/
  engineering-loop-governance-structure.md
  agents/
    source-evidence-reviewer.yaml
    migration-compatibility-reviewer.yaml
    quality-reviewer.yaml
  skill/
    source-driven-development/
    deprecation-and-migration/
    code-review-and-quality/
  references/
    legacy-code-skill-migration.md
```

Converted legacy sources:

- `artifacts/skills/code/source-driven-development/`
- `artifacts/skills/code/deprecation-and-migration/`
- `artifacts/skills/code/code-review-and-quality/`

Connected packages:

- `resources/artifacts/loop-architecture/registry/loop-artifact-index.md`
- `resources/artifacts/agents/refactor/refactor-loop-governance-structure.md`
- `resources/artifacts/agents/project-structure/project-structure-governance-structure.md`

Acceptance criteria:

- `engineering` package has a structural governance entry document.
- Three code skills are converted into concise loop `SKILL.md` files.
- Each skill has `agents/openai.yaml`.
- Three role profiles state purpose, required evidence, output contract,
  supporting skills, stop conditions, and reporting expectations.
- `legacy-code-skill-migration.md` records converted and deferred code skills.
- `loop-artifact-index.md` registers the engineering package.
- `refactor` and `project-structure` governance documents reference
  engineering support without absorbing its rules.

Validation:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agents/engineering
python3 resources/artifacts/loop-architecture/scripts/check_loop_skills.py resources/artifacts/agents/engineering
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_registry.py
python3 resources/artifacts/loop-architecture/scripts/loop_fitness.py resources/artifacts/agents/engineering
npx prettier --check <changed-docs>
```

Validation completed:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agents/engineering
python3 resources/artifacts/loop-architecture/scripts/check_loop_skills.py resources/artifacts/agents/engineering
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_registry.py
python3 resources/artifacts/loop-architecture/scripts/loop_fitness.py resources/artifacts/agents/engineering
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agents/refactor
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agents/project-structure
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agents/agent-operation
python3 resources/artifacts/loop-architecture/scripts/check_loop_architecture.py
```

All completed validation commands reported 0 issues and 0 warnings.

Stop conditions:

- A proposed role duplicates an existing output contract.
- A code skill is copied verbatim without conversion.
- The package starts owning refactor-specific or project-structure-specific
  boundary rules.

## Slice 2: Refactor Support Code Skills

Status: completed.

Purpose:

Decide whether remaining code skills should support existing `refactor` skills
or stay in the broader `engineering` package.

Candidate legacy sources:

- `artifacts/skills/code/code-simplification/`
- `artifacts/skills/code/test-driven-development/`
- `artifacts/skills/code/spec-driven-development/`
- `artifacts/skills/code/debugging-and-error-recovery/`

Inspected legacy sources:

- `artifacts/skills/code/code-simplification/`
- `artifacts/skills/code/test-driven-development/`
- `artifacts/skills/code/spec-driven-development/`
- `artifacts/skills/code/debugging-and-error-recovery/`

Likely handling:

- Convert `test-driven-development` only if it does not duplicate
  `behavior-preserving-test-design`.
- Convert `code-simplification` as engineering or refactor support only if it
  has a distinct output contract.
- Keep `debugging-and-error-recovery` as engineering support unless a runtime
  diagnostic loop needs it.

Decisions:

- `code-simplification` remains deferred source evidence. It is currently
  covered by `code-review-and-quality` readability/complexity review and
  `incremental-implementation` scope discipline.
- `test-driven-development` is merged into current refactor test strategy by
  using `behavior-preserving-test-design`; no separate engineering test role is
  added in this slice.
- `spec-driven-development` remains deferred planning evidence because it
  overlaps with `planning-and-task-breakdown`, `context-engineering`, and plan
  documents.
- `debugging-and-error-recovery` is deferred to a future diagnostic or
  runtime-support context because it needs a stable root-cause report output
  contract.

Acceptance criteria:

- Converted skills have migration notes and local `agents/openai.yaml`.
- Deferred skills are explicitly listed with reasons.
- `refactor` package references engineering/refactor support without increasing
  role count unnecessarily.

Validation completed:

```sh
npx prettier --check <changed-docs>
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agents/engineering
```

All completed validation commands reported 0 issues and 0 warnings.

## Slice 3: Remaining Engineering Skills

Status: completed.

Purpose:

Classify code skills that are useful across implementation, validation, and
delivery but are not directly part of project-structure cleanup.

Candidate legacy sources:

- `artifacts/skills/code/browser-testing-with-devtools/`
- `artifacts/skills/code/ci-cd-and-automation/`
- `artifacts/skills/code/git-workflow-and-versioning/`
- `artifacts/skills/code/performance-optimization/`
- `artifacts/skills/code/security-and-hardening/`

Inspected legacy sources:

- `artifacts/skills/code/browser-testing-with-devtools/`
- `artifacts/skills/code/ci-cd-and-automation/`
- `artifacts/skills/code/git-workflow-and-versioning/`
- `artifacts/skills/code/performance-optimization/`
- `artifacts/skills/code/security-and-hardening/`

Likely handling:

- `git-workflow-and-versioning` should be compared against existing source
  control and branch operation governance before conversion.
- `ci-cd-and-automation` may belong in a future `cicd` agent context.
- `browser-testing-with-devtools` may belong in design/frontend validation or
  testing context.
- `security-and-hardening` and `performance-optimization` need distinct
  reviewer output contracts before role profiles are added.

Decisions:

- `browser-testing-with-devtools` is deferred to frontend/design validation
  because it requires browser runtime tooling and untrusted browser data rules.
- `ci-cd-and-automation` is deferred to a future `cicd` context or existing
  CI/CD plans.
- `git-workflow-and-versioning` is deferred for comparison against common
  source-control and branch operation governance.
- `performance-optimization` is deferred to a performance context with
  measurement baselines and profiling contracts.
- `security-and-hardening` is deferred to a security context with explicit
  approval boundaries and validation expectations.

Acceptance criteria:

- Each skill is classified as converted, deferred, merged into common
  architecture, or retained as legacy evidence.
- No package owns delivery, security, performance, and browser testing under a
  vague generic role.

Validation completed:

```sh
npx prettier --check <changed-docs>
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agents/engineering
```

All completed validation commands reported 0 issues and 0 warnings.

## Slice 4: Design Skill Inventory

Status: completed.

Purpose:

Inventory `artifacts/skills/design/` without converting all 140 skills at once.

Initial classification dimensions:

- design-editor loop support;
- frontend design-source loop support;
- visual parity remediation support;
- standalone design generation templates;
- prompt-only creative guidance;
- assets/examples that should remain references or archives.

Expected outputs:

```text
resources/plan/artifacts/design-skill-inventory.md
resources/artifacts/agent-loop/design/<context>/references/...
```

Created inventory:

- [Design Skill Inventory](./design-skill-inventory.md)

Inventory summary:

- 140 design skill directories inspected.
- 9 report-only categories recorded.
- 8 entries marked `needs-review`.
- No design skill was promoted into an agent role in this slice.

Acceptance criteria:

- Inventory records source path, category, likely target, and conversion status.
- Design-editor runtime evidence remains under `.collab.artifact/tools/design-editor/`.
- Template/example-heavy skills are not promoted into agent roles without a
  loop output contract.

Validation completed:

```sh
npx prettier --check resources/plan/artifacts/design-skill-inventory.md resources/plan/artifacts/artifact-skill-loop-migration-plan.md
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/artifacts
```

All completed validation commands reported 0 issues and 0 warnings.

## Slice 5: Design Context Conversion

Status: completed.

Purpose:

Convert only the design skills that support existing registered design loop
packages.

Target contexts may include:

- `resources/artifacts/agent-loop/design/design-editor/`
- `resources/artifacts/agent-loop/design/frontend-design-source/`
- `resources/artifacts/agent-loop/design/visual-parity-remediation/`

Converted reference sources:

- `artifacts/skills/design/design-brief/`
- `artifacts/skills/design/frontend-design/`
- `artifacts/skills/design/frontend-ui-engineering/`
- `artifacts/skills/design/web-design-guidelines/`
- `artifacts/skills/design/api-and-interface-design/`
- `artifacts/skills/design/design-review/`
- `artifacts/skills/design/plan-design-review/`

Created references:

- `resources/artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation/references/legacy-design-source-skills.md`
- `resources/artifacts/agent-loop/design/visual-parity-remediation/skill/visual-parity-loop-operation/references/legacy-design-review-skills.md`

No new design role profiles were added. Existing loop skills now link to the
converted references.

Acceptance criteria:

- Converted design skills are local to the design context package that uses
  them.
- Role profiles are added only if pre-route workflow resolution shows distinct
  output contracts.
- Legacy design templates remain references or assets unless they define
  reusable loop behavior.

Validation completed:

```sh
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agent-loop/design/frontend-design-source
python3 resources/artifacts/loop-architecture/scripts/check_loop_skills.py resources/artifacts/agent-loop/design/frontend-design-source
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agent-loop/design/visual-parity-remediation
python3 resources/artifacts/loop-architecture/scripts/check_loop_skills.py resources/artifacts/agent-loop/design/visual-parity-remediation
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/artifacts
npx prettier --check <changed-docs>
```

All completed validation commands reported 0 issues and 0 warnings.

## Slice 6: Cache, Marketplace, Backup Classification

Status: completed.

Purpose:

Classify non-skill or support directories under root `artifacts/skills/`.

Candidate legacy sources:

- `artifacts/skills/cache/`
- `artifacts/skills/marketplaces/`
- `artifacts/skills/design_backup/`

Created classification:

- [Supporting Artifact Directory Classification](./supporting-artifact-directory-classification.md)

Source snapshot:

- `artifacts/skills/cache/`: 26 files.
- `artifacts/skills/marketplaces/`: 51 files.
- `artifacts/skills/design_backup/`: 254 files.
- `artifacts/skills/design_backup/open-design/`: 137 `SKILL.md` files.

Likely handling:

- Keep cache material out of reusable loop packages unless it is a stable
  reference.
- Keep marketplace material as catalog evidence or move it to a dedicated
  plugin/marketplace plan.
- Keep backup material archived until a design migration explicitly consumes it.

Decisions:

- Keep `cache` as cache evidence; do not promote directly.
- Keep `marketplaces` as marketplace/source mirror evidence.
- Keep `design_backup/open-design` as backup evidence until design migration is
  complete.

Acceptance criteria:

- Each directory has a retention, migration, or archive decision.
- No backup/cache file is promoted as authoritative loop guidance without
  review.

Validation completed:

```sh
npx prettier --check resources/plan/artifacts/supporting-artifact-directory-classification.md resources/plan/artifacts/artifact-skill-loop-migration-plan.md
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/artifacts
```

All completed validation commands reported 0 issues and 0 warnings.

## Slice 7: Root Artifacts Cleanup

Status: superseded by
[Root Artifacts Deletion Plan](./root-artifacts-deletion-plan.md).

Purpose:

Remove or relocate legacy `artifacts/` content only after replacement loop
references and compatibility notes exist.

Cleanup decision: delete after migration conversion and reference cleanup.

Prerequisites:

- Agent, code, design, cache, marketplace, and backup categories have migration
  decisions.
- Registered loop packages and plan documents no longer require legacy paths as
  guaranteed references.
- Any historical path strings are clearly recorded as pre-deletion identifiers,
  not live package dependencies.

Historical cleanup evidence:

- [Root Artifacts Cleanup Readiness](./root-artifacts-cleanup-readiness.md)
- Former root README, removed with root `artifacts/`

Acceptance criteria:

- Root `artifacts/` is deleted after canonical references are rewritten.
- Broken references are fixed.
- Cleanup does not remove runtime evidence or generated content still used by
  tools.

Result:

- Earlier retention was useful while migration references were being converted.
- Current cleanup is governed by the deletion plan.
- The former root README is not retained after deletion.
- `root-artifacts-cleanup-readiness.md` remains as historical context only.

Validation:

```sh
rg "artifacts/skills" resources/artifacts resources/plan
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_registry.py
```

Validation completed:

```sh
rg "artifacts/skills" resources/artifacts resources/plan --count-matches
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_registry.py
npx prettier --check artifacts/README.md resources/plan/artifacts/root-artifacts-cleanup-readiness.md resources/plan/artifacts/artifact-skill-loop-migration-plan.md
```

The earlier `rg` command found intentional migration references. The deletion
plan replaces this with a stricter rule: `resources/artifacts/` must contain no
live root artifact references.

## Agent Workflow Architecture

Default pattern: `pipeline`.

Nested pattern: `generator_validator` for each conversion slice.

Use `fan_out_fan_in` only for design inventory or broad code skill
classification where independent category review can produce separate findings.

Role profile policy:

- Use `context-curator` before broad inventory.
- Use `plan-slicer` before multi-slice conversion work.
- Use `skill-router` before deciding whether a legacy skill belongs in common
  architecture, engineering, refactor, project-structure, or design contexts.
- Add new role profiles only when a distinct output contract is visible.

## Reporting Expectations

Each slice report should include:

- legacy sources inspected;
- target package and role profiles changed;
- converted skills;
- deferred skills and reasons;
- common loop architecture changes;
- registry changes;
- validation commands and results;
- residual legacy references;
- next slice recommendation.

## Open Questions

- Should `engineering` be the long-term context for broad implementation skills,
  or should some skills move into narrower `cicd`, `security`, `performance`,
  or `testing` contexts?
- `artifacts/routing_map.md` is superseded by common pre-route workflow
  resolution and agent-operation routing guidance; do not retain it as a live
  file.
- Should a deterministic `check_agent_role_profiles.py` script be added before
  more role YAML files accumulate?
- Root `artifacts/` should be retired entirely after the deletion plan's
  validation passes.
