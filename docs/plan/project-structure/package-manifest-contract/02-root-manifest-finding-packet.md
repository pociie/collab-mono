# Root Manifest Finding Packet

## role

root-manifest-architect

## scope

Review the root `package.json` as the repository operation contract, with focus
on whether it structurally expresses repository operation and whether more root
script contraction is needed.

## execution_provenance

- execution_mode: codex_subagent
- executor: root-manifest-architect
- task_or_agent_ref: `multi_agent_v1` agent
  `019f79e6-49f1-7943-b4a1-32b5c9380f14`
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written: subagent returned packet content; coordinator materialized
  `docs/plan/project-structure/package-manifest-contract/02-root-manifest-finding-packet.md`
- provenance_check: wait_agent completed

## evidence_inspected

- `docs/plan/project-structure/package-manifest-contract-loop-plan.md`
- `docs/plan/project-structure/package-manifest-contract/01-shared-manifest-inventory.md`
- `artifacts/agents/project-structure/agents/root-manifest-architect.yaml`
- `package.json`
- `Makefile`
- `governance/module-boundaries/root-script-surface-fitness.mjs`
- `governance/module-boundaries/package-manifest-fitness.mjs`

## accepted_findings

- Root `package.json` structurally expresses a repository-level operation
  contract: identity and toolchain fields come first, followed by workspace
  graph, public scripts, root dev toolchain, overrides, and pinned package
  manager.
- Root manifest is correctly private and owns no `dependencies`,
  `peerDependencies`, or `optionalDependencies`; runtime dependencies remain
  delegated to workspace manifests.
- Root scripts begin with the expected stable operator prefix: `build`,
  `typecheck`, `test`, `lint`, `lint:fix`, `format`, `format:check`, and
  `fitness`.
- Workspace graph ownership is explicit in root `workspaces`; Wave 0 inventory
  found 26 workspace manifests with matching lockfile workspace and link
  entries.
- Current root runtime aliases use active package vocabulary for `admin`,
  `board`, `chat`, `reporting`, `provenance`, `plugin-catalog`, and `web`.
- Stale compatibility aliases for `team`, `workspace`, and `plugin-settings`
  are absent from root package scripts and Makefile operator targets.
- `Makefile` mostly acts as an ergonomic shell over root npm contracts rather
  than a second independent script catalog.
- `root-script-surface-fitness.mjs` already prevents known implementation-detail
  aliases from returning, including report-path CI variants, stale CI paths,
  stale runtime aliases, plugin-settings aliases, and removed governance detail
  aliases.
- `package-manifest-fitness.mjs` enforces the important root manifest structure:
  field order, core script prefix, privacy, package manager pin, workspace
  coverage, lockfile shape, and absence of root runtime dependency fields.

## rejected_findings

- Do not contract the root script surface merely because the script count is
  high. Many current scripts are named public operator contracts for CI/CD,
  deploy validation, local smoke, Woodpecker, Vercel env, runtime start/serve,
  and governance entrypoints.
- Do not remove `dev:*`, `build:*`, `serve:*`, or `start:*` runtime aliases
  without first proving no Makefile, CI, deploy, local smoke, operations doc, or
  operator workflow calls them.
- Do not reintroduce `team-api`, `workspace-api`, or `plugin-settings` package
  aliases as compatibility shims.
- Do not move root `devDependencies` into workspaces as part of this slice;
  they currently represent shared repository toolchain ownership.

## unresolved_decisions

- Whether the broad CI/Woodpecker/Vercel script surface should remain in root as
  stable public operator API, or be reduced behind fewer owning module
  entrypoints such as `config/cicd` runners.
- Whether Makefile should continue exposing most CI/CD shortcuts, or contract to
  only the highest-frequency local operator commands.
- Whether root should keep representative runtime aliases for every active app
  and service, or limit root aliases to composed local environments and require
  workspace-local commands for individual package operation.
- Whether future fitness should encode a maximum allowed root script taxonomy,
  not just known forbidden aliases and allowlisted CI/Vercel names.

## validation_refs

Previously relevant checks recorded by the plan and inventory:

```sh
npm run fitness:package-manifest
npm run fitness:script-surface
npm run fitness
npm run ci:validate-woodpecker
npm run deploy:validate-target
```

Read-only review inspected the fitness implementations but did not rerun
validation commands.

## residual_risk

- The current root script surface is contract-shaped but still large; future
  drift can occur through newly allowlisted CI or runtime aliases unless each
  addition is tied to a documented operator caller.
- Contraction decisions need caller evidence from CI, deploy scripts, operations
  docs, and local workflows before any script is removed.
- Current worktree has modified or untracked manifest-governance files; later
  implementation slices must preserve prior/user changes and avoid unrelated
  reversions.
