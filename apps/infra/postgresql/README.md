# Local PostgreSQL

This Compose stack runs the local PostgreSQL infrastructure while application
source processes continue to run on the host. It is for development and test
only: the defaults are intentionally non-secret and must not be reused in a
deployed environment.

The service uses `postgres:17.10-alpine3.23`, publishes PostgreSQL only on the
loopback interface, waits on `pg_isready`, and stores data in the named
`collab_postgresql_data` volume.

## Commands

Run commands from the repository root:

```sh
node apps/infra/postgresql/scripts/start.mjs
node apps/infra/postgresql/scripts/health.mjs
node apps/infra/postgresql/scripts/logs.mjs
node apps/infra/postgresql/scripts/stop.mjs
```

`start.mjs` waits up to 90 seconds for the container health check. `logs.mjs`
prints the latest 100 lines and exits. `stop.mjs` removes the service container
and network but deliberately omits Compose's `--volumes` option, so the named
database volume remains available to the next start.

Supported local overrides are:

| Variable                         | Default                  | Purpose                 |
| -------------------------------- | ------------------------ | ----------------------- |
| `POSTGRES_PORT`                  | `5432`                   | Host PostgreSQL port    |
| `POSTGRES_DB`                    | `collab`                 | Local database name     |
| `POSTGRES_USER`                  | `collab`                 | Local database user     |
| `POSTGRES_PASSWORD`              | `collab_local`           | Local-only password     |
| `POSTGRES_VOLUME_NAME`           | `collab_postgresql_data` | Persistent named volume |
| `POSTGRES_START_TIMEOUT_SECONDS` | `90`                     | Bounded health wait     |
| `POSTGRES_STOP_TIMEOUT_SECONDS`  | `10`                     | Graceful shutdown limit |
| `POSTGRES_LOG_TAIL`              | `100`                    | Bounded log line count  |

If port `5432` is occupied, select another loopback port, for example:

```sh
POSTGRES_PORT=55432 node apps/infra/postgresql/scripts/start.mjs
```

Use the same overrides for every command in that local stack.

## Explicit disposable reset

Reset is destructive and is never part of ordinary stop. The command requires
the exact named volume as confirmation:

```sh
node apps/infra/postgresql/scripts/reset.mjs \
  --confirm-disposable-volume collab_postgresql_data
```

When `POSTGRES_VOLUME_NAME` is overridden, the confirmation value must match
that exact validated name. The reset command first stops the service, then
deletes only that named Docker volume. Do not run it against a volume whose
data must be retained.
