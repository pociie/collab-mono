# Config Structure Reorganization Plan

Status: superseded for CI/CD ownership by
`docs/plan/project-structure/config-cicd-responsibility-consolidation-plan.md`.
This document remains as historical context for the staged path-contract work
that preceded removal of the `config/ci/**` compatibility surface. Current root
command ownership is defined by
`docs/plan/project-structure/root-package-script-surface-loop-plan.md`; any
profile-specific report alias, deploy report validation alias, cutover command,
or `config/ci/**` path retained below is historical planning context unless it
is repeated by current `config/cicd/**` or `config/deploy/**` documentation.

## Purpose

This plan defines how to reorganize `config/**` so the repository can keep
configuration, CI/CD operations, deployment targets, quality policy, and
workspace structure policy in clear ownership boundaries.

This is not a one-shot file move plan. The current `config/ci/scripts/**`
surface is referenced by `package.json`, `.woodpecker/**`, governance fitness,
CI/CD reports, and documentation. Reorganization must start by classifying the
current scripts and introducing path contracts before moving broad script
families.

## Current State

Current `config/**` ownership is partially structured:

| Area              | Current Path                  | Current Responsibility                                                                             |
| ----------------- | ----------------------------- | -------------------------------------------------------------------------------------------------- |
| build process     | `config/build/**`             | Makefile fragments, local process groups, build/dev setup helpers                                  |
| CI/CD operation   | `config/ci/**`                | Woodpecker operation, local smoke runners, Vercel env checks, remote cache checks, cutover reports |
| deploy targets    | `config/deploy/**`            | non-secret target descriptors and target validation                                                |
| formatting        | `config/formatting/**`        | Prettier policy and wrapper                                                                        |
| linting           | `config/linting/**`           | ESLint shared config and local rules                                                               |
| project structure | `config/project-structure/**` | module boundary map and structure helper scripts                                                   |
| Vercel env        | `config/vercel/**`            | Vercel env manifest and schema                                                                     |
| config package    | `config/package.json`         | `@collab/config` package exports for linting/formatting                                            |

The first cleanup slice already moved governance policy tooling out of
`config/ci/scripts`:

| New Path                                                   | Responsibility                            |
| ---------------------------------------------------------- | ----------------------------------------- |
| `governance/ci/run-governance-policy-tooling.mjs`          | local/Woodpecker governance policy runner |
| `governance/ci/validate-governance-policy-tooling.mjs`     | governance policy evidence validator      |
| `governance/toolchain/governance-policy-tool-paths.mjs`    | fixed OPA/OpenSSF Scorecard path helpers  |
| `governance/toolchain/install-governance-policy-tools.mjs` | governance-local policy tool installer    |

That move leaves `config/ci/scripts` focused on CI/CD and runtime operations,
but it is still too broad to move safely without an intermediate path contract.

## Config CI Script Inventory

Classify the remaining `config/ci/scripts/*.mjs` files before moving them.

| Proposed Family      | Current Files                                                                                                                                                                                                                                                                                                                                                                                                                                            | Target Responsibility                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `core`               | `run-command.mjs`, `run-quality.mjs`, `run-typecheck.mjs`, `run-test.mjs`, `run-build.mjs`, `run-coverage.mjs`, `assert-http-response.mjs`, `wait-on-http.mjs`, `wait-on-grpc.mjs`                                                                                                                                                                                                                                                                       | shared CI command wrappers and readiness primitives                             |
| `local-smoke`        | `check-local-prerequisites.mjs`, `audit-main-local-smoke-readiness.mjs`, `cleanup-local-smoke-port-conflicts.mjs`, `run-main-local-smoke.mjs`, `run-dapr-smoke.mjs`, `run-smoke-command.mjs`, `start-local-services.mjs`, `stop-local-services.mjs`, `local-service-common.mjs`                                                                                                                                                                          | local smoke orchestration and local process readiness                           |
| `local-deploy`       | `deploy-local-runtime.mjs`, `validate-local-deploy-report.mjs`                                                                                                                                                                                                                                                                                                                                                                                           | MacBook/local CD runtime deployment evidence                                    |
| `woodpecker`         | `validate-woodpecker-workflows.mjs`, `validate-woodpecker-required-checks.mjs`, `validate-woodpecker-env.mjs`, `manage-woodpecker-docker.mjs`, `run-woodpecker-local-agent.mjs`, `stop-woodpecker-local-agent.mjs`, `start-woodpecker-public-tunnel.mjs`, `stop-woodpecker-public-tunnel.mjs`, `describe-woodpecker-github-oauth.mjs`, `generate-woodpecker-agent-secret.mjs`, `verify-woodpecker-repository.mjs`, `verify-github-woodpecker-status.mjs` | Woodpecker server, workflow, repository, tunnel, and GitHub status operation    |
| `woodpecker-secrets` | `woodpecker-secret-common.mjs`, `sync-woodpecker-repository-secrets.mjs`, `trigger-vercel-woodpecker-secret-sync.mjs`, `validate-woodpecker-repository-secrets.mjs`                                                                                                                                                                                                                                                                                      | Woodpecker repository secret declaration, validation, and sync                  |
| `vercel`             | `vercel-cli-common.mjs`, `validate-vercel-env-manifest.mjs`, `audit-vercel-env.mjs`, `prepare-vercel-env-registration.mjs`, `run-with-vercel-env.mjs`, `update-woodpecker-gateway-origin.mjs`, `validate-woodpecker-gateway.mjs`                                                                                                                                                                                                                         | Vercel env, Edge Config, and Woodpecker gateway operation                       |
| `remote-cache`       | `audit-turborepo-ci.mjs`, `verify-turborepo-remote-cache.mjs`, `sync-turborepo-remote-cache-secrets.mjs`                                                                                                                                                                                                                                                                                                                                                 | Turborepo remote cache readiness and secret sync                                |
| `reports`            | `audit-test-coverage-readiness.mjs`, `audit-github-actions-migration.mjs`, `verify-cicd-cutover-readiness.mjs`, `validate-plugin-runtime-contract.mjs`                                                                                                                                                                                                                                                                                                   | cross-cutting CI/CD migration, coverage, plugin, and cutover reports            |
| `security-evidence`  | `validate-github-scorecard-token.mjs`                                                                                                                                                                                                                                                                                                                                                                                                                    | GitHub token preflight evidence for OpenSSF Scorecard private repository access |
| `report-validation`  | `validate-main-local-smoke-report.mjs`                                                                                                                                                                                                                                                                                                                                                                                                                   | local smoke report contract validation                                          |

Some files belong to more than one concern. For those files, move only after
their calling contract is clear. For example, `validate-github-scorecard-token`
is a security evidence script but it is executed from the governance policy
workflow, so it should keep an npm alias even if its file path changes later.

Execution progress:

- `reports` implementations moved to `config/cicd/scripts/reports/**`;
- `remote-cache` implementations moved to `config/cicd/scripts/remote-cache/**`;
- `security-evidence` implementations moved to
  `config/cicd/scripts/security-evidence/**`;
- `vercel` implementations, including Woodpecker gateway Edge Config helpers,
  moved to `config/cicd/scripts/vercel/**`;
- `config/ci/scripts/{audit-test-coverage-readiness,audit-github-actions-migration,verify-cicd-cutover-readiness,validate-plugin-runtime-contract}.mjs`
  remain as compatibility wrappers;
- moved `remote-cache` and `security-evidence` files keep `config/ci/scripts/**`
  compatibility wrappers;
- moved `vercel` files keep `config/ci/scripts/**` compatibility wrappers;
- root npm aliases now execute the canonical `config/cicd/scripts/reports/**`
  paths for report-family commands, and the canonical `config/cicd/scripts/**`
  paths for remote-cache, security-evidence, and vercel/gateway commands.

## Target Shape

Use this as the desired direction, not as a single commit move.

```text
config/
  package.json

  build/
    make/
    processes/
    scripts/

  deploy/
    targets/
    scripts/

  quality/
    formatting/
    linting/

  workspace/
    project-structure/
      module-boundary-map.mjs
      scripts/

  cicd/
    env/
    secrets/
    script-paths.mjs
    scripts/
      core/
      local-smoke/
      local-deploy/
      woodpecker/
      woodpecker-secrets/
      vercel/
      remote-cache/
      reports/
      security-evidence/
      report-validation/
    vercel/
      env.manifest.json
      env.manifest.schema.json
    woodpecker/
      docker-compose.yml
      required-checks.json
      required-checks.schema.json
      woodpecker.env.example
      README.md
```

Keep `.woodpecker/**` at the repository root because Woodpecker expects workflow
discovery there. Keep root `eslint.config.js`, `prettier.config.js`, and
`Makefile` as discovery entrypoints, but allow them to delegate to
`@collab/config`.

## Path Contract First

Before moving script families, introduce a path contract:

```text
config/cicd/script-paths.mjs
```

Initial responsibilities:

- expose canonical script paths by family;
- expose canonical manifest paths, such as Woodpecker required checks and Vercel
  env manifest;
- provide helpers for validators that currently search hardcoded strings;
- support compatibility aliases while files still live in `config/ci/scripts`.

Example contract shape:

```js
export const cicdScripts = {
  core: {
    runBuild: 'config/ci/scripts/run-build.mjs',
    runTest: 'config/ci/scripts/run-test.mjs',
  },
  woodpecker: {
    validateWorkflows: 'config/ci/scripts/validate-woodpecker-workflows.mjs',
    validateRequiredChecks: 'config/ci/scripts/validate-woodpecker-required-checks.mjs',
  },
  vercel: {
    validateEnvManifest: 'config/ci/scripts/validate-vercel-env-manifest.mjs',
  },
};

export const cicdManifests = {
  vercelEnv: 'config/vercel/env.manifest.json',
  woodpeckerRequiredChecks: 'config/ci/woodpecker/required-checks.json',
};
```

After this contract exists, internal scripts and validators should stop
hardcoding sibling script paths. `package.json` and `.woodpecker/**` can keep npm
aliases until each family is moved.

## Slice Plan

### Slice 1: Inventory And Guardrails

Status: complete.

Tasks:

- add this plan as the human-readable inventory;
- add `config/cicd/script-paths.mjs` with current paths only;
- update selected validators to read from the path contract where practical;
- add a governance fitness script that prevents governance policy tooling from
  being reintroduced under `config/ci/scripts`.

Candidate fitness:

```text
governance/config/config-script-ownership-fitness.mjs
```

Initial checks:

- `config/ci/scripts/*governance-policy*` must not exist;
- `governance/ci/run-governance-policy-tooling.mjs` must exist;
- `governance/ci/validate-governance-policy-tooling.mjs` must exist;
- `governance/toolchain/install-governance-policy-tools.mjs` must exist;
- `governance/toolchain/governance-policy-tool-paths.mjs` must exist;
- every path exported by `config/cicd/script-paths.mjs` must exist.

### Slice 2: Vercel Path Contract

Status: complete.

Tasks:

- keep `config/vercel/env.manifest.json` in place initially;
- update Vercel scripts to obtain manifest paths through `config/cicd/script-paths.mjs`;
- update `validate-vercel-env-manifest.mjs`, `audit-vercel-env.mjs`,
  `prepare-vercel-env-registration.mjs`, `run-with-vercel-env.mjs`, and
  `vercel-cli-common.mjs` to share path helpers;
- only after validations pass, consider moving the manifest to
  `config/cicd/vercel/`.

Decision:

- keep `config/vercel/env.manifest.json` in place for the compatibility period;
- defer any manifest move to a dedicated follow-up after all docs and consumers
  use the path contract.

Guardrail:

- if moving `config/vercel/**`, keep a compatibility period through npm aliases
  and update all consumers in `config/ci/README.md`, governance environment
  fitness, Vercel gateway docs, and CI/CD cutover reports.

### Slice 3: Woodpecker Path Contract

Status: complete.

Tasks:

- update Woodpecker validators and reports to use shared paths for:
  `required-checks.json`, `docker-compose.yml`, and `woodpecker.env`;
- keep ignored `woodpecker.env` local to the Woodpecker operation surface;
- keep `.woodpecker/**` workflow files at root;
- consider moving `config/ci/woodpecker/**` to `config/cicd/woodpecker/**`
  only after validators and docs no longer hardcode the old paths.

Decision:

- keep `config/ci/woodpecker/**` in place for the compatibility period;
- keep actual `woodpecker.env` as an optional local operator file, not a
  required committed contract path;
- defer any Woodpecker directory move until documentation and operator setup
  surfaces are updated through the shared path contract.

Guardrail:

- do not move `.woodpecker/**`;
- do not commit or relocate actual secret values;
- preserve `woodpecker.env.example` as an operator setup template.

### Slice 4: Local Smoke And Local Deploy

Status: complete.

Tasks:

- split local smoke orchestration from local deployment evidence;
- consider moving local deploy files closer to `config/deploy/scripts`;
- keep npm aliases stable:
  `ci:main-local-smoke`, `ci:main-local-deploy`, report validators, and cutover
  reports should continue to work while file paths move.

Decision:

- move local deploy implementation scripts to `config/deploy/scripts/`;
- keep `config/ci/scripts/deploy-local-runtime.mjs` and
  `config/ci/scripts/validate-local-deploy-report.mjs` as compatibility
  wrappers for existing npm aliases and workflow references;
- keep generated local smoke and deploy reports under
  `.tmp/ci-local-smoke/reports/`;
- keep `config/deploy/targets/macbook-local.json` as the deploy target source of
  truth.

Validation evidence:

- `npm run deploy:validate-target` passes for `macbook-local`;
- `npm run ci:main-local-smoke:report` passes for `runtime-full`, including
  web, workspace, team, chat, report, provenance gRPC, plugin-catalog gRPC,
  agent-runtime-observer, and design-editor readiness;
- `npm run ci:main-local-smoke:validate-report` passes against
  `.tmp/ci-local-smoke/reports/main-local-smoke.json`;
- `npm run ci:main-local-deploy:report` passes and records retained runtime
  service metadata for `runtime-full`;
- `npm run ci:main-local-deploy:validate-report` passes against
  `.tmp/ci-local-smoke/reports/main-local-deploy.json`;
- after validation,
  `node config/ci/scripts/stop-local-services.mjs --target macbook-local` stops
  the retained local deployment services and the required runtime ports are
  available again.

Gateway recovery evidence:

- `npm run ci:woodpecker:gateway:repair` refreshes the Cloudflare Quick Tunnel,
  updates Vercel Edge Config `woodpeckerOrigin`, and validates
  `https://project-7qa0p.vercel.app/_gateway/health?checkOrigin=1`;
- `npm run ci:woodpecker:validate-public-reachable` passes against the refreshed
  gateway;
- `npm run ci:audit-local-smoke` passes with `passes=49 warnings=0 blockers=0`;
- `npm run ci:cutover:verify` passes with `ok=true passes=114 warnings=6
blockers=0`.

Guardrail:

- validate `macbook-local` target before and after any move;
- keep `config/deploy/targets/macbook-local.json` as the deploy target source of
  truth unless a separate deploy target slice explicitly changes it.

### Slice 5: Quality And Build Config

Status: complete.

Tasks:

- decide whether `config/formatting` and `config/linting` should remain at the
  top level or move under `config/quality`;
- preserve `@collab/config` exports for:
  `./formatting`, `./linting`, `./linting/react-app`, and `./linting/rules/*`;
- if moving, update only internal file paths first, then update docs and root
  discovery delegates.

Guardrail:

- keep root `eslint.config.js` and `prettier.config.js` working for editor and
  tool discovery.

Decision:

- keep `config/formatting/**` and `config/linting/**` in place for the
  compatibility period;
- add `config/quality/quality-paths.mjs` as the shared quality path contract;
- keep `@collab/config` exports for `./formatting`, `./linting`,
  `./linting/react-app`, and `./linting/rules/*`;
- make root `eslint.config.js`, root `prettier.config.js`, and
  `apps/web/react/eslint.config.js` discovery entrypoints delegate to
  `@collab/config`;
- teach config/TypeScript fitness checks to validate the shared quality
  contract and delegated ESLint rule ownership.

### Slice 6: Workspace Structure Config

Status: complete.

Tasks:

- decide whether `config/project-structure/**` should move to
  `config/workspace/project-structure/**`;
- update governance scripts that depend on `module-boundary-map.mjs`;
- update dependency-cruiser governance review docs and module boundary fitness
  references after the path contract exists.

Guardrail:

- `module-boundary-map.mjs` is a source of truth for package and module
  governance. Move it only with full governance validation.

Decision:

- keep the authoritative `module-boundary-map.mjs` implementation at
  `config/project-structure/module-boundary-map.mjs` for the compatibility
  period;
- add `config/workspace/workspace-paths.mjs` as the workspace/project-structure
  path contract;
- add `config/workspace/project-structure/module-boundary-map.mjs` as a
  compatibility wrapper for governance consumers that can start using the target
  workspace surface before the source-of-truth file moves;
- update executable governance consumers for boundary governance,
  module-boundary facade exports, and dependency-cruiser reporting to import
  through the workspace wrapper;
- keep catalog and architecture references to
  `config/project-structure/module-boundary-map.mjs` while that file remains the
  implementation source of truth.

## Do Not Move Or Delete Without A Dedicated Slice

- `.woodpecker/**`: workflow discovery surface.
- `config/ci/woodpecker/woodpecker.env.example`: operator setup template.
- `config/ci/secrets/woodpecker.repository-secrets.manifest.json`: repository
  secret declaration contract.
- `config/vercel/env.manifest.json`: Vercel env ownership source of truth.
- `config/project-structure/module-boundary-map.mjs`: module boundary source of
  truth.
- `config/package.json`: `@collab/config` package export surface.
- root `eslint.config.js`, `prettier.config.js`, and `Makefile`: tool discovery
  entrypoints.

## Validation Commands

Run these after Slice 1:

```sh
node --check config/cicd/script-paths.mjs
npm run fitness:governance-catalog
npm run fitness:governance-inventory
npm run ci:validate-woodpecker
npm run ci:governance-policy:local
npm run ci:cutover:verify
```

Run these after Vercel changes:

```sh
npm run vercel:env:validate
npm run vercel:env:audit
npm run ci:woodpecker:gateway:validate
npm run ci:cutover:verify
```

Run these after Woodpecker changes:

```sh
npm run ci:validate-woodpecker
npm run ci:woodpecker:validate-env
npm run ci:woodpecker:secrets:validate
npm run ci:cutover:verify
```

Run these after local smoke/deploy changes:

```sh
npm run deploy:validate-target
npm run ci:audit-local-smoke
npm run ci:main-local-smoke:validate-report
npm run ci:main-local-deploy:validate-report
npm run ci:cutover:verify
```

## Stop Conditions

Stop the slice and update this plan when any of these happen:

- a file move requires changing provider secrets or copying secret values;
- an npm alias used by `.woodpecker/**` would need to be removed instead of
  retargeted;
- a path move causes governance catalog, inventory, or cutover reports to lose
  source evidence;
- root discovery entrypoints for ESLint, Prettier, Make, or Woodpecker stop
  working;
- a script belongs to multiple families and no clear owner can be selected from
  current evidence.

## Completion Criteria

This plan is ready to execute when:

- every remaining `config/ci/scripts/*.mjs` file is classified in the inventory;
- governance policy tooling remains owned by `governance/ci` and
  `governance/toolchain`;
- `config/cicd/script-paths.mjs` exists and validates exported current paths;
- the first ownership fitness prevents accidental regression into
  `config/ci/scripts/*governance-policy*`;
- local governance policy, Woodpecker validation, and cutover verification pass.
