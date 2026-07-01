# CI configuration

GitHub Actions must keep workflow files under `.github/workflows`, so the root workflow is
only an entrypoint. The commands that define quality, typecheck, build, and Dapr smoke
behavior live in `config/ci/scripts`.

Environment files under `config/ci/github` provide non-secret defaults for CI jobs. Secrets
must still come from the CI provider.

The Dapr smoke job intentionally uses the `@collab/app-infra` workspace scripts:

- `npm --workspace @collab/app-infra run dev:local`
- `npm --workspace @collab/app-infra run health:dapr`

Keep Dapr runtime behavior in `apps/infra`; CI scripts should orchestrate those
entrypoints rather than duplicating runtime logic.
