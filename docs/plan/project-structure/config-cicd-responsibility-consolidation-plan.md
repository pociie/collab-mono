# Config CI/CD Responsibility Consolidation Plan

Status: completed ownership-consolidation evidence for `config/cicd/**`.
Current root command ownership is defined by
`docs/plan/project-structure/root-package-script-surface-loop-plan.md`; any
profile-specific report alias, deploy report validation alias, cutover command,
or `config/ci/**` path retained below is historical planning context unless it
is repeated by current `config/cicd/**` or `config/deploy/**` documentation.

## Purpose

This plan defines the follow-up work for removing the redundant `config/ci/**`
surface and consolidating CI/CD and deploy responsibilities into the repository
structure that already exists.

The previous config reorganization work introduced `config/cicd/**` as the
canonical CI/CD script surface while keeping `config/ci/scripts/**` compatibility
wrappers. That compatibility layer now creates more ambiguity than value inside
this repository. The goal of this plan is to remove that intermediate layer,
move remaining CI/CD-owned files under `config/cicd/**`, and make ownership
clear from the directory layout itself.

## Target Ownership

Use these ownership rules as the source of truth for this cleanup.

| Area                   | Owner Path                     | Responsibility                                                                                                                     |
| ---------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| CI/CD scripts          | `config/cicd/scripts/**`       | CI command runners, local smoke orchestration, Woodpecker, Vercel, remote cache, security evidence, reports, and report validation |
| CI/CD path contract    | `config/cicd/script-paths.mjs` | Canonical script, manifest, local optional path, and generated report paths                                                        |
| CI/CD env defaults     | `config/cicd/env/**`           | Committed non-secret defaults used by CI/CD and local smoke/deploy flows                                                           |
| CI/CD secret manifests | `config/cicd/secrets/**`       | Secret declaration contracts without secret values                                                                                 |
| Woodpecker operation   | `config/cicd/woodpecker/**`    | Woodpecker compose, required checks, schemas, operator setup docs, and env examples                                                |
| Deploy targets         | `config/deploy/targets/**`     | Non-secret deployment target descriptors                                                                                           |
| Deploy scripts         | `config/deploy/scripts/**`     | Deployment execution and deployment report validation                                                                              |
| Vercel env manifest    | `config/vercel/**`             | Vercel project env manifest and schema until a dedicated Vercel config slice moves it                                              |

`config/ci/**` should not remain as a long-term owner. New code must not import
from it, command definitions must not execute it, and documentation must not
present it as the preferred path.

## Target Shape

```text
config/
  cicd/
    env/
      dapr-smoke.env
      develop.env
    script-paths.mjs
    scripts/
      core/
      local-smoke/
      remote-cache/
      report-validation/
      reports/
      security-evidence/
      vercel/
      woodpecker/
      woodpecker-secrets/
    secrets/
      woodpecker.repository-secrets.manifest.json
    woodpecker/
      README.md
      docker-compose.yml
      required-checks.json
      required-checks.schema.json
      woodpecker.env.example

  deploy/
    README.md
    scripts/
      deploy-local-runtime.mjs
      validate-local-deploy-report.mjs
      validate-target.mjs
    targets/
      macbook-local.json

  vercel/
    env.manifest.json
    env.manifest.schema.json
```

`.woodpecker/**` stays at the repository root because Woodpecker workflow
discovery depends on that location.

## Current Problems To Resolve

The current tree still has overlapping responsibilities:

- `config/ci/scripts/*.mjs` contains compatibility wrappers for scripts that
  already live under `config/cicd/scripts/**` or `config/deploy/scripts/**`.
- `config/ci/env/**`, `config/ci/secrets/**`, and `config/ci/woodpecker/**`
  are CI/CD-owned but sit outside the canonical `config/cicd/**` owner.
- deploy target descriptors still call `config/ci/scripts/**` entrypoints in
  smoke and readiness commands.
- deploy implementation scripts can still import shared runtime helpers through
  `config/ci/scripts/**` instead of through the canonical `config/cicd/**`
  implementation path.
- Vercel env manifest consumers and Woodpecker documentation still mention
  legacy `config/ci/scripts/**` paths.
- governance currently validates the compatibility relationship, but the desired
  rule is now stricter: the compatibility layer should disappear.

## Task-Context Coupling Cleanup

The consolidation should also remove CI/CD scripts and documentation that are
strongly coupled to a completed migration, one-off recovery, or operator task.
Moving those files into `config/cicd/**` without reclassifying them would keep
the directory shape cleaner while preserving the underlying responsibility
overlap.

Use this classification during Slice 1.

| Candidate                                                                          | Current Role                                                                                      | Cleanup Direction                                                                                                                                          |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config/cicd/scripts/reports/audit-github-actions-migration.mjs`                   | Audits the temporary GitHub Actions to Woodpecker migration state                                 | Retire after `.github/workflows/**` is absent and Woodpecker is the only CI owner; remove npm aliases such as `ci:audit-github-actions-migration*`         |
| `config/cicd/scripts/reports/verify-cicd-cutover-readiness.mjs`                    | Aggregates one-time cutover blockers across Woodpecker, Vercel, GitHub, coverage, and local smoke | Replace with durable focused validations, or keep only outside the active CI/CD script surface as historical cutover evidence                              |
| `config/cicd/scripts/vercel/repair-woodpecker-gateway.mjs`                         | Repairs a specific Vercel gateway plus Cloudflare quick tunnel setup                              | Reclassify as an operator runbook tool or remove if the gateway no longer needs automated quick-tunnel repair                                              |
| `config/cicd/scripts/vercel/prepare-vercel-env-registration.mjs`                   | Generates/applies initial Vercel env registration commands                                        | Keep only if env registration remains a repeated operator workflow; otherwise archive as setup documentation and keep `validate`/`audit` as durable checks |
| `config/cicd/scripts/remote-cache/sync-turborepo-remote-cache-secrets.mjs`         | Compatibility-style alias into Woodpecker secret sync                                             | Remove or fold into `woodpecker-secrets` commands once `ci:woodpecker:sync-turbo-secrets` is retired                                                       |
| `config/cicd/scripts/woodpecker-secrets/sync-woodpecker-repository-secrets.mjs`    | Local direct Woodpecker secret mutation fallback                                                  | Keep only if local direct sync is an accepted operator path; otherwise prefer the Vercel-backed trigger and remove the local fallback                      |
| `config/cicd/scripts/woodpecker-secrets/trigger-vercel-woodpecker-secret-sync.mjs` | Triggers the Vercel operator endpoint for Woodpecker secrets                                      | Keep if Vercel is the durable secret-source bridge; otherwise move to operator tooling outside the pipeline path                                           |
| `docs/plan/cicd/*recovery*` and cutover-heavy plan sections                        | Records incident recovery and staged migration decisions                                          | Keep as historical plans only if they are not referenced by active operator docs; otherwise condense into current runbooks or delete stale instructions    |

Do not remove broad CI evidence tools solely because they were introduced during
the migration. For example, `run-quality`, `run-typecheck`, `run-test`,
`run-build`, `validate-woodpecker-workflows`, `validate-woodpecker-required-checks`,
`validate-vercel-env-manifest`, `audit-vercel-env`, and target validation are
durable responsibilities as long as the project still uses those providers or
checks.

Retirement criteria:

- the script is not called from `.woodpecker/**`;
- the script is not required by root `npm` aliases that represent durable user
  workflows;
- the script validates a completed migration rather than an ongoing invariant;
- the script encodes one concrete host, tunnel, branch, or recovery scenario
  instead of a reusable provider or target contract;
- the remaining useful content can be represented as documentation, a focused
  validator, or an operator runbook outside the active CI/CD pipeline surface.

## Execution Principles

- Do not add new compatibility wrappers.
- Do not keep `config/ci/scripts/**` as a supported repo-internal command
  surface.
- Move committed non-secret files with their owning concern.
- Do not move ignored local secret values automatically. If
  `config/ci/woodpecker/woodpecker.env` exists locally, document the new expected
  location instead of copying secret values in a scripted migration.
- Keep root npm aliases stable when they represent user-facing commands, but
  retarget them to canonical paths.
- Keep `.woodpecker/**` stable, but make workflow commands call canonical paths
  or npm aliases only.
- Prefer path contract imports over hardcoded paths in scripts that already use
  shared config contracts.
- Treat task-context cleanup as part of the same consolidation. Do not keep
  migration, cutover, or recovery scripts in `config/cicd/scripts/**` unless
  they still protect an ongoing CI/CD invariant.

## Slice 1: Reference Inventory

Status: complete.

Tasks:

- collect all source references to `config/ci`:

```sh
rg -n "config/ci" .
```

- classify each reference as one of:
  - execution command;
  - JavaScript import;
  - manifest consumer path;
  - documentation;
  - fixture/generated evidence;
  - historical plan text.
- collect task-context-coupled CI/CD scripts and docs:

```sh
rg -n "cutover|migration|recovery|repair|quick tunnel|bootstrap|sync" \
  config/cicd config/deploy docs/plan/cicd docs/plan/project-structure
```

- classify each task-context candidate as:
  - durable pipeline invariant;
  - operator runbook/tool;
  - historical plan/evidence;
  - deletion candidate.
- decide whether fixture or generated evidence files should be regenerated,
  updated, or excluded from the cleanup.

Exit criteria:

- every source reference to `config/ci` has an owner and a planned disposition;
- no command/import reference is left unclassified;
- every task-context-coupled CI/CD script has a keep, move, archive, or delete
  decision.

## Slice 2: Move Remaining CI/CD-Owned Files

Status: complete.

Tasks:

- move committed env defaults:

```text
config/ci/env/develop.env -> config/cicd/env/develop.env
config/ci/env/dapr-smoke.env -> config/cicd/env/dapr-smoke.env
```

- move committed secret manifest:

```text
config/ci/secrets/woodpecker.repository-secrets.manifest.json
  -> config/cicd/secrets/woodpecker.repository-secrets.manifest.json
```

- move Woodpecker operation files:

```text
config/ci/woodpecker/README.md -> config/cicd/woodpecker/README.md
config/ci/woodpecker/docker-compose.yml -> config/cicd/woodpecker/docker-compose.yml
config/ci/woodpecker/required-checks.json -> config/cicd/woodpecker/required-checks.json
config/ci/woodpecker/required-checks.schema.json -> config/cicd/woodpecker/required-checks.schema.json
config/ci/woodpecker/woodpecker.env.example -> config/cicd/woodpecker/woodpecker.env.example
```

- do not move local ignored `woodpecker.env` values as part of this repository
  change. Update docs to point operators at
  `config/cicd/woodpecker/woodpecker.env`.

Exit criteria:

- committed CI/CD env, secret manifest, and Woodpecker operation files are under
  `config/cicd/**`;
- old committed files under `config/ci/env/**`, `config/ci/secrets/**`, and
  `config/ci/woodpecker/**` are gone.

## Slice 3: Simplify The CI/CD Path Contract

Status: complete.

Tasks:

- remove compatibility-specific exports from `config/cicd/script-paths.mjs`:
  - `ciScriptRoot`;
  - `ciScript`;
  - `cicdCompatibilityScripts`;
  - compatibility paths from `collectCicdContractPaths()`.
- update manifest and local path exports to the new owner paths:
  - `config/cicd/env/develop.env`;
  - `config/cicd/env/dapr-smoke.env`;
  - `config/cicd/secrets/woodpecker.repository-secrets.manifest.json`;
  - `config/cicd/woodpecker/required-checks.json`;
  - `config/cicd/woodpecker/required-checks.schema.json`;
  - `config/cicd/woodpecker/docker-compose.yml`;
  - `config/cicd/woodpecker/woodpecker.env.example`;
  - `config/cicd/woodpecker/woodpecker.env`.
- rename path keys that still encode the old owner when practical. For example,
  prefer `cicdDevelopEnv` over `ciDevelopEnv`.

Exit criteria:

- the path contract exports only canonical paths;
- `node --check config/cicd/script-paths.mjs` passes;
- no governance script imports `cicdCompatibilityScripts`.

## Slice 4: Retarget Commands And Imports

Status: complete.

Tasks:

- update `package.json` scripts so all CI/CD commands call
  `config/cicd/scripts/**` or `config/deploy/scripts/**`.
- update `.woodpecker/**` workflows so all direct script calls use canonical
  paths or npm aliases.
- update `config/deploy/targets/*.json` command arrays:
  - `config/ci/scripts/assert-http-response.mjs` ->
    `config/cicd/scripts/core/assert-http-response.mjs`;
  - `config/ci/scripts/run-dapr-smoke.mjs` ->
    `config/cicd/scripts/local-smoke/run-dapr-smoke.mjs`;
  - `config/ci/scripts/stop-local-services.mjs` ->
    `config/cicd/scripts/local-smoke/stop-local-services.mjs`.
- update deploy target env paths:
  - `config/ci/env/develop.env` -> `config/cicd/env/develop.env`;
  - `config/ci/env/dapr-smoke.env` -> `config/cicd/env/dapr-smoke.env`;
  - `config/ci/woodpecker/woodpecker.env` ->
    `config/cicd/woodpecker/woodpecker.env`.
- update deploy implementation imports so they do not route through
  `config/ci/scripts/**`.
- update Vercel manifest consumers that point at old script paths.

Exit criteria:

- source command definitions and imports no longer reference `config/ci`;
- deploy target validation passes with canonical command paths.

## Slice 5: Remove `config/ci/scripts`

Status: complete.

Tasks:

- delete `config/ci/scripts/*.mjs` compatibility wrappers after all command and
  import references have moved.
- delete the empty `config/ci/scripts` directory.
- delete `config/ci/README.md` after replacing its useful content with
  `config/cicd/README.md` or the moved Woodpecker README.

Exit criteria:

- `config/ci/scripts` does not exist;
- no source code, manifest, or command definition depends on a deleted wrapper.

## Slice 6: Documentation Cleanup

Status: complete for current operator docs; historical plan references remain as archival context.

Tasks:

- add or update `config/cicd/README.md` to document the canonical CI/CD owner.
- update moved `config/cicd/woodpecker/README.md` command examples.
- update `config/deploy/README.md` to reference `config/cicd/env/**` for
  non-secret env defaults.
- update project-structure plans and governance docs that describe
  `config/ci/**` as an active owner.
- remove or archive current-doc references to completed migration and recovery
  tasks, especially GitHub Actions cutover instructions and one-off Woodpecker
  gateway recovery notes.
- preserve historical context only where the file is explicitly a retrospective
  or migration record.

Exit criteria:

- current operator docs present `config/cicd/**` and `config/deploy/**` as the
  active owner paths;
- current docs do not instruct users to call `config/ci/scripts/**`;
- current docs distinguish durable CI/CD operations from historical migration or
  recovery notes.

## Slice 7: Governance Guardrails

Status: complete.

Tasks:

- update `governance/config/config-script-ownership-fitness.mjs` from
  compatibility validation to consolidation validation.
- fail when `config/ci/scripts` exists.
- fail when source command surfaces reference `config/ci/scripts/**`.
- fail when deploy scripts import from `config/ci/**`.
- fail when `config/cicd/script-paths.mjs` exports missing paths.
- decide whether to fail on any remaining `config/ci` reference or allow a
  narrow historical-doc exception list.
- update governance catalog entries that currently describe compatibility
  wrappers as expected.

Exit criteria:

- `npm run fitness:config-script-ownership` protects the consolidated target
  shape;
- a new `config/ci/scripts/*.mjs` file causes fitness to fail.

## Slice 8: Final Cleanup And Verification

Status: complete for required validation; provider/local smoke checks remain optional.

Tasks:

- remove empty `config/ci/**` directories from the committed tree.
- run a final source search:

```sh
rg -n "config/ci" .
```

- classify any remaining hits as historical docs, generated fixtures, or
  blockers.
- run validation commands.

Required validation:

```sh
node --check config/cicd/script-paths.mjs
npm run fitness:config-script-ownership
npm run deploy:validate-target
npm run ci:validate-woodpecker
npm run vercel:env:validate
```

Recommended validation when local/provider prerequisites are available:

```sh
npm run ci:audit-local-smoke
npm run ci:main-local-smoke:validate-report
npm run ci:main-local-deploy:validate-report
npm run ci:audit-turborepo
npm run ci:github:verify-woodpecker-status:strict
```

Exit criteria:

- all required validation commands pass;
- recommended validation is either passed or explicitly skipped with the missing
  prerequisite recorded;
- `config/ci/**` is absent from the active source tree, except for explicitly
  accepted historical references if the team chooses to keep them.

## Stop Conditions

Pause the cleanup and revise this plan if any of these occur:

- a move would require copying or exposing secret values;
- Woodpecker no longer discovers workflows under `.woodpecker/**`;
- an npm alias used by operators would need to be removed instead of retargeted;
- deploy target validation requires a compatibility wrapper to remain;
- a generated fixture still treated as source evidence cannot be regenerated or
  safely updated;
- governance reports lose required evidence because the source path moved.

## Completion Criteria

The consolidation is complete when:

- `config/ci/scripts/**` is deleted;
- committed `config/ci/env/**`, `config/ci/secrets/**`, and
  `config/ci/woodpecker/**` content has moved to `config/cicd/**`;
- `config/cicd/script-paths.mjs` contains canonical paths only;
- active commands, imports, manifests, and operator docs do not reference
  `config/ci/scripts/**`;
- governance fitness prevents `config/ci/**` from regaining active ownership;
- required validation passes.
