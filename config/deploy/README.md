# Deploy Configuration

This directory owns deployment target descriptors and target validation helpers.

The first target is `macbook-local`, used by the Woodpecker local smoke
pipeline. It starts local processes, verifies readiness, and stops processes
after smoke checks.

Target descriptors must be non-secret. Runtime secrets belong in local
environment files, Woodpecker secrets, or an external secret manager.

`envFile` may point to a non-secret defaults file under `config/ci/env/`. Values
from the host process or CI provider override those defaults, so secrets should
never be committed to the env file.

Each target must declare an owner and `secretSourcePolicy`. The policy records
where each class of secret is expected to live without storing the values:

- committed env files are limited to non-secret defaults;
- local operator secrets live in ignored env files;
- CI pipeline secrets live in Woodpecker repository secrets;
- Vercel app runtime/build secrets are declared in `config/vercel/env.manifest.json`.

Validate the MacBook target descriptor with:

```sh
npm run deploy:validate-target
```

or:

```sh
make deploy-validate-target
```
