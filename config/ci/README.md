# CI configuration

CI/CD commands live in `config/ci/scripts`.

Woodpecker workflows live under `.woodpecker/`. GitHub Actions may remain during
the staged migration, but it should not own CI behavior after Woodpecker status
checks are visible in GitHub branch protection.
The expected GitHub branch-protection checks are declared in
`config/ci/woodpecker/required-checks.json` so the repository owns the cutover
contract instead of relying on manually remembered status names.

Environment files under `config/ci/env` provide non-secret defaults for CI jobs.
Secrets must still come from the CI provider. The files under `config/ci/github`
are migration compatibility copies for the existing GitHub Actions workflow.
Local smoke target descriptors may reference these files through `envFile`.
Provider or shell environment values override file defaults.

Environment ownership is split intentionally:

- shared, non-secret runtime defaults live in committed `config/ci/env/*.env`
  files and are listed in `turbo.json` `globalEnv` so Strict Mode tasks receive
  them and cache hashes account for them;
- secret-like values such as `*_TOKEN`, `*_SECRET`, `*_PASSWORD`, and
  `*_API_KEY` stay in ignored local env files or provider secrets and are
  declared in `turbo.json` `globalPassThroughEnv` only when Turbo tasks need to
  read them without changing cache hashes;
- Woodpecker operator tokens and Turborepo Remote Cache credentials live in
  `config/ci/woodpecker/woodpecker.env` locally and in Woodpecker repository
  secrets for pipeline containers.
- Vercel app runtime/build secrets are declared by name in
  `config/vercel/env.manifest.json` and stored as Vercel project environment
  variables, preferably sensitive variables for preview and production.

The root governance fitness suite enforces this boundary through
`fitness/governance/environment/env-secret-boundary-fitness.mjs` and
`fitness/governance/environment/vercel-env-ownership-fitness.mjs`. `npm run
fitness` fails when secret-like keys are added to committed CI env defaults or
to `turbo.json` `globalEnv`, when committed shared CI env keys are missing
from `globalEnv`, or when Vercel-owned secret keys drift from the manifest
boundary.

Use Vercel first for application runtime/build secrets that are consumed by
Vercel preview or production deployments. Register those names in
`config/vercel/env.manifest.json`, store the actual values in Vercel Sensitive
Environment Variables, and use `vercel env run` through `npm run
vercel:env:run` for one-off local commands that need provider values. Do not
copy sensitive values back out of Vercel into Woodpecker; if CI needs the same
underlying secret, enter or rotate the value into Woodpecker repository secrets
from the original source.

`npm run ci:cutover:report` separates blockers by scope:

- `repository`: source/config/test work remains in this repository;
- `operator-secret`: a local ignored token or provider secret must be created;
- `external-provider`: GitHub, Woodpecker, Vercel, or branch-protection state
  must be changed by an operator;
- `unknown`: the verifier found a blocker that still needs classification.

Useful checks:

```sh
node config/ci/scripts/validate-woodpecker-workflows.mjs
node config/ci/scripts/validate-woodpecker-required-checks.mjs
node config/ci/scripts/audit-main-local-smoke-readiness.mjs --target macbook-local
node config/ci/scripts/check-local-prerequisites.mjs --profile local-smoke --target macbook-local
node config/ci/scripts/check-local-prerequisites.mjs --profile woodpecker-docker --target macbook-local
```

Woodpecker exposes test and build as separate pipeline evidence. `run-test.mjs`
owns `turbo run test`, while `run-build.mjs` owns `turbo run build`.

Root npm aliases are also available:

```sh
npm run ci:validate-woodpecker
npm run ci:validate-woodpecker:strict
npm run ci:validate-woodpecker-checks
npm run deploy:validate-target
npm run ci:audit-turborepo
npm run ci:audit-coverage
npm run ci:audit-github-actions-migration
npm run ci:audit-github-actions-migration:absent
npm run ci:check-local-smoke-prerequisites
npm run ci:check-woodpecker-docker-prerequisites
npm run ci:check-dapr-chat-prerequisites
npm run ci:audit-local-smoke
npm run ci:audit-local-smoke:strict
npm run ci:audit-local-smoke:report
npm run ci:audit-backend-lite-smoke
npm run ci:audit-backend-lite-smoke:strict
npm run ci:audit-backend-lite-smoke:report
npm run ci:audit-dapr-chat-smoke
npm run ci:audit-dapr-chat-smoke:strict
npm run ci:audit-dapr-chat-smoke:report
npm run ci:main-local-smoke
npm run ci:main-local-smoke:report
npm run ci:main-local-smoke:validate-report
npm run ci:dapr-chat-smoke
npm run ci:dapr-chat-smoke:report
npm run ci:dapr-chat-smoke:validate-report
npm run ci:woodpecker:config
npm run ci:woodpecker:secret
npm run ci:woodpecker:describe-github-oauth
npm run ci:woodpecker:validate-env
npm run ci:woodpecker:validate-public-env
npm run ci:woodpecker:validate-public-reachable
npm run ci:woodpecker:sync-turbo-secrets
npm run ci:woodpecker:verify-repo
npm run ci:github:verify-woodpecker-status
npm run ci:cutover:verify
npm run ci:cutover:report
npm run ci:woodpecker:tunnel:up
npm run ci:woodpecker:tunnel:down
npm run ci:woodpecker:up
npm run ci:woodpecker:down
npm run ci:woodpecker:local-agent
npm run ci:woodpecker:local-agent:up
npm run ci:woodpecker:local-agent:down
npm run vercel:env:validate
npm run vercel:env:audit
npm run vercel:env:run -- --environment preview -- npm test
```

The root `Makefile` exposes the same local operator entrypoints:

```sh
make ci-validate
make ci-validate-strict
make ci-validate-woodpecker-checks
make deploy-validate-target
make ci-audit-turborepo
make ci-audit-turborepo-remote-cache
make ci-audit-coverage
make ci-audit-github-actions-migration
make ci-audit-github-actions-migration-absent
make ci-check-local-smoke-prerequisites
make ci-check-woodpecker-docker-prerequisites
make ci-check-dapr-chat-prerequisites
make ci-audit-local-smoke
make ci-audit-local-smoke-strict
make ci-audit-backend-lite-smoke
make ci-audit-backend-lite-smoke-strict
make ci-audit-dapr-chat-smoke
make ci-audit-dapr-chat-smoke-strict
make ci-main-local-smoke
make ci-main-local-smoke-report
make ci-main-local-smoke-validate-report
make ci-dapr-chat-smoke
make ci-dapr-chat-smoke-report
make ci-dapr-chat-smoke-validate-report
make ci-woodpecker-secret
make ci-woodpecker-describe-github-oauth
make ci-woodpecker-validate-env
make ci-woodpecker-validate-public-env
make ci-woodpecker-validate-public-reachable
make ci-woodpecker-sync-turbo-secrets
make ci-woodpecker-verify-repo
make ci-github-verify-woodpecker-status
make ci-cutover-verify
make ci-cutover-report
make ci-woodpecker-tunnel-up
make ci-woodpecker-tunnel-down
make ci-woodpecker-config
make ci-woodpecker-up
make ci-woodpecker-down
make ci-woodpecker-local-agent
make ci-woodpecker-local-agent-up
make ci-woodpecker-local-agent-down
make vercel-env-validate
make vercel-env-audit
make vercel-env-audit-strict
```

The `make ci-*` entrypoints prepend `/opt/homebrew/opt/node@22/bin` to `PATH`
for the MacBook target, so they can use the planned Node 22/npm 10 runtime even
when another Node version is globally linked.

`ci:woodpecker:validate-env` accepts a local `WOODPECKER_HOST` so operators can
start the server on `127.0.0.1`. Before activating the GitHub repository or
expecting webhooks, run `ci:woodpecker:validate-public-env`; it fails unless
`WOODPECKER_HOST` is a public URL rather than `localhost`, loopback, link-local,
or private LAN ranges such as `10.x.x.x`, `172.16.x.x`-`172.31.x.x`, or
`192.168.x.x`. After the server or tunnel is running, run
`ci:woodpecker:validate-public-reachable` to verify that the configured URL
responds over HTTP before relying on GitHub callback/webhook delivery.

If a fixed public IP or domain is not available, `ci:woodpecker:tunnel:up`
starts a Cloudflare quick tunnel for the local Woodpecker server and prints the
temporary public URL plus callback URL. Install `cloudflared` first. The tunnel
metadata is written under `.tmp/ci-woodpecker/` and can be cleaned up with
`ci:woodpecker:tunnel:down`.
Because quick tunnel URLs are temporary, `ci:woodpecker:validate-public-reachable`
checks that a `trycloudflare.com` `WOODPECKER_HOST` matches the currently
recorded tunnel metadata. If the URL changes, update `WOODPECKER_HOST`, restart
Woodpecker, repair the repository webhook, and update the GitHub OAuth App
callback URL before using "View details" or GitHub login again.

For GitHub credentials, create a GitHub **OAuth App** rather than a GitHub App:

- `Homepage URL` should equal `WOODPECKER_HOST`.
- `Authorization callback URL` should equal `<WOODPECKER_HOST>/authorize`.
- the OAuth App Client ID maps to `WOODPECKER_GITHUB_CLIENT`.
- the OAuth App Client Secret maps to `WOODPECKER_GITHUB_SECRET`.
- GitHub App permission sections are not used by this setup.
- `WOODPECKER_AGENT_SECRET` is generated locally and is not copied from GitHub.

After the repository is activated in Woodpecker and a pipeline has run, verify
GitHub can see Woodpecker status evidence. GitHub verification can read its
token from `GITHUB_TOKEN`, `GH_TOKEN`, the ignored Woodpecker env file, an
authenticated GitHub CLI session, or the local git credential helper. The token
value is used only for GitHub API requests and is not printed.

```sh
GITHUB_TOKEN=<github-token> npm run ci:github:verify-woodpecker-status
```

Use the strict variant before switching branch protection:

```sh
GITHUB_TOKEN=<github-token> npm run ci:github:verify-woodpecker-status:strict
```

When GitHub CLI or a git credential helper already has a suitable repository
token, the inline `GITHUB_TOKEN=...` prefix can be omitted:

```sh
npm run ci:github:verify-woodpecker-status:strict
```

The GitHub verifier checks two related things:

- every pull-request merge check declared in
  `config/ci/woodpecker/required-checks.json` is visible on the commit after a
  Woodpecker run;
- branch protection for `main` requires checks matching the same manifest
  patterns.

If Woodpecker emits provider-specific context names, update the manifest
`matchPatterns` after observing the real status names instead of hard-coding the
names in scripts.

To combine local readiness, Turborepo/Remote Cache wiring, Vercel env
ownership, Woodpecker repository activation, and GitHub status visibility into
one cutover report:

```sh
npm run ci:cutover:report
```

Use `npm run ci:cutover:verify:strict` as the final readiness report after
removing the GitHub Actions workflow. The cutover check requires Vercel manifest
boundary validation and reports missing local Vercel CLI/provider access as a
warning until the Vercel project is linked for provider audit.

Audit the staged GitHub Actions migration independently with:

```sh
npm run ci:audit-github-actions-migration
```

GitHub Actions is not used by this repository after the Woodpecker migration.
Remove `.github/workflows/ci.yml`, then enforce the cleanup state with:

```sh
npm run ci:audit-github-actions-migration:absent
```

## Vercel Environment Ownership

`config/vercel/env.manifest.json` records which app runtime/build secrets are
owned by Vercel. The manifest stores names, targets, consumers, and sensitivity
requirements only. It must not contain secret values.

Validate the manifest and repository boundary with:

```sh
npm run vercel:env:validate
```

When Vercel CLI is installed, authenticated, and linked to the project, audit
provider state with:

```sh
npm run vercel:env:audit
```

Use the strict audit when provider evidence should fail the shell:

```sh
npm run vercel:env:audit:strict
```

For one-off local commands that should read linked Vercel env values without
writing them into a tracked file:

```sh
npm run vercel:env:run -- --environment preview -- npm test
```

Do not build automation that reads Vercel sensitive values back and copies them
to Woodpecker. Sensitive values are intentionally non-readable after creation.
If the same underlying secret must be available to both Vercel deployments and
Woodpecker CI, rotate it from the original secret source into both providers.
For Vercel-first secret operation, commit only the manifest and non-secret
defaults, store preview/production runtime secrets in Vercel Sensitive
Environment Variables, and mirror only the CI-required subset into Woodpecker
repository secrets from the original secret source.

## Turborepo Remote Cache

CI wrapper scripts run quality, typecheck, tests, and builds through
Turborepo. Woodpecker workflow steps expose Vercel Remote Cache variables
through repository secrets, and the host local smoke workflow injects
`github_token` as `COLLAB_GITHUB_TOKEN` to checkout the guarded merge commit:

```yaml
TURBO_TOKEN:
  from_secret: turbo_token
TURBO_TEAM:
  from_secret: turbo_team
COLLAB_GITHUB_TOKEN:
  from_secret: github_token
COLLAB_LOCAL_DEPLOY_ROOT:
  from_secret: local_deploy_root
```

Place `TURBO_TOKEN`, `TURBO_TEAM`, `GITHUB_TOKEN`, and
`COLLAB_LOCAL_DEPLOY_ROOT` in the ignored
`config/ci/woodpecker/woodpecker.env` file so the host local backend agent can
use Remote Cache, checkout the merge commit, and run services from a stable
MacBook deployment root during `main-local-smoke`. Do not commit populated
Remote Cache credentials or GitHub tokens.
`COLLAB_LOCAL_DEPLOY_ROOT` must point to a dedicated checkout path that CI may
update, such as `.tmp/ci-local-deploy/worktree`; do not point it at an active
dirty development worktree.
When a Woodpecker command needs to read the injected token at runtime, escape it
as `$${COLLAB_GITHUB_TOKEN}` so Woodpecker does not preprocess it before the
step starts.

Register or update the matching Woodpecker repository secrets after the
repository is activated:

```sh
npm run ci:woodpecker:sync-turbo-secrets
```

Audit the current state with:

```sh
npm run ci:audit-turborepo
```

When `WOODPECKER_TOKEN` is available, this audit also checks that the activated
Woodpecker repository has `turbo_token` and `turbo_team` secrets registered.
The default audit keeps missing Remote Cache credentials as a warning because
the pipeline can still run correctly without cache hits.

Before treating Remote Cache as ready for the cutover, run the stricter gate:

```sh
npm run ci:audit-turborepo:remote-cache
```

The aggregate cutover verifier uses this stricter Remote Cache requirement
internally. `npm run ci:audit-turborepo` can be used for everyday wiring
inspection, while `npm run ci:cutover:verify` must prove Woodpecker repository
secrets before branch-protection migration.

## Coverage Gate Readiness

Coverage is intentionally separated from deploy smoke. Until Vitest coverage is
standardized across packages, audit readiness without making it a merge blocker:

```sh
npm run ci:audit-coverage
```

After packages expose coverage commands and 80% thresholds, use the strict gate
before adding coverage as a required Woodpecker/GitHub status:

```sh
npm run ci:audit-coverage:strict
```

`ci:coverage` currently runs this strict readiness gate. Full package coverage
execution remains available as `npm run ci:coverage:run` and should become the
required status only after every Vitest-backed package satisfies the 80%
thresholds without excluding real product code.

The Dapr smoke job intentionally uses the `@collab/app-infra` workspace scripts:

- `npm --workspace @collab/app-infra run dev:local`
- `npm --workspace @collab/app-infra run health:dapr`

Keep Dapr runtime behavior in `apps/infra`; CI scripts should orchestrate those
entrypoints rather than duplicating runtime logic. The Dapr smoke runner starts
the local profile in an isolated process group and stops that whole group after
the health probe succeeds, which prevents Dapr sidecars or Vite/RSC child
processes from holding smoke-command output pipes open after the check has
already passed.

The `dapr-chat` profile also owns a local `chat-gateway` process on
`127.0.0.1:3301`. This keeps live chat smoke tests isolated from unmanaged
developer servers that commonly use the default `3001` port. Keep
`CHAT_PORT`, `COLLAB_CHAT_API`, and the target descriptor health URL in sync
when changing this port.
