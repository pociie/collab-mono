# Root Script Surface Finding Packet

## role

Root Script Surface Agent.

## scope

Read-only review of root `package.json` script surface contraction across root
scripts, Makefile targets, Woodpecker workflows, CI/CD config, deploy config,
and shared inventory.

## execution_provenance

- execution_mode: `codex_subagent`
- executor: Root Script Surface Agent
- task_or_agent_ref: `019f79f8-4300-7361-bdc4-1e702767d04e`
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
- `config/cicd/woodpecker/README.md`
- `config/cicd/scripts/**`
- `config/deploy/README.md`
- `config/package.json`
- `governance/module-boundaries/root-script-surface-fitness.mjs`
- [`01-shared-package-manifest-inventory.md`](./01-shared-package-manifest-inventory.md)

## current_findings

- Root scripts still behave like an implementation catalog, not a stable
  repository contract.
- Stable root contract should remain small: repository core commands plus
  possibly all-workspace ergonomic `dev` and `serve`.
- Provider/detail commands should not remain root public API:
  `ci:woodpecker:*`, `vercel:env:*`, profile-specific smoke/audit commands,
  remote-cache operations, deploy target validation, and governance tool
  installation/validation have clearer owners.
- Caller risk is real: `Makefile`, `.woodpecker/ci-coverage.yml`,
  `config/cicd/scripts/core/run-quality.mjs`,
  `validate-woodpecker-workflows.mjs`, config runbooks, and script help text
  reference root aliases.
- Current `fitness:script-surface` preserves nearly all current CI/Vercel
  scripts through allowlists, so it cannot yet enforce the target contraction.

## accepted_candidates

- Move `ci:woodpecker:*` to `config/cicd` ownership.
- Move `vercel:env:*` and Woodpecker gateway Vercel helpers to
  `config/cicd/scripts/vercel/**` ownership.
- Move detailed `fitness:*` aliases to governance-owned direct commands while
  keeping root `fitness` as aggregate repository contract.
- Move `smoke:mcp-chat` to `@collab/artifact-collab-agent-mcp`.
- Move `chat:cli` to `@collab/app-chat-gateway`.
- Tighten `root-script-surface-fitness.mjs` after caller migration.

## rejected_candidates

- Do not remove core root commands.
- Do not remove root `fitness`; Woodpecker and docs use it as the repository
  governance gate.
- Do not remove `ci:coverage` before migrating `.woodpecker/ci-coverage.yml`,
  coverage readiness checks, and workflow validation expectations.
- Do not blindly rewrite historical `docs/plan/**` references as active
  callers.

## deferred_candidates

- Whether root keeps provider-neutral CI aliases such as future `ci:validate`
  or `ci:coverage`.
- Whether targeted governance commands like `fitness:module-docs` remain root
  ergonomics.
- Whether `config/package.json` should gain scripts or config-owned commands
  should stay direct `node config/...` calls.
- `observer:visual-audit` ownership requires confirmation.

## unresolved_decisions

- Final root contract size: core-only vs core plus `dev`/`serve` plus minimal
  CI.
- Migration style: hard removal vs temporary deprecated wrappers.
- Naming convention for config-owned commands if moved into `config/package.json`.
- Whether Makefile remains the ergonomic facade after root contraction.

## proposed_changes

- Contract root scripts down to stable repository commands.
- Rewrite Makefile targets to call owner scripts directly.
- Change `.woodpecker/ci-coverage.yml` and workflow validators away from root
  `ci:coverage` if that alias leaves root.
- Update config runbooks and help text to stop advertising moved root aliases.
- Tighten root script fitness allowlists to enforce the accepted target surface.

## validation_refs

```sh
node governance/module-boundaries/root-script-surface-fitness.mjs
node governance/module-boundaries/package-manifest-fitness.mjs
node governance/config/config-script-ownership-fitness.mjs
node config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs
node config/cicd/scripts/woodpecker/validate-woodpecker-required-checks.mjs
rg -n "npm run ci:woodpecker:|npm run vercel:env:|npm run deploy:validate-target" package.json Makefile .woodpecker config docs
```

## residual_risk

External or local operator habits may depend on root aliases not visible in
repository search. Woodpecker/Vercel setup commands and MacBook local smoke
operations are especially sensitive.
