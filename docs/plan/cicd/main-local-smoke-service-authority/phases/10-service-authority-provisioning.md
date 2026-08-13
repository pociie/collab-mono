# Service Authority Provisioning

## Problem

`main-local-smoke` selects the `runtime-full` profile, but its committed
non-secret environment does not contain `COLLAB_CHAT_SERVICE_IDENTITIES_JSON`.
Chat Gateway correctly fails closed, so the post-merge deployment cannot reach
its health check.

## Contract

When a local-smoke profile contains Chat Gateway and none of the three service
identity variables is explicitly configured, generate one ephemeral Admin
identity with only `team:read` and one ephemeral Board identity with only
`workspace:read`. Project the same identities into Chat Gateway and the
corresponding receiving service. Preserve a complete explicit configuration,
but reject partial configuration rather than mixing credentials.
The root Turbo strict-environment allowlist passes these three credentials only
as runtime environment values; it does not add them to task cache keys.

The tokens exist only in the process environment for that smoke invocation;
they are not committed or written to reports.

## Validation

- `node --test config/cicd/scripts/local-smoke/local-service-common.test.mjs`
- Chat Gateway health through the `runtime-full` local-smoke path
- repository fitness and Woodpecker PR checks

The MCP image and Agent Runtime filesystem suites perform bounded integration
work and run concurrently with the rest of the monorepo in CI. Their package
configs use a 30-second test ceiling so successful 5-30 second work is not
misclassified by Vitest's 5-second unit-test default; internal operation
timeouts remain unchanged.
