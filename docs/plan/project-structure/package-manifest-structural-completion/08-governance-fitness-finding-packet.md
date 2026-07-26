# Governance Fitness Finding Packet

## role

Governance Fitness Agent.

## scope

Read-only review of package, script, dependency, generated artifact, and
evidence governance fitness for the package manifest structural completion
loop.

## execution_provenance

- execution_mode: `codex_subagent`
- executor: Governance Fitness Agent
- task_or_agent_ref: `019f79fc-8897-7102-b296-62ad5307a0b4`
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written: none by subagent; coordinator materialized this packet
- provenance_check: `wait_agent` completed and subagent final response was
  copied into the planned evidence artifact

## evidence_inspected

- `governance/module-boundaries/package-manifest-fitness.mjs`
- `governance/module-boundaries/root-script-surface-fitness.mjs`
- `governance/module-boundaries/package-naming-fitness.mjs`
- `governance/module-boundaries/generated-artifact-boundary-fitness.mjs`
- `governance/public-surfaces/*.mjs`
- `artifacts/loop-architecture/hooks/*`
- `artifacts/loop-architecture/scripts/*`
- [`01-shared-package-manifest-inventory.md`](./01-shared-package-manifest-inventory.md)
- package manifests
- package-lock workspace graph
- selected source import signals

## current_findings

- Current focused checks pass, but several manifest rules are already strict
  even though loop architecture prefers report-only before lifecycle hardening.
- The stable strict subset is workspace coverage, lockfile workspace shape, root
  dependency prohibition, package names, and generated-source exclusion.
- `package-manifest-fitness.mjs` mixes generic package checks with hard-coded
  config/admin/board requirements and does not yet encode a complete role table
  for runtime apps, supporting packages, tools, web apps, e2e, infra, and agent
  artifacts.
- `root-script-surface-fitness.mjs` strict-allows many `ci:woodpecker:*` and
  `vercel:*` aliases, while inventory flags them as implementation-catalog
  pressure.
- Package manifest discovery ignores `.git`, `.turbo`, `coverage`, `dist`, and
  `node_modules`, but not `.collab.artifact`, `.tmp`, `rag_storage`, or
  standalone `.vite` caches.
- Existing public import governance validates known boundary packages and
  exported subpaths, but ignores unknown `@collab/*` specifiers.
- Evidence completeness is not machine-checked yet.

## accepted_candidates

- Keep package naming strict for expected workspace manifests from the boundary
  map.
- Keep root manifest structural invariants strict.
- Keep generated artifact boundary strict for source workspaces, tsconfig
  references, and source imports.
- Keep public export/import/root-facade strict only for known governance
  boundaries with explicit policy entries.
- Add report-only dependency ownership audit.
- Add report-only role-specific manifest policy rows before strict promotion.
- Add report-only evidence packet completeness checks.

## rejected_candidates

- Do not make root CI/Woodpecker/Vercel contraction a strict failure yet.
- Do not blindly rewrite historical `team-api`, `workspace-api`, or active
  `plugin-settings` vocabulary.
- Do not enforce dependency ownership from regex import scan alone.
- Do not require every private app/tool/e2e package to expose `exports` or
  `types`.

## deferred_candidates

- `@collab/app-chat-gateway` typed export/composition decision.
- `@collab/app-plugin-catalog` typed export/composition decision.
- Supporting `@collab/app-*` public/private policy.
- Tool package oversized script catalog contraction.
- Package-local `vitest` ownership policy.
- `@collab/app-admin` direct `zod` and service-plugin-catalog boundary.

## unresolved_decisions

- Whether root provider commands are public root API or implementation-owned
  config commands.
- Whether `apps/plugins/*` should become workspace packages, generated/virtual
  aliases, or explicit exceptions.
- Whether config package imports in package-local tooling require package-local
  devDependencies.
- Whether manifest role policy belongs in `module-boundary-map` governance
  metadata or a dedicated manifest policy table.

## proposed_changes

- Split manifest governance into stable strict checks and report-only candidate
  checks.
- Reuse generated-artifact ignore vocabulary in package manifest discovery.
- Add report-only dependency ownership audit classifying runtime, dev/tooling,
  peer, optional, test-only, and virtual alias imports.
- Add role-specific manifest policy rows for config, feature, service, runtime
  app, supporting app, web app/lib, tool, e2e, infra, and agent artifact
  packages.
- Add evidence packet completeness checks for command output, generated
  exclusions, dependency/import matrix, and validation provenance.

## validation_refs

Observed by subagent as passing:

```sh
node governance/module-boundaries/package-manifest-fitness.mjs
node governance/module-boundaries/root-script-surface-fitness.mjs
node governance/module-boundaries/package-naming-fitness.mjs
node governance/module-boundaries/generated-artifact-boundary-fitness.mjs --strict
node governance/public-surfaces/package-export-surface-fitness.mjs
node governance/public-surfaces/package-public-import-fitness.mjs
node governance/public-surfaces/root-facade-fitness.mjs
node governance/public-surfaces/feature-composition-surface-fitness.mjs
npm ls --workspaces --depth=0
```

## residual_risk

Current strict checks pass, but they do not yet prove dependency ownership
completeness or root script contraction readiness. The main governance risk is
premature hardening before role policy, caller migration, generated exclusions,
and dependency exceptions are fully modeled.
