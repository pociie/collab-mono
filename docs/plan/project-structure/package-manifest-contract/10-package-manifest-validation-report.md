# Package Manifest Validation Report

## role

Loop Coordinator.

## scope

Validate the implemented package manifest contract slice against
[`package-manifest-contract-loop-plan.md`](../package-manifest-contract-loop-plan.md).

This report verifies that the role packets were materialized, fan-in findings
were applied or explicitly deferred, and package/deploy/CI contracts still pass
the required repository checks.

## execution_provenance

- execution_mode: `local_coordinator_only`
- executor: Loop Coordinator
- task_or_agent_ref: validation fan-in after Wave 1 subagent packets
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written:
  `docs/plan/project-structure/package-manifest-contract/10-package-manifest-validation-report.md`
- provenance_check: validation commands completed locally and results recorded

## evidence_artifacts

Required evidence artifacts are present for this run:

- `01-shared-manifest-inventory.md`
- `02-root-manifest-finding-packet.md`
- `03-runtime-app-surface-finding-packet.md`
- `04-feature-service-surface-finding-packet.md`
- `05-config-infra-finding-packet.md`
- `06-web-tool-e2e-finding-packet.md`
- `07-dependency-ownership-finding-packet.md`
- `08-governance-fitness-finding-packet.md`
- `09-package-manifest-fan-in-report.md`
- `10-package-manifest-validation-report.md`

Execution mode summary:

| Role                          | Execution mode           | Status                 |
| ----------------------------- | ------------------------ | ---------------------- |
| Workspace Inventory Agent     | `local_coordinator_only` | `coordinator_executed` |
| Root Manifest Architect       | `codex_subagent`         | `completed`            |
| Runtime App Surface Agent     | `codex_subagent`         | `completed`            |
| Feature/Service Surface Agent | `codex_subagent`         | `completed`            |
| Config/Infra Agent            | `codex_subagent`         | `completed`            |
| Web/Tool/E2E Agent            | `codex_subagent`         | `completed`            |
| Dependency Ownership Agent    | `codex_subagent`         | `completed`            |
| Governance Fitness Agent      | `local_coordinator_only` | `coordinator_executed` |

## implemented_findings

Accepted fan-in findings implemented in this slice:

- `@collab/engine` now owns direct `yaml` dependency usage.
- `@collab/service-reporting` now owns direct Nest, gRPC, and RSC/Vite
  dependency usage.
- `@collab/service-provenance` now owns direct `@grpc/grpc-js` usage.
- `@collab/app-chat-gateway` now owns direct `@collab/engine` usage.
- `@collab/app-admin` now owns direct `@collab/service-plugin-catalog` and
  `zod` usage.
- `@collab/tool-design-editor` now owns direct `playwright` smoke-script usage.
- `config/cicd/env/develop.env` and `config/cicd/env/dapr-smoke.env` now use
  current runtime app ids: `admin` and `board`.
- `apps/infra/dapr/profiles/local-dev.json` now points admin and board commands
  at the current `apps/components/generic-sub-domain/*/dist/main.js` paths.
- `package-lock.json` was refreshed with `npm install --package-lock-only
--ignore-scripts`.

## validation_results

All required validation commands for this implementation slice passed:

| Command                                                        | Result |
| -------------------------------------------------------------- | ------ |
| `npx prettier --check --ignore-unknown ...`                    | pass   |
| `npm install --package-lock-only --ignore-scripts`             | pass   |
| `npm run fitness:package-manifest`                             | pass   |
| `npm run fitness:script-surface`                               | pass   |
| `npm run fitness:package-export-surface`                       | pass   |
| `npm run fitness:public-import-audit`                          | pass   |
| `node governance/module-boundaries/package-naming-fitness.mjs` | pass   |
| `npm run deploy:validate-target`                               | pass   |
| `npm run ci:validate-woodpecker`                               | pass   |
| `npm run typecheck`                                            | pass   |
| `npm ls --workspaces --depth=0`                                | pass   |
| `npm run fitness`                                              | pass   |

Focused workspace validation also passed:

| Command                                                    | Result |
| ---------------------------------------------------------- | ------ |
| `npm --workspace @collab/engine run typecheck`             | pass   |
| `npm --workspace @collab/service-reporting run typecheck`  | pass   |
| `npm --workspace @collab/service-provenance run typecheck` | pass   |
| `npm --workspace @collab/app-chat-gateway run typecheck`   | pass   |
| `npm --workspace @collab/app-admin run typecheck`          | pass   |
| `npm --workspace @collab/tool-design-editor run typecheck` | pass   |

Notes:

- `npm install --package-lock-only --ignore-scripts` emitted an `EBADENGINE`
  warning because the local runtime is Node `v26.0.0` and npm `11.12.1`, while
  the root manifest requires Node `22.x` and npm `10.x`. The command completed
  successfully.
- `npm run fitness` completed successfully. Turbo reported all 26 workspace
  packages in scope, but no package-local `fitness` tasks were executed because
  no workspace defines that task.
- `npm audit` reports existing dependency vulnerabilities after lockfile
  refresh. This report does not treat audit remediation as part of the package
  manifest contract slice.

## completion_audit

| Plan completion criterion                                                          | Status | Evidence                                                                                                                                            |
| ---------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every non-generated package manifest is classified by role.                        | pass   | `01-shared-manifest-inventory.md` classifies the root manifest and 26 workspace manifests.                                                          |
| Selected role packets exist or are explicitly declared.                            | pass   | `02` through `08` packets exist and include execution provenance.                                                                                   |
| Subagent or coordinator execution fans into a shared report.                       | pass   | `09-package-manifest-fan-in-report.md` records execution matrix, accepted findings, rejected findings, deferred findings, and unresolved decisions. |
| Root manifest expresses repository-level structure and stable operator commands.   | pass   | `fitness:package-manifest` and `fitness:script-surface` passed.                                                                                     |
| Workspace manifests match accepted role contracts for this slice.                  | pass   | Package-local dependency ownership findings were applied and `npm ls --workspaces --depth=0` plus focused typechecks passed.                        |
| Package names, aliases, deploy ids, Dapr paths, lockfile, and CI validation agree. | pass   | Naming fitness, deploy target validation, Woodpecker validation, stale id/path grep, lockfile refresh, and typecheck passed.                        |
| Compatibility aliases are absent from active package/operator surfaces.            | pass   | `team-api` and `workspace-api` are no longer present in checked CI env values; Dapr command paths use current `admin` and `board` locations.        |
| Validation report maps commands to outcomes.                                       | pass   | This report records command-level validation results and environment warnings.                                                                      |

## deferred_findings

The following findings remain intentionally deferred and are not failures of
this slice:

- Root CI/Woodpecker/Vercel script surface contraction should run as a dedicated
  script-surface loop.
- `@collab/app-chat-gateway` typed export/composition surface requires consumer
  evidence before changing the runtime-only contract.
- `@collab/app-plugin-catalog` typed export/composition surface remains
  deferred because current evidence supports runtime-only service intent.
- Supporting `@collab/app-*` public/private intent requires a publish-policy or
  supporting-package contract slice.
- Tool package script catalog contraction should be handled by a package-local
  tool script surface slice.
- Package-local `vitest` ownership requires a repository-wide test tooling
  policy decision.

## residual_risk

- Static import evidence and typecheck confirm the accepted dependency fixes,
  but dynamic framework loading can still reveal missing optional dependency
  contracts in future runtime smoke tests.
- The local validation environment differs from the root `engines` contract.
  CI should continue to validate on Node `22.x` and npm `10.x`.
