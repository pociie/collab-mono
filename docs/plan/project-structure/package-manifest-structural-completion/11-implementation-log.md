# Implementation Log

## role

Loop Coordinator.

## scope

Record implementation work accepted by
[`10-fan-in-decision-report.md`](./10-fan-in-decision-report.md).

## execution_provenance

- execution_mode: `local_coordinator_only`
- executor: Loop Coordinator
- task_or_agent_ref: implementation slice 1
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written:
  `docs/plan/project-structure/package-manifest-structural-completion/11-implementation-log.md`
- provenance_check: coordinator edits applied after fan-in decision report

## execution_provenance_slice_2

- execution_mode: `local_coordinator_after_subagent_fan_in`
- executor: Loop Coordinator
- task_or_agent_ref: root script surface contraction slice
- started_at: 2026-07-19
- completed_at: 2026-07-19
- fan_in_source:
  `docs/plan/project-structure/package-manifest-structural-completion/10-fan-in-decision-report.md`
- files_written:
  - `package.json`
  - `Makefile`
  - `.woodpecker/ci-coverage.yml`
  - `config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs`
  - `config/cicd/scripts/reports/audit-test-coverage-readiness.mjs`
  - `config/cicd/scripts/core/run-quality.mjs`
  - `config/cicd/woodpecker/README.md`
  - `config/cicd/scripts/woodpecker/validate-woodpecker-env.mjs`
  - `config/cicd/scripts/woodpecker/verify-woodpecker-repository.mjs`
  - `config/cicd/scripts/woodpecker-secrets/validate-woodpecker-repository-secrets.mjs`
  - `config/deploy/README.md`
  - `config/deploy/targets/macbook-local.json`
  - `governance/module-boundaries/root-script-surface-fitness.mjs`
- provenance_check: accepted root-script, CI/CD caller, coverage workflow, and
  runbook findings were implemented after role packets and fan-in report were
  materialized

## execution_provenance_slice_3

- execution_mode: `local_coordinator_after_subagent_fan_in`
- executor: Loop Coordinator
- task_or_agent_ref: Dapr start ownership migration slice
- started_at: 2026-07-19
- completed_at: 2026-07-19
- fan_in_source:
  `docs/plan/project-structure/package-manifest-structural-completion/10-fan-in-decision-report.md`
- files_written:
  - `package.json`
  - `apps/infra/package.json`
  - `apps/infra/dapr/profiles/runtime-start.json`
  - `governance/module-boundaries/root-script-surface-fitness.mjs`
  - `docs/plan/project-structure/package-manifest-structural-completion/11-implementation-log.md`
  - `docs/plan/project-structure/package-manifest-structural-completion/12-validation-report.md`
- provenance_check: accepted Dapr root `start:*` ownership migration was
  implemented after root-script and CI/CD caller contraction stabilized

## execution_provenance_slice_4

- execution_mode: `local_coordinator_after_subagent_fan_in`
- executor: Loop Coordinator
- task_or_agent_ref: tool path correction prerequisite slice
- started_at: 2026-07-19
- completed_at: 2026-07-19
- fan_in_source:
  `docs/plan/project-structure/package-manifest-structural-completion/06-tool-web-e2e-contract-finding-packet.md`
- files_written:
  - `apps/tools/design-editor/scripts/*.mjs`
  - `apps/tools/agent-runtime-observer/scripts/*.mjs`
  - `apps/tools/design-editor/src/**`
  - `apps/tools/agent-runtime-observer/src/**`
  - `apps/tools/agent-runtime-observer/package.json`
  - `docs/plan/project-structure/package-manifest-structural-completion/11-implementation-log.md`
  - `docs/plan/project-structure/package-manifest-structural-completion/12-validation-report.md`
- provenance_check: accepted stale `tools/*` path correction was implemented
  before any leaf tool script alias deletion

## execution_provenance_slice_5

- execution_mode: `local_coordinator_after_subagent_fan_in`
- executor: Loop Coordinator
- task_or_agent_ref: tool script catalog grouped runner/contraction slice
- started_at: 2026-07-19
- completed_at: 2026-07-19
- fan_in_source:
  `docs/plan/project-structure/package-manifest-structural-completion/06-tool-web-e2e-contract-finding-packet.md`
- files_written:
  - `apps/tools/agent-runtime-observer/package.json`
  - `apps/tools/agent-runtime-observer/scripts/run-design-editor-task.mjs`
  - `apps/tools/agent-runtime-observer/scripts/export-design-dispatch-execution-report.mjs`
  - `apps/tools/agent-runtime-observer/scripts/validate-post-approval-execution-plan.mjs`
  - `apps/tools/agent-runtime-observer/scripts/export-next-action-report.mjs`
  - `apps/tools/agent-runtime-observer/scripts/export-source-patch-plan.mjs`
  - `apps/tools/agent-runtime-observer/src/components/design-editor/designValidationModel.ts`
  - `apps/tools/design-editor/package.json`
  - `apps/tools/design-editor/scripts/run-design-editor-task.mjs`
  - `apps/tools/design-editor/scripts/audit-figma-settings-plan-completion.mjs`
  - `apps/tools/design-editor/scripts/audit-post-apply-visual-validation-readiness.mjs`
  - `apps/tools/design-editor/scripts/prepare-figma-settings-source-apply-inputs.mjs`
  - `docs/plan/project-structure/package-manifest-structural-completion/11-implementation-log.md`
  - `docs/plan/project-structure/package-manifest-structural-completion/12-validation-report.md`
- provenance_check: accepted tool leaf script catalog contraction was
  implemented after tool path correction stabilized and active command strings
  were migrated to grouped runner entrypoints

## execution_provenance_slice_6

- execution_mode: `local_coordinator_after_subagent_fan_in`
- executor: Loop Coordinator
- task_or_agent_ref: report-only policy governance and plugin bundle docs slice
- started_at: 2026-07-19
- completed_at: 2026-07-19
- fan_in_sources:
  - `docs/plan/project-structure/package-manifest-structural-completion/07-dependency-ownership-finding-packet.md`
  - `docs/plan/project-structure/package-manifest-structural-completion/08-governance-fitness-finding-packet.md`
  - `docs/plan/project-structure/package-manifest-structural-completion/09-documentation-reference-finding-packet.md`
- files_written:
  - `governance/module-boundaries/package-manifest-policy-report.mjs`
  - `governance/governance-fitness.mjs`
  - `docs/plan/project-structure/package-manifest-structural-completion/13-package-manifest-policy-report.json`
  - `docs/plan/project-structure/package-manifest-structural-completion/13-package-manifest-policy-report.md`
  - `apps/plugins/README.md`
  - `apps/tools/design-editor/scripts/validate-source-candidates.mjs`
  - `apps/tools/design-editor/scripts/validate-source-candidate-plan.mjs`
  - `apps/tools/design-editor/scripts/validate-source-candidate-work-packets.mjs`
  - `apps/tools/design-editor/scripts/validate-source-candidate-merge-proposal.mjs`
  - `apps/tools/design-editor/scripts/validate-source-candidate-merge-apply-report.mjs`
  - `apps/tools/design-editor/scripts/validate-source-structure-artifacts.mjs`
  - `docs/plan/project-structure/package-manifest-structural-completion/11-implementation-log.md`
  - `docs/plan/project-structure/package-manifest-structural-completion/12-validation-report.md`
- provenance_check: report-only dependency/role/evidence policy was generated
  from current manifests and active source imports; plugin documentation was
  replaced with the current bundle/manifest/registry contract; grouped validate
  scripts were moved to current artifact/schema paths

## implemented_findings

### Package Manifest Policy Report Governance

- Added
  `governance/module-boundaries/package-manifest-policy-report.mjs` as a
  report-only governance script for:
  - dependency ownership candidates;
  - role-specific manifest policy rows;
  - loop evidence completeness.
- Connected the report-only policy script to `governance/governance-fitness.mjs`
  so aggregate fitness proves the report generator remains executable without
  promoting its findings to strict failures.
- Materialized
  `docs/plan/project-structure/package-manifest-structural-completion/13-package-manifest-policy-report.json`
  and
  `docs/plan/project-structure/package-manifest-structural-completion/13-package-manifest-policy-report.md`.
- Classified the previously deferred dependency decisions as report-only policy
  rows:
  - package-local `vitest` ownership;
  - React/RSC runtime-vs-build dependency field policy;
  - optional peer transport clients;
  - virtual plugin aliases;
  - `config/cicd` script transport ownership under the private `@collab/config`
    facade.
- Confirmed all 26 workspace manifests pass the current role-policy report rows.
- Confirmed evidence packets `00` through `12` are materialized and include
  execution provenance.

### Plugin Bundle README Modernization

- Replaced `apps/plugins/README.md` with a current plugin bundle reference.
- Removed obsolete `apps/services/*/rsc`, old `plugins/*` package path, and
  planned-phase examples that conflicted with the current project structure.
- Documented the current source of truth:
  - `apps/plugins/<plugin-id>/manifest.ts`;
  - runtime RSC registries under `apps/components/generic-sub-domain/**`;
  - plugin runtime contract validation under
    `config/cicd/scripts/reports/validate-plugin-runtime-contract.mjs`.
- Clarified that plugin bundles are not npm workspaces and virtual aliases such
  as `@collab/plugin-document-viewer` remain build-time aliases until a
  dedicated plugin package policy is adopted.

### Design Editor Validate Artifact Path Modernization

- Updated package-local `@collab/tool-design-editor` validate scripts to read
  current artifact and schema locations:
  - artifacts:
    `.collab.artifact/tools/design-editor/runs/<run-id>/...`;
  - schemas: `docs/plan/design/editor-model/...`.
- Verified all grouped `validate` tasks now dispatch through the contracted
  package script and pass against current artifacts.

### Tool Script Catalog Grouped Runner Contraction

- Added `apps/tools/agent-runtime-observer/scripts/run-design-editor-task.mjs`
  as the package-local dispatcher for design-editor integration tasks owned by
  `@collab/tool-agent-runtime-observer`.
- Contracted `@collab/tool-agent-runtime-observer` `package.json` from many
  `design-editor:*` leaf scripts to a single grouped `design-editor` script.
- Added `apps/tools/design-editor/scripts/run-design-editor-task.mjs` as the
  package-local dispatcher for `smoke`, `prepare`, `audit`, and `validate`
  task groups owned by `@collab/tool-design-editor`.
- Contracted `@collab/tool-design-editor` `package.json` from many
  `smoke:*`, `prepare:*`, `audit:*`, and `validate:*` leaf scripts to grouped
  `smoke`, `prepare`, `audit`, and `validate` scripts.
- Migrated active command strings emitted from tool scripts and UI model source
  from leaf command examples such as:

```sh
npm --workspace @collab/tool-agent-runtime-observer run design-editor:export-run
npm --workspace @collab/tool-design-editor run smoke:shell
```

to grouped runner examples such as:

```sh
npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-run
npm --workspace @collab/tool-design-editor run smoke -- shell
```

- Preserved leaf task execution behavior inside package-owned runners while
  reducing manifest script catalogs to role-level public entrypoints.

### Tool Source Path Correction

- Corrected `apps/tools/*/scripts/*.mjs` repo-root resolution from
  `path.resolve(scriptDir, '../../..')` to
  `path.resolve(scriptDir, '../../../..')` so scripts resolve the repository
  root from their current `apps/tools/*/scripts` location.
- Updated active tool source/script path strings from old top-level
  `tools/agent-runtime-observer` and `tools/design-editor` paths to current
  `apps/tools/agent-runtime-observer` and `apps/tools/design-editor` paths.
- Updated active tool command strings from `npm --prefix tools/...` to
  workspace command form where they are emitted from source/tool scripts.
- Updated `@collab/tool-agent-runtime-observer`
  `design-editor:validate-source-structure-artifacts` to call
  `@collab/tool-design-editor` through `npm --workspace` instead of
  path-relative `../design-editor`.
- Kept existing leaf tool script aliases for compatibility in this slice; the
  grouped runner/catalog contraction remains a separate follow-up.

### Dapr Start Ownership Migration

- Added `apps/infra/dapr/profiles/runtime-start.json` as the runtime start
  profile for Dapr-managed operator starts.
- Moved Dapr command composition for `reporting`, `provenance`, `chat`, and
  `board` out of root `package.json` and into `@collab/app-infra` scripts.
- Added package-local `@collab/app-infra` start scripts:
  - `start:reporting`;
  - `start:provenance`;
  - `start:chat`;
  - `start:board`;
  - `start:admin`;
  - `start:plugin-catalog`;
  - `dapr:runtime`.
- Preserved root `start:*` operator aliases as stable entrypoints, but changed
  them to delegate to `@collab/app-infra`.
- Updated `root-script-surface-fitness.mjs` so root `start:*` aliases fail if
  they embed direct `dapr run` command composition instead of delegating to
  app-infra.

### Root Script Surface Contraction

- Contracted root `package.json` scripts to structural public entrypoints:
  - `fitness`;
  - `fitness:package-manifest`;
  - `fitness:script-surface`;
  - `ci:validate`;
  - `deploy:validate`;
  - runtime app `dev:*`, `build:*`, `serve:*`, and `start:*` aliases for the
    current package names.
- Removed root implementation-detail aliases for:
  - provider/operator commands such as `ci:woodpecker:*`, `ci:github:*`, and
    `vercel:env:*`;
  - profile-specific smoke/report commands such as broad `ci:audit-*` and
    `ci:*:report` variants;
  - task-context-specific aliases such as `observer:visual-audit`,
    `chat:cli`, and `smoke:mcp-chat`;
  - governance detail aliases that should remain under `governance/**` owner
    scripts.
- Updated
  `governance/module-boundaries/root-script-surface-fitness.mjs` so the reduced
  root script contract is enforced instead of merely documented.

### CI/CD And Deploy Caller Migration

- Migrated Makefile CI/CD diagnostic targets to call owning scripts under
  `config/cicd/**` and `config/deploy/**` directly instead of re-entering
  removed root aliases.
- Migrated `.woodpecker/ci-coverage.yml` from root `ci:coverage` to the coverage
  readiness owner script:

```sh
node config/cicd/scripts/reports/audit-test-coverage-readiness.mjs --require-coverage-gate --strict
```

- Updated `config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs` to
  expect the owner-script coverage command in the Woodpecker workflow.
- Updated `config/cicd/scripts/reports/audit-test-coverage-readiness.mjs` so
  coverage readiness no longer requires a root `ci:coverage` compatibility
  alias.
- Updated `config/cicd/scripts/core/run-quality.mjs` so the quality workflow
  validates Woodpecker workflow and required-check contracts through owner
  scripts instead of the removed `ci:validate-woodpecker` alias.
- Migrated `config/deploy/targets/macbook-local.json` `web-only` smoke from
  root `smoke:mcp-chat` to the package-local
  `@collab/artifact-collab-agent-mcp` `smoke:chat` script.

### Active Runbook Cleanup

- Updated active Woodpecker and deploy runbooks to show direct owner-script
  commands for Vercel gateway/env checks, Woodpecker env validation, secret sync
  dry runs, local agents, and deploy target validation.
- Removed stale `-- --flag` pass-through syntax from direct `node ...` runbook
  commands and script warning messages.

### Manifest Dependency Ownership

- Added `reflect-metadata` to
  `apps/components/generic-sub-domain/reporting/package.json` runtime
  dependencies because reporting runtime files import it directly.

### Public Supporting Package Facade

- Normalized `apps/components/supporting-domain/design-tooling/package.json`
  as a built public facade:
  - added `main: ./dist/index.js`;
  - added `types: ./dist/index.d.ts`;
  - changed source `.ts` exports to object exports with `import` and `types`
    pointing at `dist`.

### Runtime App Classification Evidence

- Updated
  `docs/plan/project-structure/package-manifest-structural-completion/01-shared-package-manifest-inventory.md`
  to classify `@collab/app-plugin-catalog` as a private
  `runtime_process_app_exception` for this run.
- Added a classification note that the reusable plugin catalog API remains
  `@collab/service-plugin-catalog`.

### Active Documentation And Source-Adjacent Cleanup

- Updated `apps/components/generic-sub-domain/board/README.md` prose from
  stale `team-api` wording to current admin team runtime wording.
- Updated the source-adjacent comment in
  `apps/components/generic-sub-domain/plugin-catalog/adapters/outbound/personal-settings/personal-settings-plugin-adapter.ts`
  away from old `apps/services/team-api` internals.
- Added a historical architecture notice to `apps/plugins/README.md` because it
  still contains old `apps/services/*/rsc` examples and is not the current
  source-of-truth for package paths.

### Lockfile

- Refreshed `package-lock.json` with:

```sh
npm install --package-lock-only --ignore-scripts
```

## intentionally_not_implemented

No accepted package-manifest structural completion finding remains
unimplemented in this execution log.

The following items are intentionally kept as future policy hardening rather
than strict failures:

- package-local `vitest` ownership;
- React/RSC runtime-vs-build dependency field policy;
- optional peer transport client policy;
- virtual plugin alias packaging policy;
- strict promotion of role-policy and evidence-completeness reports.

## residual_risk

- `apps/plugins/README.md` remains historical but not fully modernized.
- Root script surface is now contracted and runtime `start:*` aliases delegate
  to app-infra, but full runtime profile smoke was not executed because it would
  start long-running Dapr processes.
- Design-editor grouped `validate` tasks now use current artifact/schema paths,
  but other historical design-editor smoke/export scripts may still contain
  `resources/...` examples that should be handled only when those workflows are
  reactivated.
- Test tooling ownership, RSC dependency classification, optional peer
  transport policy, and virtual plugin package policy remain report-only until
  the repository chooses strict rules.
