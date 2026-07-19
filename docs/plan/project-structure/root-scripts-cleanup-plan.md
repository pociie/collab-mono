# Root Scripts Cleanup Plan

Status: historical root `scripts/` directory cleanup evidence. Current root
`package.json`, `Makefile`, and CI/CD command surface ownership is defined by
`docs/plan/project-structure/root-package-script-surface-loop-plan.md`.

## Purpose

This document plans the cleanup of the root `scripts/` directory.

The target state is:

- repository-wide build, CI, lint, deploy, and local-dev scripts live under
  `config/`;
- project-structure fitness and boundary tooling lives under a named
  project-structure owner;
- app-specific smoke, report, and operational scripts live beside the app or
  package that owns them;
- e2e and routing harness scripts live under `e2e/`;
- root `scripts/` is not used as a live command surface.

This is a project-structure execution plan, not reusable loop governance.

## Migration Mode

This cleanup is script ownership conversion, not directory relocation.

Do not move root `scripts/` files verbatim only to remove the directory. Each
script must be reviewed for:

- current callers;
- runtime dependencies;
- generated output paths;
- stale source paths caused by the project-structure reorganization;
- whether the script is still needed;
- whether the behavior should be replaced by an existing package script,
  config script, e2e harness, or loop-architecture checker.

Only scripts with a clear owner and current validation value should remain.
Thin compatibility wrappers should be removed when their target can be called
directly.

## Execution Record

Status: completed with bounded validation follow-ups.

The root `scripts/` directory has been removed as a live command surface. Files
were not moved verbatim only to empty the root directory; each script was
classified by owner, reviewed for current callers, and updated for the current
project layout before the root copy was deleted.

Converted ownership:

| Former root script                          | Current handling                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------ |
| `dev-setup.sh`                              | behavior consolidated into `config/build/scripts/dev-setup.sh`           |
| `module-boundary-map.mjs`                   | moved to `config/project-structure/module-boundary-map.mjs`              |
| `check-ui-boundaries.mjs`                   | moved to `config/project-structure/scripts/check-ui-boundaries.mjs`      |
| `write-feature-contracts.mjs`               | moved to `config/project-structure/scripts/write-feature-contracts.mjs`  |
| `check-feature-public-imports.mjs`          | removed as a thin wrapper; root fitness calls governance script directly |
| `check-hexagonal-structure.mjs`             | removed as a thin wrapper; root fitness calls governance script directly |
| `check-module-names.mjs`                    | removed as a thin wrapper; root fitness calls governance script directly |
| `check-package-names.mjs`                   | removed as a thin wrapper; root fitness calls governance script directly |
| `mcp-chat-smoke.mjs`                        | moved to `apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs`        |
| `e2e-chat-runtime.mjs`                      | moved to `e2e/scripts/e2e-chat-runtime.mjs`                              |
| routing and LightRAG harness scripts        | moved to `e2e/scripts/routing/`                                          |
| `chat-gateway-domain-dependency-report.mjs` | moved to `apps/components/generic-sub-domain/chat-gateway/scripts/`      |
| `context-evidence-report.mjs`               | moved to `apps/web/metrix-observer/scripts/context-evidence-report.mjs`  |

Caller updates:

- `Makefile` now calls `config/build/scripts/dev-setup.sh`.
- root `package.json` now calls governance-owned fitness scripts and the
  project-structure UI-boundary checker.
- `smoke:mcp-chat` delegates to the collab-agent MCP package script.
- `e2e/specs/chat-runtime/quality.spec.ts` now calls
  `e2e/scripts/e2e-chat-runtime.mjs`.
- app-specific report commands are exposed through package-local npm scripts.

Validation completed:

```sh
test ! -e scripts
git ls-files scripts | wc -l
rg "node scripts/|bash scripts/" package.json Makefile e2e/specs config governance --line-number
bash -n config/build/scripts/dev-setup.sh
npm run fitness:ui-boundaries
node governance/governance-fitness.mjs
node governance/module-boundaries/package-naming-fitness.mjs
node governance/module-boundaries/module-naming-fitness.mjs
node e2e/scripts/routing/routing-knowledge-build.mjs --output .tmp/routing/routing-knowledge-manifest.json
node e2e/scripts/routing/routing-knowledge-query.mjs --manifest .tmp/routing/routing-knowledge-manifest.json --query routing --limit 1
npm --prefix apps/components/generic-sub-domain/chat-gateway run report:domain-dependencies
npm --prefix apps/web/metrix-observer run metrics:context-evidence
npx prettier --check package.json apps/agent/collab-agent-mcp/package.json apps/components/generic-sub-domain/chat-gateway/package.json apps/web/metrix-observer/package.json config/project-structure/module-boundary-map.mjs config/project-structure/scripts/check-ui-boundaries.mjs config/project-structure/scripts/write-feature-contracts.mjs apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs e2e/scripts/e2e-chat-runtime.mjs e2e/scripts/routing/routing-inspect.mjs e2e/scripts/routing/routing-knowledge-build.mjs e2e/scripts/routing/routing-knowledge-query.mjs e2e/scripts/routing/routing-knowledge-export-corpus.mjs e2e/scripts/routing/lightrag-write-env.mjs e2e/scripts/routing/lightrag-index-routing-corpus.mjs e2e/scripts/routing/lightrag-query-routing-corpus.mjs apps/components/generic-sub-domain/chat-gateway/scripts/chat-gateway-domain-dependency-report.mjs apps/web/metrix-observer/scripts/context-evidence-report.mjs config/build/scripts/dev-setup.sh governance/governance-fitness.mjs governance/refactor-coupling/refactor-coupling-fitness.mjs governance/refactor-coupling/refactor-coupling-report.mjs governance/module-boundaries/module-boundary-map.mjs governance/module-boundaries/module-naming-fitness.mjs governance/module-boundaries/package-naming-fitness.mjs governance/public-surfaces/feature-public-import-fitness.mjs governance/public-surfaces/feature-composition-surface-fitness.mjs governance/hexagonal-architecture/hexagonal-structure-fitness.mjs governance/hexagonal-architecture/layer-dependency-fitness.mjs governance/hexagonal-architecture/composition-boundary-fitness.mjs governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs governance/environment/env-secret-boundary-fitness.mjs governance/environment/vercel-env-ownership-fitness.mjs docs/plan/project-structure/root-scripts-cleanup-plan.md
```

Bounded follow-ups:

- `npm run fitness` now reaches `node config/ci/scripts/validate-plugin-runtime-contract.mjs --strict`
  and stops because the local `plugins/` directory is missing. This is a plugin
  runtime contract precondition, not a remaining root `scripts/` dependency.
- `npm --prefix e2e run typecheck` still fails on broader workspace/package
  resolution gaps such as `@collab/app-admin`,
  `@collab/feature-conversation/read-model`, and
  `@collab/feature-conversation/composition`, plus existing implicit `any`
  diagnostics in e2e/react specs.
- `npm run smoke:mcp-chat` reaches the new package-local smoke command but
  stops during the MCP package build because `@collab/app-tool-runtime` cannot
  be resolved in the current workspace state.

## Current Branch And Worktree

- Branch: `agent/project-structure-reorg-loop`
- Worktree:
  `/Users/judangs/project/personal/front/collab-mono-project-structure-reorg`
- Source-control posture: use the current dirty worktree as source evidence;
  do not revert unrelated user changes.
- Current plan root: `docs/plan/`
- Current reusable artifact root: `artifacts/`

## Current Root Script Inventory

Current root `scripts/` contains 19 files:

```text
scripts/chat-gateway-domain-dependency-report.mjs
scripts/check-feature-public-imports.mjs
scripts/check-hexagonal-structure.mjs
scripts/check-module-names.mjs
scripts/check-package-names.mjs
scripts/check-ui-boundaries.mjs
scripts/context-evidence-report.mjs
scripts/dev-setup.sh
scripts/e2e-chat-runtime.mjs
scripts/lightrag-index-routing-corpus.mjs
scripts/lightrag-query-routing-corpus.mjs
scripts/lightrag-write-env.mjs
scripts/mcp-chat-smoke.mjs
scripts/module-boundary-map.mjs
scripts/routing-inspect.mjs
scripts/routing-knowledge-build.mjs
scripts/routing-knowledge-export-corpus.mjs
scripts/routing-knowledge-query.mjs
scripts/write-feature-contracts.mjs
```

Line-count snapshot:

| Script                                      | Lines | Initial Classification                  |
| ------------------------------------------- | ----: | --------------------------------------- |
| `check-feature-public-imports.mjs`          |     3 | thin fitness wrapper                    |
| `check-hexagonal-structure.mjs`             |     3 | thin fitness wrapper                    |
| `check-module-names.mjs`                    |     3 | thin fitness wrapper                    |
| `check-package-names.mjs`                   |     3 | thin fitness wrapper                    |
| `write-feature-contracts.mjs`               |    38 | project-structure contract generation   |
| `lightrag-index-routing-corpus.mjs`         |    85 | routing RAG harness                     |
| `chat-gateway-domain-dependency-report.mjs` |    91 | chat-gateway analysis report            |
| `check-ui-boundaries.mjs`                   |   113 | project-structure boundary check        |
| `lightrag-query-routing-corpus.mjs`         |   136 | routing RAG harness                     |
| `module-boundary-map.mjs`                   |   191 | project-structure boundary registry     |
| `routing-knowledge-query.mjs`               |   203 | routing knowledge harness               |
| `routing-knowledge-export-corpus.mjs`       |   213 | routing RAG corpus export               |
| `dev-setup.sh`                              |   215 | local-dev setup entrypoint              |
| `routing-knowledge-build.mjs`               |   219 | routing knowledge manifest builder      |
| `lightrag-write-env.mjs`                    |   230 | LightRAG env writer                     |
| `context-evidence-report.mjs`               |   351 | metrix observer context evidence report |
| `mcp-chat-smoke.mjs`                        |   434 | collab-agent MCP chat smoke             |
| `routing-inspect.mjs`                       |   534 | conversation routing inspection harness |
| `e2e-chat-runtime.mjs`                      |   577 | e2e chat runtime scenario harness       |

## Active Caller Snapshot

Active command callers found in the current worktree:

| Caller                                   | Root Script Reference                                   | Handling                                                           |
| ---------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------ |
| `package.json`                           | `scripts/check-module-names.mjs`                        | replace with canonical fitness script or project-structure checker |
| `package.json`                           | `scripts/check-package-names.mjs`                       | replace with canonical fitness script or project-structure checker |
| `package.json`                           | `scripts/check-ui-boundaries.mjs`                       | redirect to `config/project-structure/scripts/`                    |
| `package.json`                           | `scripts/mcp-chat-smoke.mjs`                            | redirect to `apps/agent/collab-agent-mcp/scripts/`                 |
| `Makefile`                               | `scripts/dev-setup.sh`                                  | redirect to `config/build/scripts/dev-setup.sh`                    |
| `e2e/specs/chat-runtime/quality.spec.ts` | `scripts/e2e-chat-runtime.mjs`                          | redirect to `e2e/scripts/e2e-chat-runtime.mjs`                     |
| historical `docs/plan/**` records        | multiple `scripts/*.mjs` examples                       | keep only as historical text or update when command remains active |
| root script internals                    | usage/help text and child process calls to `scripts/**` | rewrite after final target paths are selected                      |

Historical planning documents may mention former `scripts/**` paths when they
are clearly execution history. They should not be used as current command
guidance after this cleanup.

## Ownership Decisions

### Local Development Setup

Script:

```text
scripts/dev-setup.sh
```

Recommended owner:

```text
config/build/scripts/dev-setup.sh
```

Reason:

- root local-dev setup belongs to build orchestration, not a generic root
  script bucket;
- `config/build/scripts/dev-setup.sh` already exists;
- `Makefile` is the current user-facing command surface for this workflow.

Required review:

- compare root `scripts/dev-setup.sh` with `config/build/scripts/dev-setup.sh`;
- preserve only currently valid behavior;
- update `Makefile` `up` and `up-redis` targets to call the config script;
- remove duplicated root script after validation.

### Project-Structure Registry And Checks

Scripts:

```text
scripts/module-boundary-map.mjs
scripts/check-ui-boundaries.mjs
scripts/write-feature-contracts.mjs
```

Recommended owner:

```text
config/project-structure/module-boundary-map.mjs
config/project-structure/scripts/check-ui-boundaries.mjs
config/project-structure/scripts/write-feature-contracts.mjs
```

Reason:

- these scripts encode repository structure decisions rather than runtime app
  behavior;
- `module-boundary-map.mjs` is a source-path registry and should be managed as
  project-structure config;
- `check-ui-boundaries.mjs` and `write-feature-contracts.mjs` depend on that
  registry.

Required rewrite:

- update `module-boundary-map.mjs` `currentPath` entries to match the current
  project-structure reorg state, including `apps/components/core-domain/**` and
  `apps/components/generic-sub-domain/**` when those are the active package
  paths;
- update relative imports after moving scripts;
- check whether generated contract output paths still belong under each
  package's `dist/contracts/`;
- update `package.json` `fitness:ui-boundaries`.

### Thin Fitness Wrappers

Scripts:

```text
scripts/check-feature-public-imports.mjs
scripts/check-hexagonal-structure.mjs
scripts/check-module-names.mjs
scripts/check-package-names.mjs
```

Recommended handling:

- remove wrappers if the imported fitness script can be called directly;
- otherwise recreate them under `config/project-structure/scripts/` only when a
  stable command alias is still valuable.

Reason:

- each wrapper is only an import of a deeper checker;
- keeping them under root `scripts/` hides the actual owner;
- direct calls make the `fitness` command easier to audit.

Required review:

- confirm the current location of the imported fitness files in the reorged
  tree;
- update `package.json` `fitness`;
- run the affected fitness commands.

### Chat Gateway Domain Report

Script:

```text
scripts/chat-gateway-domain-dependency-report.mjs
```

Recommended owner:

```text
apps/components/generic-sub-domain/chat-gateway/scripts/chat-gateway-domain-dependency-report.mjs
```

Reason:

- the script reads chat-gateway domain source and reports chat-gateway-specific
  dependency drift;
- it should live beside the package whose internals it understands.

Required rewrite:

- update `projectRoot` calculation after moving deeper into the tree;
- update the scanned source root from stale paths to the active chat-gateway
  package path;
- decide whether report output still belongs in a shared fixture directory, or
  should move to a package-owned report/output path.

### MCP Chat Smoke

Script:

```text
scripts/mcp-chat-smoke.mjs
```

Recommended owner:

```text
apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs
```

Reason:

- the script is an integration smoke for the collab-agent MCP server;
- it depends on MCP SDK transport and the MCP server entrypoint;
- `package.json` already builds `apps/agent/collab-agent-mcp` before running
  this smoke.

Required rewrite:

- update default MCP server path and relative output paths after moving;
- add a package-local npm script if useful, for example `smoke:chat`;
- update root `package.json` `smoke:mcp-chat` to call the package-local script
  or the new path;
- keep the known MCP build limitation separate from this cleanup if it is still
  caused by workspace relocation.

### E2E Chat Runtime Harness

Script:

```text
scripts/e2e-chat-runtime.mjs
```

Recommended owner:

```text
e2e/scripts/e2e-chat-runtime.mjs
```

Reason:

- the script is scenario-backed e2e behavior, not root repository automation;
- `e2e/specs/chat-runtime/quality.spec.ts` already owns the main live caller;
- `e2e/resources/` is the natural scenario input location in the current tree.

Required rewrite:

- update default scenario path to the current e2e resource file;
- update save directory defaults to `.tmp/e2e/...` or another e2e-owned output
  path;
- update the live spec command path;
- run `npm --prefix e2e run typecheck`.

### Routing Knowledge And LightRAG Harness

Scripts:

```text
scripts/routing-inspect.mjs
scripts/routing-knowledge-build.mjs
scripts/routing-knowledge-query.mjs
scripts/routing-knowledge-export-corpus.mjs
scripts/lightrag-write-env.mjs
scripts/lightrag-index-routing-corpus.mjs
scripts/lightrag-query-routing-corpus.mjs
```

Recommended owner:

```text
e2e/scripts/routing/
```

Recommended output/config surfaces:

```text
e2e/resources/
docs/plan/rag/lightrag/
.tmp/
```

Reason:

- these scripts validate routing behavior with plan/RAG evidence;
- they are harness and quality tooling, not production runtime code;
- routing scenarios already live under `e2e/resources/`;
- LightRAG local state and generated corpus should remain planning or local
  harness evidence, not root runtime source.

Required rewrite:

- replace stale `resources/plan` defaults with `docs/plan`;
- replace stale `resources/fixtures` defaults with `e2e/resources`, `.tmp`, or
  a documented docs/plan output depending on whether the output is fixture,
  generated report, or local runtime evidence;
- update child-process calls such as `node scripts/routing-knowledge-build.mjs`
  to use the new script path;
- update usage/help text;
- update historical plan commands only when they are still recommended
  current commands.

### Context Evidence Report

Script:

```text
scripts/context-evidence-report.mjs
```

Recommended owner:

```text
apps/web/metrix-observer/scripts/context-evidence-report.mjs
```

Reason:

- the script generates context evidence data consumed by the Metrix observer;
- its secondary output already targets
  `apps/web/metrix-observer/public/metrics/context-evidence-report.json`;
- observer-specific reporting should live with the observer app.

Required rewrite:

- update `projectRoot` calculation after moving;
- verify whether input fixtures still exist after the project reorg;
- move or recreate fixture inputs only if they remain current evidence;
- add an app-local npm script if this report remains part of the observer
  workflow.

## Target Directory Proposal

```text
config/project-structure/
  module-boundary-map.mjs
  scripts/
    check-ui-boundaries.mjs
    write-feature-contracts.mjs

apps/agent/collab-agent-mcp/
  scripts/
    mcp-chat-smoke.mjs

apps/components/generic-sub-domain/chat-gateway/
  scripts/
    chat-gateway-domain-dependency-report.mjs

apps/web/metrix-observer/
  scripts/
    context-evidence-report.mjs

e2e/
  scripts/
    e2e-chat-runtime.mjs
    routing/
      lightrag-index-routing-corpus.mjs
      lightrag-query-routing-corpus.mjs
      lightrag-write-env.mjs
      routing-inspect.mjs
      routing-knowledge-build.mjs
      routing-knowledge-export-corpus.mjs
      routing-knowledge-query.mjs
```

Root `scripts/` should be deleted only after all active callers and internal
child-process references point to these owned locations or have been removed.

## Slice 1: Verify Current State And Callers

Status: completed.

Purpose:

Refresh the inventory immediately before implementation, because this worktree
contains broad structure changes.

Commands:

```sh
find scripts -maxdepth 1 -type f | sort
wc -l scripts/* | sort -n
rg "node scripts/|bash scripts/|scripts/" package.json Makefile e2e apps config docs artifacts --line-number
git status --short scripts package.json Makefile e2e config apps docs artifacts
```

Acceptance criteria:

- every root script has one of: move target, replacement command, deletion
  decision;
- active callers are separated from historical plan text;
- output directories are classified as package-owned, e2e-owned, docs/plan, or
  local `.tmp`.

Stop condition:

- a script is still the only known entrypoint for required behavior and has no
  clear owner.

## Slice 2: Consolidate Local Development Setup

Status: completed.

Purpose:

Remove duplicated local-dev setup from root `scripts/`.

Steps:

- compare `scripts/dev-setup.sh` and `config/build/scripts/dev-setup.sh`;
- port any still-valid behavior into `config/build/scripts/dev-setup.sh`;
- update `Makefile` `up` and `up-redis`;
- remove `scripts/dev-setup.sh`.

Validation:

```sh
bash -n config/build/scripts/dev-setup.sh
rg "scripts/dev-setup\\.sh" Makefile docs --line-number
```

## Slice 3: Convert Project-Structure Tooling

Status: completed.

Purpose:

Move structure registry and boundary scripts into `config/project-structure/`
and remove stale path assumptions.

Steps:

- create `config/project-structure/`;
- move `module-boundary-map.mjs`;
- move `check-ui-boundaries.mjs` and `write-feature-contracts.mjs`;
- update imports to the new registry path;
- update registry paths to match the current reorged package locations;
- remove thin wrappers or replace root `fitness` calls with direct canonical
  commands.

Validation:

```sh
node --check config/project-structure/module-boundary-map.mjs
node --check config/project-structure/scripts/check-ui-boundaries.mjs
node --check config/project-structure/scripts/write-feature-contracts.mjs
npm run fitness:ui-boundaries
npm run fitness
```

If `npm run fitness` fails because broader workspace relocation is incomplete,
record the failing package/config path and verify that the failure is not caused
by a remaining root `scripts/` dependency.

## Slice 4: Move MCP And Chat Runtime Harnesses

Status: completed.

Purpose:

Put smoke and e2e runtime scripts beside the systems they validate.

Steps:

- move `mcp-chat-smoke.mjs` to `apps/agent/collab-agent-mcp/scripts/`;
- add or update the MCP package script that runs the smoke;
- move `e2e-chat-runtime.mjs` to `e2e/scripts/`;
- update `e2e/specs/chat-runtime/quality.spec.ts`;
- update root `package.json` `smoke:mcp-chat`.

Validation:

```sh
node --check apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs
node --check e2e/scripts/e2e-chat-runtime.mjs
npm --prefix e2e run typecheck
npm run smoke:mcp-chat
```

The MCP smoke may remain blocked by the known MCP build/workspace relocation
issue. If so, record it as a bounded project-structure follow-up and keep the
path migration validation separate.

## Slice 5: Convert Routing And LightRAG Harness

Status: completed.

Purpose:

Move routing/RAG scripts into e2e-owned harness tooling and align their inputs
and outputs with the current tree.

Steps:

- move routing and LightRAG scripts to `e2e/scripts/routing/`;
- update defaults from `resources/plan` to `docs/plan`;
- replace stale fixture defaults with `e2e/resources`, `.tmp`, or
  `docs/plan/rag/lightrag` according to output type;
- update internal child-process calls;
- update command examples in current plan docs;
- preserve historical command examples only when labeled as historical records.

Validation:

```sh
node --check e2e/scripts/routing/routing-knowledge-build.mjs
node --check e2e/scripts/routing/routing-knowledge-export-corpus.mjs
node --check e2e/scripts/routing/routing-knowledge-query.mjs
node --check e2e/scripts/routing/routing-inspect.mjs
node --check e2e/scripts/routing/lightrag-write-env.mjs
node --check e2e/scripts/routing/lightrag-index-routing-corpus.mjs
node --check e2e/scripts/routing/lightrag-query-routing-corpus.mjs
node e2e/scripts/routing/routing-knowledge-build.mjs --help
node e2e/scripts/routing/routing-knowledge-query.mjs --help
```

Optional live validations require a running LightRAG server and should not block
the structural cleanup.

## Slice 6: Convert App-Specific Reports

Status: completed.

Purpose:

Move package-specific report scripts into the packages that own the source and
outputs.

Steps:

- move `chat-gateway-domain-dependency-report.mjs` under the chat-gateway
  package;
- move `context-evidence-report.mjs` under the Metrix observer app;
- update `projectRoot`, input fixture, and output paths;
- add package-local npm scripts only if these reports are still current
  workflows;
- delete scripts if their input fixtures no longer exist and no current plan
  requires them.

Validation:

```sh
node --check apps/components/generic-sub-domain/chat-gateway/scripts/chat-gateway-domain-dependency-report.mjs
node --check apps/web/metrix-observer/scripts/context-evidence-report.mjs
```

When running the reports, missing historical fixtures should produce an
explicit bounded follow-up rather than silently generating partial evidence.

## Slice 7: Delete Root `scripts/`

Status: completed.

Purpose:

Remove the root `scripts/` directory after all live behavior has been either
converted, redirected, or deleted.

Preflight:

```sh
rg "node scripts/|bash scripts/|scripts/" package.json Makefile e2e apps config docs artifacts --line-number
git ls-files scripts
find scripts -maxdepth 1 -type f | sort
```

Deletion:

```sh
git rm -r scripts
```

Acceptance criteria:

```sh
test ! -e scripts
git ls-files scripts | wc -l
rg "node scripts/|bash scripts/" package.json Makefile e2e apps config docs artifacts --line-number
```

The final `rg` command should return no active command references. Historical
plan references may remain only if they are clearly labeled as former command
paths.

## Completion Criteria

This cleanup is complete when:

- every former root script has a recorded conversion, replacement, or deletion
  decision;
- root `scripts/` is removed;
- active `package.json`, `Makefile`, e2e, app, and config callers use owned
  script locations;
- stale `resources/plan` and `resources/fixtures` defaults are rewritten to the
  current tree or recorded as historical;
- validation commands pass or have bounded follow-up notes unrelated to root
  `scripts/` ownership.

## Non-Goals

- Do not rename public npm package names in this slice.
- Do not change runtime entrypoints except script command paths.
- Do not repair unrelated workspace relocation or TypeScript reference issues
  unless they directly block script ownership conversion.
- Do not move historical planning records only to remove mentions of old
  commands.
- Do not create a new root-level script directory under another generic name.
