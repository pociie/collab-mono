# Project Structure Reorg Inventory

## Purpose

This document records the first source-evidence inventory for the project
structure reorganization loop. It is a plan artifact, not reusable governance.

## Branch Operation Contract

- Base branch: `origin/main`
- Work branch: `agent/project-structure-reorg-loop`
- Source-control mode: `new_worktree_from_remote_base`
- Worktree path: `/Users/judangs/project/personal/front/collab-mono-project-structure-reorg`
- Branch scope: project-structure loop package, registry registration, and
  first inventory or target-layout plan documents only
- PR target: `main`
- Update policy: merge `origin/main` into a published branch; do not rebase
  without explicit approval
- Commit policy: split by reviewable meaning when implementation slices begin
- Required checks: loop package fitness, markdown link checks, and relevant
  repository validation for later code moves
- PR evidence: plan refs, changed artifacts, validation commands,
  compatibility status, residual risk
- Merge policy: PR merge only; no direct push to `main`
- Post-merge: no runtime deployment expected for this artifact-only slice

## Source Evidence Snapshot

Snapshot date: 2026-07-18.

The worktree was created from the latest fetched `origin/main`, currently at
merge commit `de097f5`.

The base checkout at `/Users/judangs/project/personal/front/collab-mono` had
unrelated dirty files, so this slice uses an isolated worktree.

## Current Workspace Roots

Root `package.json` declares these npm workspaces:

```text
config
shared
core-domain/agent-runtime
core-domain/conversation
core-domain/team-collaboration
core-domain/workspace
generic-sub-domain/reporting
generic-sub-domain/provenance
generic-sub-domain/plugin-catalog
e2e
apps/components/admin
apps/components/report
apps/components/provenance
apps/components/chat-gateway
apps/components/display-system
apps/components/design-preview
apps/components/tool-runtime
apps/components/design-tooling
apps/components/board
apps/components/plugin-catalog
apps/infra
apps/web/shared
apps/web/react
tools/agent-runtime-observer
tools/design-editor
```

## Package Name Snapshot

```text
apps/components/admin | @collab/app-admin
apps/components/board | @collab/app-board
apps/components/chat-gateway | @collab/app-chat-gateway
apps/components/design-preview | @collab/app-design-preview
apps/components/design-tooling | @collab/app-design-tooling
apps/components/display-system | @collab/app-display-system
apps/components/plugin-catalog | @collab/app-plugin-catalog
apps/components/provenance | @collab/app-provenance
apps/components/report | @collab/app-report
apps/components/tool-runtime | @collab/app-tool-runtime
apps/infra | @collab/app-infra
apps/web/live-design-sync | @collab/live-design-sync
apps/web/metrix-observer | @collab/app-metrix-observer
apps/web/react | @collab/app-web
apps/web/shared | @collab/web-shared
core-domain/agent-runtime | @collab/feature-agent-runtime
core-domain/conversation | @collab/feature-conversation
core-domain/team-collaboration | @collab/feature-team-collaboration
core-domain/workspace | @collab/feature-workspace-model
generic-sub-domain/plugin-catalog | @collab/service-plugin-catalog
generic-sub-domain/provenance | @collab/service-provenance
generic-sub-domain/reporting | @collab/service-reporting
shared | @collab/engine
tools/agent-runtime-observer | @collab/tool-agent-runtime-observer
tools/design-editor | @collab/tool-design-editor
```

## Source Directory Roles

Current main uses these source-root roles:

```text
apps/                  application runtimes and web apps
apps/components/       backend/component runtimes
apps/web/              frontend web apps and web-shared package
apps/infra/            app runtime infrastructure
core-domain/           core feature/domain packages
generic-sub-domain/    reusable service-subdomain packages
shared/                shared engine package and internal libraries
tools/                 developer or observer tools
artifacts/             generated or managed runtime artifacts and MCP packages
config/                repository build, CI, deploy, lint, formatting config
e2e/                   end-to-end package, specs, scripts, and fixtures
resources/             plans, reusable artifact packages, skills, fixtures
```

The latest `origin/main` snapshot does not contain top-level `core/` or
`services/` directories.

## TypeScript Project Reference Snapshot

Root `tsconfig.json` references:

```text
./shared
./core-domain/agent-runtime
./core-domain/conversation
./core-domain/team-collaboration
./core-domain/workspace
./generic-sub-domain/reporting
./generic-sub-domain/provenance
./generic-sub-domain/plugin-catalog
./apps/infra
./apps/components/report
./apps/components/provenance
./apps/components/chat-gateway
./apps/components/design-preview
./apps/components/tool-runtime
./apps/components/design-tooling
./apps/components/admin
./apps/components/board
./apps/components/plugin-catalog
```

Not every workspace is referenced by root `tsconfig.json`. Web apps, tools,
`e2e`, `config`, `apps/components/display-system`, and `apps/web/shared` have
their own package or app configuration and should be reviewed before changing
reference policy.

## Initial Drift Signals

- Workspace roots and TypeScript root references are not a one-to-one list.
- Admin and board runtime apps now align package vocabulary with their component
  paths: `@collab/app-admin` and `@collab/app-board`.
- `generic-sub-domain/*` package names use `@collab/service-*`, so the directory
  role and package role need an explicit decision before any rename.
- `apps/web/live-design-sync` and `apps/web/metrix-observer` have package
  manifests but are not root workspaces in the current `package.json` snapshot.
- Import graph output shows broad `@collab/*` usage across apps, tools, domain
  packages, and shared web code, so public export compatibility must be handled
  before file moves.

## First Slice Decision

This branch remains artifact-only.

The first implementation slice after this branch should choose one of:

- align package path vocabulary for `apps/components/admin` and
  `apps/components/board` without changing public package names;
- decide whether non-workspace web app package manifests should become
  workspaces or remain local packages;
- compare root TypeScript references with workspace roots and document the
  intended reference policy;
- audit `@collab/*` imports for deep import or public facade drift before any
  source relocation.

Do not start broad source movement until one of those decisions is selected.

## Reproduction Commands

```sh
git status --short --branch
git worktree list
node -e "const p=require('./package.json'); console.log(p.workspaces.join('\n'))"
find apps core-domain generic-sub-domain shared tools artifacts config e2e -maxdepth 2 -type d | sort
find apps core-domain generic-sub-domain shared tools -maxdepth 3 -name package.json -print | sort
find apps core-domain generic-sub-domain shared tools -maxdepth 3 -name tsconfig.json -print | sort
rg "from ['\"]@collab/|import .*['\"]@collab/" apps core-domain generic-sub-domain shared tools -g '*.{ts,tsx,mts,cts}' --count-matches
```
