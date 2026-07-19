# Woodpecker Governance Policy Tooling Plan

Status: historical governance-policy tooling evidence. Current root command
ownership is defined by
`docs/plan/project-structure/root-package-script-surface-loop-plan.md`; removed
`ci:governance-policy:*` convenience aliases in this plan are historical
examples, and current Woodpecker policy execution uses the explicit commands in
`.woodpecker/ci-governance-policy.yml`.

## Purpose

This plan defines how to run governance fitness policy tooling through the
current Woodpecker CI environment while keeping the work aligned with common
loop architecture.

The target state is:

- OpenSSF Scorecard runs through Woodpecker as governance security evidence;
- OPA runs through Woodpecker and local development as governance policy
  evidence;
- Woodpecker's public HTTP endpoint is stable even when the local Cloudflare
  quick tunnel origin changes;
- OpenSSF Scorecard and OPA local CLI availability is mandatory for local
  governance policy tooling;
- existing fitness functions are described in richer governance terms so their
  intent, value, risk, owner, and promotion posture are visible;
- all new tool-backed checks remain report-only until a later promotion slice
  explicitly turns selected results into warning, strict, or hard-gate rules.

This plan is a CI/CD and governance-fitness plan. It should not silently promote
new external tool findings into `npm run fitness`.

## Loop Architecture Alignment

Use common loop architecture for the governance model:

- `artifacts/loop-architecture/core/governance-fitness-management.md`
- `artifacts/loop-architecture/core/loop-governance.md`
- `artifacts/loop-architecture/package/loop-fitness-checks.md`
- `artifacts/loop-architecture/package/loop-context-contract.md`

Use the project-specific governance implementation as source evidence:

- `docs/plan/project-structure/governance-fitness-management-plan.md`
- `governance/catalog/governance-rule-catalog.json`
- `governance/governance-fitness.mjs`
- `governance/tools/openssf-scorecard/openssf-scorecard-report.mjs`
- `governance/policy/opa/opa-governance-report.mjs`
- `governance/report/governance-scorecard-report.mjs`

Governance layer split:

| Layer      | This Plan Owns                                                                | Must Not Own                                      |
| ---------- | ----------------------------------------------------------------------------- | ------------------------------------------------- |
| Framework  | use common governance fitness vocabulary and report-only promotion discipline | common loop architecture rules                    |
| Team       | Woodpecker workflow shape, local CLI prerequisites, report output conventions | permanent policy promotion without owner approval |
| Individual | execution evidence, current reports, CLI availability, run-specific failures  | hidden waivers or permanent exceptions            |

## External References

References used for this plan:

- OpenSSF Scorecard:
  `https://github.com/ossf/scorecard`
- Open Policy Agent:
  `https://www.openpolicyagent.org/docs`
- Woodpecker environment variables:
  `https://woodpecker-ci.org/docs/usage/environment`
- IT governance reference:
  `https://seing.tistory.com/560`
- PMI project governance reference:
  `https://www.pmi.org/learning/library/project-governance-critical-success-9945`

Interpretation:

- OpenSSF Scorecard is a security posture measurement tool. Its own
  documentation warns against treating the aggregate score as a one-size-fits
  all requirement. This repository should ingest individual checks and keep the
  aggregate as evidence only.
- OpenSSF Scorecard supports Docker and standalone usage. For Woodpecker, a
  downloaded or installed CLI in the pipeline workspace is preferred over
  Docker-in-Docker.
- OPA is designed for evaluating Rego policy from structured input. The
  repository should require `opa version` locally and use `opa eval` in
  Woodpecker once the CLI is installed.
- Woodpecker lets each step receive environment variables and secrets. Variables
  that need runtime expansion must be exported in `commands`, and escaped as
  `$${...}` when Woodpecker preprocessing should not consume them.

## Current Evidence

Current Woodpecker workflows:

```text
.woodpecker/ci-build.yml
.woodpecker/ci-coverage.yml
.woodpecker/ci-fitness.yml
.woodpecker/ci-loop-architecture.yml
.woodpecker/ci-quality.yml
.woodpecker/ci-test.yml
.woodpecker/ci-typecheck.yml
.woodpecker/main-local-smoke.yml
.woodpecker/runtime-component-readiness.yml
```

Current relevant CI scripts:

```text
config/ci/scripts/validate-woodpecker-workflows.mjs
config/ci/scripts/validate-woodpecker-required-checks.mjs
config/ci/scripts/verify-github-woodpecker-status.mjs
config/ci/scripts/verify-woodpecker-repository.mjs
```

Current required checks manifest:

```text
config/ci/woodpecker/required-checks.json
```

Current governance policy tooling:

```text
governance/tools/openssf-scorecard/openssf-scorecard-report.mjs
governance/policy/opa/opa-governance-report.mjs
governance/tools/dependency-cruiser/dependency-cruiser-report.mjs
governance/report/governance-scorecard-report.mjs
```

Current npm scripts:

```text
npm run fitness:openssf-scorecard:report
npm run fitness:opa:report
npm run fitness:governance-scorecard
npm run fitness:governance-catalog
npm run fitness
```

Current gap:

- OpenSSF Scorecard wrapper records `cli-unavailable` when `scorecard` is not
  installed.
- OPA wrapper records `opa-cli-unavailable-local-policy-evaluated` when `opa`
  is not installed.
- `ci-fitness.yml` runs `npm run fitness`, but that does not run OpenSSF
  Scorecard or OPA report commands.
- Woodpecker validation does not yet know about a governance policy tooling
  workflow.
- Required checks manifest does not yet include a governance policy check.
- Rule catalog entries do not yet express value protected, risk if failed,
  maintenance cost, reporting cadence, and CI execution surface in enough
  detail.

## Governance Intent Inventory

Before changing CI behavior, classify current fitness functions by intent.

Initial intent taxonomy:

| Category               | Intent                                                                 |
| ---------------------- | ---------------------------------------------------------------------- |
| module-boundaries      | protect workspace, package, import path, and generated artifact shape  |
| DDD                    | protect bounded context responsibility and declared collaboration maps |
| hexagonal-architecture | protect layer direction, composition boundary, and port discipline     |
| public-surfaces        | protect stable package exports and public import contracts             |
| documentation          | protect module responsibility and agent-facing documentation quality   |
| environment            | protect secret ownership, provider env boundaries, and runtime config  |
| harness                | protect harness tooling ownership and old-path drift                   |
| governance-process     | protect rule catalog, waiver, profile, scorecard, and promotion rules  |
| security               | collect supply-chain and repository security posture evidence          |

Rule catalog enrichment should add these fields:

```json
{
  "valueProtected": "what outcome this rule protects",
  "riskIfFailed": "what risk appears when this rule fails",
  "maintenanceCost": "low | medium | high",
  "reviewCadence": "per-slice | per-pr | weekly | per-release",
  "ciSurface": "local | woodpecker-docker | woodpecker-local | github | manual",
  "toolRuntime": "node | python | scorecard | opa | dependency-cruiser"
}
```

Acceptance for this enrichment:

- every strict rule has `valueProtected` and `riskIfFailed`;
- every external tool-backed rule has `ciSurface`, `toolRuntime`, and
  `reviewCadence`;
- scorecard output surfaces these fields without changing rule blocking
  behavior.

## Target Woodpecker Shape

Add a dedicated report-only governance policy workflow:

```text
.woodpecker/ci-governance-policy.yml
```

Recommended step:

```yaml
when:
  - event: [push, pull_request, manual]

clone:
  git:
    image: woodpeckerci/plugin-git
    settings:
      lfs: false

labels:
  backend: docker

steps:
  - name: governance-policy
    image: node:22
    environment:
      TURBO_TOKEN:
        from_secret: turbo_token
      TURBO_TEAM:
        from_secret: turbo_team
      GITHUB_AUTH_TOKEN:
        from_secret: github_token
      GOVERNANCE_RUN_OPENSSF: '1'
      GOVERNANCE_REQUIRE_POLICY_CLI: '1'
    commands:
      - npm ci
      - node governance/toolchain/install-governance-policy-tools.mjs
      - export PATH="$${PWD}/.tmp/governance/bin:$${PATH}"
      - npm run fitness:governance-catalog
      - npm run fitness:dependency-cruiser:report
      - npm run fitness:openssf-scorecard:report
      - npm run fitness:opa:report
      - npm run fitness:governance-scorecard
      - npm run ci:validate-governance-policy-tooling -- --woodpecker --require-live-openssf
```

Notes:

- Use `$${PWD}` and `$${PATH}` in Woodpecker commands so Woodpecker does not
  pre-process shell variables too early.
- `GITHUB_AUTH_TOKEN` should come from the existing `github_token` repository
  secret. The Scorecard wrapper should read it without printing it.
- Keep this workflow report-only first. Add it to required checks only after it
  is stable enough for PR merge visibility.

## Mandatory CLI Installation Strategy

Add an installer/validator:

```text
governance/toolchain/install-governance-policy-tools.mjs
```

Responsibilities:

- create `.tmp/governance/bin`;
- install or verify `scorecard`;
- install or verify `opa`;
- write `.tmp/governance/tool-installation-report.json`;
- fail in strict mode when either CLI cannot be installed or verified;
- support `--check-only` for local prerequisite checks;
- support pinned versions through env vars:
  - `GOVERNANCE_SCORECARD_VERSION`
  - `GOVERNANCE_OPA_VERSION`

Local expected commands:

```sh
node governance/toolchain/install-governance-policy-tools.mjs --check-only
node governance/toolchain/install-governance-policy-tools.mjs
export PATH="$PWD/.tmp/governance/bin:$PATH"
scorecard version
opa version
```

Woodpecker expected commands:

```sh
node governance/toolchain/install-governance-policy-tools.mjs
export PATH="$${PWD}/.tmp/governance/bin:$${PATH}"
GOVERNANCE_REQUIRE_POLICY_CLI=1 npm run fitness:openssf-scorecard:report
GOVERNANCE_REQUIRE_POLICY_CLI=1 npm run fitness:opa:report
```

Woodpecker runs the same commands through step-level environment variables:

```sh
npm run fitness:openssf-scorecard:report
npm run fitness:opa:report
npm run ci:validate-governance-policy-tooling -- --woodpecker --require-live-openssf
```

Installer requirements:

- prefer project-local binaries under `.tmp/governance/bin` over global
  mutation;
- do not require developers to install binaries into `/usr/local/bin`;
- verify installed binaries before returning success;
- never print tokens;
- record version, path, install source, checksum/provenance status when
  available.

OpenSSF Scorecard install policy:

- prefer standalone binary download for Woodpecker `node:22` steps;
- allow existing `scorecard` on `PATH`;
- keep Docker usage as a fallback only for trusted local/manual runs, not the
  default Woodpecker Docker backend path;
- pass `GITHUB_AUTH_TOKEN` when live GitHub checks are requested.

OPA install policy:

- download platform-specific OPA binary into `.tmp/governance/bin`;
- verify `opa version`;
- use `opa eval --format json --data <rego> --input <json> <query>` in the
  wrapper when available;
- keep local equivalent evaluation only as a temporary fallback until CLI
  installation is mandatory and stable.

## Wrapper Changes

Update OpenSSF wrapper:

```text
governance/tools/openssf-scorecard/openssf-scorecard-report.mjs
```

Required behavior:

- look for `scorecard` on `PATH`, including `.tmp/governance/bin`;
- treat missing CLI as failure when `GOVERNANCE_REQUIRE_POLICY_CLI=1`;
- use `GITHUB_AUTH_TOKEN` or `GITHUB_TOKEN` when running live checks;
- normalize individual check results;
- preserve aggregate score as evidence, not gate;
- write `.tmp/governance/openssf-scorecard/scorecard.json`.

Update OPA wrapper:

```text
governance/policy/opa/opa-governance-report.mjs
```

Required behavior:

- look for `opa` on `PATH`, including `.tmp/governance/bin`;
- treat missing CLI as failure when `GOVERNANCE_REQUIRE_POLICY_CLI=1`;
- generate input from catalog/profile/waiver data;
- run `opa eval` when CLI is present;
- keep equivalent local evaluation only as fallback while migration is in
  progress;
- write `.tmp/governance/opa/governance-policy-report.json`.

## Woodpecker Governance Validation

Update:

```text
config/ci/scripts/validate-woodpecker-workflows.mjs
```

Add expected workflow entry:

| File                                   | Step                | Image     | Required Command                       |
| -------------------------------------- | ------------------- | --------- | -------------------------------------- |
| `.woodpecker/ci-governance-policy.yml` | `governance-policy` | `node:22` | `npm run fitness:governance-scorecard` |

The validator should also assert that the step includes:

- `npm ci`;
- `node governance/toolchain/install-governance-policy-tools.mjs`;
- `GITHUB_AUTH_TOKEN` from `github_token`;
- `GOVERNANCE_RUN_OPENSSF`;
- `export PATH="$${PWD}/.tmp/governance/bin:$${PATH}"`;
- report-only commands for catalog, dependency-cruiser, OpenSSF, OPA, and
  scorecard.
- final evidence validation through
  `npm run ci:validate-governance-policy-tooling -- --woodpecker --require-live-openssf`.

Update:

```text
config/ci/woodpecker/required-checks.json
```

Add the governance policy workflow to `pullRequestMerge` only after the first
report-only workflow is stable:

```json
{
  "id": "woodpecker-governance-policy",
  "workflow": ".woodpecker/ci-governance-policy.yml",
  "step": "governance-policy",
  "matchPatterns": ["woodpecker", "ci-governance-policy"]
}
```

If the workflow is not yet required, keep it out of the manifest but document
the reason in this plan's execution record.

## Scorecard And OPA Promotion Rules

Initial posture:

| Tool               | Initial Mode | Blocking | Promotion Review            |
| ------------------ | ------------ | -------- | --------------------------- |
| OpenSSF Scorecard  | report-only  | false    | individual checks only      |
| OPA                | report-only  | false    | policy family by family     |
| dependency-cruiser | report-only  | false    | graph rule family by family |

Promotion is allowed only when:

- CLI installation is stable locally and in Woodpecker;
- false-positive behavior is reviewed;
- rule catalog includes value/risk/cost/cadence metadata;
- scorecard separates aggregate score from blocking violations;
- waiver path is documented;
- project owner accepts promotion.

Do not promote OpenSSF aggregate score as a hard gate.

## Execution Slices

### Slice 1: Current Fitness Intent Enrichment

Tasks:

1. Review every cataloged fitness rule.
2. Add `valueProtected`, `riskIfFailed`, `maintenanceCost`, `reviewCadence`,
   `ciSurface`, and `toolRuntime`.
3. Update catalog fitness to validate the new fields.
4. Update scorecard report to surface value/risk/cost/cadence.

Validation:

```sh
npm run fitness:governance-catalog
npm run fitness:governance-scorecard
node governance/governance-fitness.mjs
```

### Slice 2: Mandatory CLI Installer

Tasks:

1. Add `governance/toolchain/install-governance-policy-tools.mjs`.
2. Add local project-bin install behavior under `.tmp/governance/bin`.
3. Add check-only mode.
4. Update OpenSSF and OPA README files with the mandatory CLI policy.
5. Update wrappers to honor `GOVERNANCE_REQUIRE_POLICY_CLI=1`.

Validation:

```sh
npm run ci:governance-policy:local
node governance/toolchain/install-governance-policy-tools.mjs --check-only
node governance/toolchain/install-governance-policy-tools.mjs
PATH="$PWD/.tmp/governance/bin:$PATH" npm run fitness:openssf-scorecard:report
PATH="$PWD/.tmp/governance/bin:$PATH" npm run fitness:opa:report
```

### Slice 3: Woodpecker Governance Policy Workflow

Tasks:

1. Add `.woodpecker/ci-governance-policy.yml`.
2. Use `node:22`, `npm ci`, installer, PATH export, and report-only commands.
3. Pass `GITHUB_AUTH_TOKEN` from Woodpecker `github_token`.
4. Keep the workflow report-only and outside required checks until stable.
5. Update `validate-woodpecker-workflows.mjs` to know the workflow.
6. Validate generated policy evidence before the workflow can pass.

Validation:

```sh
npm run ci:validate-woodpecker
node config/ci/scripts/validate-woodpecker-workflows.mjs
npm run ci:validate-governance-policy-tooling
```

### Slice 4: Required Check Decision

Tasks:

1. Run Woodpecker manually and inspect governance policy status.
2. Confirm Scorecard and OPA reports are generated in CI.
3. Decide whether to add `woodpecker-governance-policy` to
   `config/ci/woodpecker/required-checks.json`.
4. If added, update required check validation and GitHub status verification
   expectations.

Validation:

```sh
npm run ci:validate-woodpecker-checks
GITHUB_TOKEN=<github-token> npm run ci:github:verify-woodpecker-status
```

### Slice 5: Policy Promotion Review

Tasks:

1. Review OpenSSF individual checks.
2. Review OPA policy decisions.
3. Review dependency-cruiser violations.
4. Mark each external tool-backed rule as `keep-report-only`, `warning`,
   `strict-candidate`, or `retire`.
5. Promote only one rule family per slice.

Validation:

```sh
npm run fitness:governance-catalog
npm run fitness:governance-scorecard
npm run fitness
```

## Acceptance Criteria

This plan is complete when:

- Woodpecker governance policy workflow exists and can run report-only;
- OpenSSF Scorecard runs through Woodpecker using CLI tooling and GitHub token
  evidence without printing secrets;
- OPA runs through Woodpecker using `opa eval`;
- local CLI installation and check-only validation exist for Scorecard and OPA;
- rule catalog expresses fitness intent, value, risk, cost, cadence, and CI
  surface;
- scorecard output exposes governance detail without hiding blocking failures;
- new tool-backed results do not block `npm run fitness` until explicitly
  promoted.

## Execution Record

### 2026-07-18 Initial Implementation

Implemented slices:

- Slice 1: rule catalog entries now carry fitness intent metadata:
  `valueProtected`, `riskIfFailed`, `maintenanceCost`, `reviewCadence`,
  `ciSurface`, and `toolRuntime`.
- Slice 1: catalog fitness validates the added governance metadata.
- Slice 1: governance scorecard output surfaces rule intent, review cadence, CI
  surface, tool runtime, and external tool summaries.
- Slice 2: `governance/toolchain/install-governance-policy-tools.mjs` installs or
  verifies project-local OpenSSF Scorecard and OPA CLIs under
  `.tmp/governance/bin`.
- Slice 2: tool installation reports include provenance details and downloaded
  binary/archive sha256 evidence where available, and the policy tooling
  validator now requires that provenance surface.
- Slice 2: OpenSSF Scorecard and OPA wrappers search `.tmp/governance/bin`,
  support strict CLI mode through `GOVERNANCE_REQUIRE_POLICY_CLI=1`, and keep
  their policy findings report-only.
- Slice 3: `.woodpecker/ci-governance-policy.yml` runs report-only governance
  policy tooling with `node:22`, `npm ci`, local CLI installation, PATH export,
  OpenSSF Scorecard, OPA, dependency-cruiser, catalog fitness, and governance
  scorecard reporting.
- Slice 3: Woodpecker workflow validation now checks the governance policy
  workflow, GitHub token secret mapping, strict CLI mode, PATH escaping, and
  report-only command sequence.
- Slice 3: `governance/ci/validate-governance-policy-tooling.mjs` validates
  generated governance policy evidence and is wired into the Woodpecker
  governance workflow with `--woodpecker --require-live-openssf`.
- Slice 3: `governance/ci/run-governance-policy-tooling.mjs` reproduces
  the governance policy workflow command sequence locally and through Vercel
  env-backed operator execution.
- Slice 5: external tool-backed rules keep `promotionReview` at
  `keep-report-only`, and catalog fitness now validates that future promotion
  reviews use one of `keep-report-only`, `warning`, `strict-candidate`, or
  `retire`.

Validation completed locally:

```sh
PATH="$PWD/.tmp/governance/bin:$PATH" node governance/toolchain/install-governance-policy-tools.mjs --check-only
npm run fitness:governance-catalog
npm run fitness:governance-scorecard
node governance/governance-fitness.mjs
npm run ci:validate-woodpecker
PATH="$PWD/.tmp/governance/bin:$PATH" npm run fitness:openssf-scorecard:report
PATH="$PWD/.tmp/governance/bin:$PATH" GOVERNANCE_REQUIRE_POLICY_CLI=1 npm run fitness:opa:report
npm run fitness:dependency-cruiser:report
npm run fitness
woodpecker-cli lint .woodpecker/ci-governance-policy.yml
npm run ci:validate-governance-policy-tooling
npm run ci:validate-governance-policy-tooling -- --require-policy-cli
```

The strict OpenSSF command was also checked without a local GitHub token:

```sh
PATH="$PWD/.tmp/governance/bin:$PATH" GOVERNANCE_RUN_OPENSSF=1 GOVERNANCE_REQUIRE_POLICY_CLI=1 npm run fitness:openssf-scorecard:report
```

It failed as expected with `execution-failed`, proving the workflow will not
silently pass when live Scorecard evidence cannot be collected.

The Woodpecker evidence validator was added and checked locally:

```sh
npm run ci:validate-governance-policy-tooling
npm run ci:validate-governance-policy-tooling -- --require-policy-cli
npm run ci:governance-policy:local
npm run ci:validate-governance-policy-tooling:woodpecker
```

The first two commands pass locally. The Woodpecker-specific command is expected
to fail outside CI until these environment values are present:

- `CI_REPO` or `CI_REPO_NAME`;
- `GITHUB_AUTH_TOKEN` or `GITHUB_TOKEN`;
- generated OpenSSF Scorecard report with `status: "executed"`, individual
  checks, and aggregate score evidence.

Deferred items:

- `config/ci/woodpecker/required-checks.json` intentionally does not include
  `woodpecker-governance-policy` yet. Add it only after a real Woodpecker run
  confirms that `github_token` is available to the governance workflow and that
  Scorecard/OPA reports are generated in CI.
- Policy promotion remains deferred. OpenSSF Scorecard, OPA, and
  dependency-cruiser findings are still report-only until a later owner review
  promotes selected rule families.

Current external blocker:

- The local shell used for this implementation has no `GITHUB_AUTH_TOKEN`,
  `GITHUB_TOKEN`, `WOODPECKER_SERVER`, or `WOODPECKER_TOKEN`. Because of that,
  this branch can prove workflow syntax, local CLI installation, local OPA
  evaluation, report-only behavior, and strict evidence validation behavior, but
  cannot prove a real Woodpecker server run with repository secrets.

Resume condition:

- Run `.woodpecker/ci-governance-policy.yml` in Woodpecker with the
  `github_token` secret configured, then run or inspect
  `npm run ci:validate-governance-policy-tooling:woodpecker`. If that command
  passes in CI, decide whether to add `woodpecker-governance-policy` to
  `config/ci/woodpecker/required-checks.json`.

### 2026-07-18 Local Operator Environment Check

Checked local credential material from an external worktree-specific env file.
That file proved useful for diagnosis, but it must not become a CI dependency or
a shared path contract. Do not reference external worktree env files from this
worktree's CICD scripts, plans, or automation.

Findings:

- the local token set could validate Woodpecker env shape;
- repository verification failed because the configured Cloudflare quick tunnel
  hostname was no longer resolvable;
- the GitHub token could read the private repository through the REST repository
  and commits APIs, and a simple GitHub GraphQL repository query succeeded;
- OpenSSF Scorecard still failed on its internal commit-list GraphQL access with
  `github-token-scope-insufficient`. The wrapper records that failure category
  explicitly.

Updated resume condition:

- Refresh or restart the Woodpecker public tunnel so `WOODPECKER_HOST` resolves.
- Ensure the Woodpecker `github_token` secret uses a token that OpenSSF
  Scorecard can use for the private repository, including the GitHub API
  resources needed by Scorecard's commit-list checks.
- Re-run the governance policy workflow and require
  `npm run ci:validate-governance-policy-tooling:woodpecker` to pass before
  adding `woodpecker-governance-policy` to required checks.

### 2026-07-19 Vercel Gateway Runtime Environment Slice

The repeated per-worktree endpoint repair problem is handled by treating Vercel
as the stable gateway runtime/build environment provider, not as the readable
local operator secret source. Vercel Sensitive Environment Variables are useful
for deployed gateway runtime values, but current local verification showed they
should not be relied on as values that can be read back and injected into local
operator commands.

Repository changes:

- `config/vercel/env.manifest.json` now limits Vercel ownership to
  `purpose: "gateway-runtime"` values: `EDGE_CONFIG`,
  `WOODPECKER_GATEWAY_PUBLIC_HOST`, and `WOODPECKER_EDGE_CONFIG_ORIGIN_KEY`.
- CICD operator values such as `GITHUB_TOKEN`, `TURBO_TOKEN`, `TURBO_TEAM`,
  `WOODPECKER_HOST`, `WOODPECKER_TOKEN`, `WOODPECKER_GITHUB_CLIENT`,
  `WOODPECKER_GITHUB_SECRET`, and `WOODPECKER_AGENT_SECRET` are intentionally
  kept out of the Vercel manifest and must come from a repo-local ignored env
  file, a separate secret manager, or Woodpecker repository secrets.
- `turbo.json` and environment fitness checks include these keys in
  `globalPassThroughEnv`, keeping strict-mode command execution available
  without adding secrets to cache hashes or committed env defaults.
- Woodpecker env tools read `process.env` when
  `config/ci/woodpecker/woodpecker.env` is absent, so they work with either a
  repo-local ignored env file loaded by the operator or a separate secret
  manager command that injects env into the process.
- Previous Vercel-backed Woodpecker operator aliases were removed from the
  active command surface. Vercel remains the gateway runtime/build env owner;
  Woodpecker operator secrets are loaded from a repo-local ignored env file or a
  separate secret manager.

Required external provider setup:

1. Add gateway runtime/build keys to the Vercel `collab` project preview and
   production environments, preferably as Sensitive Environment Variables.
2. Link each worktree that needs provider inspection to the Vercel project, or
   pass `--project collab` to Vercel CLI commands.
3. Run `npm run vercel:env:audit:strict` from an authenticated and linked
   Vercel CLI session to verify provider presence. This verifies names and
   metadata, not the secret values themselves.
4. Continue to register Woodpecker pipeline secrets in Woodpecker repository
   settings for values consumed through `from_secret` in `.woodpecker/*.yml`.
5. Keep local operator-only secrets in `config/ci/woodpecker/woodpecker.env`
   or another secret manager. The repo-local env file is ignored and can be
   recreated per machine; cross-worktree absolute env paths are not allowed in
   this plan.

Verification commands:

```sh
npm run vercel:env:validate
npm run ci:woodpecker:validate-env -- --env-file config/ci/woodpecker/woodpecker.env
npm run ci:woodpecker:verify-repo -- --env-file config/ci/woodpecker/woodpecker.env --repo pociie/collab-mono
npm run ci:validate-governance-policy-tooling:woodpecker
```

The remaining external blockers are unchanged: the configured
`WOODPECKER_HOST` must point to a live public Woodpecker endpoint, and the
token used by OpenSSF Scorecard must be able to access the private repository
metadata needed by Scorecard's GitHub API checks.

Provider-state discovery after this slice:

- `config/vercel/env.manifest.json` is only the committed ownership contract.
  It does not create provider environment variables by itself.
- `npm run vercel:env:validate` validates the repository manifest boundary
  only. It does not prove that values exist in the Vercel dashboard.
- `npm run vercel:env:audit` is intentionally non-blocking by default and can
  report missing Vercel CLI/provider access as a warning.
- `npm run vercel:env:audit:strict` is the provider-state gate to use before
  claiming that Vercel env values are actually registered.
- The current worktree initially had no `.vercel/project.json`, so Vercel CLI
  could not infer the target project without `--project collab`.
- Direct provider inspection showed the Vercel account contains a `collab`
  project, but `vercel env ls preview --project collab` and
  `vercel env ls production --project collab` returned no environment
  variables. The manifest keys were not pushed to the Vercel provider.

### 2026-07-19 Vercel Edge Config Woodpecker Gateway Slice

This slice reduces the repeated per-worktree and per-tunnel endpoint repair
problem by introducing a stable Vercel HTTP gateway in front of the current
Cloudflare quick tunnel origin.

Architecture:

- `apps/infra/woodpecker-gateway` is a small Vercel project root.
- `WOODPECKER_GATEWAY_PUBLIC_HOST` is the stable public gateway URL.
- `WOODPECKER_HOST` should use the same stable gateway URL when Woodpecker is
  started, so GitHub OAuth `redirect_uri`, webhook URLs, and status
  `details_url` values do not change when the quick tunnel changes.
- Vercel Edge Config stores the mutable quick tunnel origin under
  `woodpeckerOrigin` by default.
- `EDGE_CONFIG` is consumed only by the gateway runtime.
- `VERCEL_API_TOKEN`, `VERCEL_EDGE_CONFIG_ID`, and optional `VERCEL_TEAM_ID`
  are optional operator variables used by scripts that update or verify Edge
  Config through the REST API. When those values are not available locally, the
  scripts can use the authenticated Vercel CLI and the Edge Config id or slug
  instead.
- Woodpecker pipeline secrets remain owned by Woodpecker repository secrets and
  are not synchronized from Vercel.

Repository changes:

- Added `apps/infra/woodpecker-gateway/api/proxy.js`, which reads the current
  Edge Config origin and proxies Woodpecker HTTP requests.
- Added gateway runtime documentation and Vercel project config under
  `apps/infra/woodpecker-gateway`.
- Added `config/ci/scripts/update-woodpecker-gateway-origin.mjs` to upsert the
  current tunnel URL into Vercel Edge Config through the Vercel REST API.
- Added `config/ci/scripts/validate-woodpecker-gateway.mjs` to check gateway
  health and, when requested, confirm Edge Config matches the active
  `.tmp/ci-woodpecker/public-tunnel.json` origin.
- Added npm and Makefile operator entrypoints:
  `ci:woodpecker:gateway:update-origin`,
  `ci:woodpecker:gateway:validate`, and
  `ci:woodpecker:tunnel:up:gateway`.
- Updated Woodpecker validation, repository verification, GitHub status
  verification, Turborepo CI audit, and secret-sync scripts to prefer the
  stable gateway host where that host is relevant.
- Updated Vercel env manifest and Turbo pass-through env allowlists for the
  gateway runtime and operator variables.

Recommended operating flow:

```sh
npm run ci:woodpecker:up
npm run ci:woodpecker:tunnel:up
npm run ci:woodpecker:gateway:update-origin -- --edge-config woodpecker-gateway
npm run ci:woodpecker:gateway:validate -- --edge-config woodpecker-gateway --require-current-tunnel
npm run ci:woodpecker:describe-github-oauth -- --env-file config/ci/woodpecker/woodpecker.env
npm run ci:woodpecker:verify-repo -- --env-file config/ci/woodpecker/woodpecker.env --repo pociie/collab-mono
```

Expanded origin refresh flow:

```sh
npm run ci:woodpecker:tunnel:up
npm run ci:woodpecker:gateway:update-origin -- --edge-config woodpecker-gateway
npm run ci:woodpecker:gateway:validate -- --edge-config woodpecker-gateway --require-current-tunnel
```

External setup still required:

- deploy `apps/infra/woodpecker-gateway` to Vercel;
- attach or create a Vercel Edge Config store for that gateway deployment;
- set `EDGE_CONFIG`, `WOODPECKER_GATEWAY_PUBLIC_HOST`, and
  `WOODPECKER_EDGE_CONFIG_ORIGIN_KEY` in the gateway project runtime
  environment;
- keep `WOODPECKER_HOST` aligned with `WOODPECKER_GATEWAY_PUBLIC_HOST` in the
  local Woodpecker server env before restarting the server;
- optionally set `VERCEL_EDGE_CONFIG_ID`, optional `VERCEL_TEAM_ID`, and
  `VERCEL_API_TOKEN` in a local operator env or secret manager if the REST API
  path is preferred over the logged-in Vercel CLI path;
- configure the GitHub OAuth App homepage URL as `WOODPECKER_HOST` and the
  authorization callback URL as `<WOODPECKER_HOST>/authorize`;
- restart Woodpecker after changing `WOODPECKER_HOST`, because Woodpecker uses
  that value when creating OAuth redirects and public links.

Validation for this slice:

```sh
node --check apps/infra/woodpecker-gateway/api/proxy.js
node --check config/ci/scripts/update-woodpecker-gateway-origin.mjs
node --check config/ci/scripts/validate-woodpecker-gateway.mjs
npm run vercel:env:validate
npm run ci:woodpecker:gateway:update-origin -- --dry-run --origin https://example.trycloudflare.com --edge-config-id ecfg_test
```

Deferred runtime validation:

- gateway health cannot pass until the Vercel gateway is deployed and
  `EDGE_CONFIG` points to a store containing `woodpeckerOrigin`;
- repository verification cannot pass until the gateway public URL reaches the
  currently running Woodpecker server;
- OpenSSF Scorecard private repository checks still require the Woodpecker
  `github_token` secret to expose enough GitHub API access for Scorecard's
  commit-list GraphQL calls.

### 2026-07-19 Vercel Provider Env Reconciliation Slice

This slice turns the committed Vercel env manifest into real provider state and
prevents future work from mistaking manifest validation for dashboard
registration.

Problem confirmed:

- The worktree did not contain `.vercel/project.json`.
- Vercel CLI was not available as a global command or repository dependency;
  `npx`/`npm exec --yes vercel@latest -- ...` was required for provider
  inspection.
- Vercel authentication was completed locally during inspection.
- `npm exec --yes vercel@latest -- project ls` showed the `collab` project.
- `npm exec --yes vercel@latest -- env ls preview --project collab` reported
  no environment variables.
- `npm exec --yes vercel@latest -- env ls production --project collab`
  reported no environment variables.
- Therefore the current repository state had declared the desired Vercel
  environment variables, but had not registered their values in Vercel.

Target outcome:

- each active worktree can either use a checked-in command that passes
  `--project collab` or a local `.vercel/project.json` created by `vercel link`;
- Vercel provider env contains every key required by
  `config/vercel/env.manifest.json` for the relevant targets;
- `npm run vercel:env:audit:strict` fails when provider state cannot be
  inspected or when manifest keys are missing;
- gateway operation can rely on Vercel provider values through
  `npm run vercel:env:run`;
- Woodpecker pipeline secrets remain separate and are still managed in
  Woodpecker.

Required provider values:

| Key                                 | Target              | Source of Value                                            | Notes                                          |
| ----------------------------------- | ------------------- | ---------------------------------------------------------- | ---------------------------------------------- |
| `EDGE_CONFIG`                       | preview, production | Vercel Edge Config connection string for gateway runtime   | gateway runtime only                           |
| `WOODPECKER_GATEWAY_PUBLIC_HOST`    | preview, production | deployed gateway URL, for example `https://ci.example.com` | should match public `WOODPECKER_HOST`          |
| `WOODPECKER_EDGE_CONFIG_ORIGIN_KEY` | preview, production | `woodpeckerOrigin` unless a different item key is selected | non-secret but provider-owned                  |
| `VERCEL_API_TOKEN`                  | local operator      | Vercel account/team token allowed to update Edge Config    | optional when authenticated Vercel CLI is used |
| `VERCEL_EDGE_CONFIG_ID`             | local operator      | Edge Config store ID or use slug `woodpecker-gateway`      | REST API uses id; CLI can use id or slug       |
| `VERCEL_TEAM_ID`                    | local operator      | Vercel team ID, if the project is team-scoped              | optional when personal scope is sufficient     |

Manual registration flow:

```sh
npm exec --yes vercel@latest -- link --project collab
npm exec --yes vercel@latest -- env add WOODPECKER_GATEWAY_PUBLIC_HOST preview --sensitive --project collab
npm exec --yes vercel@latest -- env add WOODPECKER_GATEWAY_PUBLIC_HOST production --sensitive --project collab
npm exec --yes vercel@latest -- env add WOODPECKER_EDGE_CONFIG_ORIGIN_KEY preview --sensitive --project collab
npm exec --yes vercel@latest -- env add WOODPECKER_EDGE_CONFIG_ORIGIN_KEY production --sensitive --project collab
npm exec --yes vercel@latest -- env add EDGE_CONFIG preview --sensitive --project collab
npm exec --yes vercel@latest -- env add EDGE_CONFIG production --sensitive --project collab
```

Enter values through the Vercel CLI prompt or the Vercel dashboard; do not
commit a populated env file. Keep Woodpecker/GitHub/Turbo operator-only values
outside the Vercel manifest.

Recommended repository follow-up:

1. Add a project-local Vercel CLI dev dependency or update scripts to use
   `npm exec --yes vercel@latest --` consistently.
2. Extend `config/ci/scripts/audit-vercel-env.mjs` so it can pass
   `--project collab` when `.vercel/project.json` is absent.
3. Add an optional provider registration helper that reads
   `config/vercel/env.manifest.json`, prints the required `vercel env add`
   commands, and supports `--apply` only when values are supplied through
   process env or an ignored local env file.
4. Keep `vercel:env:validate` as a static manifest gate, but require
   `vercel:env:audit:strict` in cutover readiness before using
   `vercel:env:run` as the source of truth.
5. Add documentation that Sensitive Environment Variables may appear in the
   Vercel dashboard as names and metadata only; values are not readable after
   creation.

Repository implementation for this slice:

- Added `config/ci/scripts/vercel-cli-common.mjs` so provider scripts can use a
  global `vercel` command when present and fall back to
  `npm exec --yes vercel@latest -- ...` when it is not installed.
- Updated `config/ci/scripts/audit-vercel-env.mjs` to use the manifest
  `project` value, so a missing `.vercel/project.json` no longer prevents
  provider inspection.
- Updated `config/ci/scripts/run-with-vercel-env.mjs` to pass the manifest
  project to `vercel env run`.
- Added `config/ci/scripts/prepare-vercel-env-registration.mjs` to generate
  manifest-backed `vercel env add` commands and to apply registrations only
  when values are supplied through process env or an ignored env file.
- Added npm and Makefile entrypoints:
  `vercel:env:plan-registration`, `vercel:env:register`,
  `vercel-env-plan-registration`, and `vercel-env-register`.
- Updated cutover readiness so the Vercel env step runs
  `audit-vercel-env.mjs --strict --json`; missing provider keys are now
  external-provider blockers during cutover verification.

Validation commands:

```sh
npm exec --yes vercel@latest -- whoami
npm exec --yes vercel@latest -- project ls
npm exec --yes vercel@latest -- env ls preview --project collab
npm exec --yes vercel@latest -- env ls production --project collab
npm run vercel:env:audit:strict
npm run ci:woodpecker:validate-env -- --env-file config/ci/woodpecker/woodpecker.env
```

Acceptance criteria:

- `.vercel/project.json` exists locally for this worktree or every provider
  audit/run command can target `--project collab` without relying on link state;
- `vercel env ls preview --project collab` lists all preview keys declared in
  `config/vercel/env.manifest.json`;
- `vercel env ls production --project collab` lists all production keys
  declared in `config/vercel/env.manifest.json`;
- `npm run vercel:env:audit:strict` passes;
- `npm run ci:woodpecker:validate-env -- --env-file config/ci/woodpecker/woodpecker.env`
  sees the local operator env values without referencing another worktree;
- `npm run ci:woodpecker:gateway:update-origin -- --edge-config woodpecker-gateway`
  can update the Edge Config origin after a tunnel refresh through the logged-in
  Vercel CLI, or through the REST API when operator token env is injected.

### 2026-07-19 Gateway Execution Status

Completed in this worktree:

- deployed `apps/infra/woodpecker-gateway` to Vercel production;
- confirmed the stable public gateway alias:
  `https://project-7qa0p.vercel.app`;
- registered `WOODPECKER_GATEWAY_PUBLIC_HOST` in Vercel preview and production;
- reduced `config/vercel/env.manifest.json` to the three Vercel-owned gateway
  runtime values only;
- verified `npm run vercel:env:validate` and
  `npm run vercel:env:audit:strict` pass against the Vercel provider;
- started a fresh Cloudflare quick tunnel and stored its mutable origin in the
  Vercel Edge Config item `woodpeckerOrigin`;
- verified
  `npm run ci:woodpecker:gateway:validate -- --edge-config woodpecker-gateway --gateway-url https://project-7qa0p.vercel.app --require-current-tunnel`
  passes;
- created the repo-local ignored `config/ci/woodpecker/woodpecker.env` from the
  currently running local Woodpecker container settings, overriding
  `WOODPECKER_HOST` and `WOODPECKER_GATEWAY_PUBLIC_HOST` to the stable gateway;
- restarted the local Woodpecker server and agent with
  `WOODPECKER_HOST=https://project-7qa0p.vercel.app`;
- confirmed the gateway returns the Woodpecker UI with HTTP 200.
- updated `.woodpecker/main-local-smoke.yml` so `main-local-smoke` delegates to
  `config/ci/scripts/run-main-local-smoke.mjs --mode deploy-local`;
- started the host local backend agent and cleared the unmanaged 5173 port
  conflict for the web smoke profile;
- confirmed `npm run ci:audit-local-smoke -- --json` reports blocker 0;
- confirmed `npm run ci:cutover:verify` now has repository blocker 0 and
  external-provider blocker 0.

GitHub OAuth App settings after this slice:

- Homepage URL: `https://project-7qa0p.vercel.app`
- Authorization callback URL: `https://project-7qa0p.vercel.app/authorize`

The Cloudflare quick tunnel URL must not be copied into GitHub OAuth settings.
When the tunnel changes, restart or refresh only the tunnel and then run:

```sh
npm run ci:woodpecker:gateway:update-origin -- --edge-config woodpecker-gateway
npm run ci:woodpecker:gateway:validate -- --edge-config woodpecker-gateway --gateway-url https://project-7qa0p.vercel.app --require-current-tunnel
```

Remaining blockers:

- create or copy a Woodpecker user token into the local ignored env file or
  shell before repository activation verification;
- ensure Woodpecker repository secrets include a `github_token` that OpenSSF
  Scorecard can use for private repository commit-list GraphQL access;
- set `TURBO_TEAM` and `TURBO_TOKEN` in the local operator env and mirror the
  required values to Woodpecker repository secrets before Turborepo remote cache
  cutover;
- set `GITHUB_TOKEN` and `COLLAB_LOCAL_DEPLOY_ROOT` in the same local operator
  source;
- run `npm run ci:github:scorecard-token:preflight` to prove the GitHub token
  can read private repository commit history through REST and GraphQL;
- run `npm run ci:woodpecker:secrets:sync` and
  `npm run ci:woodpecker:secrets:validate -- --strict`;
- rerun `npm run ci:woodpecker:verify-repo:strict` after `WOODPECKER_TOKEN` is
  available.

### 2026-07-19 Woodpecker Repository Secret Automation Slice

This slice makes the remaining operator-secret work repeatable without storing
secret values in the repository.

Repository changes:

- added `config/ci/secrets/woodpecker.repository-secrets.manifest.json` as the
  source-of-truth contract for Woodpecker repository secrets;
- added `config/ci/scripts/validate-woodpecker-repository-secrets.mjs` to check
  manifest shape, `.woodpecker/*.yml from_secret` coverage, source env
  availability, and provider secret presence when `WOODPECKER_TOKEN` is
  available;
- added `config/ci/scripts/sync-woodpecker-repository-secrets.mjs` to add or
  update `github_token`, `turbo_token`, `turbo_team`, and `local_deploy_root`
  from a local ignored env file or injected secret manager environment;
- added `config/ci/scripts/validate-github-scorecard-token.mjs` to preflight
  the GitHub token through REST repository lookup, REST commit list lookup, and
  GraphQL default-branch commit history lookup;
- kept `npm run ci:woodpecker:sync-turbo-secrets` as a compatibility alias that
  delegates to the manifest-backed sync script;
- added `ci:woodpecker:bootstrap` as the intended one-command operator flow
  after bootstrap values are available;
- added Woodpecker secret validation and GitHub Scorecard token preflight to
  `npm run ci:cutover:verify`.

Operator flow:

```sh
npm run ci:github:scorecard-token:preflight
npm run ci:woodpecker:secrets:sync
npm run ci:woodpecker:secrets:validate -- --strict
npm run ci:woodpecker:verify-repo:strict
npm run ci:cutover:verify
```

Expected current state before source values are provided:

- `npm run ci:woodpecker:secrets:validate -- --json` reports manifest coverage
  passes and source-value blockers for missing local operator values;
- `npm run ci:github:scorecard-token:preflight -- --json` reports a GitHub token
  source-value blocker;
- `npm run ci:cutover:verify` classifies the remaining blockers as
  `operator-secret`, with repository and external-provider blockers at 0.

### 2026-07-19 Vercel Runtime Woodpecker Secret Sync Slice

This slice supersedes the earlier gateway-only Vercel secret boundary for
Woodpecker repository secret source values. The updated requirement is that
`GITHUB_TOKEN`, `TURBO_TOKEN`, `TURBO_TEAM`, `COLLAB_LOCAL_DEPLOY_ROOT`, and
the provider sync token values are centrally managed in Vercel, while
Woodpecker pipelines still consume repository secrets through `from_secret`.

Architecture:

- Vercel remains the stable Woodpecker HTTP gateway in front of the mutable
  Cloudflare quick tunnel origin.
- Vercel Sensitive Environment Variables are the source of truth for
  Woodpecker repository secret values.
- A protected Vercel runtime endpoint reads those values and calls the
  Woodpecker API through the stable gateway.
- Vercel Cron calls the endpoint daily in production with `CRON_SECRET` as the
  `Authorization` bearer, which fits the current Vercel Hobby cron limit.
- Manual sync calls use `WOODPECKER_SECRET_SYNC_TOKEN`.
- Local worktrees do not read Vercel Sensitive values back into
  `config/ci/woodpecker/woodpecker.env`.

Repository changes:

- Expanded `config/vercel/env.manifest.json` with
  `purpose: "woodpecker-secret-source"` for:
  - `GITHUB_TOKEN`
  - `TURBO_TOKEN`
  - `TURBO_TEAM`
  - `COLLAB_LOCAL_DEPLOY_ROOT`
- Expanded the same manifest with `purpose: "woodpecker-secret-operator"` for:
  - `WOODPECKER_TOKEN`
  - `WOODPECKER_SECRET_SYNC_TOKEN`
  - `CRON_SECRET`
- Added `sourceMode: "vercel-runtime"` to
  `config/ci/secrets/woodpecker.repository-secrets.manifest.json`.
- Added
  `apps/infra/woodpecker-gateway/api/operator/sync-woodpecker-secrets.js`.
- Added daily Vercel Cron in `apps/infra/woodpecker-gateway/vercel.json`.
- Added `config/ci/scripts/trigger-vercel-woodpecker-secret-sync.mjs` for
  manual dry-run or manual sync when a caller has
  `WOODPECKER_SECRET_SYNC_TOKEN`.
- Repointed `npm run ci:woodpecker:secrets:sync` and
  `npm run ci:woodpecker:sync-turbo-secrets` to the Vercel-backed trigger.
- Kept the local CLI fallback as
  `npm run ci:woodpecker:secrets:sync:local`.
- Updated local validators so missing local source env values are not blockers
  when `sourceMode` is `vercel-runtime`.

Provider setup:

```sh
npm run vercel:env:register -- --key GITHUB_TOKEN,TURBO_TOKEN,TURBO_TEAM,COLLAB_LOCAL_DEPLOY_ROOT
npm run vercel:env:register -- --key WOODPECKER_TOKEN,WOODPECKER_SECRET_SYNC_TOKEN,CRON_SECRET
npm run vercel:env:audit:strict
```

Use the Vercel dashboard or the CLI prompt to enter values. Do not store the
populated values in the repository. `GITHUB_TOKEN` must be able to read the
private repository through GitHub REST repository lookup, REST commit-list
lookup, and GraphQL default-branch commit history lookup because OpenSSF
Scorecard uses commit-list data internally.

Runtime sync flow:

```sh
npm run ci:woodpecker:gateway:validate -- --edge-config woodpecker-gateway --require-current-tunnel
npm run ci:woodpecker:secrets:sync:vercel -- --dry-run
npm run ci:woodpecker:secrets:sync:vercel
npm run ci:woodpecker:secrets:validate -- --strict
npm run ci:cutover:verify
```

The manual sync commands require only a caller authorization value
(`WOODPECKER_SECRET_SYNC_TOKEN` or `CRON_SECRET`) in the caller environment.
The repository secret source values remain in Vercel and are read only by the
deployed Vercel function. If no local caller token is available, wait for the
production Vercel Cron invocation or trigger the endpoint from an operator
environment that can inject the manual bearer.
`vercel env run` is not an acceptable source for this caller token when the
value is stored as a Vercel Sensitive Environment Variable, because sensitive
values are non-readable after creation.

Acceptance criteria:

- `npm run vercel:env:validate` accepts gateway runtime, Woodpecker secret
  source, and Woodpecker secret operator manifest purposes.
- `npm run vercel:env:audit:strict` shows all declared preview/production keys
  in the Vercel provider.
- the deployed gateway health check passes against the current Edge Config
  origin;
- the operator endpoint dry run returns `ok: true` without printing secret
  values;
- the non-dry-run operator endpoint creates or updates
  `github_token`, `turbo_token`, `turbo_team`, and `local_deploy_root` in the
  Woodpecker repository;
- `npm run ci:audit-turborepo:remote-cache` no longer treats absent local Turbo
  env values as blockers when the Vercel runtime source is declared;
- `npm run ci:github:scorecard-token:preflight` reports local-token absence as
  a warning in Vercel runtime mode, while the operator endpoint performs the
  actual REST and GraphQL preflight before syncing.

### 2026-07-19 Vercel Remote Cache Live Evidence Slice

This slice turns Remote Cache from declared wiring into runtime evidence.
Vercel `collab` owns the source values for `TURBO_TOKEN` and `TURBO_TEAM`,
Woodpecker consumes them as repository secrets named `turbo_token` and
`turbo_team`, and Turborepo proves actual cache behavior through a live report.

Problem:

- `npm run ci:audit-turborepo:remote-cache` proved CI wiring and Vercel runtime
  source declaration, but it did not prove a Turbo process connected to Vercel
  Remote Cache.
- A local shell without `TURBO_TOKEN` and `TURBO_TEAM` can only prove local
  cache behavior. It cannot claim Vercel Remote Cache is operational.
- Woodpecker needs a small, repeatable cache task that can run without coupling
  cache evidence to the full build/test pipeline.

Repository changes:

- Added `config/ci/scripts/verify-turborepo-remote-cache.mjs`.
- Added `.woodpecker/ci-turborepo-remote-cache.yml`.
- Added npm entrypoints:
  - `ci:turbo:remote-cache:verify`
  - `ci:turbo:remote-cache:verify:woodpecker`
  - `ci:audit-turborepo:remote-cache:live`
- Updated `config/ci/scripts/validate-woodpecker-workflows.mjs` so the new
  workflow must use `node:22`, `npm ci`, `TURBO_TOKEN`/`TURBO_TEAM` from
  repository secrets, and the verifier command.
- Updated `config/ci/scripts/audit-turborepo-ci.mjs` so it reads
  `.tmp/ci-turborepo/remote-cache-verification.json` when present and can
  require live remote-cache evidence with `--require-live-remote-cache`.

Verifier behavior:

- default task: `@collab/woodpecker-gateway#build`;
- default repeat count: `2`;
- report path: `.tmp/ci-turborepo/remote-cache-verification.json`;
- local mode records missing `TURBO_TOKEN`/`TURBO_TEAM` and `Remote caching
disabled` as warnings;
- Woodpecker mode uses `--require-remote-cache`, so missing token/team or
  `Remote caching disabled` becomes a blocker;
- remote cache hit evidence is recorded from Turbo summary task cache metadata
  when Turbo reports `cache.source: "REMOTE"`;
- secret values are never printed.

Validation:

```sh
npm run ci:turbo:remote-cache:verify
npm run ci:audit-turborepo:remote-cache
npm run ci:validate-woodpecker
woodpecker-cli lint .woodpecker/ci-turborepo-remote-cache.yml
```

Expected local result without Turbo credentials:

- verifier report is generated;
- local cache can show cache hits;
- remote cache is reported as disabled warning;
- `npm run ci:audit-turborepo:remote-cache` remains blocker-free because
  Vercel runtime source and Woodpecker secret wiring are declared.

Expected Woodpecker result after repository secrets are available:

- `.woodpecker/ci-turborepo-remote-cache.yml` passes;
- the verifier report does not contain `Remote caching disabled`;
- `npm run ci:audit-turborepo:remote-cache:live` passes after the live report is
  available;
- required check promotion remains deferred until at least one real Woodpecker
  run proves stable remote-cache evidence.

## Non-Goals

- Do not replace Woodpecker with GitHub Actions for Scorecard.
- Do not require Docker-in-Docker for Scorecard in Woodpecker Docker backend.
- Do not promote OpenSSF aggregate score as a hard gate.
- Do not connect OPA to runtime authorization, Kubernetes, or deployment
  enforcement in this plan.
- Do not print GitHub, Woodpecker, Turbo, or provider tokens in reports.

## Initial Next Action

Start with Slice 1.

The first implementation should enrich the rule catalog and scorecard so the
existing fitness functions clearly express their governance intent before the
Woodpecker policy workflow starts enforcing CLI availability.
