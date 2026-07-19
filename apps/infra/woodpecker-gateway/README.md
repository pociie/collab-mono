# Woodpecker Gateway

This Vercel project provides a stable HTTP facade for the local Woodpecker
server. It reads the current Cloudflare quick tunnel origin from Vercel Edge
Config and proxies incoming HTTP requests to that origin.

## Runtime Contract

Required Vercel environment variables:

```text
EDGE_CONFIG=<edge config connection string>
WOODPECKER_GATEWAY_PUBLIC_HOST=https://ci.example.com
WOODPECKER_EDGE_CONFIG_ORIGIN_KEY=woodpeckerOrigin
```

Required Vercel environment variables for the protected Woodpecker repository
secret sync operator:

```text
GITHUB_TOKEN=<github token with private repo REST and GraphQL commit-history access>
TURBO_TOKEN=<turborepo remote cache token>
TURBO_TEAM=<turborepo team>
COLLAB_LOCAL_DEPLOY_ROOT=/absolute/local/deploy/root
WOODPECKER_TOKEN=<woodpecker user token>
WOODPECKER_SECRET_SYNC_TOKEN=<manual sync bearer token>
CRON_SECRET=<vercel cron bearer token>
```

Edge Config item:

```json
{
  "woodpeckerOrigin": "https://current-quick-tunnel.trycloudflare.com"
}
```

## Health

```sh
curl https://ci.example.com/_gateway/health
curl https://ci.example.com/_gateway/health?checkOrigin=1
```

The health endpoint does not expose the full tunnel URL. It only reports whether
the origin is configured and, when requested, whether the origin can be reached.

## Repository Secret Sync

The operator endpoint is:

```text
/api/operator/sync-woodpecker-secrets
```

Vercel Cron calls it daily in production. Vercel sends `CRON_SECRET` as a
Bearer token in the `Authorization` header, and the endpoint compares that
header with the runtime env value before syncing. Manual sync uses
`WOODPECKER_SECRET_SYNC_TOKEN`:

```sh
curl -X POST \
  -H "Authorization: Bearer $WOODPECKER_SECRET_SYNC_TOKEN" \
  "https://ci.example.com/api/operator/sync-woodpecker-secrets?dryRun=1"
```

The endpoint reads source values from Vercel runtime env and creates or updates
these Woodpecker repository secrets through the Woodpecker API:

```text
github_token
turbo_token
turbo_team
local_deploy_root
```

Secret values are not returned in the response.

## Boundary

This gateway is for Woodpecker HTTP UI, OAuth callback, and webhook traffic. It
also owns the Vercel-runtime operator endpoint that syncs Woodpecker repository
secrets from Vercel Sensitive Environment Variables. It does not replace
Woodpecker server-agent gRPC communication and it does not keep the Cloudflare
quick tunnel process alive.
