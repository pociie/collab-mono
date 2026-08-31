# Woodpecker Local CI

This directory documents the self-hosted Woodpecker setup used for local
MacBook smoke CI/CD.

## Prerequisites

- Docker Desktop or another Docker daemon must be running.
- GitHub OAuth App credentials must be provided through local environment
  variables or Woodpecker secrets. Use a GitHub OAuth App, not a GitHub App.
- `WOODPECKER_AGENT_SECRET` must be generated locally and kept out of git.

## Local Startup

Preferred worktree-independent local operation uses a repo-local ignored env
file or a separate secret manager for operator-only secrets:

```sh
node config/cicd/scripts/woodpecker/validate-woodpecker-env.mjs --env-file config/cicd/woodpecker/woodpecker.env
node config/cicd/scripts/woodpecker/describe-woodpecker-github-oauth.mjs --env-file config/cicd/woodpecker/woodpecker.env
node config/cicd/scripts/woodpecker/start-woodpecker-public-tunnel.mjs
node config/cicd/scripts/vercel/update-woodpecker-gateway-origin.mjs --edge-config woodpecker-gateway
node config/cicd/scripts/vercel/validate-woodpecker-gateway.mjs --edge-config woodpecker-gateway --require-current-tunnel
```

For unattended operation, prefer the idempotent gateway ensure command. It
checks the local Woodpecker server, the recorded Cloudflare quick tunnel,
Vercel Edge Config, and the public gateway health endpoint. If the recorded
quick tunnel is missing, expired, unreachable, or different from Edge Config, it
starts a fresh tunnel and updates Edge Config before validating the gateway:

```sh
node config/cicd/scripts/vercel/ensure-woodpecker-gateway-origin.mjs
```

Use the read-only variant in health checks and dashboards:

```sh
node config/cicd/scripts/vercel/ensure-woodpecker-gateway-origin.mjs --check-only
```

Because GitHub webhook delivery depends on the Vercel gateway reaching
Woodpecker, do not rely only on a Woodpecker pipeline step to repair an expired
tunnel. Run the ensure command from a host-level launch agent, cron, or manual
bootstrap task before expecting push-triggered pipelines to arrive.

The Vercel manifest declares gateway runtime values with
`purpose: "gateway-runtime"` and Woodpecker repository secret source/operator
values with `purpose: "woodpecker-secret-source"` or
`purpose: "woodpecker-secret-operator"`. Vercel Sensitive Environment
Variables are not read back into local env files; the gateway operator endpoint
reads them at Vercel runtime and syncs the corresponding Woodpecker repository
secrets.

Create a local env file from the example and fill in GitHub credentials:

```sh
cp config/cicd/woodpecker/woodpecker.env.example config/cicd/woodpecker/woodpecker.env
node config/cicd/scripts/woodpecker/generate-woodpecker-agent-secret.mjs
```

Fill `WOODPECKER_HOST`, `WOODPECKER_GITHUB_CLIENT`,
`WOODPECKER_GITHUB_SECRET`, `WOODPECKER_AGENT_SECRET`, and
`WOODPECKER_ADMIN`, then verify the local env file. When the Vercel gateway is
used, set `WOODPECKER_HOST` and `WOODPECKER_GATEWAY_PUBLIC_HOST` to the same
stable Vercel gateway URL:

```sh
node config/cicd/scripts/woodpecker/validate-woodpecker-env.mjs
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

Keep shared non-secret runtime defaults in committed `config/cicd/env/*.env`
files. Those keys are represented in `turbo.json` `globalEnv` so Turborepo
Strict Mode passes them to tasks and includes them in cache hashing.

Keep tokens, secrets, API keys, passwords, and private service identifiers in
the ignored `config/cicd/woodpecker/woodpecker.env` file or in Woodpecker
repository secrets. These keys are represented in `turbo.json`
`globalPassThroughEnv` only when Turbo tasks need access without cache hashes
changing when the secret rotates.

Vercel app runtime/build secrets and Woodpecker repository secret source values
are tracked by name in `config/vercel/env.manifest.json` and stored in Vercel
project environment variables. Woodpecker must still receive pipeline secrets
from Woodpecker repository secrets through `from_secret`; the Vercel gateway
operator syncs those Woodpecker repository secrets without exposing source
values to local worktrees.

Use:

```sh
node config/cicd/scripts/vercel/validate-vercel-env-manifest.mjs
node config/cicd/scripts/vercel/audit-vercel-env.mjs
```

`node config/cicd/scripts/vercel/validate-vercel-env-manifest.mjs` is a
repository/static boundary check.
`node config/cicd/scripts/vercel/audit-vercel-env.mjs` requires a local Vercel
CLI session linked to the project and verifies provider presence without
printing secret values.

## GitHub OAuth App Fields

Use `Developer settings` -> `OAuth Apps` -> `New OAuth App` in GitHub.
Do not use the `GitHub Apps` creation flow for this Woodpecker setup.

The OAuth App should use:

```text
Application name: collab CICD
Homepage URL: <WOODPECKER_HOST>
Authorization callback URL: <WOODPECKER_HOST>/authorize
```

With the Vercel gateway, `WOODPECKER_HOST` should be the stable gateway URL,
not the current `trycloudflare.com` origin. The temporary tunnel URL is stored
in Vercel Edge Config as `woodpeckerOrigin` and can change without changing the
GitHub OAuth App.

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
`node config/cicd/scripts/woodpecker/generate-woodpecker-agent-secret.mjs`.

The local validation allows `http://127.0.0.1:8000` so the server can be tested
without GitHub delivery. Before activating the repository in Woodpecker, verify
the public callback configuration:

```sh
node config/cicd/scripts/woodpecker/describe-woodpecker-github-oauth.mjs
node config/cicd/scripts/woodpecker/validate-woodpecker-env.mjs --require-public-host
```

After the Woodpecker server or a public tunnel is running, verify that the
configured public URL responds:

```sh
node config/cicd/scripts/woodpecker/validate-woodpecker-env.mjs --require-public-host --check-reachable --require-current-tunnel
```

Validate repository workflow contracts and Woodpecker CLI lint locally with:

```sh
node config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs --require-cli-lint && node config/cicd/scripts/woodpecker/validate-woodpecker-required-checks.mjs --strict
```

The required verification DAG is generated from
`config/cicd/pipeline/definition.mjs`. Make pipeline changes in that module and
regenerate `.woodpecker/ci-governance-policy.yml`:

```sh
node config/cicd/scripts/pipeline/generate-woodpecker-pipeline.mjs --write
node config/cicd/scripts/pipeline/generate-woodpecker-pipeline.mjs --check
```

The DAG installs dependencies once. Quality runs repository policy validation,
real lint, and Prettier checks. Coverage runs readiness validation and then the
threshold-bearing `turbo run coverage` task. All Turbo steps share `.turbo/ci`
and the configured remote cache. Packages with a `coverage` task are excluded
from the ordinary test lane, so one test suite is not paid for twice. PR tasks
receive an explicit merge-base filter; main and manual runs are full and add a
separate TypeScript project-reference task. Every lane writes run-, commit-,
and profile-bound JSON evidence, and `governance-policy` uses OPA to deny
missing, failed, stale, or cross-profile evidence. Individual lane failures
are ignored only long enough for that final deterministic policy step to run.

PR governance installs and evaluates pinned policy tools but avoids live GitHub
capability probes and live OpenSSF execution. The main/manual promotion profile
requires both, and OPA verifies that the promotion governance command requested
live evidence. The separate remote-cache verifier no longer adds another
`npm ci` to every PR; it runs on main, manual, or an explicitly configured cron.

The branch-protection check contract is declared separately:

```text
config/cicd/woodpecker/required-checks.json
```

Validate it with:

```sh
node config/cicd/scripts/woodpecker/validate-woodpecker-required-checks.mjs
```

The manifest maps expected GitHub status projections to Woodpecker workflow
steps using `matchPatterns`. Use patterns such as `woodpecker` plus the step
name so the repository can tolerate provider-specific status context prefixes.
These entries prove that a status was observed; they do not claim that GitHub
requires it.

## GitHub Free compensating control

`required-checks.json` records the current provider capability explicitly:
this is a private repository on GitHub Free, so Rulesets, protected branches,
and provider-required status checks are not represented as available. The file
name remains stable for existing operator commands, but its v3 schema describes
status projections and compensating observations rather than provider
enforcement.

The generated DAG and `.woodpecker/ci-branch-policy.yml` apply the same bounded
branch-flow control:

- ordinary `agent/`, `docs/`, `infra/`, and `fix/` PRs target `integration`;
- only `integration` promotion or `hotfix/` PRs target `main`;
- `main` and `integration` pushes must match the exact merge commit of an
  accepted source/target PR, except exact `main` reconciliation to
  `integration`;
- the push or manual promotion check reads commit-to-PR evidence using the Woodpecker
  `github_token` secret and retries bounded provider lag;
- missing, stale, unmerged, or ambiguous provider evidence fails the CI status.

This control cannot stop a GitHub merge or direct push before it happens. It
can reject the CI admission decision, expose a failed status, and fence the
repository-owned deployment path after GitHub reports the commit. Keep write
access narrow, use PR-only changes as an operating rule, treat a failed
branch-flow status as an incident, and recover with a reviewed revert or
reconciliation PR rather than history rewriting.

All required source-validation workflows set `merge-pull-request: true`, so PR validation runs on
the target-merged candidate. Use merge commit or squash merge. Do not use rebase
merge because the resulting protected-branch commits do not satisfy the exact
`merge_commit_sha` provenance contract.

The expected PR status group contains branch-policy, loop architecture, and
the generated governance-policy workflow. The final workflow status represents
the OPA decision over quality, fitness, typecheck, test, executable coverage,
build, and governance evidence.
Remote-cache verification is advisory because it depends on an external cache
provider. `main-local-smoke` waits for the required PR status group before the
repository-owned local deployment path runs. It also has native workflow
dependencies on branch policy (optional for manual runs), loop architecture,
and the governed CI pipeline, plus a concurrency limit of one for the
`deploy-macbook-local` target. Branch-flow evidence is evaluated in the
governed pipeline; the local deployment does not repeat a long status poll.

This deployment still rebuilds the accepted commit in the local deployment
root. Build-once artifact promotion is intentionally not claimed until an
artifact store, immutable digest handoff, provenance attestation, and
rollback-by-digest contract are selected.

This does not reject a direct push before GitHub accepts it. It records a failed
status after the push and fences the declared deployment path. Keep write access
narrow, treat the failure as an incident, and restore the branch through a new
reviewed revert/reconciliation PR rather than rewriting history. If the plan or
repository visibility later enables provider rules, migrate the manifest to an
enforcement-capable schema, bind the same status names as required checks, and
keep this workflow as defense in depth. Do not reinterpret the current
compensating-control declaration as enforcement.

After GitHub OAuth login and repository activation, verify Woodpecker can see
the active repository. A local CLI verification requires a Woodpecker user
token, not a GitHub token:

```sh
WOODPECKER_TOKEN=<woodpecker-user-token> node config/cicd/scripts/woodpecker/verify-woodpecker-repository.mjs
```

Use the strict variant when the token is available and the check should fail the
shell if repository activation is not proven:

```sh
WOODPECKER_TOKEN=<woodpecker-user-token> node config/cicd/scripts/woodpecker/verify-woodpecker-repository.mjs --strict
```

In the Vercel-backed secret source mode, `WOODPECKER_TOKEN` should be stored as
a Vercel Sensitive Environment Variable for the gateway operator endpoint. The
local CLI verification will report a warning when the token is not present
locally; use the Vercel operator sync dry run for runtime verification:

```sh
node config/cicd/scripts/woodpecker-secrets/trigger-vercel-woodpecker-secret-sync.mjs --dry-run
```

After a Woodpecker pipeline has run, verify GitHub can see the Woodpecker status
or check-run:

```sh
GITHUB_TOKEN=<github-token> node config/cicd/scripts/woodpecker/verify-github-woodpecker-status.mjs
```

The token must be able to read repository commit statuses. The current manifest
causes branch-protection lookup to be skipped because the declared GitHub Free
private-repository mode cannot enforce it.
`GITHUB_TOKEN` may be provided as a shell variable or in the ignored
`config/cicd/woodpecker/woodpecker.env` file. If it is omitted, the verifier also
tries an authenticated GitHub CLI session and then the local git credential
helper for `github.com`, so the same token used for local push/PR workflows can
be reused without copying it into the env file. The token value is never printed
or written by the verifier.

The verifier also checks that the current commit contains the Woodpecker
workflow files and `config/cicd/woodpecker/required-checks.json`. GitHub status
checks can only be published for committed and pushed pipeline files, so run
this after committing and pushing the CI/CD changes.

The strict GitHub verification compares visible commit statuses with
`required-checks.json`. If the script reports missing expected observations,
first trigger the corresponding Woodpecker pipeline from GitHub and confirm
that the integration can publish commit status. It does not treat visibility as
proof of provider enforcement.

Use focused checks for the durable CI/CD invariants:

```sh
node config/cicd/scripts/local-smoke/audit-main-local-smoke-readiness.mjs --target macbook-local --strict
node config/cicd/scripts/remote-cache/audit-turborepo-ci.mjs --strict
node config/cicd/scripts/vercel/audit-vercel-env.mjs --strict
node config/cicd/scripts/woodpecker/verify-woodpecker-repository.mjs --strict
node config/cicd/scripts/woodpecker/verify-github-woodpecker-status.mjs --strict
```

When Vercel owns the repository secret source values, local token absence is
reported as a warning for CLI-only checks. Provider presence is checked through
`node config/cicd/scripts/vercel/audit-vercel-env.mjs --strict`, and actual Woodpecker secret creation or
update is performed by the Vercel operator sync endpoint.

## Turborepo Remote Cache Secrets

Woodpecker pipeline steps pass Turborepo Vercel Remote Cache values through
repository secrets named `turbo_token` and `turbo_team`. These become
`TURBO_TOKEN` and `TURBO_TEAM` inside the pipeline container.

After repository activation, register the source values declared in
`config/vercel/env.manifest.json` through Vercel, then verify provider
registration and trigger a sync:

```sh
node config/cicd/scripts/vercel/audit-vercel-env.mjs --strict
node config/cicd/scripts/woodpecker-secrets/trigger-vercel-woodpecker-secret-sync.mjs --dry-run
node config/cicd/scripts/woodpecker-secrets/trigger-vercel-woodpecker-secret-sync.mjs
```

The production Vercel deployment also runs the sync endpoint daily through
Vercel Cron using `CRON_SECRET` as the Authorization bearer. If a value rotates
in Vercel, either wait for the next Cron run or trigger the protected endpoint
manually with `WOODPECKER_SECRET_SYNC_TOKEN`.
Because Vercel Sensitive Environment Variables are non-readable after creation,
`vercel env run` should not be used as the manual bearer source. Use an
operator-controlled secret source for the caller token, or rotate
`WOODPECKER_SECRET_SYNC_TOKEN` and `CRON_SECRET` in Vercel immediately before a
manual sync.

The endpoint syncs the Woodpecker repository secrets declared in
`config/cicd/secrets/woodpecker.repository-secrets.manifest.json`:

```sh
github_token
turbo_token
turbo_team
local_deploy_root
```

After adding the secrets, verify both the pipeline wiring and repository secret
state. The default audit reports missing Remote Cache evidence as warnings:

```sh
node config/cicd/scripts/remote-cache/audit-turborepo-ci.mjs
```

Use the stricter Remote Cache gate before claiming Vercel Remote Cache is
configured for the Woodpecker pipeline:

```sh
node config/cicd/scripts/remote-cache/audit-turborepo-ci.mjs --require-remote-cache --strict
```

Use the dedicated live verifier before claiming that Woodpecker actually used
Vercel Remote Cache:

```sh
node config/cicd/scripts/remote-cache/verify-turborepo-remote-cache.mjs
```

Woodpecker runs the same command through
`.woodpecker/ci-turborepo-remote-cache.yml` with `--woodpecker
--require-remote-cache`. That workflow requires `turbo_token` and `turbo_team`
repository secrets, executes `@collab/woodpecker-gateway#build` twice through
Turbo, and writes:

```text
.tmp/ci-turborepo/remote-cache-verification.json
```

After the Woodpecker verifier has run, use this stricter audit to require live
remote-cache evidence:

```sh
node config/cicd/scripts/remote-cache/audit-turborepo-ci.mjs --require-remote-cache --require-live-remote-cache --strict
```

If a fixed public IP or DNS name is not available, a temporary public tunnel can
be used for validation:

```sh
brew install cloudflared
node config/cicd/scripts/woodpecker/manage-woodpecker-docker.mjs --action up
node config/cicd/scripts/woodpecker/start-woodpecker-public-tunnel.mjs
node config/cicd/scripts/vercel/update-woodpecker-gateway-origin.mjs --edge-config woodpecker-gateway
node config/cicd/scripts/vercel/validate-woodpecker-gateway.mjs --edge-config woodpecker-gateway --require-current-tunnel
```

The combined gateway command starts a Cloudflare quick tunnel, writes the
current origin to `.tmp/ci-woodpecker/public-tunnel.json`, updates the Vercel
Edge Config item named by `WOODPECKER_EDGE_CONFIG_ORIGIN_KEY`
(`woodpeckerOrigin` by default), and validates that the deployed gateway points
to the active tunnel.

If you need to run the steps separately:

```sh
node config/cicd/scripts/woodpecker/start-woodpecker-public-tunnel.mjs
node config/cicd/scripts/vercel/update-woodpecker-gateway-origin.mjs --edge-config woodpecker-gateway
node config/cicd/scripts/vercel/validate-woodpecker-gateway.mjs --edge-config woodpecker-gateway --require-current-tunnel
```

Do not copy the printed quick tunnel `publicUrl` into the GitHub OAuth App when
the gateway is active. Keep the OAuth homepage URL as `WOODPECKER_HOST` and the
authorization callback URL as `<WOODPECKER_HOST>/authorize`.

Cloudflare quick tunnel URLs are temporary. The gateway stabilizes OAuth login
and Woodpecker "View details" links by moving only the origin URL into Edge
Config. If the gateway is not deployed, fall back to a fixed public hostname
such as a Cloudflare named tunnel route or an ngrok static domain, then keep
`WOODPECKER_HOST`, the GitHub OAuth App homepage URL, and the GitHub OAuth App
authorization callback URL aligned.

Stop the recorded tunnel with:

```sh
node config/cicd/scripts/woodpecker/stop-woodpecker-public-tunnel.mjs
```

For GitHub OAuth callback and webhook delivery, `WOODPECKER_HOST` must be the
externally reachable URL registered in the OAuth App. With the Vercel gateway,
that value is the gateway URL. Without the gateway, it can be another fixed
public URL such as `http://PUBLIC_IP:8000`. The OAuth callback URL must be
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
node config/cicd/scripts/woodpecker/manage-woodpecker-docker.mjs --action config
node config/cicd/scripts/woodpecker/manage-woodpecker-docker.mjs --action up
```

For a configuration-only validation without secrets:

```sh
node config/cicd/scripts/woodpecker/manage-woodpecker-docker.mjs --action config
node config/cicd/scripts/local-smoke/check-local-prerequisites.mjs --profile woodpecker-docker --target macbook-local
```

The compose file intentionally uses environment variables for secrets. Do not
commit a populated `.env` file.

## Local Backend Agent

The `main-local-smoke` workflow deploys local processes on the MacBook. The
target contract classifies this as a non-production local deployment with no
production-promotion authority. It must run on the dedicated Woodpecker local
backend agent, not inside the Docker backend. The local backend executes
commands on the host without isolation, so use it only for this trusted private
repository.

Recommended local agent environment:

```sh
node config/cicd/scripts/woodpecker/run-woodpecker-local-agent.mjs
```

For normal local operation, run the managed background form:

```sh
node config/cicd/scripts/woodpecker/run-woodpecker-local-agent.mjs --daemon
```

It writes metadata and logs under `.tmp/ci-woodpecker/`. Stop it with:

```sh
node config/cicd/scripts/woodpecker/stop-woodpecker-local-agent.mjs
```

The local agent script reads `config/cicd/woodpecker/woodpecker.env` when it
exists, so it can reuse the same `WOODPECKER_AGENT_SECRET` as the server.
Shell environment values may still override file defaults. When Homebrew
`node@22` exists at `/opt/homebrew/opt/node@22/bin`, the script prepends it to
`PATH` so host-executed pipeline commands use the same Node/npm major as CI.
Use this diagnostic before starting the long-running agent:

```sh
node config/cicd/scripts/woodpecker/run-woodpecker-local-agent.mjs --dry-run
```

Run the local backend agent as the normal development user, not as root. Ensure
the shell running the agent uses Node 22, matching `.nvmrc`.

Before enabling `main-local-smoke`, verify the host prerequisites:

```sh
node config/cicd/scripts/local-smoke/audit-main-local-smoke-readiness.mjs --target macbook-local
node config/cicd/scripts/local-smoke/check-local-prerequisites.mjs --profile local-smoke --target macbook-local
```

## Pipeline Ownership

Woodpecker pipeline YAML should call scripts under `config/cicd/scripts/`
instead of embedding long shell logic. Deployment targets are read from
`config/deploy/targets/`.

## Shutdown

Stop the Docker backend and server with:

```sh
node config/cicd/scripts/woodpecker/manage-woodpecker-docker.mjs --action down
```
