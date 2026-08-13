# Reporting Runtime Provisioning

## Problem

The `runtime-full` local target starts Reporting, but its committed non-secret
environment omits the required persistence driver, trusted browser origin, and
Admin origin. It also omits the required service identity set, which must not be
committed as a reusable token. Reporting therefore fails closed before binding
its health port.

## Contract

The local target declares a non-production memory persistence driver,
`http://127.0.0.1:5173` as its exact trusted origin, and
`http://127.0.0.1:3003` as its Admin origin. When a selected profile contains
Reporting and no explicit service identity set exists, local-smoke generates an
ephemeral identity with only `report:read`. Complete explicit configuration is
preserved.

The local Admin control database is also routed under the ignored smoke output
root so runtime validation does not create an untracked source-adjacent
artifact.

The token remains process-only and is passed through Turbo strict environment
mode without becoming a cache-key input.

## Validation

- `node --test config/cicd/scripts/local-smoke/local-service-common.test.mjs`
- Reporting package runtime/security tests
- Reporting health through the local target environment
- `npm run fitness`, `npm run typecheck`, and exact-head Woodpecker checks
