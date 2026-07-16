# Woodpecker Local CI

This directory documents the self-hosted Woodpecker setup used for local
MacBook smoke CI/CD.

## Prerequisites

- Docker Desktop or another Docker daemon must be running.
- GitHub OAuth App credentials must be provided through local environment
  variables or Woodpecker secrets. Use a GitHub OAuth App, not a GitHub App.
- `WOODPECKER_AGENT_SECRET` must be generated locally and kept out of git.

## Local Startup

Create a local env file from the example and fill in GitHub credentials:

```sh
cp config/ci/woodpecker/woodpecker.env.example config/ci/woodpecker/woodpecker.env
npm run ci:woodpecker:secret
```

Fill `WOODPECKER_HOST`, `WOODPECKER_GITHUB_CLIENT`,
`WOODPECKER_GITHUB_SECRET`, `WOODPECKER_AGENT_SECRET`, and
`WOODPECKER_ADMIN`, then verify the local env file:

```sh
npm run ci:woodpecker:validate-env
```

`WOODPECKER_OPEN=false` keeps public self-registration closed. With that mode,
set `WOODPECKER_ADMIN` to the GitHub username that is allowed to register and
administer this local server:

```env
WOODPECKER_OPEN=false
WOODPECKER_ADMIN=judangs
```

If login shows "registration closed", the GitHub OAuth redirect worked but the
server did not allow the GitHub username to be registered. Add the username to
`WOODPECKER_ADMIN`, restart Woodpecker, and try login again. Use
`WOODPECKER_OPEN=true` only for a temporary trusted setup, or combine it with
`WOODPECKER_ORGS` if organization membership should restrict login.

## Environment Ownership

Keep shared non-secret runtime defaults in committed `config/ci/env/*.env`
files. Those keys are represented in `turbo.json` `globalEnv` so Turborepo
Strict Mode passes them to tasks and includes them in cache hashing.

Keep tokens, secrets, API keys, passwords, and private service identifiers in
the ignored `config/ci/woodpecker/woodpecker.env` file or in Woodpecker
repository secrets. These keys are represented in `turbo.json`
`globalPassThroughEnv` only when Turbo tasks need access without cache hashes
changing when the secret rotates.

Vercel app runtime/build secrets are tracked by name in
`config/vercel/env.manifest.json` and stored in Vercel project environment
variables. Woodpecker must still receive pipeline secrets from Woodpecker
repository secrets through `from_secret`; Vercel sensitive environment variable
values should not be treated as a readable synchronization source.

Use:

```sh
npm run vercel:env:validate
npm run vercel:env:audit
```

`vercel:env:validate` is a repository/static boundary check. `vercel:env:audit`
requires a local Vercel CLI session linked to the project and verifies provider
presence without printing secret values.

## GitHub OAuth App Fields

Use `Developer settings` -> `OAuth Apps` -> `New OAuth App` in GitHub.
Do not use the `GitHub Apps` creation flow for this Woodpecker setup.

The OAuth App should use:

```text
Application name: collab CICD
Homepage URL: <WOODPECKER_HOST>
Authorization callback URL: <WOODPECKER_HOST>/authorize
```

For the current temporary tunnel setup, the callback URL is:

```text
https://surround-foo-highways-won.trycloudflare.com/authorize
```

OAuth Apps do not expose the GitHub App `Repository permissions`,
`Organization permissions`, or `Account permissions` sections. If those sections
are visible, the wrong GitHub creation flow is open. After creating the OAuth
App, copy its Client ID and Client Secret into:

```text
WOODPECKER_GITHUB_CLIENT=<OAuth App Client ID>
WOODPECKER_GITHUB_SECRET=<OAuth App Client Secret>
```

`WOODPECKER_AGENT_SECRET` is not a GitHub value. It is the shared secret between
the Woodpecker server and agents and should be generated locally with
`npm run ci:woodpecker:secret`.

The local validation allows `http://127.0.0.1:8000` so the server can be tested
without GitHub delivery. Before activating the repository in Woodpecker, verify
the public callback configuration:

```sh
npm run ci:woodpecker:describe-github-oauth
npm run ci:woodpecker:validate-public-env
```

After the Woodpecker server or a public tunnel is running, verify that the
configured public URL responds:

```sh
npm run ci:woodpecker:validate-public-reachable
```

Validate repository workflow contracts and Woodpecker CLI lint locally with:

```sh
npm run ci:validate-woodpecker:strict
```

The branch-protection check contract is declared separately:

```text
config/ci/woodpecker/required-checks.json
```

Validate it with:

```sh
npm run ci:validate-woodpecker-checks
```

The manifest maps expected GitHub required checks to Woodpecker workflow steps
using `matchPatterns`. Use patterns such as `woodpecker` plus the step name so
the repository can tolerate provider-specific status context prefixes while
still proving that the intended checks are required.

After GitHub OAuth login and repository activation, verify Woodpecker can see
the active repository. This requires a Woodpecker user token, not a GitHub
token:

```sh
WOODPECKER_TOKEN=<woodpecker-user-token> npm run ci:woodpecker:verify-repo
```

Use the strict variant when the token is available and the check should fail the
shell if repository activation is not proven:

```sh
WOODPECKER_TOKEN=<woodpecker-user-token> npm run ci:woodpecker:verify-repo:strict
```

For local operation, `WOODPECKER_TOKEN` may also be stored in the ignored
`config/ci/woodpecker/woodpecker.env` file. The verification script reads that
file automatically when the shell variable is not set.

After a Woodpecker pipeline has run, verify GitHub can see the Woodpecker status
or check-run before switching branch protection away from GitHub Actions:

```sh
GITHUB_TOKEN=<github-token> npm run ci:github:verify-woodpecker-status
```

The token must be able to read repository commit statuses. To verify branch
protection required checks, it also needs permission to read repository
administration settings.
For private repositories, GitHub can still reject the branch-protection API with
`Upgrade to GitHub Pro or make this repository public to enable this feature.`
In that case the token is being used, but the repository/account plan does not
allow branch-protection verification or enforcement for the private repository.
`GITHUB_TOKEN` may be provided as a shell variable or in the ignored
`config/ci/woodpecker/woodpecker.env` file. If it is omitted, the verifier also
tries an authenticated GitHub CLI session and then the local git credential
helper for `github.com`, so the same token used for local push/PR workflows can
be reused without copying it into the env file. The token value is never printed
or written by the verifier.

The verifier also checks that the current commit contains the Woodpecker
workflow files and `config/ci/woodpecker/required-checks.json`. GitHub status
checks can only be published for committed and pushed pipeline files, so run
this after committing and pushing the CI/CD changes.

The strict GitHub verification compares visible commit statuses and main branch
protection against `required-checks.json`. If the script reports missing
expected checks, first trigger a Woodpecker pipeline from GitHub, then update
GitHub branch protection so the required status checks match the manifest.

The full cutover readiness check combines local MacBook readiness,
Turborepo/Remote Cache wiring, Vercel env ownership, Woodpecker repository
activation, and GitHub Woodpecker status visibility:

```sh
WOODPECKER_TOKEN=<woodpecker-user-token> \
GITHUB_TOKEN=<github-token> \
npm run ci:cutover:verify
```

If `WOODPECKER_TOKEN` and `GITHUB_TOKEN` are present in
`config/ci/woodpecker/woodpecker.env`, the same check can be run without inline
token prefixes:

```sh
npm run ci:cutover:verify
```

Generate a JSON report under `.tmp/ci-local-smoke/reports/` with:

```sh
WOODPECKER_TOKEN=<woodpecker-user-token> \
GITHUB_TOKEN=<github-token> \
npm run ci:cutover:report
```

## Turborepo Remote Cache Secrets

Woodpecker pipeline steps pass Turborepo Vercel Remote Cache values through
repository secrets named `turbo_token` and `turbo_team`. These become
`TURBO_TOKEN` and `TURBO_TEAM` inside the pipeline container.

After repository activation, add the secrets through the Woodpecker UI or CLI:

```sh
TURBO_TOKEN=<vercel-turbo-token>
TURBO_TEAM=<vercel-team>
GITHUB_TOKEN=<github-token>
COLLAB_LOCAL_DEPLOY_ROOT=/absolute/path/to/collab-mono/.tmp/ci-local-deploy/worktree

woodpecker-cli --server "$WOODPECKER_HOST" --token "$WOODPECKER_TOKEN" \
  repo secret add pociie/collab-mono --name turbo_token --value "$TURBO_TOKEN" \
  --event push --event pull_request

woodpecker-cli --server "$WOODPECKER_HOST" --token "$WOODPECKER_TOKEN" \
  repo secret add pociie/collab-mono --name turbo_team --value "$TURBO_TEAM" \
  --event push --event pull_request

woodpecker-cli --server "$WOODPECKER_HOST" --token "$WOODPECKER_TOKEN" \
  repo secret add pociie/collab-mono --name github_token --value "$GITHUB_TOKEN" \
  --event push --event pull_request

woodpecker-cli --server "$WOODPECKER_HOST" --token "$WOODPECKER_TOKEN" \
  repo secret add pociie/collab-mono --name local_deploy_root --value "$COLLAB_LOCAL_DEPLOY_ROOT" \
  --event push --event pull_request
```

The host local backend agent reads `config/ci/woodpecker/woodpecker.env`, so the
same values can be set there for local smoke runs. Keep that file ignored and
uncommitted.

When `WOODPECKER_TOKEN`, `TURBO_TOKEN`, `TURBO_TEAM`, `GITHUB_TOKEN`, and
`COLLAB_LOCAL_DEPLOY_ROOT` are present in the ignored env file, sync the
Woodpecker repository secrets with:

```sh
npm run ci:woodpecker:sync-turbo-secrets
```

After adding the secrets, verify both the pipeline wiring and repository secret
state. The default audit reports missing Remote Cache evidence as warnings:

```sh
WOODPECKER_TOKEN=<woodpecker-user-token> npm run ci:audit-turborepo
```

Use the stricter Remote Cache gate before claiming Vercel Remote Cache is
operational in the Woodpecker pipeline:

```sh
WOODPECKER_TOKEN=<woodpecker-user-token> npm run ci:audit-turborepo:remote-cache
```

If a fixed public IP or DNS name is not available, a temporary public tunnel can
be used for validation:

```sh
brew install cloudflared
npm run ci:woodpecker:up
npm run ci:woodpecker:tunnel:up
```

Copy the printed `publicUrl` into `WOODPECKER_HOST`, set the printed
`callbackUrl` as the GitHub OAuth App authorization callback URL, then run:

```sh
npm run ci:woodpecker:validate-public-reachable
```

`ci:woodpecker:validate-public-reachable` also compares a `trycloudflare.com`
`WOODPECKER_HOST` with the active tunnel metadata in
`.tmp/ci-woodpecker/public-tunnel.json`. This catches the common OAuth error
where GitHub rejects login because Woodpecker sends a `redirect_uri` for a
different quick tunnel URL than the one registered in the OAuth App.

Cloudflare quick tunnel URLs are temporary. For stable OAuth login and stable
Woodpecker "View details" links, use a fixed public hostname such as a
Cloudflare named tunnel route or an ngrok static domain, then keep
`WOODPECKER_HOST`, the GitHub OAuth App homepage URL, and the GitHub OAuth App
authorization callback URL aligned.

Stop the recorded tunnel with:

```sh
npm run ci:woodpecker:tunnel:down
```

For GitHub OAuth callback and webhook delivery, `WOODPECKER_HOST` must be the
externally reachable URL registered in the OAuth App, for example
`http://PUBLIC_IP:8000`. The OAuth callback URL must be
`<WOODPECKER_HOST>/authorize`. The compose setup also exposes server gRPC on
`${WOODPECKER_GRPC_PORT:-9000}` so the host local backend agent can connect to
`localhost:9000`.

Do not use loopback, link-local, `.local`, or private LAN addresses such as
`10.x.x.x`, `172.16.x.x`-`172.31.x.x`, or `192.168.x.x` for GitHub delivery
unless an external reverse proxy or tunnel exposes that host through a public
URL and `WOODPECKER_HOST` uses the public URL.

Use the compose file from the repository root to run the Woodpecker server and a
Docker backend agent for isolated CI checks:

```sh
npm run ci:woodpecker:config
npm run ci:woodpecker:up
```

For a configuration-only validation without secrets:

```sh
npm run ci:woodpecker:config
node config/ci/scripts/check-local-prerequisites.mjs --profile woodpecker-docker --target macbook-local
```

The compose file intentionally uses environment variables for secrets. Do not
commit a populated `.env` file.

## Local Backend Agent

The `main-local-smoke` workflow deploys local processes on the MacBook. That
workflow must run on a Woodpecker local backend agent, not inside the Docker
backend. The local backend executes commands on the host without isolation, so
use it only for this trusted private repository.

Recommended local agent environment:

```sh
npm run ci:woodpecker:local-agent
```

For normal local operation, run the managed background form:

```sh
npm run ci:woodpecker:local-agent:up
```

It writes metadata and logs under `.tmp/ci-woodpecker/`. Stop it with:

```sh
npm run ci:woodpecker:local-agent:down
```

The local agent script reads `config/ci/woodpecker/woodpecker.env` when it
exists, so it can reuse the same `WOODPECKER_AGENT_SECRET` as the server.
Shell environment values may still override file defaults. When Homebrew
`node@22` exists at `/opt/homebrew/opt/node@22/bin`, the script prepends it to
`PATH` so host-executed pipeline commands use the same Node/npm major as CI.
Use this diagnostic before starting the long-running agent:

```sh
npm run ci:woodpecker:local-agent -- --dry-run
```

Run the local backend agent as the normal development user, not as root. Ensure
the shell running the agent uses Node 22, matching `.nvmrc`.

Before enabling `main-local-smoke`, verify the host prerequisites:

```sh
node config/ci/scripts/audit-main-local-smoke-readiness.mjs --target macbook-local
node config/ci/scripts/check-local-prerequisites.mjs --profile local-smoke --target macbook-local
```

## Pipeline Ownership

Woodpecker pipeline YAML should call scripts under `config/ci/scripts/` instead
of embedding long shell logic. Deployment targets are read from
`config/deploy/targets/`.

## Shutdown

Stop the Docker backend and server with:

```sh
npm run ci:woodpecker:down
```
