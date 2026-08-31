# Woodpecker Main Local Smoke CI/CD Plan

Status: historical CI/CD design evidence. Current command ownership is defined
by `docs/plan/project-structure/root-package-script-surface-loop-plan.md`: root
npm scripts expose only durable CI/CD entrypoints, while profile-specific report
paths, cleanup variants, deploy report validation, cutover commands, and
`config/ci/**` paths are historical examples unless repeated by current
`config/cicd/**` or `config/deploy/**` documentation.

## Purpose

이 문서는 GitHub Actions 사용량 과금을 피하면서도 GitHub 저장소와 연동되는
self-hosted CI/CD 파이프라인을 구성하기 위한 계획이다.

기본 실행기는 **Woodpecker CI**로 선정한다. GitHub는 계속 저장소, PR,
branch protection, commit status 확인 표면으로 사용하고, 실제 빌드/테스트/
smoke/deploy 실행은 현재 MacBook에서 운영되는 Woodpecker server/agent가
담당한다.

목표는 다음과 같다.

- GitHub Actions runner 의존을 제거하거나 최소화한다.
- CI/CD 실행 로직은 repository code로 관리한다.
- 현재 MacBook을 첫 self-hosted deployment target으로 등록한다.
- `config/ci/`와 `config/deploy/`가 파이프라인/배포 설정을 소유하게 한다.
- `main` 반영 후 MacBook 로컬 서비스로 실제 실행하고 smoke/e2e로 확인한다.
- 이후 staging/production 서버가 생겨도 같은 target registry와 service
  lifecycle 스크립트를 재사용한다.
- 첫 실행 profile은 `web-only`이고, HTTP API 확장 검증은 `backend-lite`
  profile로 분리한다.

## Source References

- [config/ci/README.md](../../../config/ci/README.md)
- [config/ci/woodpecker/required-checks.json](../../../config/cicd/woodpecker/required-checks.json)
- [config/ci/scripts/run-build.mjs](../../../config/cicd/scripts/core/run-build.mjs)
- [config/ci/scripts/run-dapr-smoke.mjs](../../../config/cicd/scripts/local-smoke/run-dapr-smoke.mjs)
- [config/ci/env/develop.env](../../../config/cicd/env/develop.env)
- [config/ci/env/dapr-smoke.env](../../../config/cicd/env/dapr-smoke.env)
- [docker-compose.yml](../../../docker-compose.yml)
- [Makefile](../../../Makefile)
- [e2e/README.md](../../../e2e/README.md)
- [package.json](../../../package.json)
- [Pre Route Agent Workflow Framework Reference](../harness/pre-route-agent-workflow-framework-reference.md)

External references:

- Woodpecker CI: <https://woodpecker-ci.org/>
- Woodpecker first pipeline: <https://woodpecker-ci.org/docs/usage/intro>
- Woodpecker releases: <https://github.com/woodpecker-ci/woodpecker/releases>
- Jenkins Multibranch Pipeline alternative: <https://www.jenkins.io/doc/book/pipeline/multibranch/>
- GitHub branch protection: <https://docs.github.com/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches>
- GitHub Actions billing reference: <https://docs.github.com/billing/managing-billing-for-github-actions/about-billing-for-github-actions>

## CI Framework Selection

### Selected: Woodpecker CI

Woodpecker CI is selected as the first implementation target.

Selection reasons:

- open-source and self-hosted;
- active 3.x release line and ongoing community development;
- GitHub integration with repository webhooks/status reporting;
- pipeline as code in repository YAML;
- Docker-based step execution;
- lower operational weight than Jenkins for this repository size;
- straightforward fit with current Node/Turbo/Dapr/Redis commands;
- can run on the current MacBook without paying for GitHub-hosted runners.

### Alternatives

| Candidate              | Decision        | Reason                                                                        |
| ---------------------- | --------------- | ----------------------------------------------------------------------------- |
| Woodpecker CI          | selected        | Lightweight, active, Docker-native, GitHub integration, repository YAML       |
| Jenkins                | fallback        | Very active ecosystem, but heavier plugin/server operation                    |
| Drone CI               | deferred        | Container-native, but current ownership/licensing path should be reviewed     |
| GitLab CI self-managed | deferred        | Strong platform, but requires mirror/import model or broader GitLab operation |
| Tekton/Concourse       | not first slice | Better for Kubernetes-scale delivery than current MacBook target              |

### Decision Rule

Use Woodpecker unless one of these blockers appears:

- GitHub private repository integration cannot be configured safely;
- MacBook host cannot run a stable Woodpecker agent;
- Docker/Dapr requirements conflict with the local runner;
- GitHub commit status reporting cannot be used for branch protection.

If blocked, switch to Jenkins Multibranch Pipeline with the same `config/ci`
scripts and deployment target registry.

## Current Repository State

Existing CI-oriented assets:

- `config/ci/README.md` already states that CI behavior should live under
  `config/ci/scripts`.
- `config/ci/scripts/run-quality.mjs`, `run-typecheck.mjs`, and `run-build.mjs`
  wrap root quality, typecheck, test, and build commands.
- `config/ci/scripts/run-dapr-smoke.mjs` starts the Dapr local profile through
  `@collab/app-infra` scripts and waits for health.
- `config/ci/env/develop.env` and `config/ci/env/dapr-smoke.env` provide
  provider-neutral non-secret CI defaults.
- `docker-compose.yml` currently provides Redis only.
- root `Makefile` already defines local infrastructure, build, serve, start,
  and health entry points. CI/CD scripts should reuse or wrap these commands
  where they match the deployment profile instead of inventing parallel command
  semantics.
- root `package.json` exposes `serve:*`, `start:*`, `smoke:mcp-chat`, and
  package-specific build scripts.
- `e2e/package.json` has live chat runtime checks through
  `COLLAB_E2E_LIVE_CHAT=1 npm run test:chat-runtime --workspace @collab/e2e`.

Implemented planning and repository pieces:

- Woodpecker workflow files are defined under `.woodpecker/`.
- GitHub branch-protection check expectations are declared in
  `config/ci/woodpecker/required-checks.json`.
- Woodpecker server/agent setup lives under `config/ci/woodpecker/`.
- MacBook local deployment target lives at
  `config/deploy/targets/macbook-local.json`.
- local service lifecycle, smoke command, workflow validation, environment
  validation, and readiness audit scripts live under `config/ci/scripts/`.
- target validation lives under `config/deploy/scripts/`.
- provider-neutral env defaults live under `config/ci/env/`.
- root `package.json` and `Makefile` expose local operator entrypoints.

Remaining operational pieces:

- replace the temporary local `WOODPECKER_HOST` with the externally reachable
  public URL used by the GitHub OAuth callback and webhook delivery;
- run the long-lived local backend agent with Node 22 after the server is
  reachable;
- switch GitHub branch protection after Woodpecker statuses are visible;
- switch GitHub branch protection only after visible Woodpecker statuses match
  `config/ci/woodpecker/required-checks.json`;
- remove GitHub Actions workflow execution from the repository and let
  Woodpecker own CI/CD execution.

### Current MacBook Readiness Audit

The current MacBook now has an executable repository-side Woodpecker local smoke
pipeline for the `web-only` profile. A Cloudflare quick tunnel can satisfy the
temporary public `WOODPECKER_HOST` requirement for GitHub OAuth/webhook testing,
but GitHub repository activation and status publication still need to be proven
after the OAuth App callback is updated.

Observed state from the current local audit:

- repository verification is healthy: `npm run fitness`,
  `npm run ci:validate-woodpecker`, CI/deploy script syntax checks, and the
  harness loop link check pass;
- Woodpecker workflow, target descriptor, env defaults, lifecycle scripts, and
  readiness report files exist;
- Homebrew `node@22` is installed and can be used with
  `PATH="/opt/homebrew/opt/node@22/bin:$PATH"`; the globally linked Node may
  still be a newer version;
- local agent startup should ensure `node@22` is first in `PATH` so pipeline
  commands use Node 22 and npm 10;
- Docker daemon is reachable, so Woodpecker Docker setup can be validated;
- `config/ci/woodpecker/woodpecker.env` is intentionally untracked and is
  populated locally; it can use either a fixed public URL or a temporary
  Cloudflare quick tunnel URL for GitHub OAuth/webhook integration;
- `woodpecker-cli` and `woodpecker-agent` are available on PATH; host
  `woodpecker-server` remains optional because the server runs through Docker
  compose;
- `npm run ci:woodpecker:config` validates the compose model and redacts local
  secrets in output;
- `npm run ci:woodpecker:up` starts the Docker-backed Woodpecker server/agent
  and exposes server HTTP on `8000` and gRPC on `9000`;
- `npm run ci:woodpecker:tunnel:up` can create a temporary public URL for the
  local Woodpecker server when `cloudflared` is installed;
- `npm run ci:woodpecker:validate-public-reachable` verifies that the configured
  public URL responds over HTTP before GitHub activation;
- `npm run ci:woodpecker:local-agent:up` can run the host local backend agent as
  a managed background process with pid/log metadata under `.tmp/ci-woodpecker/`;
- `npm run ci:woodpecker:local-agent -- --dry-run` confirms the host local
  backend agent can read the shared env file and target `localhost:9000`;
- strict readiness checks require the host local backend agent process to be
  running because `main-local-smoke` uses the local backend label;
- `npm run ci:main-local-smoke` passes end to end for `web-only`: it builds,
  starts the web service, waits for `http://127.0.0.1:5173/`, runs the
  structured MCP chat smoke, and stops the owned service;
- `npm run ci:main-local-smoke:report` followed by
  `npm run ci:main-local-smoke:validate-report` proves the web-only run report,
  cleanup evidence, and service log paths;
- `backend-lite` ports `3002` and `3003` are available;
- `dapr-chat` starts the local chat gateway on `127.0.0.1:3301`, runs the Dapr
  health smoke, runs the live chat runtime e2e suite through
  `npm run test:chat-runtime --workspace @collab/e2e`, writes
  `.tmp/ci-local-smoke/reports/dapr-chat-smoke.json`, and validates that report
  with `npm run ci:dapr-chat-smoke:validate-report`;
- strict readiness aliases exist for `web-only`, `backend-lite`, and
  `dapr-chat`, and all three report zero blockers on the current MacBook;
- the TypeScript 6 local build path no longer relies on deprecated `baseUrl` or
  invalid `ignoreDeprecations` suppression entries;
- GitHub Actions workflow execution is removed from the target repository state;
- GitHub status verification can read Woodpecker commit statuses through
  `GITHUB_TOKEN`, but private repositories may still return
  `Upgrade to GitHub Pro or make this repository public to enable this feature.`
  for branch-protection reads until the repository/account plan supports
  protected branches;
- `npm run smoke:mcp-chat` can exit with code `0` even when the emitted result
  contains `ok: false`, so `run-smoke-command.mjs` asserts structured smoke
  output explicitly.

This audit means the local smoke mechanics and public URL reachability can be
proven from repository-owned scripts. The project cannot claim that `main` push
deploys from GitHub to the MacBook until the GitHub OAuth callback is updated to
`<WOODPECKER_HOST>/authorize`, the repository is activated in Woodpecker, and
the local backend agent publishes Woodpecker statuses back to GitHub.

### Cutover Blocker Taxonomy

Cutover reports must separate repository implementation blockers from operator
and provider blockers. This prevents secret or GitHub UI work from being
mistaken for missing repository code.

`npm run ci:cutover:report` should classify blockers into these scopes:

| Scope               | Meaning                                                        | Typical next owner                          |
| ------------------- | -------------------------------------------------------------- | ------------------------------------------- |
| `repository`        | source/config/test changes are still required in this repo     | implementation agent                        |
| `operator-secret`   | a local ignored token or provider secret must be created       | human operator                              |
| `external-provider` | GitHub, Woodpecker, Vercel, or branch-protection state missing | human operator with provider access         |
| `unknown`           | verifier found a blocker without a known ownership mapping     | implementation agent classifies or fixes it |

Current expected post-implementation blockers are operator/provider blockers:

- `WOODPECKER_TOKEN` must be refreshed or created from the Woodpecker UI and
  stored in `config/ci/woodpecker/woodpecker.env`;
- `TURBO_TOKEN` and `TURBO_TEAM` must be synced into Woodpecker repository
  secrets after `WOODPECKER_TOKEN` works;
- GitHub API access must be available for status and branch-protection
  verification through `GITHUB_TOKEN`, `GH_TOKEN`, an authenticated GitHub CLI
  session, or the local git credential helper;
- private repositories must be public or use a GitHub plan that supports branch
  protection before Woodpecker required checks can be enforced through GitHub
  branch protection;
- the GitHub OAuth callback must match `<WOODPECKER_HOST>/authorize`;
- the repository must be activated in Woodpecker and at least one pipeline must
  publish statuses before branch protection is switched.

Repository work should continue only when the cutover report shows
`repository > 0` blockers. `operator-secret` and `external-provider` blockers
should be handled through the operator checklist rather than patched around in
source code.

### Makefile Alignment

The root `Makefile` is the current local operation contract. The CI/CD
implementation should reference it when possible:

| Concern              | Existing Make target                                    | Pipeline usage                                                   |
| -------------------- | ------------------------------------------------------- | ---------------------------------------------------------------- |
| dependency setup     | `make setup`                                            | local operator bootstrap only, not every CI step                 |
| Redis infrastructure | `make infra-up`, `make infra-down`, `make infra-status` | used by Redis/Dapr profiles                                      |
| complete build       | `make build`                                            | equivalent to `node config/ci/scripts/run-build.mjs` build phase |
| web-only build       | `make build-web`                                        | fast web smoke profile                                           |
| backend build        | `make build-backend`                                    | backend smoke profile                                            |
| non-Dapr serving     | `make serve`, `make serve-backend`, `make serve-web`    | local-process deployment profiles                                |
| Dapr runtime start   | `make start`, `make start-*`                            | Dapr profile only                                                |
| readiness checks     | `make health`                                           | reference for HTTP health URLs                                   |

The first CI/CD implementation should keep `config/ci/scripts/*` as the stable
automation interface while allowing those scripts to call `make` targets for
well-defined concerns such as Redis startup or health diagnostics. This avoids
duplicating service knowledge across `Makefile`, Woodpecker YAML, and Node
scripts.

## Target Architecture

```text
GitHub repository
  -> webhook
  -> Woodpecker server on MacBook
  -> Woodpecker agent on MacBook
  -> repository pipeline files
  -> config/ci/scripts/*
  -> config/deploy/targets/macbook-local.json
  -> local services on MacBook
  -> smoke/e2e checks
  -> GitHub commit status
```

GitHub Actions should not be required for CI/CD execution after this migration.
GitHub remains the source host and review UI.

## Branch Operation Strategy

| Branch or ref  | Role                                       | Woodpecker behavior                                   |
| -------------- | ------------------------------------------ | ----------------------------------------------------- |
| `agent/**`     | implementation or planning branch          | quality, fitness, typecheck, test/build as configured |
| `docs/**`      | documentation branch                       | docs and loop architecture checks                     |
| PR into `main` | merge readiness                            | required Woodpecker status checks                     |
| `main` push    | post-merge local smoke/deploy verification | MacBook local smoke pipeline                          |
| release tag    | future staging/production promotion        | gated deployment pipeline                             |

Merge policy:

- `main` should be updated through PR merge, not direct local push.
- GitHub branch protection should require Woodpecker status checks instead of
  GitHub Actions jobs.
- `main` push local smoke verifies the merged result on the MacBook target.
- smoke failures should leave logs/artifacts and fail the external status.
- pipelines must not commit generated artifacts back to the repository.

## GitHub Actions Cleanup

The repository should not use GitHub Actions for CI/CD execution after the
Woodpecker migration. GitHub remains the repository, PR, status, and ruleset
surface; Woodpecker owns build, test, fitness, smoke, and deployment execution.

### Stage 1. Parallel Operation

- Keep `.github/workflows/ci.yml` temporarily.
- Add Woodpecker pipeline files.
- Compare Woodpecker output with current CI checks.
- Do not yet remove branch protection checks that still point to GitHub Actions.

### Stage 2. Branch Protection Switch

- Configure GitHub branch protection to require Woodpecker checks.
- Use `config/ci/woodpecker/required-checks.json` as the source of truth for
  required Woodpecker checks.
- Run `npm run ci:validate-woodpecker-checks` to verify the manifest maps to
  actual Woodpecker workflow steps.
- Run `npm run ci:github:verify-woodpecker-status:strict` after a Woodpecker
  run to prove both visible commit statuses and branch protection required
  checks match the manifest.
- Run `npm run ci:audit-github-actions-migration` while GitHub Actions remains
  in parallel mode.
- Remove `CI Gate`, `Fitness`, and `Loop Architecture Checks` GitHub Actions
  requirements after equivalent Woodpecker statuses are stable.
- Remove GitHub Actions workflow execution from the repository.

### Stage 3. Workflow File Removal

Required end state:

```text
.github/workflows/
  <absent>
.woodpecker/
  ci.yml
  main-local-smoke.yml
config/ci/
config/deploy/
```

Run:

```sh
npm run ci:audit-github-actions-migration:absent
```

Stop cleanup if Woodpecker status reporting is not visible in GitHub branch
protection.

## Config Ownership

`config/` owns cross-cutting development, CI, and deploy configuration.

| Concern                        | Owner                                       |
| ------------------------------ | ------------------------------------------- |
| Woodpecker pipeline YAML       | `.woodpecker/*.yml`                         |
| Woodpecker required check map  | `config/ci/woodpecker/required-checks.json` |
| CI command orchestration       | `config/ci/scripts/`                        |
| CI provider setup docs         | `config/ci/woodpecker/`                     |
| CI non-secret env defaults     | `config/ci/env/`                            |
| Vercel env ownership manifest  | `config/vercel/`                            |
| deploy target descriptors      | `config/deploy/targets/`                    |
| deploy scripts                 | `config/deploy/scripts/`                    |
| runtime service implementation | app packages such as `apps/components/*`    |
| Dapr profile/runtime mechanics | `apps/infra/`                               |
| smoke/e2e test cases           | `e2e/`                                      |

GitHub Actions-specific env compatibility copies have been removed. Shared
non-secret CI defaults live only under `config/ci/env/`.

Deployment target descriptors may reference provider-neutral defaults with
`envFile`. Runtime shell variables and CI provider secrets override `envFile`
values, so committed env files must remain non-secret.

Environment ownership follows this split:

- committed `config/ci/env/*.env` files contain shared non-secret defaults only;
- shared non-secret env keys are listed in `turbo.json` `globalEnv` so
  Turborepo Strict Mode passes them to tasks and includes them in cache hashing;
- secret-like keys such as `*_TOKEN`, `*_SECRET`, `*_PASSWORD`, and
  `*_API_KEY` must not be committed in CI env defaults and must not be listed
  in `globalEnv`;
- secret/operator keys that Turbo tasks may need are listed in
  `globalPassThroughEnv`, then provided by ignored local env files or CI
  provider secrets;
- `config/ci/scripts/audit-turborepo-ci.mjs` detects drift between committed CI
  env keys and the Turbo env declarations.
- `fitness/governance/environment/env-secret-boundary-fitness.mjs` enforces the
  same boundary as a required `npm run fitness` governance gate.

### Vercel-Centered Secret Ownership

Use Vercel as the source of truth for secrets that are consumed by Vercel
deployments, preview deployments, or production app runtime/build behavior. Do
not use Vercel as the only storage layer for Woodpecker pipeline credentials:
Woodpecker pipeline steps must receive their own secrets from Woodpecker
repository secrets because Vercel sensitive environment variable values cannot
be read back later for synchronization.

The implementation should follow a Vercel-first ownership model:

- commit variable names, ownership metadata, target environments, consumers,
  and non-secret defaults only;
- store preview and production app runtime/build secrets in Vercel Sensitive
  Environment Variables;
- use `vercel env run` for local one-off commands that need Vercel project env
  values without persisting them into tracked files;
- store Woodpecker pipeline credentials and CI-only tokens in Woodpecker
  repository secrets;
- when one underlying secret is needed by both Vercel runtime and Woodpecker
  CI, rotate it from the original source into both providers, not from Vercel
  back into Woodpecker;
- keep `turbo.json` as an env declaration and cache-boundary file, never as a
  value store.

Vercel ownership is documented through a committed manifest, not by committing
secret values:

```text
config/vercel/env.manifest.json
```

Recommended shape:

```json
{
  "project": "collab",
  "variables": [
    {
      "key": "OPENAI_API_KEY",
      "owner": "vercel",
      "targets": ["preview", "production"],
      "sensitive": true,
      "consumers": ["apps/web/react", "apps/components/generic-sub-domain/chat-gateway"]
    },
    {
      "key": "NOTION_API_KEY",
      "owner": "vercel",
      "targets": ["preview", "production"],
      "sensitive": true,
      "consumers": ["apps/web/react"]
    }
  ]
}
```

Secret ownership matrix:

| Key family or key   | Source of truth                     | Local MacBook                            | Woodpecker CI                              | Vercel deploy/runtime                         | Committed to repo |
| ------------------- | ----------------------------------- | ---------------------------------------- | ------------------------------------------ | --------------------------------------------- | ----------------- |
| `COLLAB_ENV`, ports | repository non-secret defaults      | `config/ci/env/*.env`                    | env defaults or provider env               | optional non-secret project env               | yes               |
| `OPENAI_API_KEY`    | Vercel Sensitive Environment Var    | optional ignored env or `vercel env run` | Woodpecker secret only if CI tests need it | sensitive preview/production env              | no                |
| `NOTION_API_KEY`    | Vercel Sensitive Environment Var    | optional ignored env or `vercel env run` | Woodpecker secret only if CI tests need it | sensitive preview/production env              | no                |
| `REDIS_PASSWORD`    | provider secret                     | optional ignored env                     | Woodpecker secret if required              | sensitive env if Vercel deployment uses Redis | no                |
| `TURBO_TOKEN`       | Vercel/Turborepo Remote Cache token | ignored Woodpecker env                   | Woodpecker repo secret `turbo_token`       | normally not needed by app runtime            | no                |
| `TURBO_TEAM`        | Vercel team slug                    | ignored Woodpecker env                   | Woodpecker repo secret `turbo_team`        | normally not needed by app runtime            | no                |
| `WOODPECKER_TOKEN`  | Woodpecker user token               | ignored Woodpecker env                   | no                                         | no                                            | no                |
| `GITHUB_TOKEN`      | GitHub PAT or app credential        | ignored Woodpecker env                   | Woodpecker secret only if needed           | no                                            | no                |

Vercel registration should be performed through the dashboard or CLI. Preview
and production app secrets should be sensitive:

```sh
vercel link
vercel env add OPENAI_API_KEY preview --sensitive
vercel env add OPENAI_API_KEY production --sensitive
vercel env add NOTION_API_KEY preview --sensitive
vercel env add NOTION_API_KEY production --sensitive
```

For local commands that should consume linked Vercel environment variables
without writing them into repository files, prefer:

```sh
vercel env run -e preview -- npm test
```

Avoid designing automation that tries to read Vercel sensitive values and copy
them into Woodpecker after creation. Sensitive values are intentionally
non-readable after they are stored. When a value must be available to both
Vercel deployments and Woodpecker CI, the operator should enter or rotate the
same value in both providers from the original secret source.

Add scripts:

```text
config/ci/scripts/validate-vercel-env-manifest.mjs
config/ci/scripts/audit-vercel-env.mjs
config/ci/scripts/run-with-vercel-env.mjs
```

Responsibilities:

- `validate-vercel-env-manifest.mjs` validates the manifest schema and ensures
  Vercel-owned sensitive keys are absent from committed env files and
  `turbo.json` `globalEnv`;
- `audit-vercel-env.mjs` verifies that manifest keys exist in the linked Vercel
  project for the declared targets without printing or reading secret values;
- `run-with-vercel-env.mjs` wraps `vercel env run` for local one-off commands
  that need Vercel project env values without persisting them in git-tracked
  files;
- the governance fitness suite should add a Vercel ownership check so
  `npm run fitness` fails when Vercel-owned secret keys are committed, placed
  in `globalEnv`, or mixed with Woodpecker-only credentials.

Implementation sequence for the next pass:

1. Treat `config/vercel/env.manifest.json` as the committed contract for
   Vercel-owned app runtime/build secrets. New secrets must be added to the
   manifest before they are added to Vercel.
2. Register or rotate the actual values in Vercel with `vercel env add` or the
   dashboard, using Sensitive Environment Variables for preview and production.
3. Keep `config/ci/env/*.env` limited to non-secret defaults required by local
   process startup and Turborepo Strict Mode.
4. Use `config/ci/woodpecker/woodpecker.env` only for ignored local operator
   values such as `WOODPECKER_TOKEN`, `GITHUB_TOKEN`, `TURBO_TOKEN`, and
   `TURBO_TEAM`.
5. Mirror only the CI-needed values into Woodpecker repository secrets with
   `from_secret`; do not attempt to export or copy Vercel Sensitive Environment
   Variable values after they have been stored.
6. Run local commands that need Vercel project secrets through
   `run-with-vercel-env.mjs` or `vercel env run` so no generated `.env.local`
   file is required for smoke validation.
7. Keep the Vercel boundary in `fitness`: committed env defaults, Turbo
   `globalEnv`, and Woodpecker-only credential files must fail validation if
   they contain Vercel-owned sensitive keys.

This keeps Vercel as the preferred provider for application runtime secrets
while preserving Woodpecker as the owner of CI execution credentials. It also
keeps Turborepo Remote Cache explicit: `TURBO_TOKEN` and `TURBO_TEAM` are
declared in `globalPassThroughEnv`, supplied from local ignored env or
Woodpecker repository secrets, and never committed as values.

### Vercel-First Secret Workflow

Vercel should be used as the primary provider for application runtime/build
secrets whenever the value is consumed by deployed or previewed app code. The
repository should never try to turn Vercel into a general-purpose secret
exporter because sensitive values are intentionally non-readable after
creation.

Operator workflow for app secrets:

1. Add the variable name, targets, sensitivity, and consumers to
   `config/vercel/env.manifest.json`.
2. Run `npm run vercel:env:validate` and `npm run fitness` before adding the
   real value anywhere.
3. Add the real value to Vercel preview/production through the dashboard or
   `vercel env add ... --sensitive`.
4. For local one-off validation that needs Vercel project env values, run
   `npm run vercel:env:run -- --environment preview -- <command>` instead of
   creating a tracked `.env.local`.
5. If CI needs the same underlying value, enter or rotate that value into
   Woodpecker repository secrets from the original secret source. Do not copy
   it out of Vercel.
6. Keep local MacBook-only operator tokens in the ignored
   `config/ci/woodpecker/woodpecker.env` file.

Provider audit expectations:

- `npm run vercel:env:validate` is a repository boundary check and must pass
  without provider credentials.
- `npm run vercel:env:audit` is a provider-state check and may warn until
  Vercel CLI is installed, authenticated, and linked to the project.
- `npm run vercel:env:audit:strict` should be used only when the operator is
  ready to prove Vercel provider state.
- `npm run ci:cutover:report` may include Vercel provider warnings while still
  treating manifest and secret-boundary failures as repository blockers.

Fitness enforcement:

- secret-like keys must not appear in committed `config/ci/env/*.env` files;
- Vercel-owned sensitive keys must not appear in `turbo.json` `globalEnv`;
- Vercel-owned sensitive keys must be declared in `globalPassThroughEnv` if a
  Turbo task may read them from the shell/provider environment;
- Woodpecker-only keys must not be added to the Vercel manifest.

## MacBook Deployment Target

The first deployment target is the current MacBook environment.

Port conflict policy:

- local-smoke deployments use **stop then restart**;
- `start-local-services.mjs` must check every required port before starting;
- if a required port is occupied by a previously recorded process in
  `.tmp/ci-local-smoke/services.json`, stop it first;
- if a required port is occupied by an unmanaged process, fail with a clear
  message that includes the port, PID, and command;
- a manual `--force-stop-unmanaged` option may be added later, but it must not
  be the default for CI;
- the pipeline must not silently reuse an unknown process as a successful
  deployment.

Add:

```text
config/deploy/targets/macbook-local.json
```

Recommended shape:

```json
{
  "id": "macbook-local",
  "environment": "local-smoke",
  "host": "127.0.0.1",
  "runner": "woodpecker-agent-macbook",
  "deployMethod": "local-process",
  "workspaceRoot": "/Users/judangs/project/personal/front/collab-mono",
  "artifactSource": "workspace-build",
  "owner": "local-ci",
  "secretSourcePolicy": {
    "committedEnv": "non-secret-defaults-only",
    "localSecrets": "config/ci/woodpecker/woodpecker.env",
    "ciSecrets": "woodpecker-repository-secrets",
    "vercelSecretsManifest": "config/vercel/env.manifest.json"
  },
  "envFile": "config/ci/env/develop.env",
  "services": [
    {
      "id": "web",
      "package": "@collab/app-web",
      "command": ["npm", "run", "serve:web"],
      "url": "http://127.0.0.1:5173",
      "healthUrl": "http://127.0.0.1:5173/"
    },
    {
      "id": "workspace",
      "package": "@collab/app-board",
      "command": ["npm", "run", "serve:board"],
      "url": "http://127.0.0.1:3002",
      "healthUrl": "http://127.0.0.1:3002/workspace/health"
    },
    {
      "id": "team",
      "package": "@collab/app-admin",
      "command": ["npm", "run", "serve:admin"],
      "url": "http://127.0.0.1:3003",
      "healthUrl": "http://127.0.0.1:3003/team/health"
    }
  ],
  "profiles": {
    "web-only": ["web"],
    "backend-lite": ["workspace", "team"]
  },
  "profileSmokeCommands": {
    "web-only": [["npm", "run", "smoke:mcp-chat"]],
    "backend-lite": []
  },
  "logsDir": ".tmp/ci-local-smoke/logs",
  "pidFile": ".tmp/ci-local-smoke/services.json",
  "rollback": {
    "strategy": "stop-local-processes",
    "command": "node config/ci/scripts/stop-local-services.mjs"
  }
}
```

Production-like deploy must not be enabled until target descriptors include:

- target id;
- host;
- deploy method;
- service list;
- health URLs;
- logs path;
- rollback strategy;
- secret source policy;
- owner.

## Woodpecker Configuration

Add:

```text
.woodpecker/ci.yml
.woodpecker/main-local-smoke.yml
config/ci/woodpecker/README.md
config/ci/woodpecker/docker-compose.yml
config/ci/woodpecker/woodpecker.env.example
```

### `config/ci/woodpecker/docker-compose.yml`

Purpose:

- run Woodpecker server and a Docker backend agent on the MacBook;
- keep local CI infrastructure reproducible;
- avoid GitHub-hosted runner usage.

The file should not contain secrets. Use `config/ci/woodpecker/woodpecker.env`
or secret manager values for GitHub OAuth App credentials and Woodpecker agent
secrets. Use a GitHub OAuth App, not a GitHub App.

GitHub credential setup must use the OAuth App flow:

```text
GitHub -> Developer settings -> OAuth Apps -> New OAuth App
```

The operator should fill:

```text
Application name: collab CICD
Homepage URL: <WOODPECKER_HOST>
Authorization callback URL: <WOODPECKER_HOST>/authorize
```

The OAuth App Client ID becomes `WOODPECKER_GITHUB_CLIENT`, and the OAuth App
Client Secret becomes `WOODPECKER_GITHUB_SECRET`. The GitHub App creation flow
is out of scope for this implementation: if the setup UI shows Repository
permissions, Organization permissions, Account permissions, webhook secrets, or
installation permissions, the operator is in the wrong GitHub product surface
for the current Woodpecker configuration. `WOODPECKER_AGENT_SECRET` is generated
locally and only authenticates Woodpecker server/agent communication.

Supporting scripts:

```text
config/ci/scripts/describe-woodpecker-github-oauth.mjs
config/ci/scripts/generate-woodpecker-agent-secret.mjs
config/ci/scripts/validate-woodpecker-env.mjs
config/ci/scripts/audit-turborepo-ci.mjs
config/ci/scripts/sync-turborepo-remote-cache-secrets.mjs
config/ci/scripts/manage-woodpecker-docker.mjs
config/ci/scripts/run-woodpecker-local-agent.mjs
config/ci/scripts/stop-woodpecker-local-agent.mjs
config/ci/scripts/start-woodpecker-public-tunnel.mjs
config/ci/scripts/stop-woodpecker-public-tunnel.mjs
config/ci/scripts/verify-woodpecker-repository.mjs
config/ci/scripts/verify-github-woodpecker-status.mjs
config/ci/scripts/verify-cicd-cutover-readiness.mjs
config/ci/scripts/audit-github-actions-migration.mjs
```

These scripts standardize GitHub OAuth callback inspection, secret generation,
Docker compose actions, optional public tunnel startup, local backend agent
startup, Turborepo Remote Cache secret synchronization, and post-activation
repository verification without committing populated secrets.

### `audit-turborepo-ci.mjs`

Responsibilities:

- verify CI wrapper scripts call `turbo run` for quality, typecheck, test, and
  build;
- verify Woodpecker workflows delegate to repository-owned scripts rather than
  bypassing Turborepo;
- verify `turbo.json` defines the CI task graph used by the monorepo;
- verify committed shared CI env keys are represented in `globalEnv`;
- verify secret-like keys are not placed in committed CI env defaults or
  `globalEnv`;
- verify required secret/operator keys are represented in
  `globalPassThroughEnv`;
- report whether Vercel Remote Cache is actually configured through
  `TURBO_TOKEN` and `TURBO_TEAM`, local `.turbo/config.json`, or the Woodpecker
  env file;
- when `WOODPECKER_TOKEN` is available, verify the activated Woodpecker
  repository contains `turbo_token` and `turbo_team` secrets;
- keep Remote Cache absence as a warning while the pipeline can still run
  correctly without cache hits.
- provide a strict `--require-remote-cache` mode for cutover checks that should
  fail unless local Remote Cache credentials and Woodpecker repository secrets
  can both be proven.
- `verify-cicd-cutover-readiness.mjs` must call this audit with
  `--require-remote-cache` because cutover readiness is a branch-protection
  migration gate, not a generic local smoke readiness check.

Turborepo Remote Cache is considered correctly wired when:

- CI scripts run `turbo run` through repository-owned wrappers;
- Woodpecker steps that execute Turbo-backed work expose `TURBO_TOKEN` and
  `TURBO_TEAM` from repository secrets named `turbo_token` and `turbo_team`;
- the host local backend agent can receive the same values from the ignored
  `config/ci/woodpecker/woodpecker.env` file;
- absence of Remote Cache credentials is treated as a performance warning, not
  a functional pipeline blocker.

Use the default audit for normal CI readiness:

```sh
npm run ci:audit-turborepo
```

Use the stricter Remote Cache gate before claiming Vercel Remote Cache is
operational in Woodpecker:

```sh
WOODPECKER_TOKEN=<token> npm run ci:audit-turborepo:remote-cache
```

The aggregate cutover verifier uses this stricter Remote Cache requirement
internally. A standalone default `npm run ci:audit-turborepo` can warn about
provider cache evidence, but `npm run ci:cutover:verify` must keep missing or
unreadable Woodpecker Remote Cache repository secrets as a blocker.

`validate-woodpecker-env.mjs` must fail before `woodpecker up` when the local
env file is missing or GitHub OAuth App credentials and
`WOODPECKER_AGENT_SECRET` are empty. It must mask secret values in output.
The default validation may allow a local `WOODPECKER_HOST` for smoke-testing
the server. A public-host validation mode must also exist and fail before GitHub
repository activation when `WOODPECKER_HOST` points to `localhost`,
`127.0.0.1`, `0.0.0.0`, link-local, `.local`, or private LAN ranges such as
`10.x.x.x`, `172.16.x.x`-`172.31.x.x`, or `192.168.x.x`. A reachability
validation mode should verify that the configured public URL responds over HTTP
after the server or public tunnel is running.
`run-woodpecker-local-agent.mjs` should read the same local env file when it
exists so the Docker backend server and local backend agent use one secret
source.

`sync-turborepo-remote-cache-secrets.mjs` should read
`WOODPECKER_TOKEN`, `TURBO_TOKEN`, and `TURBO_TEAM` from the ignored
Woodpecker env file or shell environment, then add or update Woodpecker
repository secrets named `turbo_token` and `turbo_team` for `push` and
`pull_request` events. It must not print secret values.

### `.woodpecker/ci.yml`

First pipeline groups:

- `quality`;
- `fitness`;
- `typecheck`;
- `test`;
- `build`;
- `loop-architecture`.

The pipeline should call `config/ci/scripts/*` instead of embedding long shell
scripts in YAML.
The workflow should be scoped to `push`, `pull_request`, and `manual` events so
Woodpecker strict lint accepts the configuration and GitHub Actions migration
does not create unbounded event behavior.

Example shape:

```yaml
when:
  - event: [push, pull_request, manual]

steps:
  - name: quality
    image: node:22
    depends_on: []
    commands:
      - npm ci
      - node config/ci/scripts/run-quality.mjs

  - name: fitness
    image: node:22
    depends_on: []
    commands:
      - npm ci
      - npm run fitness

  - name: typecheck
    image: node:22
    depends_on:
      - quality
    commands:
      - npm ci
      - node config/ci/scripts/run-typecheck.mjs

  - name: test
    image: node:22
    depends_on:
      - typecheck
      - fitness
    commands:
      - npm ci
      - node config/ci/scripts/run-test.mjs

  - name: build
    image: node:22
    depends_on:
      - test
      - loop-architecture
    commands:
      - npm ci
      - node config/ci/scripts/run-build.mjs
```

### `.woodpecker/main-local-smoke.yml`

Main-only smoke must run on a Woodpecker local backend agent because it starts
MacBook host processes. Docker backend steps run inside containers and should
not be treated as MacBook local deployments.

```yaml
when:
  - event: push
    branch: main

labels:
  backend: local

steps:
  - name: main-local-smoke
    image: bash
    commands:
      - node --version
      - npm --version
      - npm ci
      - node config/ci/scripts/run-main-local-smoke.mjs --target macbook-local --profile web-only --report-path .tmp/ci-local-smoke/reports/main-local-smoke.json
```

The local backend agent should run as the normal development user, use Node 22,
and be restricted to trusted private repositories.

## CI Service Lifecycle Scripts

Create under `config/ci/scripts/`:

```text
config/ci/scripts/start-local-services.mjs
config/ci/scripts/wait-on-http.mjs
config/ci/scripts/stop-local-services.mjs
config/ci/scripts/run-smoke-command.mjs
config/ci/scripts/run-main-local-smoke.mjs
config/ci/scripts/validate-main-local-smoke-report.mjs
config/ci/scripts/run-test.mjs
config/ci/scripts/check-local-prerequisites.mjs
config/ci/scripts/validate-woodpecker-workflows.mjs
config/ci/scripts/validate-woodpecker-required-checks.mjs
config/ci/scripts/validate-woodpecker-env.mjs
config/ci/scripts/describe-woodpecker-github-oauth.mjs
config/ci/scripts/run-woodpecker-local-agent.mjs
config/ci/scripts/stop-woodpecker-local-agent.mjs
config/ci/scripts/start-woodpecker-public-tunnel.mjs
config/ci/scripts/stop-woodpecker-public-tunnel.mjs
config/ci/scripts/audit-main-local-smoke-readiness.mjs
```

### `check-local-prerequisites.mjs`

Responsibilities:

- verify Node 22 for local backend agents;
- verify required host commands such as `node`, `npm`, and `lsof`;
- verify Docker daemon availability for the Woodpecker Docker backend profile;
- verify Dapr CLI availability for the `dapr-chat` profile;
- verify the requested deployment target descriptor can be loaded.

### `validate-woodpecker-workflows.mjs`

Responsibilities:

- verify required Woodpecker workflow files exist;
- verify CI workflow uses one `install` step for `npm ci`;
- verify quality, fitness, typecheck, test, and build dependencies are wired;
- verify `main-local-smoke` is main-push-only and targets the local backend;
- keep repository-level workflow contract checks available before
  `woodpecker-cli lint` is installed.

### `validate-woodpecker-required-checks.mjs`

Responsibilities:

- load `config/ci/woodpecker/required-checks.json`;
- verify every declared workflow file exists;
- verify every declared step exists in the referenced Woodpecker workflow;
- verify pull-request merge checks cover `loop-architecture`, `quality`,
  `fitness`, `typecheck`, `test`, and `build`;
- verify main-push smoke checks include `main-local-smoke`;
- fail before branch-protection migration when the repository-owned required
  check contract drifts from actual Woodpecker workflow steps.

### `validate-woodpecker-env.mjs`

Responsibilities:

- verify `config/ci/woodpecker/woodpecker.env` exists before starting the local
  Woodpecker server;
- verify required GitHub OAuth App fields and `WOODPECKER_AGENT_SECRET` are
  populated;
- mask secret values in all output;
- support `--require-public-host` so GitHub activation checks can fail when
  `WOODPECKER_HOST` is still a local-only or private-network URL;
- support `--check-reachable` so GitHub activation checks can verify the
  configured public URL responds before relying on callback/webhook delivery;
- keep `ci:woodpecker:config` usable without secrets while making
  `ci:woodpecker:up` fail early when secrets are missing.

### `describe-woodpecker-github-oauth.mjs`

Responsibilities:

- read `WOODPECKER_HOST` without printing GitHub client secrets or agent
  secrets;
- print the GitHub OAuth App homepage URL and authorization callback URL;
- probe the configured host and report whether it currently responds over
  HTTP;
- keep OAuth App field setup reproducible from repository-owned scripts.

### `verify-woodpecker-repository.mjs`

Responsibilities:

- derive the GitHub `owner/name` from `origin` or accept `--repo owner/name`;
- read the configured Woodpecker server URL from the local env file without
  printing GitHub OAuth secrets;
- use `WOODPECKER_TOKEN` when provided to verify the repository is visible and
  active in Woodpecker;
- explain that `WOODPECKER_TOKEN` is a Woodpecker user token, not a GitHub
  token;
- support `--strict` for post-activation gates where a missing token or inactive
  repository should fail the shell.

### `verify-github-woodpecker-status.mjs`

Responsibilities:

- derive the GitHub `owner/name` and current commit SHA from the repository;
- use `GITHUB_TOKEN`, `GH_TOKEN`, GitHub CLI auth, or the local git credential
  helper without printing token values;
- load `config/ci/woodpecker/required-checks.json` before external token checks
  so repository-owned check expectations are validated even when GitHub access
  is not configured yet;
- verify GitHub combined statuses and check-runs can be queried for the current
  commit;
- detect visible Woodpecker status evidence by status/check-run naming or the
  configured Woodpecker host URL;
- verify every pull-request merge check declared in the required-checks
  manifest is visible on the commit after a Woodpecker run;
- read main branch protection when the token has permission and report whether
  required checks match the manifest patterns;
- support `--strict` so the branch-protection switch cannot proceed when
  Woodpecker status evidence is missing.

### `verify-cicd-cutover-readiness.mjs`

Responsibilities:

- aggregate `audit-main-local-smoke-readiness`,
  `audit-turborepo-ci`, `audit-vercel-env`, `verify-woodpecker-repository`,
  and `verify-github-woodpecker-status`;
- run the Turborepo audit with the Remote Cache requirement enabled because
  cutover readiness must prove both local cache credentials and Woodpecker
  repository secrets;
- require Vercel env manifest boundary validation while treating unavailable
  Vercel CLI/provider evidence as a warning until a linked Vercel project is
  available;
- emit one operator-facing pass/blocker summary for the GitHub Actions cutover;
- support `--report-path` so cutover evidence can be stored under
  `.tmp/ci-local-smoke/reports/`;
- support `--strict` as the final gate after removing GitHub Actions workflow
  execution.

### `audit-github-actions-migration.mjs`

Responsibilities:

- inspect `.github/workflows/ci.yml` without mutating it;
- report whether a GitHub Actions workflow file still exists;
- report whether automatic `push` or `pull_request` triggers remain if a
  workflow file is present;
- support `--require-absent` so cleanup can enforce that
  `.github/workflows/ci.yml` is removed.

### `start-woodpecker-public-tunnel.mjs`

Responsibilities:

- start an optional Cloudflare quick tunnel for the local Woodpecker server when
  no fixed public IP or DNS name is available;
- capture the generated public URL from tunnel logs;
- write tunnel pid, target URL, public URL, callback URL, and log path under
  `.tmp/ci-woodpecker/`;
- avoid printing or storing GitHub OAuth secrets.

### `stop-woodpecker-public-tunnel.mjs`

Responsibilities:

- stop the recorded tunnel process when it is still running;
- remove tunnel metadata so a later run can create a fresh public URL.

### `run-woodpecker-local-agent.mjs`

Responsibilities:

- run the Woodpecker local backend agent with Node 22 first in `PATH`;
- read the shared Woodpecker env file so server and agent use the same
  `WOODPECKER_AGENT_SECRET`;
- support a foreground mode for interactive operation;
- support `--daemon` so local smoke execution can be backed by a managed host
  agent process with pid/log metadata.

### `stop-woodpecker-local-agent.mjs`

Responsibilities:

- stop the recorded host local backend agent process;
- remove local agent metadata so a later run can start a fresh agent.

### `audit-main-local-smoke-readiness.mjs`

Responsibilities:

- summarize current MacBook readiness for the `main-local-smoke` path;
- check required files, target descriptor, workflow contract, Node version,
  host commands, profile-specific commands such as Dapr CLI, Docker daemon,
  Woodpecker command availability, required ports, provider-neutral env
  compatibility, and GitHub Actions migration state;
- verify local Woodpecker env secrets are configured without printing secret
  values;
- verify `WOODPECKER_HOST` is public and reachable before GitHub activation;
- verify the managed host local backend agent process is running;
- verify target `envFile` exists and can be used as non-secret runtime defaults;
- support `--profile` so `web-only` and `backend-lite` readiness can be checked
  independently;
- default to report-only output so operators can inspect blockers without
  failing their shell;
- support `--strict` so CI or release scripts can fail when blockers remain.
- support `--report-path` so readiness results are written under
  `.tmp/ci-local-smoke/reports` for Woodpecker artifacts or local diagnostics.

### `start-local-services.mjs`

Responsibilities:

- read target descriptor from `config/deploy/targets`;
- execute stop-then-restart policy before starting a profile;
- validate required ports and refuse unmanaged conflicts;
- start service commands with `child_process.spawn`;
- write logs under `.tmp/ci-local-smoke/logs/`;
- write metadata to `.tmp/ci-local-smoke/services.json`;
- support profiles: `web-only`, `backend-lite`, `dapr-chat`;
- treat command-only profiles such as `dapr-chat` as an explicit no-op start
  when smoke commands are declared;
- refuse to deploy if target is missing required fields.
- reuse `Makefile` targets where they are the canonical command for a profile,
  especially `make infra-up`, `make infra-down`, and `make health`.

### `wait-on-http.mjs`

Responsibilities:

- poll HTTP readiness;
- support `--url`, `--timeout-ms`, `--interval-ms`, `--expect-status`, `--name`;
- print last failure reason;
- exit non-zero on timeout.

### `stop-local-services.mjs`

Responsibilities:

- read `.tmp/ci-local-smoke/services.json`;
- send `SIGTERM`;
- wait briefly;
- send `SIGKILL` for remaining processes;
- exit zero if no services were started;
- print log paths.

### `run-smoke-command.mjs`

Responsibilities:

- execute smoke commands while preserving stdout/stderr logs;
- parse JSON output when the smoke command emits structured results;
- fail when a result includes `ok: false`, even if the process exits with code
  `0`;
- keep command-specific interpretation outside Woodpecker YAML.

### `run-main-local-smoke.mjs`

Responsibilities:

- validate the target descriptor;
- run local prerequisite checks before host deployment;
- run the build phase;
- stop previously owned local-smoke processes;
- start the requested profile;
- wait for every profile service health URL;
- run profile-specific smoke commands declared by the target descriptor;
- always stop owned local-smoke processes in a `finally` path;
- support `--report-path` so main smoke results include step status, logs
  directory, service health targets, smoke commands, cleanup result, and error
  details under `.tmp/ci-local-smoke/reports/`.

### `run-dapr-smoke.mjs`

Responsibilities:

- reuse `@collab/app-infra` Dapr lifecycle scripts instead of duplicating Dapr
  runtime behavior in CI code;
- start the local Dapr profile in an isolated process group so child Dapr
  sidecars and Vite/RSC app processes cannot keep inherited smoke-command pipes
  open after the health check succeeds;
- stop the whole local Dapr process group on success, failure, timeout, or
  runner signal;
- fail if Dapr CLI is unavailable or the local Dapr health probe does not pass
  within the configured startup timeout.

### `validate-main-local-smoke-report.mjs`

Responsibilities:

- validate the JSON report emitted by `run-main-local-smoke.mjs`;
- verify target/profile, schema version, success state, required execution
  steps, cleanup evidence, and service log paths;
- support `--strict` so Woodpecker `main-local-smoke` can fail if the smoke
  report is missing, malformed, or inconsistent with the pipeline result.

## Deployment Pipeline Checkpoints

Before a deploy or smoke run, check:

- selected target exists;
- selected target is allowed for the branch/event;
- service commands are local to the target and do not mutate source files;
- required ports are available after applying the stop-then-restart policy;
- unmanaged port conflicts fail the deployment before starting new services;
- required secrets are present but not logged;
- rollback command exists;
- health URLs are declared.

After deploy or smoke run, check:

- all health URLs pass;
- smoke command passes;
- live e2e passes when enabled;
- logs are collected;
- services are stopped for local-smoke targets;
- GitHub commit status is updated by Woodpecker.

## Health Endpoint Plan

| Service         |        Default port | Readiness target    |
| --------------- | ------------------: | ------------------- |
| web app preview |              `5173` | `/`                 |
| team API        |              `3003` | `/team/health`      |
| workspace API   |              `3002` | `/workspace/health` |
| chat gateway    |              `3301` | `/health`           |
| plugin catalog  | configured app port | `/health`           |

The managed `dapr-chat` profile should use the non-default chat gateway port so
local smoke runs do not accidentally connect to an unmanaged developer process
on `3001`.

`make health` is the reference command for current health URL behavior. Any
target descriptor or Woodpecker smoke step that disagrees with `make health`
must be updated or justified in this document.

## Validation Strategy

PR validation remains:

- format and lint;
- UI boundary check;
- fitness;
- typecheck;
- test;
- build;
- loop architecture checks.

`main` push smoke adds:

- fresh install;
- production-ish build;
- target descriptor validation;
- local service start on MacBook;
- readiness checks;
- smoke command;
- selected live e2e checks;
- logs/artifacts under local Woodpecker storage.

Coverage threshold should be a separate required status and must not be mixed
into deploy smoke. The Woodpecker `coverage` step runs
`npm run ci:coverage`, which is the strict readiness gate for coverage wiring,
threshold declarations, and required-check publication. Full package coverage
execution remains available as `npm run ci:coverage:run`; it should become the
required status only after every Vitest-backed package can satisfy the 80%
thresholds without excluding real product code.

## Agent Workflow Architecture

This plan uses the pre-route workflow framework as report-only planning
evidence. It does not change runtime routing, socket payloads, or concrete agent
binding. The selected architecture is a `pipeline` at the top level with nested
`fan_out_fan_in`, `expert_pool`, and `generator_validator` phases where the
source evidence benefits from parallel review.

Pattern selection follows the evidence signal matrix in
[Pre Route Agent Workflow Framework Reference](../harness/pre-route-agent-workflow-framework-reference.md):

- ordered handoff across CI/CD stages maps to `pipeline`;
- independent review across cost, operations, and repository criteria maps to
  `fan_out_fan_in`;
- technology choice and fallback policy maps to `expert_pool`;
- bounded file/script generation plus validation maps to
  `generator_validator`;
- cross-cutting synthesis is owned by one CI/CD supervisor role, but this plan
  does not require a runtime `supervisor` implementation.

### Pre-Route Classification Applied To This Plan

The pre-route reference says pattern selection should be derived from the
current source evidence instead of copied from a fixed phase list. For this
CI/CD plan, the source evidence is:

- repository-local CI/deploy state under `config/ci/`, `config/deploy/`,
  `.woodpecker/`, `package.json`, and `Makefile`;
- target-specific environment facts such as Node version, Docker daemon state,
  Dapr availability, port ownership, and service health URLs;
- governance evidence from loop architecture checks, `fitness`, branch
  protection, and GitHub Actions migration status;
- smoke evidence from `web-only`, `backend-lite`, and `dapr-chat` profiles.

The extracted workflow boundary is **main branch local smoke CI/CD on the
MacBook target**. The extracted phases are the implementation phases below, not
generic framework phases. Each phase keeps a report-only workflow candidate
until its validation evidence passes.

Classification order for this plan:

1. Read the target plan, repository scripts, Woodpecker files, and target
   descriptor.
2. Identify whether the phase changes CI provider setup, deployment target
   state, local process lifecycle, smoke verification, or source-control
   governance.
3. Detect the phase evidence signal:
   ordered handoff, independent review, capability-specific branching, or
   produce-validate-revise.
4. Select the primary pattern and nested pattern from the pre-route signal
   matrix.
5. Bind roles, communication policy, validation command, stop condition, and
   observation metric.
6. Keep unresolved environmental blockers visible instead of turning them into
   code changes.

### Selected Architecture

Use a **pipeline of bounded phase candidates** because CI/CD work has an
ordered delivery shape: plan, infrastructure, target registry, lifecycle
scripts, pipeline YAML, GitHub migration, then expanded smoke profiles.

Inside that pipeline:

- use `fan_out_fan_in` for evidence that can be inspected independently, such
  as Woodpecker suitability, MacBook readiness, repository command ownership,
  and deployment safety;
- use `expert_pool` when the phase requires a bounded specialist decision, such
  as CI engine selection, local backend versus Docker backend, or Dapr profile
  eligibility;
- use `generator_validator` for any artifact-producing step, because files
  must be generated, checked, revised, and then accepted;
- use a lightweight `supervisor` role only as a planning responsibility owned
  by the CI/CD maintainer, not as a runtime agent or new application module.

This structure improves the work over a single serial loop because readiness
diagnostics, CI provider wiring, target descriptor design, and lifecycle script
validation can expose different root causes at the same time. It also lowers
token and elapsed-time cost by giving each lane a small evidence bundle and a
specific output contract instead of repeatedly re-reading the full repository.

### Workflow Candidate Summary

| Candidate phase                 | Evidence signal                    | Primary pattern       | Nested pattern        | Output contract                                         |
| ------------------------------- | ---------------------------------- | --------------------- | --------------------- | ------------------------------------------------------- |
| CI framework selection          | capability-specific branching      | `expert_pool`         | `pipeline`            | selected CI engine, fallback rule, cost rationale       |
| Current MacBook readiness audit | independent review across criteria | `fan_out_fan_in`      | `expert_pool`         | readiness findings, blockers, required settings         |
| Woodpecker local infrastructure | produce, validate, revise          | `generator_validator` | `pipeline`            | server/agent config, secret policy, Docker prerequisite |
| Secret ownership governance     | independent review plus validation | `fan_out_fan_in`      | `generator_validator` | Vercel manifest, provider boundary, fitness evidence    |
| Deployment target registry      | produce, validate, revise          | `generator_validator` | `pipeline`            | target descriptor, rollback, stop-then-restart policy   |
| Service lifecycle scripts       | produce, validate, revise          | `generator_validator` | `pipeline`            | start/wait/stop/smoke scripts and log contract          |
| Woodpecker pipeline integration | ordered evidence handoff           | `pipeline`            | `generator_validator` | `.woodpecker/*.yml`, check names, main-only smoke       |
| GitHub Actions cleanup          | ordered evidence handoff           | `pipeline`            | none                  | branch protection switched to Woodpecker statuses       |
| Dapr and live chat expansion    | independent review across criteria | `fan_out_fan_in`      | `expert_pool`         | Redis/Dapr readiness, live e2e result, unresolved risks |

### Role And Communication Policy

| Role                | Responsibility                                       | Communication policy          | Output                                         |
| ------------------- | ---------------------------------------------------- | ----------------------------- | ---------------------------------------------- |
| CI/CD maintainer    | final synthesis and sequencing                       | `final_synthesis`             | accepted phase outputs and unresolved blockers |
| CI reviewer         | CI framework and status reporting review             | `parallel_report_aggregation` | Woodpecker suitability and GitHub status notes |
| operations reviewer | MacBook, Docker, port, service lifecycle review      | `parallel_report_aggregation` | local deployment readiness findings            |
| repository reviewer | Makefile, package scripts, config ownership review   | `parallel_report_aggregation` | command reuse and ownership recommendations    |
| secret reviewer     | Vercel, Woodpecker, Turbo, local env boundary review | `parallel_report_aggregation` | secret ownership matrix and fitness findings   |
| generator           | create target/script/pipeline artifacts              | `direct_handoff`              | bounded artifact proposal                      |
| validator           | run static checks and smoke validations              | `evaluator_feedback`          | pass/fail report and revision request          |
| migration reviewer  | GitHub Actions cleanup and branch protection review  | `direct_handoff`              | cleanup readiness decision                     |

Aggregation rule:

- parallel reviewers report findings as `accepted`, `rejected`, or
  `unresolved`;
- unresolved findings must be attached to the phase output before fan-in;
- the CI/CD maintainer may sequence the next phase only when required output
  contracts are present or the missing evidence is listed as a stop condition.

Disagreement policy:

- cost/governance disagreements defer GitHub Actions cleanup;
- operations disagreements defer MacBook deployment but do not block CI
  configuration drafting;
- service health disagreements keep the affected service out of required smoke
  profiles until a stable readiness endpoint exists.

### Parallel Work Lanes

The work can be accelerated through bounded parallel lanes:

| Lane                 | Parallel work                                                      | Depends on                    | Fan-in gate                              |
| -------------------- | ------------------------------------------------------------------ | ----------------------------- | ---------------------------------------- |
| A. Woodpecker infra  | `config/ci/woodpecker/README.md`, compose config, secret docs      | Docker prerequisite audit     | Woodpecker config validates              |
| B. Target registry   | `config/deploy/README.md`, `macbook-local.json`, validation schema | Makefile health and port map  | descriptor validates                     |
| C. Lifecycle scripts | start/wait/stop/smoke wrappers                                     | target descriptor draft       | web-only profile starts and stops        |
| D. Pipeline YAML     | `.woodpecker/*.yml`, check names, branch filters                   | script command contract       | Woodpecker lint passes                   |
| E. Health audit      | service endpoint map, Dapr/chat readiness                          | Makefile and running services | required smoke profile has stable probes |
| F. Actions cleanup   | GitHub Actions workflow removal                                    | Woodpecker statuses visible   | GitHub Actions workflow absent           |
| G. Secret governance | Vercel env manifest, env audits, fitness boundary                  | current env ownership docs    | Vercel-owned secrets cannot be committed |

Safe parallelism:

- lanes A, B, E, and G can start together because they read shared evidence but
  write different files;
- lane G can fan in independently with `npm run fitness` and Vercel env
  manifest validation, and it must not wait for Woodpecker runtime availability;
- lane C can start with a draft target descriptor but must fan in with lane B
  before validation;
- lane D should wait for the script command names from lane C;
- lane F must wait until Woodpecker commit statuses are visible in GitHub.

### Parallel Execution Contract

Parallel work must remain bounded by source ownership and fan-in evidence.

Worker cap:

- run at most three implementation lanes in parallel for this plan;
- prefer lanes A, B, and E as the first parallel set because they produce
  independent artifacts and reveal infrastructure, target, and health blockers
  early;
- run lane G alongside that first set when the task touches environment
  variables, credentials, or provider-specific secret ownership;
- start lane C only after lane B has a target descriptor draft;
- start lane D only after lifecycle command names are stable;
- keep lane F serial because branch protection and GitHub Actions cleanup are
  governance changes.

Fan-in contract:

- every lane reports changed files, validation commands, blockers, and
  unresolved assumptions;
- the CI/CD maintainer accepts a lane only when its output contract and
  validation refs are present;
- if two lanes disagree about a command, port, health URL, or ownership
  boundary, the repository evidence wins over speculative implementation;
- environmental blockers such as Node version, Docker daemon state, Dapr
  availability, and unmanaged ports are recorded as readiness blockers instead
  of patched around in code;
- no lane may reintroduce GitHub Actions workflow execution after the
  Woodpecker-only cleanup.

Failure isolation:

- lane A failures should block Woodpecker execution but not target descriptor
  drafting;
- lane B failures should block service startup and pipeline deploy steps;
- lane C failures should block smoke execution and require rollback metadata
  inspection;
- lane D failures should block CI status publication;
- lane E failures should remove the affected profile from required smoke until
  a stable readiness or smoke endpoint exists;
- lane F failures should leave GitHub Actions in place.
- lane G failures should block secret-related cutover claims but should not
  block non-secret target descriptor drafting.

### Governance, Hooks, And Tool Binding

Governance refs:

- loop architecture checks remain report and validation evidence;
- `fitness` is a required quality gate;
- `main` deploy smoke must not mutate source files or commit generated
  artifacts;
- GitHub Actions cleanup cannot proceed until Woodpecker branch protection
  evidence exists.

Hook refs:

- `before_phase`: confirm required evidence files and ownership boundaries;
- `before_validation`: check Docker/Woodpecker/Dapr availability for phases
  that need them;
- `after_validation`: collect logs and command outputs into the phase report;
- `on_interruption`: preserve current port ownership, logs, and unresolved
  blockers;
- `on_resume`: re-run readiness audit before starting local deployment.

Tool grants:

- filesystem edits are allowed for planned repository files;
- Docker and Woodpecker commands are allowed only after local prerequisites are
  documented;
- GitHub branch protection changes are manual/operator actions until a safe
  repository administration path is documented;
- destructive process cleanup is forbidden by default for unmanaged PIDs.

### Observation And Improvement Metrics

Each implementation phase should report:

- elapsed time and whether work ran in parallel or serially;
- token-heavy investigation avoided by reusing `Makefile` and config refs;
- validation command runtime;
- blocker count and whether each blocker is environmental, design, or code;
- number of services started, stopped, and left running;
- smoke pass/fail reason, including structured `ok: false` failures.
- evidence reuse ratio: whether the phase reused existing `Makefile`,
  `package.json`, target descriptor, or script contracts instead of adding
  parallel command semantics;
- fan-in quality: accepted, rejected, and unresolved finding counts for each
  parallel lane;
- root-cause category: environment, repository configuration, CI provider,
  deployment target, service readiness, or test semantics.

Expected improvements:

- faster implementation through parallel lanes A/B/E;
- lower token use because each lane has explicit evidence refs and output
  contracts;
- better root-cause discovery because readiness, port ownership, health
  endpoints, and smoke semantics are separate reviewer responsibilities;
- safer cleanup because GitHub Actions removal is gated by visible Woodpecker
  status evidence.

## Stop Conditions

Stop and write a follow-up plan if:

- Woodpecker cannot update GitHub commit status for the private repository;
- MacBook target cannot run Docker or Woodpecker agent reliably;
- a deploy target has no rollback strategy;
- a service has no stable readiness endpoint and no safe smoke endpoint;
- Dapr initialization requires untracked secrets or external infrastructure;
- pipeline scripts need to mutate source files or commit generated artifacts;
- deployment requires repository write permissions;
- live e2e depends on unavailable external services.

## Implementation Phases

### Phase 1. Plan Rewrite And Ownership

Work:

1. Keep this plan under `docs/plan/harness/`.
2. Select Woodpecker CI as the primary self-hosted CI engine.
3. Keep `config/ci/` as CI orchestration owner.
4. Add `config/deploy/` as deployment target owner.
5. Mark GitHub Actions cleanup as a staged migration, not an immediate delete.

Validation:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_links.py docs/plan/harness
```

### Phase 2. Woodpecker Local Infrastructure

Work:

1. Add `config/ci/woodpecker/README.md`.
2. Add `config/ci/woodpecker/docker-compose.yml`.
3. Add `config/ci/woodpecker/woodpecker.env.example`.
4. Document GitHub OAuth App setup, webhook requirements, and agent secret
   handling.
5. Document how the MacBook starts/stops Woodpecker server and agent.
6. Add scripts for agent secret generation, Docker compose actions, and local
   backend agent execution.
7. Document that Docker Desktop or another Docker daemon must be running before
   starting Woodpecker or Redis-backed profiles.

Validation:

```sh
docker compose -f config/ci/woodpecker/docker-compose.yml config
npm run ci:woodpecker:config
npm run ci:woodpecker:secret
```

### Phase 2.5. Vercel Secret Governance

Work:

1. Add `config/vercel/env.manifest.json` as the committed contract for
   Vercel-owned app runtime/build secrets.
2. Add `config/ci/scripts/validate-vercel-env-manifest.mjs`.
3. Add `config/ci/scripts/audit-vercel-env.mjs`.
4. Add `config/ci/scripts/run-with-vercel-env.mjs` if local commands need
   linked Vercel env values without writing `.env.local`.
5. Add root npm aliases such as `vercel:env:validate`,
   `vercel:env:audit`, and `vercel:env:run`.
6. Extend governance fitness with a Vercel ownership rule:
   Vercel-owned sensitive keys must not appear in committed CI env defaults or
   `turbo.json` `globalEnv`.
7. Keep Woodpecker-only credentials such as `WOODPECKER_TOKEN`,
   `WOODPECKER_AGENT_SECRET`, and `WOODPECKER_GITHUB_SECRET` out of the Vercel
   manifest.
8. Document operator flow for adding preview/production sensitive environment
   variables through Vercel CLI or dashboard.
9. Add the Vercel-first workflow to this plan and keep it aligned with
   `config/ci/README.md` and `config/ci/woodpecker/README.md`.
10. Ensure `ci:cutover:report` distinguishes repository blockers from
    `operator-secret` and `external-provider` blockers so unresolved provider
    setup does not hide source-level completion.

Validation:

```sh
npm run vercel:env:validate
npm run fitness
npm run ci:cutover:report
```

When a linked Vercel project and `VERCEL_TOKEN` are available:

```sh
npm run vercel:env:audit
```

### Phase 3. Deployment Target Registry

Work:

1. Add `config/deploy/README.md`.
2. Add `config/deploy/targets/macbook-local.json`.
3. Add target validation to `start-local-services.mjs` or a separate
   `config/deploy/scripts/validate-target.mjs`.
4. Encode required ports and health URLs from the `Makefile` health target.
5. Mark the default conflict policy as `stop-then-restart`.

Validation:

```sh
npm run deploy:validate-target
node config/deploy/scripts/validate-target.mjs config/deploy/targets/macbook-local.json
```

### Phase 4. Local Service Lifecycle Scripts

Work:

1. Add `config/ci/scripts/start-local-services.mjs`.
2. Add `config/ci/scripts/wait-on-http.mjs`.
3. Add `config/ci/scripts/stop-local-services.mjs`.
4. Add `config/ci/scripts/run-smoke-command.mjs`.
5. Start with `web-only` profile.
6. Store logs and pid metadata under `.tmp/ci-local-smoke/`.
7. Implement stop-then-restart behavior before each local-smoke run.
8. Fail on unmanaged port conflicts and print PID/command diagnostics.
9. Assert structured smoke output so `ok: false` fails the pipeline.

Validation:

```sh
node config/ci/scripts/start-local-services.mjs --target macbook-local --profile web-only
node config/ci/scripts/wait-on-http.mjs --name web --url http://127.0.0.1:5173 --timeout-ms 60000
node config/ci/scripts/run-smoke-command.mjs -- npm run smoke:mcp-chat
node config/ci/scripts/stop-local-services.mjs
npm run ci:main-local-smoke:report
npm run ci:main-local-smoke:validate-report
```

### Phase 5. Woodpecker Pipeline

Work:

1. Add `.woodpecker/ci.yml`.
2. Add `.woodpecker/main-local-smoke.yml`.
3. Run quality, fitness, typecheck, build, and loop architecture checks.
4. Add branch-gated `main-local-smoke` on a local backend agent.
5. Ensure Woodpecker check names are unique and usable by GitHub branch
   protection.

Validation:

```sh
woodpecker-cli lint .woodpecker/ci.yml
woodpecker-cli lint .woodpecker/main-local-smoke.yml
node config/ci/scripts/validate-woodpecker-workflows.mjs
npm run ci:validate-woodpecker:strict
node config/ci/scripts/audit-turborepo-ci.mjs
node config/ci/scripts/audit-main-local-smoke-readiness.mjs --target macbook-local
node config/ci/scripts/audit-main-local-smoke-readiness.mjs --target macbook-local --profile backend-lite
node config/ci/scripts/audit-main-local-smoke-readiness.mjs --target macbook-local --profile dapr-chat
npm run ci:audit-local-smoke:report
```

### Phase 6. GitHub Actions Cleanup

Work:

1. Confirm Woodpecker checks appear on GitHub PRs.
2. Update branch protection required checks to Woodpecker statuses.
3. Remove `.github/workflows/ci.yml`.
4. Verify GitHub Actions remains absent.

Validation:

- GitHub branch protection or rulesets list Woodpecker checks where supported.
- Pushing to `agent/**` triggers Woodpecker and does not trigger paid GitHub
  Actions minutes.

Repository-owned validation:

```sh
npm run ci:woodpecker:sync-turbo-secrets
npm run ci:audit-turborepo:remote-cache
npm run vercel:env:validate
npm run vercel:env:audit
npm run ci:audit-coverage
npm run ci:audit-github-actions-migration
npm run ci:github:verify-woodpecker-status:strict
npm run ci:cutover:verify:strict
npm run ci:cutover:report
```

### Phase 7. Dapr And Live Chat Expansion

Work:

1. Extend target descriptor with Redis/Dapr services.
2. Reuse `config/ci/scripts/run-dapr-smoke.mjs` where possible.
3. Add `dapr-chat` as a managed chat-gateway profile that starts
   `@collab/app-chat-gateway` on `127.0.0.1:3301` and reuses
   `config/ci/scripts/run-dapr-smoke.mjs`.
4. Run `npm run test:chat-runtime --workspace @collab/e2e` as a profile smoke
   command after Dapr smoke passes.
5. Validate the generated `dapr-chat` smoke report and ensure no Dapr sidecar
   process remains after cleanup.

Validation:

```sh
npm run ci:audit-dapr-chat-smoke:strict
npm run ci:dapr-chat-smoke:report
npm run ci:dapr-chat-smoke:validate-report
```

## Completion Criteria

- Woodpecker is selected and documented as the primary CI/CD engine.
- GitHub Actions cleanup path is documented.
- MacBook local deployment target is specified under `config/deploy/targets`.
- `config/ci/scripts/start-local-services.mjs`,
  `config/ci/scripts/wait-on-http.mjs`, and
  `config/ci/scripts/stop-local-services.mjs` are planned as provider-neutral
  scripts.
- Woodpecker pipeline calls repository scripts instead of embedding long shell
  logic.
- `main` push starts at least the `web-only` service profile on the MacBook and
  verifies readiness.
- logs are collected under `.tmp/ci-local-smoke/logs`.
- Dapr/live chat smoke is either implemented or explicitly left as a later phase
  with stop conditions.
- GitHub branch protection or rulesets use Woodpecker checks where supported.
- GitHub Actions workflow execution is absent from `.github/workflows/`.
- `npm run ci:audit-local-smoke:strict` has no blockers on the MacBook
  target before claiming local deployment readiness.
- `npm run ci:dapr-chat-smoke:report` and
  `npm run ci:dapr-chat-smoke:validate-report` pass before claiming Dapr/live
  chat expansion readiness.
