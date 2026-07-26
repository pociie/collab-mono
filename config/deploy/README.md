# Deploy Configuration

This directory owns deployment target descriptors and target validation helpers.

The first target is `macbook-local`, used by the Woodpecker local smoke
pipeline. It starts local processes, verifies readiness, and stops processes
after smoke checks.

Target descriptors must be non-secret. Runtime secrets belong in local
environment files, Woodpecker secrets, or an external secret manager.

`envFile` may point to a non-secret defaults file under `config/cicd/env/`. Values
from the host process or CI provider override those defaults, so secrets should
never be committed to the env file.

Each target must declare an owner and `secretSourcePolicy`. The policy records
where each class of secret is expected to live without storing the values:

- committed env files are limited to non-secret defaults;
- local operator secrets live in ignored env files;
- CI pipeline secrets live in Woodpecker repository secrets;
- Vercel app runtime/build secrets are declared in `config/vercel/env.manifest.json`.

Each service declares a primary `port` used for health checks. Services that
bind additional runtime endpoints, such as an HTTP server plus a gRPC server,
must also declare `requiredPorts`. The primary `port` must be included in that
list so local readiness audits can detect unmanaged processes before CD tries
to restart the service.

Profiles group services into deployable runtime slices. For example,
`components-lite` runs backend runtime components, `tools-ui` runs tool
surfaces, and `runtime-full` runs the combined local runtime used by the
MacBook CD flow.

Validate the MacBook target descriptor with:

```sh
node config/deploy/scripts/validate-target.mjs config/deploy/targets/macbook-local.json
```

or:

```sh
make deploy-validate-target
```
