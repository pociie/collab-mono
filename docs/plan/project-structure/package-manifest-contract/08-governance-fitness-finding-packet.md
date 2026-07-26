# Governance Fitness Finding Packet

## role

Governance Fitness Agent.

## scope

Review package manifest, root script surface, package naming, public export, and
public import fitness rules against the shared manifest inventory and identify
which accepted package manifest contracts are already encoded or still need
report-only hardening.

## execution_provenance

- execution_mode: local_coordinator_only
- executor: governance-fitness-reviewer
- task_or_agent_ref: coordinator local execution; codex subagent dispatch was
  not created because the active agent thread limit was reached
- started_at: 2026-07-19
- completed_at: 2026-07-19
- files_written:
  `docs/plan/project-structure/package-manifest-contract/08-governance-fitness-finding-packet.md`
- provenance_check: coordinator local execution recorded

## evidence_inspected

- `docs/plan/project-structure/package-manifest-contract-loop-plan.md`
- `docs/plan/project-structure/package-manifest-contract/01-shared-manifest-inventory.md`
- `governance/module-boundaries/package-manifest-fitness.mjs`
- `governance/module-boundaries/root-script-surface-fitness.mjs`
- `governance/module-boundaries/package-naming-fitness.mjs`
- `governance/public-surfaces/package-export-surface-fitness.mjs`
- `governance/public-surfaces/package-public-import-fitness.mjs`

## accepted_findings

- `package-manifest-fitness` already enforces root workspace coverage, duplicate
  workspace prevention, root script references, Makefile script references,
  package-lock workspace/link entries, root top-level field order, root core
  script prefix, root privacy, pinned `packageManager`, and no root runtime
  dependency fields.
- `package-manifest-fitness` already enforces `@collab/config` as a private
  config-only package with config exports and without runtime fields,
  scripts, or dependency fields.
- `package-manifest-fitness` already enforces public workspace packages to
  declare `exports` and public packages with `main` to declare `types`.
- `package-manifest-fitness` already encodes the accepted special runtime app
  shape for `@collab/app-admin` and `@collab/app-board` with private runtime
  app + composition surface.
- `root-script-surface-fitness` already prevents stale team/workspace aliases,
  stale plugin-settings root references, stale governance detail aliases, and
  root CI implementation-detail variants from returning to the active root
  script surface.
- `package-naming-fitness` already validates expected package names from the
  module boundary map and scans active package manifests for deprecated package
  names.
- Public export/import fitness already protects approved package exports and
  cross-package imports from internal layer subpaths.

## rejected_findings

- Do not promote every role-specific package shape to a strict rule before
  fan-in decides whether ambiguous supporting `@collab/app-*` packages are
  private apps or consumable internal libraries.
- Do not treat every `plugin-settings` source hit as a manifest alias failure.
  Runtime/API route names, DTOs, and domain concepts need separate
  classification.
- Do not enforce a blanket "private packages with `main` must declare `types`"
  rule until runtime-only app entrypoints such as chat-gateway and
  plugin-catalog are classified.

## unresolved_decisions

- Add a report-only rule for supporting `@collab/app-*` packages whose
  `private` field is omitted, then promote only after role fan-in accepts the
  intended public/private contract.
- Add a report-only rule that classifies private packages with `main` but no
  `types` into runtime-only, runtime + composition, or invalid package shapes.
- Add a report-only role finding packet presence/provenance check for plans that
  claim role-based execution.
- Decide whether root script surface governance should further compress broad
  tool-specific aliases or keep them as current operator contracts.

## validation_refs

Focused commands to preserve or rerun after implementation:

```sh
npm run fitness:package-manifest
npm run fitness:script-surface
node governance/module-boundaries/package-naming-fitness.mjs
npm run fitness:package-export-surface
npm run fitness:public-import-audit
```

## residual_risk

- Existing strict checks cover the previously accepted slices, but they do not
  yet prove every non-generated package manifest matches a role-specific
  contract.
- New strict rules should start report-only because several flagged shapes are
  likely design decisions rather than clear failures.
