# CI/CD Deploy Surface Finding Packet

## role

CI/CD Deploy Surface Agent.

## scope

Read-only review of CI/CD, deploy, Woodpecker, Vercel, and Dapr command
ownership.

## execution_provenance

- execution_mode: `codex_subagent`
- executor: CI/CD Deploy Surface Agent
- task_or_agent_ref: `019f79f8-5ad1-7552-90e9-29626beccac7`
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written: none by subagent; coordinator materialized this packet
- provenance_check: `wait_agent` completed and subagent final response was
  copied into the planned evidence artifact

## evidence_inspected

- Root `package.json`
- `Makefile`
- `.woodpecker/*.yml`
- `config/cicd/README.md`
- `config/cicd/script-paths.mjs`
- `config/cicd/scripts/**`
- `config/cicd/woodpecker/README.md`
- `config/deploy/README.md`
- `config/deploy/targets/macbook-local.json`
- `config/deploy/scripts/**`
- `apps/infra/dapr/profiles/local-dev.json`
- `apps/infra/package.json`
- `apps/infra/dapr/scripts/**`
- [`01-shared-package-manifest-inventory.md`](./01-shared-package-manifest-inventory.md)

## current_findings

- Root `package.json` exposes provider/operator catalog aliases for Woodpecker,
  GitHub/Woodpecker status, and Vercel.
- `Makefile` depends on root CI/CD aliases instead of owner script paths.
- Most Woodpecker workflows call owner scripts directly. `.woodpecker/ci-coverage.yml`
  still uses `npm run ci:coverage`.
- `config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs` encodes
  the root `ci:coverage` expectation.
- Root Dapr runtime aliases embed direct `dapr run` command ownership, while
  `@collab/app-infra` already owns Dapr profile scripts.
- Config docs and script help text still present root aliases as canonical
  commands.

## accepted_candidates

- Move Woodpecker operator/provider aliases out of root public script surface
  and into `config/cicd` runbooks or direct owner commands.
- Move Vercel env/gateway aliases out of root public script surface and into
  `config/cicd/scripts/vercel/**` docs and owner commands.
- Migrate Makefile CI/CD targets to direct owner scripts or a small config-owned
  dispatcher.
- Replace `.woodpecker/ci-coverage.yml` root alias usage with an owner command
  and update workflow validation.
- Move root Dapr `start:*` command ownership toward `@collab/app-infra` or
  profile services.

## rejected_candidates

- Do not remove root `build`, `typecheck`, `test`, `lint`, `fitness`, or
  accepted app-level runtime aliases in this CI/CD deploy pass.
- Do not rewrite historical planning references without current/historical
  classification.
- Do not migrate live Woodpecker/Vercel commands before docs, Makefile callers,
  workflow validators, and help text are updated together.

## deferred_candidates

- `deploy:validate-target` may remain temporarily as a single durable deploy
  entrypoint, but owner-path documentation should be added.
- `ci:coverage` may remain temporarily until `.woodpecker/ci-coverage.yml` and
  coverage readiness checks are migrated.
- `ci:validate-woodpecker*` aliases are less risky than provider operator
  aliases, but belong in the final root-surface decision.

## unresolved_decisions

- Whether root should keep a tiny stable CI facade or use only direct
  `config/cicd` and `config/deploy` owner commands.
- Whether Makefile is allowed to keep friendly local names while calling owner
  scripts directly.
- Whether Dapr local runtime ownership should standardize fully on
  `@collab/app-infra` scripts.

## proposed_changes

- Update Makefile CI/CD recipes to call direct owner scripts.
- Update `.woodpecker/ci-coverage.yml` and workflow validation away from root
  `ci:coverage`.
- Rewrite `config/cicd/woodpecker/README.md` and script help text to prefer
  direct owner commands.
- Repoint root Dapr `start:*` callers to `@collab/app-infra` scripts or profile
  commands.
- Remove or narrow root provider/detail aliases after caller migration.

## validation_refs

Observed by subagent as passing:

```sh
node config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs
node config/cicd/scripts/woodpecker/validate-woodpecker-required-checks.mjs
node config/deploy/scripts/validate-target.mjs config/deploy/targets/macbook-local.json
node config/cicd/scripts/vercel/validate-vercel-env-manifest.mjs
node governance/module-boundaries/root-script-surface-fitness.mjs
```

## residual_risk

Live Woodpecker, Vercel, Dapr, Docker, tunnel, and secret-backed commands were
not executed. Root alias contraction has caller risk because docs, Makefile,
workflow validators, and script diagnostics currently reinforce the aliases as
canonical.
