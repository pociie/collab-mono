# Service Port Projection

## Problem

`macbook-local` declares Chat Gateway on port 3301 and checks that port, but the
service process can inherit another `CHAT_PORT` value from the runner. Pipeline
107 therefore started Chat Gateway successfully on its default port 3001 and
then failed the health check on 3301.

## Contract

A local deployment target may name a service `portEnv`. Before spawning that
service, local-smoke projects the target's primary `port` into the named
environment variable. This keeps the process binding and the target health
contract atomic while leaving unrelated services unchanged. Target validation
rejects an empty or malformed `portEnv` name.

For Chat Gateway, `portEnv` is `CHAT_PORT`, so externally inherited runner
values cannot drift the service away from the declared port 3301.

## Validation

- `node --test config/cicd/scripts/local-smoke/local-service-common.test.mjs`
- `node config/deploy/scripts/validate-target.mjs config/deploy/targets/macbook-local.json`
- Chat Gateway health on port 3301 through the `runtime-full` environment
- `npm run fitness`, `npm run typecheck`, and exact-head Woodpecker checks
