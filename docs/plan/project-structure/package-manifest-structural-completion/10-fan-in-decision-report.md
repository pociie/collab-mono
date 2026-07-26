# Fan-In Decision Report

## role

Loop Coordinator.

## scope

Synthesize Phase 0 inventory and Phase 1 role finding packets for
[`package-manifest-structural-completion-loop-plan.md`](../package-manifest-structural-completion-loop-plan.md).

This report decides which findings are safe to implement in the first
completion slice and which findings remain deferred or unresolved.

## execution_provenance

- execution_mode: `local_coordinator_only`
- executor: Loop Coordinator
- task_or_agent_ref: fan-in after codex subagent Wave 1
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written:
  `docs/plan/project-structure/package-manifest-structural-completion/10-fan-in-decision-report.md`
- provenance_check: all selected role outputs were materialized into planned
  evidence artifacts before synthesis

## execution_matrix

| Role                                      | Expected artifact                                          | Execution mode           | Task or agent ref                      | Status                 |
| ----------------------------------------- | ---------------------------------------------------------- | ------------------------ | -------------------------------------- | ---------------------- |
| Workspace Inventory Agent                 | `01-shared-package-manifest-inventory.md`                  | `local_coordinator_only` | coordinator Phase 0                    | `coordinator_executed` |
| Root Script Surface Agent                 | `02-root-script-surface-finding-packet.md`                 | `codex_subagent`         | `019f79f8-4300-7361-bdc4-1e702767d04e` | `completed`            |
| CI/CD Deploy Surface Agent                | `03-cicd-deploy-surface-finding-packet.md`                 | `codex_subagent`         | `019f79f8-5ad1-7552-90e9-29626beccac7` | `completed`            |
| Runtime App Contract Agent                | `04-runtime-app-contract-finding-packet.md`                | `codex_subagent`         | `019f79f8-81c1-7480-870b-c49994225b90` | `completed`            |
| Feature/Service/Supporting Contract Agent | `05-feature-service-supporting-contract-finding-packet.md` | `codex_subagent`         | `019f79f8-a490-7cf1-a29c-bb4a972565b4` | `completed`            |
| Tool/Web/E2E Contract Agent               | `06-tool-web-e2e-contract-finding-packet.md`               | `codex_subagent`         | `019f79f8-c13a-7411-b3c6-1594b0664a33` | `completed`            |
| Dependency Ownership Agent                | `07-dependency-ownership-finding-packet.md`                | `codex_subagent`         | `019f79f8-de7a-79e2-97e3-d1b18748ff08` | `completed`            |
| Governance Fitness Agent                  | `08-governance-fitness-finding-packet.md`                  | `codex_subagent`         | `019f79fc-8897-7102-b296-62ad5307a0b4` | `completed`            |
| Documentation Reference Agent             | `09-documentation-reference-finding-packet.md`             | `codex_subagent`         | `019f79fc-a288-7fb3-8aba-24ac63dc978c` | `completed`            |

## accepted_findings_for_this_slice

The first implementation slice should be narrow and behavior-preserving:

- Add package-local `reflect-metadata` runtime ownership to
  `@collab/service-reporting`.
- Normalize `@collab/app-design-tooling` as a public supporting facade with
  `main`, `types`, and object exports pointing at `dist` JS/declaration files.
- Correct this run's inventory language for `@collab/app-plugin-catalog` so it
  is treated as a private runtime process app exception, not a generic public
  supporting package.
- Update current active stale docs/comments:
  - `apps/components/generic-sub-domain/board/README.md`
  - `apps/components/generic-sub-domain/plugin-catalog/adapters/outbound/personal-settings/personal-settings-plugin-adapter.ts`
  - `apps/plugins/README.md` should be marked historical unless it is fully
    modernized in a later docs slice.
- Add `11-implementation-log.md` and `12-validation-report.md` for this run.

## accepted_findings_for_follow_up_slices

The following findings are accepted as real work, but not safe to apply in the
same narrow manifest/docs slice:

- Root CI/Woodpecker/Vercel script surface contraction.
- Makefile CI/CD target migration to direct owner scripts.
- `.woodpecker/ci-coverage.yml` and workflow validator migration away from root
  `ci:coverage` if that alias is removed later.
- Config runbook and script help-text migration away from root provider/detail
  aliases.
- Dapr root `start:*` ownership migration toward `@collab/app-infra` or profile
  services.
- Tool script catalog contraction and repo-root path correction under
  `apps/tools/*`.
- Report-only dependency ownership audit.
- Report-only role-specific manifest policy governance.
- Report-only evidence completeness governance.

## rejected_findings

- Do not add exports or composition surface to `@collab/app-chat-gateway`
  without consumer evidence.
- Do not add exports or composition surface to `@collab/app-plugin-catalog`;
  reusable plugin catalog API belongs to `@collab/service-plugin-catalog`.
- Do not force every `@collab/app-*` supporting package to `private: true`.
- Do not remove core root commands or root aggregate `fitness`.
- Do not blindly rename `/team`, `/workspace`, `TEAM_*`, `WORKSPACE_*`,
  `PluginSettingsDto`, or `/team/plugin-settings`.
- Do not rewrite historical `docs/plan/**` evidence.
- Do not enforce dependency ownership strictly from regex import scans alone.

## deferred_findings

- Final root contract size and whether root keeps a minimal provider-neutral CI
  facade.
- Whether `config/package.json` gains config-owned scripts or docs use direct
  `node config/...` commands.
- Whether `@collab/web-shared` should keep wildcard source exports.
- Whether package-local `vitest` ownership becomes repository policy.
- RSC dependency classification for `react` and `@vitejs/plugin-rsc/*`.
- Optional peer vs direct dependency policy for reusable gRPC clients.
- Whether `apps/plugins/*` should become workspace packages, virtual aliases,
  or remain non-workspace plugin bundles.

## unresolved_decisions

- Whether `apps/components/supporting-domain/plugin-catalog` should move paths
  later or remain a runtime process app exception under supporting-domain.
- Whether admin and board DTO/client surfaces stay in runtime app packages long
  term.
- Whether product/runtime vocabulary should continue to use `team` and
  `workspace` while package names use `admin` and `board`.
- Whether `apps/plugins/README.md` should be modernized as a current reference
  or replaced by a shorter current README after being marked historical.

## implementation_order

1. Apply manifest-only fixes:
   - `@collab/service-reporting` dependency.
   - `@collab/app-design-tooling` dist-based facade fields.
2. Apply current active documentation/comment cleanup.
3. Update inventory classification note for `@collab/app-plugin-catalog`.
4. Refresh lockfile.
5. Run focused validation.
6. Write implementation and validation reports.

## validation_refs

Required after this slice:

```sh
npm install --package-lock-only --ignore-scripts
npm run fitness:package-manifest
npm run fitness:package-export-surface
npm run fitness:public-import-audit
npm run fitness:script-surface
npm --workspace @collab/service-reporting run typecheck
npm --workspace @collab/app-design-tooling run typecheck
npm run typecheck
npm ls --workspaces --depth=0
npm run fitness:module-docs
npx prettier --check --ignore-unknown docs/plan/project-structure/package-manifest-structural-completion/*.md apps/components/generic-sub-domain/board/README.md apps/plugins/README.md apps/components/generic-sub-domain/plugin-catalog/adapters/outbound/personal-settings/personal-settings-plugin-adapter.ts
```

## residual_risk

This fan-in intentionally leaves the largest root script contraction work for a
dedicated follow-up slice because active callers and runbooks currently depend
on the broad root provider aliases.
