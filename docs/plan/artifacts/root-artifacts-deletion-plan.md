# Root Artifacts Deletion Plan

## Purpose

This document plans the final removal of the root `artifacts/` directory.

The target state is:

- reusable loop architecture lives only under `resources/artifacts/`;
- execution plans and migration records live under `resources/plan/`;
- local runtime or personal tool state lives under `.collab.artifact/`;
- root `artifacts/` is not used as a live source, reference, registry input, or
  reusable skill surface.

This is an execution plan, not reusable loop governance.

## Migration Mode

This cleanup is content conversion, not directory relocation.

Do not move root `artifacts/` files into `resources/artifacts/` verbatim. Each
source must be reviewed for intent, boundary, reusable value, and
loop-package fit before any replacement material is written.

Only converted behavior, selected references, and migration rationale should
remain. Files without current loop value should be recorded as discarded,
superseded, or explicitly deferred before deletion.

## Decision Update

This plan supersedes the retention posture recorded in
[Root Artifacts Cleanup Readiness](./root-artifacts-cleanup-readiness.md).

The earlier cleanup slice retained root `artifacts/` as legacy source evidence
while migration references were still being converted. The new decision is to
complete that conversion boundary and delete root `artifacts/` after all live
references are removed or rewritten as historical migration records.

## Current Branch And Worktree

- Branch: `agent/project-structure-reorg-loop`
- Worktree:
  `/Users/judangs/project/personal/front/collab-mono-project-structure-reorg`
- Source-control posture: use the current dirty worktree as source evidence;
  do not revert unrelated user changes.
- Deletion posture: do not remove root `artifacts/` until `resources/artifacts/`
  no longer depends on any `artifacts/**` path.

## Current Root Artifacts Inventory

Current root file:

```text
artifacts/routing_map.md
```

Current tracked root runtime artifact directories also include:

```text
artifacts/mcp/
artifacts/rag/
```

Current top-level legacy skill directories:

| Source                            | Files | Deletion Handling                                                                                               |
| --------------------------------- | ----: | --------------------------------------------------------------------------------------------------------------- |
| `artifacts/skills/agent/`         |    34 | absorb live guidance into `resources/artifacts/agents/agent-operation/`, then remove                            |
| `artifacts/skills/code/`          |    49 | absorb live guidance into `resources/artifacts/agents/engineering/` and related refactor skills, then remove    |
| `artifacts/skills/design/`        |   663 | keep only selected converted design-loop references under `resources/artifacts/agent-loop/design/`, then remove |
| `artifacts/skills/cache/`         |    26 | remove as cache evidence unless a new owner explicitly archives it outside root `artifacts/`                    |
| `artifacts/skills/marketplaces/`  |    51 | remove as marketplace mirror evidence unless a new owner explicitly archives it outside root `artifacts/`       |
| `artifacts/skills/design_backup/` |   254 | remove as backup evidence after design conversion decisions are recorded                                        |

These counts are file counts gathered from the current worktree. They should be
refreshed before the deletion slice is executed.

## Canonical Replacement Surfaces

Use these locations instead of root `artifacts/`:

| Former Root Purpose                            | Canonical Replacement                           |
| ---------------------------------------------- | ----------------------------------------------- |
| Common loop rules                              | `resources/artifacts/loop-architecture/`        |
| Agent-operation guidance                       | `resources/artifacts/agents/agent-operation/`   |
| Engineering/code guidance                      | `resources/artifacts/agents/engineering/`       |
| Refactor-specific guidance                     | `resources/artifacts/agents/refactor/`          |
| Project-structure reorganization guidance      | `resources/artifacts/agents/project-structure/` |
| Design loop guidance                           | `resources/artifacts/agent-loop/design/`        |
| MCP server source                              | `apps/agent/collab-agent-mcp/`                  |
| LightRAG planning corpus and storage           | `resources/plan/rag/lightrag/`                  |
| Design-editor runtime state                    | `.collab.artifact/tools/design-editor/`         |
| Migration execution plans and deletion reports | `resources/plan/artifacts/`                     |

Root `artifacts/` must not receive new reusable governance, skills, role
profiles, runtime contracts, or validation scripts.

## Reference Policy

After this plan is executed:

- `resources/artifacts/**` must not contain live references to `artifacts/**`;
- registry package descriptions must describe current canonical packages, not
  "converted from legacy `artifacts/skills/**`" as an operating dependency;
- `resources/plan/artifacts/**` may mention former `artifacts/**` paths only as
  historical migration identifiers;
- historical mentions must be labeled with terms such as `former source`,
  `removed source`, `historical path`, or `pre-deletion inventory`;
- no markdown link should point to a file under root `artifacts/`.

## Slice 1: Live Reference Audit

Status: completed.

Purpose:

Find every active reference to root `artifacts/` and classify whether it is:

- a live dependency that must be rewritten;
- a migration record that may remain as historical text;
- an unrelated path for another artifact system that is out of scope.

Commands:

```sh
rg "artifacts/skills|artifacts/routing_map\\.md|\\]\\([^)]*artifacts/" resources/artifacts resources/plan --line-number
find artifacts -maxdepth 4 -type f | sort
find artifacts/skills -mindepth 1 -maxdepth 1 -type d -print | sort
```

Acceptance criteria:

- The audit distinguishes root legacy skill references from canonical
  `resources/artifacts/` references.
- All `resources/artifacts/**` matches are assigned a rewrite target.
- All `resources/plan/artifacts/**` matches are assigned either a rewrite target
  or a historical-record label.

Stop conditions:

- A root artifact path is still the only source for required loop behavior.
- A deletion candidate contains runtime state that belongs under
  `.collab.artifact/` but has no migration destination.

## Slice 2: Rewrite Canonical Loop Packages

Status: completed.

Purpose:

Remove live root `artifacts/` dependencies from reusable loop packages.

Expected targets:

- `resources/artifacts/agents/agent-operation/`
- `resources/artifacts/agents/engineering/`
- `resources/artifacts/agent-loop/design/frontend-design-source/`
- `resources/artifacts/agent-loop/design/visual-parity-remediation/`
- `resources/artifacts/loop-architecture/registry/loop-artifact-index.md`

Required changes:

- Replace `legacy source` sections with `migration record` sections.
- Point current behavior to local `SKILL.md`, `references/`, role YAML, or
  governance documents inside `resources/artifacts/`.
- Remove wording that makes root `artifacts/skills/**` a required source.
- Keep historical path strings only when they help explain what was migrated.

Acceptance criteria:

```sh
rg "artifacts/skills|artifacts/routing_map\\.md|\\]\\([^)]*artifacts/" resources/artifacts
```

The command should return no live dependency references. If historical strings
remain, they must be clearly labeled and must not be markdown links.

## Slice 3: Rewrite Migration Plans And Inventories

Status: completed.

Purpose:

Convert planning documents from "retain root artifacts as source evidence" to
"root artifacts were migration inputs and are now deletion candidates."

Expected targets:

- [Artifact Skill Loop Migration Plan](./artifact-skill-loop-migration-plan.md)
- [Design Skill Inventory](./design-skill-inventory.md)
- [Supporting Artifact Directory Classification](./supporting-artifact-directory-classification.md)
- [Root Artifacts Cleanup Readiness](./root-artifacts-cleanup-readiness.md)

Required changes:

- Mark former source paths as historical inventory, not required file links.
- Replace retention decisions for cache, marketplace, and design backup material
  with deletion or explicit archive decisions.
- Record that unresolved design skills are either converted, intentionally
  discarded, or deferred to a new canonical design loop package before deletion.
- Preserve enough migration rationale that future agents can understand why root
  `artifacts/` no longer exists.

Acceptance criteria:

- Planning docs no longer instruct operators to retain root `artifacts/`.
- Any remaining `artifacts/**` strings are historical identifiers.
- No plan uses root `artifacts/` as a guaranteed reference.

## Slice 4: Resolve `routing_map.md`

Status: completed.

Purpose:

Decide whether `artifacts/routing_map.md` has current value in loop operation.

Recommended handling:

- Do not copy the old routing map directly into common loop architecture.
- If its capability-routing idea is still useful, express it through existing
  architecture documents:
  - `resources/artifacts/loop-architecture/core/pre-route-workflow-resolution.md`
  - `resources/artifacts/loop-architecture/core/agent-composition-governance.md`
  - `resources/artifacts/agents/agent-operation/skill/context-engineering/`
  - `resources/artifacts/agents/agent-operation/skill/planning-and-task-breakdown/`
- Record any retained concept as loop routing guidance, not as a universal skill
  catalog.

Acceptance criteria:

- `artifacts/routing_map.md` has a recorded decision: absorbed, discarded, or
  superseded.
- No runtime or loop package points to `artifacts/routing_map.md`.

## Slice 5: Delete Root `artifacts/`

Status: completed.

Purpose:

Remove the root directory after replacement references and migration records are
complete.

Preflight:

```sh
git status --short artifacts
find artifacts -maxdepth 4 -type f | sort
rg "artifacts/skills|artifacts/routing_map\\.md|\\]\\([^)]*artifacts/" resources/artifacts resources/plan/artifacts --line-number
```

Deletion:

```sh
rm -rf artifacts
```

If Git reports tracked files under `artifacts/`, use:

```sh
git rm -r artifacts
```

Acceptance criteria:

```sh
test ! -e artifacts
```

The command must pass.

## Slice 6: Post-Deletion Validation

Status: completed with the bounded MCP build limitation recorded in
[Root Artifacts Deletion Report](./root-artifacts-deletion-report.md).

Purpose:

Prove that the repository can operate loop architecture without root
`artifacts/`.

Validation commands:

```sh
test ! -e artifacts
rg "artifacts/skills|artifacts/routing_map\\.md|\\]\\([^)]*artifacts/" resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/artifacts
python3 resources/artifacts/loop-architecture/scripts/check_loop_registry.py
python3 resources/artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agents/agent-operation
python3 resources/artifacts/loop-architecture/scripts/check_loop_skills.py resources/artifacts/agents/agent-operation
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agents/engineering
python3 resources/artifacts/loop-architecture/scripts/check_loop_skills.py resources/artifacts/agents/engineering
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agent-loop/design/frontend-design-source
python3 resources/artifacts/loop-architecture/scripts/check_loop_skills.py resources/artifacts/agent-loop/design/frontend-design-source
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/artifacts/agent-loop/design/visual-parity-remediation
python3 resources/artifacts/loop-architecture/scripts/check_loop_skills.py resources/artifacts/agent-loop/design/visual-parity-remediation
npx prettier --check resources/plan/artifacts resources/artifacts/agents resources/artifacts/agent-loop/design resources/artifacts/loop-architecture/registry/loop-artifact-index.md
```

Expected result:

- no broken loop links;
- no broken package registry entries;
- no root artifact live references under `resources/artifacts/`;
- no root `artifacts/` directory on disk;
- formatted planning and artifact documents.

## Completion Criteria

This deletion effort is complete when:

- root `artifacts/` has been removed;
- canonical loop operation is fully represented under `resources/artifacts/`;
- migration and deletion rationale is represented under `resources/plan/`;
- no reusable loop package requires a root `artifacts/**` path;
- all validation commands in Slice 6 pass or have documented, bounded follow-up
  items.

## Non-Goals

- Do not introduce a new root-level artifact system.
- Do not move deleted content into `.collab.artifact/` by default.
- Do not promote marketplace/cache/backup material into common loop architecture
  without a separate conversion decision.
- Do not change public package names, runtime entrypoints, import aliases, or
  build outputs as part of this deletion plan.
