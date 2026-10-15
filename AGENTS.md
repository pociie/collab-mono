# AGENTS.md

## Repository Scope

- These instructions apply only to the `collab-mono` repository and extend any
  personal Codex defaults with repository-owned structure, routing, safety, and
  validation rules.
- Every relative path in this file is owned by and resolved from this
  repository. Personal preferences and cross-repository defaults belong outside
  the repository and must not be added here.
- This repository is in an active project-structure reorganization. Keep this
  file short: it is a routing and safety protocol, not a generated codebase
  tour.

## Start Here

- Use `config/project-structure/module-boundary-map.mjs` as the current module
  boundary map.
- Use `governance/governance-fitness.mjs` as the central architecture fitness
  entrypoint.
- Route material engineering tradeoffs through `docs/architecture/engineering-operating-model.md`; it is decision support, not runtime or acceptance authority.
- Treat `docs/plan/**` as planning history unless the task explicitly selects a
  plan document as active.
- Read `docs/architecture/project-structure.md` before broad structure work.
- Read `docs/architecture/module-operating-model.md` before domain, service, or
  adapter changes.
- Read `docs/operations/agent-workflow.md` before starting multi-file work.
- For every prompt concerning this repository, resolve the six-mode structural decision through
  `artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md` and the
  AI execution routing policy before choosing an agent architecture; preserve
  missing/conflicting facts and reassess on material change. Routing has no
  authority effect, and material execution still requires its separate
  ownership, phase, capability, effect, and instruction-admission decisions.
- Route material instruction design for reusable components, generated loops,
  or dynamic agents through `knowledge:ai:prompt-design-quality-engineering`
  and `artifacts/agent-loop/execution-preparation/prompt-assistance/`; keep
  prompt bodies, private reasoning, transcripts, secrets, and runtime handles
  outside tracked artifacts.
- Before materially inspecting, composing, or changing a Loop Architecture
  Component or reusable `artifacts/**` unit, bind one objective-owning Agent
  subject to an exact native owner, requested outcome, success evidence,
  non-goals, bounded discovery surface, validation, material-change signals,
  and stop conditions through the reusable-artifact operation contract. The
  Agent may choose methods and adapt to evidence inside that boundary; it must
  not silently add adjacent units, consumers, effects, or architecture. Report
  optional adjacent improvements as unexecuted follow-up.
- After six-mode routing, route explicit `.loopop` graph or report-only phase-candidate
  inspection through `knowledge:tool:loop-operation-modeling-cli` and
  `artifacts/agents/agent-operation/skill/loop-operation-modeling-cli/`; its
  result grants no phase, authority, approval, acceptance, or settlement effect.
- Route durable people, team, stewardship, and team-knowledge ownership through
  `docs/human-resources/**`; keep current work assignment out of those files.
- Route work classification, scheduling, reconciliation, and per-work-item
  cross-team translation/mediation through `docs/project-management/**`.
- Only exact explicit `/task-assignment` or `$task-assignment` invocation may
  automate team routing. Otherwise keep compatible work with the requester in
  the requester's team; never start Issue webhook execution implicitly.
- Route GitHub follow-up creation and backlog reclassification through
  `artifacts/agent-loop/work/github-issue-planning/`; use
  `docs/reference/**` as the project knowledge wiki, compose it through the
  loop-architecture knowledge contract, and make the issue an executable
  handoff.
- Before parallel source-writing work, run settlement and shared-worktree
  preflight, then acquire one repository-shared atomic scoped claim per writer.
  Conflict-free writers may share a verified worktree; serialize Git index/ref,
  integration, workspace-global, and other declared shared-resource effects.
  Use assignment/HEAD-specific runtime filenames and a child worktree only for
  an actual collision, different base, broad/destructive tooling, recovery, or
  availability isolation.
- Non-integration writers do not edit fan-in-only indexes or copy mutable trees
  between worktrees. Hand off a bounded commit when crossing worktrees; the
  integration owner updates indexes and resolves accepted changes with Git's
  three-way machinery.
- Before reusing, recovering, integrating, abandoning, or retiring a worktree, run the
  worktree settlement check; unresolved ownership permits read-only review only.
- Before discovering, collecting, comparing, archiving, selecting, or resuming
  `.collab/memory` across worktrees, use the workspace-memory operation
  contract; preserve source namespaces and never merge peer memory into the
  active runtime root or infer completion from Orca, Git, or file state.
- Before publishing `.collab/memory/shared/**`, run metadata-only workspace-memory
  inventory and repository fitness. Keep all other `.collab/memory/**` content
  local; shared projections must be sanitized, portable, source-namespaced, and
  non-authoritative.
- A selected multi-phase plan must give every executable phase its own plan
  document; the roadmap is ordering context, not an execution contract.
- Keep mutable phase state outside `docs/plan/**`. Advance a phase only from a
  digest-bound transition record after workers and integration state settle.
- When a phase repeats the same rejected fingerprint or unchanged external
  blocker, stop creating equivalent Tasks and follow the phase replan policy.
- Do not use Run-wide Task totals or raw retained-worker counts as phase state;
  project exact phase/revision Tasks and per-resource terminal settlement.
- Before cross-worktree integration or external pull-request delivery, use the
  worktree-lifecycle and branch-operation governance; never infer the Git base,
  push remote, or pull-request target from Orca lineage or a remote name.
- Route GitHub organization, team, repository-role, review, and branch-flow
  changes through `docs/reference/operations/github-organization-and-integration-flow.md`;
  reread provider state before and after every effect.
- After the integration-flow activation receipt, ordinary work branches start
  from the accepted remote `integration` commit and target `integration`.
  Only promotion and hotfix pull requests target `main`.

## Current Reorg Caution

- The source tree has moved toward `apps/components/{core-domain,generic-sub-domain,supporting-domain}`.
- Root `package.json` workspaces and root `tsconfig.json` references are
  guarded by governance fitness. Do not opportunistically edit them unless the
  task selects that structure slice.
- Do not revert unrelated moved, deleted, or generated files in this branch.
- Keep public package names stable unless a selected plan explicitly approves a
  rename.
- Generated outputs belong under artifact directories, not source architecture
  documents.

## Architecture Rules

- Preserve the standard module shape: `domain/`, `application/`, `adapters/`,
  and `composition/`.
- `domain` owns pure TypeScript business language and must not import React,
  SDKs, transports, or infrastructure.
- `application` owns ports and use cases. It must not import concrete adapters.
- `adapters` connect external systems, UI frameworks, SDKs, storage, transports,
  and runtime mechanisms.
- `composition` wires modules, factories, and anti-corruption layers.
- Default public entries should expose domain and application language only.
  Adapter-specific APIs need explicit subpath entries.
- Feature consumers should prefer explicit `inbound`, `read-model`, or
  `composition` package subpaths over feature root imports unless the boundary
  map explicitly allows the root surface.

## Validation

- Documentation-only changes: run format or link checks when the touched docs
  have an existing checker.
- Architecture or source changes: prefer package-scoped checks first, then run
  `npm run typecheck` and `npm run fitness` when the blast radius crosses module
  boundaries.
- Package-scoped work: use `npm --prefix <package-path> run typecheck`, `test`,
  or `build` before wider Turbo commands.
- E2E work: follow `e2e/AGENTS.md`.

## When Confused

- Do not expand this file with discoverable directory summaries.
- Record only non-obvious traps, drift, and operational decisions.
- If the same instruction seems necessary repeatedly, consider whether a
  governance check, README, or structure fix should replace the prose rule.
