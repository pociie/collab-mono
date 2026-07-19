# Agent Context Documentation Governance Plan

## Purpose

This plan defines how to update repository and module-level agent context
documentation for the current project-structure reorganization without turning
temporary branch state into permanent instructions.

The target is to make refactoring safer by giving workers a compact path to:

- the current project structure;
- module responsibility and collaboration boundaries;
- public surfaces and validation commands;
- non-obvious traps that are not already discoverable from code.

This plan intentionally separates durable guidance from generated tours. Root
`AGENTS.md` should stay short. Module responsibility and collaboration details
should live close to the owning module, usually in module `README.md` files.
Nested `AGENTS.md` files should be added only when a module has agent-specific
operational traps that cannot be captured by the README or governance fitness.

This is a loop-backed project-structure plan. Operate it with the
project-structure loop package under `artifacts/agents/project-structure/` and
common loop architecture under `artifacts/loop-architecture/`.

## Loop Architecture Integration

`artifacts/loop-architecture/package/context-documentation-governance.md`
provides the reusable loop component for this work. This plan specializes that
common component for the current `collab-mono-project-structure-reorg`
repository.

The split is intentional:

- Common loop architecture owns reusable documentation governance patterns:
  source-of-truth ladders, coverage maps, module responsibility contracts,
  collaboration vocabulary, inventory shape, fitness guidance, and stop
  conditions.
- This plan owns repository-specific source paths, package bands, README
  coverage gaps, validation commands, and execution slices.
- The project-structure loop package owns how workers discover current
  repository evidence and select bounded structure slices.
- Future documentation fitness should reuse the common loop component's
  concepts while deriving repository scope from
  `config/project-structure/module-boundary-map.mjs`.

Do not move repository-specific package names, module lists, or branch status
into common loop architecture.

## References

Local source references:

- `AGENTS.md`
- `docs/architecture/project-structure.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- `config/project-structure/module-boundary-map.mjs`
- `governance/governance-fitness.mjs`
- `governance/lib/boundary-governance.mjs`
- `governance/documentation/module-documentation-fitness.mjs`
- existing `apps/components/**/README.md`

Loop architecture references:

- `artifacts/loop-architecture/README.md`
- `artifacts/loop-architecture/package/context-documentation-governance.md`
- `artifacts/loop-architecture/package/loop-package-standard.md`
- `artifacts/loop-architecture/package/loop-fitness-checks.md`
- `artifacts/agents/project-structure/project-structure-governance-structure.md`
- `artifacts/agents/project-structure/skill/project-structure-reorg/SKILL.md`

External references:

- Addy Osmani, "Stop Using /init for AGENTS.md":
  https://addyosmani.com/blog/agents-md/
- Addy Osmani, "How to write a good spec for AI agents":
  https://addyosmani.com/blog/good-spec/
- Addy Osmani, "Agent Harness Engineering":
  https://addyosmani.com/blog/agent-harness-engineering/
- Addy Osmani, "Loop Engineering":
  https://addyosmani.com/blog/loop-engineering/
- Addy Osmani, "Agentic Engineering":
  https://addyosmani.com/blog/agentic-engineering/
- AGENTS.md open format:
  https://agents.md/
- Gloaguen, Mündler, Müller, Raychev, Vechev,
  "Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for Coding
  Agents?":
  https://arxiv.org/abs/2602.11988

## Reference Interpretation

The external guidance points in one direction:

- Keep root AGENTS files high-signal. Addy Osmani's AGENTS.md guidance argues
  that human-written context helps when it captures non-discoverable tooling
  gotchas, conventions, and landmines; generated directory tours duplicate what
  agents can inspect from the repository.
- Use scoped context for large repositories. The AGENTS.md format recommends
  nested files for large monorepos, while Addy's guidance warns that a single
  root file can conflate concerns. In this repository, the default scoped
  context should be module README files. Nested module `AGENTS.md` files are an
  escalation, not the default.
- Specs should be concise and evolvable. Addy's spec-writing guidance
  recommends starting from a clear goal and keeping documents usable within
  attention limits. This supports short module docs with stable headings rather
  than large generated inventories.
- Harness and loop engineering treat prompts, context files, validation, and
  feedback loops as engineered artifacts. This repository already has
  `governance/**` fitness and `artifacts/loop-architecture/**`; documentation
  should route workers into those checks instead of relying on prose alone.
- The AGENTS.md evaluation paper found that context files can increase cost and
  fail to improve success when they contain redundant repository overviews.
  Therefore every persistent instruction should justify itself as operationally
  useful, not merely descriptive.

## Current Evidence

Current useful surfaces:

- Root `AGENTS.md` is short and already acts as a routing/safety protocol.
- `docs/architecture/project-structure.md` describes the current source roots
  and component domain layout.
- `docs/architecture/module-operating-model.md` describes canonical module
  shape, layer responsibilities, dependency direction, public API rules, and
  validation posture.
- `config/project-structure/module-boundary-map.mjs` is the current source of
  truth for package boundaries, roles, paths, and selected governance policies.
- Governance fitness already hardens workspace, import path, generated
  artifact, DDD responsibility, context map, package export, package import,
  root facade, composition surface, hexagonal shape, layer dependency,
  composition boundary, and TypeScript/ESLint drift.

Current drift or gaps:

- Component README coverage is uneven. Some modules have detailed READMEs,
  while `admin`, `board`, and several supporting-domain packages currently
  have no module README.
- Several existing module READMEs still use older path vocabulary such as
  `features/...` or `services/...` even when the active package lives under
  `apps/components/...`.
- Some READMEs are very detailed implementation histories. They are useful
  source evidence, but they are too large and time-specific to act as compact
  agent routing documents.
- Module responsibility and collaboration information is not written in one
  consistent shape, so refactoring workers must infer ownership from code,
  package exports, and historical plans.

Current implementation status:

- `governance/documentation/module-documentation-fitness.mjs` now implements
  documentation inventory and drift checks for active component packages.
- `npm run fitness:module-docs` runs the scan. Use
  `npm run fitness:module-docs -- --report .tmp/project-structure/module-doc-inventory.md`
  to regenerate the local inventory report.
- The inventory covers 15 active `apps/components/**` package
  boundaries from `module-boundary-map.mjs`.
- Current measured coverage is 15 module READMEs present, 0 module READMEs
  missing, and 0 nested module `AGENTS.md` files.
- The current report has 0 findings. Each active component README now includes
  the standard module contract headings, current boundary path, package name,
  boundary key, role, public surfaces, collaborations, and validation commands.
- Strict mode now passes and is promoted into `npm run fitness` for README
  presence, package/path agreement, and active stale-vocabulary drift.

Completed README cleanup:

1. Added missing READMEs for `app-chat-gateway`, `app-admin`,
   `app-board`, `app-plugin-catalog`, `app-design-tooling`,
   `app-display-system`, and `app-tool-runtime`.
2. Rewrote the core-domain READMEs for `feature-agent-runtime`,
   `feature-conversation`, `feature-team-collaboration`, and
   `feature-workspace-model` into the standard contract shape.
3. Rewrote existing generic/supporting READMEs for `service-reporting`,
   `service-provenance`, `service-plugin-catalog`, and `app-design-preview`
   where stale paths or historical implementation detail obscured the current
   boundary contract.

Completed AGENTS and architecture alignment:

- Root `AGENTS.md` already matches the intended role: short repository-wide
  routing, reorg caution, architecture rules, validation ladder, and confusion
  protocol. It was reviewed and left unchanged.
- No nested module `AGENTS.md` files were added. Current module-specific
  responsibility and collaboration guidance now lives in module READMEs, and no
  active component required a non-obvious subtree-specific override.
- `docs/architecture/project-structure.md` now routes documentation placement
  to module READMEs and identifies `governance/documentation/*` as the active
  documentation fitness surface.
- `docs/architecture/module-operating-model.md` now records the durable module
  README contract and includes `npm run fitness:module-docs` in the focused
  validation ladder.

## Documentation Roles

## Project Structure Explanation Coverage Map

Project structure explanation should be complete without forcing every detail
into one file.

| Explanation Axis                 | Owning Surface                                     | Management Rule                                               |
| -------------------------------- | -------------------------------------------------- | ------------------------------------------------------------- |
| Source roots and directory bands | `docs/architecture/project-structure.md`           | Describe the current durable layout only.                     |
| Module shape and layer rules     | `docs/architecture/module-operating-model.md`      | Describe stable operating rules, not current slice status.    |
| Package boundary, role, path     | `config/project-structure/module-boundary-map.mjs` | Treat as code-level source of truth.                          |
| Module responsibility            | `apps/components/**/README.md`                     | Keep close to the module and current package exports.         |
| Module collaborations            | `apps/components/**/README.md`                     | Name provided and consumed contracts, not implementation fog. |
| Agent-specific traps             | `AGENTS.md` or nested `AGENTS.md`                  | Include only non-discoverable operational guidance.           |
| One-off plans and evidence       | `docs/plan/**`                                     | Keep temporary decisions out of durable architecture docs.    |
| Repeatable checks                | `governance/**`                                    | Promote stable documentation rules through fitness.           |

When a missing explanation is found, choose the narrowest owning surface. Root
`AGENTS.md` should route to durable sources; it should not absorb module
responsibility maps or generated inventories.

## Source Of Truth Hierarchy

When documentation disagrees with code, use this priority order:

1. `config/project-structure/module-boundary-map.mjs` for boundary key, layer,
   role, current path, target path, package name, and governance policy.
2. Module `package.json` for package name, scripts, and public export subpaths.
3. Filesystem and governance fitness for actual module shape and dependency
   direction.
4. `docs/architecture/project-structure.md` and
   `docs/architecture/module-operating-model.md` for durable operating model.
5. Module `README.md` for responsibility and collaboration explanation.
6. Root or nested `AGENTS.md` for non-obvious agent operating rules.
7. `docs/plan/**` for temporary slice status, migration evidence, and
   historical decisions.

Correction rule:

- If a README disagrees with `package.json` exports, update the README unless a
  package contract change is explicitly selected.
- If a README disagrees with the boundary map, update the README or write a
  boundary-map model-change follow-up; do not silently invent a new role.
- If root `AGENTS.md` disagrees with architecture docs or governance fitness,
  prefer the durable doc/check and prune `AGENTS.md`.
- If historical plans mention old paths, do not rewrite them unless the task
  selects historical-doc cleanup.

## Module Documentation Inventory Schema

Phase 0 inventory should produce a machine-readable or table-shaped report with
these fields:

| Field                             | Meaning                                                          |
| --------------------------------- | ---------------------------------------------------------------- |
| `boundaryKey`                     | Boundary key from `module-boundary-map.mjs`.                     |
| `packageName`                     | Current module package name.                                     |
| `currentPath`                     | Current source path from the boundary map.                       |
| `layer`                           | Boundary layer.                                                  |
| `role`                            | Governance role from `boundary-governance.mjs`.                  |
| `shape`                           | Governance shape, such as `full-hexagonal` or `supporting-app`.  |
| `hasReadme`                       | Whether the active package has a README.                         |
| `hasNestedAgents`                 | Whether the package has a nested AGENTS file.                    |
| `readmeUsesCurrentPath`           | Whether the README uses the active `currentPath`.                |
| `readmeHasBoundary`               | Whether README identifies package, key, path, and role.          |
| `readmeHasResponsibilities`       | Whether README states durable ownership.                         |
| `readmeHasDoesNotOwn`             | Whether README states explicit non-ownership.                    |
| `readmeHasProvidedCollaborations` | Whether README states outgoing contracts/capabilities.           |
| `readmeHasConsumedCollaborations` | Whether README states required upstream/downstream capabilities. |
| `readmeHasPublicSurfaces`         | Whether README lists package export surfaces.                    |
| `readmeHasValidation`             | Whether README names focused validation commands.                |
| `staleVocabulary`                 | Old path or module-role language found in active module docs.    |
| `recommendedAction`               | `keep`, `rewrite`, `add-readme`, `split-history`, or `review`.   |

The inventory should not decide new module ownership. It should expose drift so
the next slice can update the correct documentation surface.

## Module Responsibility Taxonomy

Module READMEs should use role-appropriate language. Do not force every package
into the same DDD vocabulary.

| Boundary Role               | Responsibility Language                                                                 |
| --------------------------- | --------------------------------------------------------------------------------------- |
| `core-domain`               | product capability, aggregate, invariant, inbound contract, read model                  |
| `generic-subdomain-service` | reusable service domain, read/write side, repository, service adapter, service runtime  |
| `runtime-app`               | orchestration, transport ingress, feature composition, local adapter wiring             |
| `supporting-domain`         | support capability, tool bridge, UI/runtime support, generated registry, integration    |
| `web-app`                   | frontend workflow, route composition, user interaction, app-level state and integration |
| `web-lib`                   | shared frontend contract, UI helper, cross-app web utility                              |
| `tool`                      | local developer/operator workflow, diagnostics, preview, source-apply loop              |
| `runtime-infra`             | Dapr, deployment, local runtime infrastructure, environment-owned resource              |
| `workspace-config`          | build, lint, format, CI, deploy, project-structure configuration                        |
| `shared-engine`             | shared technical kernel or framework-agnostic engine primitive                          |

If a role needs different wording, add explicit metadata or a plan decision
instead of making the README quietly contradict the boundary map.

## Collaboration Contract Vocabulary

Use these terms consistently in module READMEs:

| Term                 | Meaning                                                                  |
| -------------------- | ------------------------------------------------------------------------ |
| `Inbound Port`       | Use-case contract that another module or adapter may call.               |
| `Read Model`         | Immutable projection or DTO exposed for reads, UI, events, or APIs.      |
| `Composition Bundle` | Factory/provider bundle used by an app or composition root.              |
| `Outbound Port`      | Capability this module requires another adapter or service to provide.   |
| `Event Publisher`    | Contract for emitting domain/application events.                         |
| `Event Subscriber`   | Contract or adapter for consuming external events.                       |
| `Client Adapter`     | Client-facing integration surface for remote or service calls.           |
| `Runtime Adapter`    | SDK, CLI, transport, browser, storage, RSC, or framework implementation. |
| `Policy`             | Domain or application decision contract.                                 |
| `Registry`           | Lookup or binding surface for implementations, manifests, or providers.  |

Provided collaborations should name what this module offers. Consumed
collaborations should name what this module depends on. Do not list private
files as collaborations unless they are exported package surfaces or declared
ports.

### Root AGENTS.md

Root `AGENTS.md` should contain only always-on rules:

- source-of-truth pointers;
- current reorg caution;
- architecture rules that affect most edits;
- validation ladder;
- what to do when confused.

It should not contain:

- full directory tours already present in `docs/architecture/project-structure.md`;
- module responsibility tables;
- one-off branch status;
- historical migration notes;
- long command matrices already covered by package scripts or governance docs.

### Architecture Docs

`docs/architecture/project-structure.md` owns the durable source layout and
package categories.

`docs/architecture/module-operating-model.md` owns the stable module operating
contract:

- canonical shape;
- layer responsibility;
- dependency direction;
- public surface policy;
- validation ladder.

### Module README.md

Each active package under `apps/components/**` should have a compact
module-level README with a consistent responsibility/collaboration contract.

The README is for humans and agents. It should answer:

- What does this module own?
- What does it explicitly not own?
- What collaborations does it provide to other modules?
- What upstream capabilities does it consume?
- Which public package surfaces are stable?
- Which local structure rules matter during refactoring?
- Which focused validation commands prove the module still works?

### Nested Module AGENTS.md

Nested `AGENTS.md` files are optional. Add one only when the module has
agent-specific operational guidance that should override or refine root
instructions for that subtree.

Examples that justify nested AGENTS:

- a module has unusual generated-source handling;
- a module requires a non-obvious smoke command before broad validation;
- a module has a local compatibility trap that agents repeatedly break;
- a module has a different edit protocol from the rest of `apps/components`.

Do not create nested AGENTS files only to repeat module ownership, directory
shape, package exports, or validation commands already present in the README.

## Module README Contract

Use this stable heading set for component package READMEs:

```markdown
# <Module Name>

## Boundary

## Responsibilities

## Does Not Own

## Provided Collaborations

## Consumed Collaborations

## Public Surfaces

## Structure Notes

## Validation
```

Optional headings may be added when they clarify real refactor decisions:

```markdown
## Primary Consumers

## Data Ownership

## Import Rules

## Refactor Checklist
```

Use optional headings sparingly:

- `Primary Consumers`: when a module has a small set of expected downstream
  consumers.
- `Data Ownership`: when storage, event sourcing, read-side projections, or
  replay ownership matters.
- `Import Rules`: when package exports or composition boundaries are easy to
  misuse.
- `Refactor Checklist`: when a module has a short, durable checklist that
  prevents repeated mistakes.

Heading intent:

- `Boundary`: package name, boundary-map key, source path, DDD role.
- `Responsibilities`: durable ownership, written as domain capabilities.
- `Does Not Own`: explicit exclusions that prevent responsibility creep.
- `Provided Collaborations`: inbound ports, read models, composition bundles,
  events, or adapter contracts offered to other modules.
- `Consumed Collaborations`: external package surfaces or runtime capabilities
  this module relies on.
- `Public Surfaces`: package export subpaths and their intended consumers.
- `Structure Notes`: only non-obvious deviations from the canonical module
  operating model.
- `Validation`: focused package commands plus when to run wider governance.

Recommended style:

- Keep the top-level contract short enough to skim.
- Move long domain glossaries, diagrams, or migration histories under
  `docs/plan/**` or a separate module reference only when they remain useful.
- Prefer present-tense ownership over future plans.
- Avoid saying "legacy" unless the migration status is still actionable.
- Use current paths from `module-boundary-map.mjs`.
- Do not duplicate file listings that `tree`, `rg`, or package exports can
  reveal.

Cleanup policy:

- Rewrite active-path references that describe old roots as current.
- Move future work and migration history to `docs/plan/**` when it is still
  useful.
- Delete generated directory tours that duplicate source discovery.
- Update public API descriptions from `package.json` exports.
- Do not document a responsibility unless it is supported by code, package
  exports, boundary-map metadata, or an accepted plan.
- Prefer a follow-up decision over speculative TODOs when ownership is unclear.

## Target Documentation Model

```text
AGENTS.md
  short repo-wide agent routing and safety rules

docs/architecture/project-structure.md
  durable source layout and package categories

docs/architecture/module-operating-model.md
  canonical module shape, dependency direction, public API rules

apps/components/<band>/<module>/README.md
  module boundary, responsibilities, collaborations, public surfaces, validation

apps/components/<band>/<module>/AGENTS.md
  optional subtree-specific agent traps only

docs/plan/project-structure/<plan>.md
  bounded execution plans and validation evidence
```

## Phase Plan

### Phase 0. Documentation Inventory

Intent:

- establish current README/AGENTS coverage before editing.

Work:

1. Inventory active package directories from `module-boundary-map.mjs`.
2. Compare active component packages with existing module README files.
3. Report stale path vocabulary in active root/module docs:
   - `features/`;
   - `services/`;
   - old `apps/components/<module>` paths that moved into
     `generic-sub-domain` or `supporting-domain`.
4. Classify existing long module READMEs:
   - keep as current module contract;
   - split durable contract from historical detail;
   - rewrite because it describes an old shape.
5. Use the Module Documentation Inventory Schema above so the report can become
   input to a future documentation fitness function.
6. Write findings to `.tmp/project-structure/module-doc-inventory.md` or
   directly into a bounded follow-up section in this plan.

Validation:

```sh
node governance/documentation/module-documentation-fitness.mjs --report .tmp/project-structure/module-doc-inventory.md
node -e "import('./config/project-structure/module-boundary-map.mjs').then(({moduleBoundaries}) => console.log(moduleBoundaries.filter(b => b.currentPath.startsWith('apps/components/')).map(b => b.currentPath).join('\n')))"
find apps/components -maxdepth 4 -name README.md -print | sort
rg "features/|services/|apps/components/(admin|board|chat-gateway|report|provenance|plugin-catalog)" AGENTS.md docs/architecture apps/components --glob 'README.md'
```

### Phase 1. Root AGENTS.md Pruning

Intent:

- keep root agent instructions compact, current, and non-redundant.

Work:

1. Keep root `AGENTS.md` as a short routing and safety protocol.
2. Remove lines that duplicate discoverable directory structure already covered
   by `docs/architecture/project-structure.md`.
3. Remove one-off branch status or stale migration caveats now enforced by
   governance fitness.
4. Point module work to the module README contract and current architecture
   docs.
5. Keep validation guidance focused on when to run package checks,
   `npm run typecheck`, and `npm run fitness`.

Validation:

```sh
npx prettier --check AGENTS.md
rg "features/|services/|resources/plan|resources/artifacts" AGENTS.md
```

Stop if:

- a removed instruction has no durable replacement in architecture docs,
  module docs, or governance fitness.

### Phase 2. Module README Template And First Rewrite Slice

Intent:

- create a stable README contract that agents can use during refactoring.

Work:

1. Create a short module README template in the plan or architecture docs.
2. Apply the template first to the core-domain modules:
   - `agent-runtime`;
   - `conversation`;
   - `team-collaboration`;
   - `workspace`.
3. Preserve useful domain language, but move or condense long implementation
   histories that obscure current responsibility.
4. Use package exports and boundary-map metadata to fill `Public Surfaces`.
5. Use local package scripts to fill `Validation`.

Validation:

```sh
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/team-collaboration run typecheck
npm --prefix apps/components/core-domain/workspace run typecheck
npm run fitness
```

Stop if:

- the README rewrite would change or invent module responsibility not proven by
  current code, package exports, or accepted plans.

### Phase 3. Generic And Supporting Module README Coverage

Intent:

- make every active component package navigable by responsibility and
  collaboration boundary.

Work:

1. Add or rewrite READMEs for generic-sub-domain modules:
   - `admin`;
   - `board`;
   - `chat-gateway`;
   - `plugin-catalog`;
   - `provenance`;
   - `reporting`.
2. Add or rewrite READMEs for supporting-domain modules:
   - `design-preview`;
   - `design-tooling`;
   - `display-system`;
   - `plugin-catalog`;
   - `tool-runtime`.
3. Keep supporting modules honest: if a package is a runtime support app rather
   than a full domain service, say that directly instead of forcing DDD
   language.
4. Avoid copying large diagrams or directory trees unless a non-obvious
   boundary depends on them.

Validation:

```sh
find apps/components -maxdepth 4 -name package.json -print | sort
find apps/components -maxdepth 4 -name README.md -print | sort
npm run fitness
```

Stop if:

- a module's current code does not make its responsibility clear enough to
  document without a model-change decision.

### Phase 4. Optional Nested AGENTS.md Decision

Intent:

- decide whether scoped AGENTS files would help or just add context noise.

Work:

1. Review each module after README normalization.
2. Create nested AGENTS only for modules with operational traps that are:
   - agent-specific;
   - non-obvious from README/code;
   - likely to be repeatedly relevant.
3. Keep each nested AGENTS under 25 lines unless the module has a documented
   exception.
4. Prefer deleting a nested AGENTS file when the trap becomes enforced by
   fitness or clarified in the module README.

Validation:

```sh
find apps/components -name AGENTS.md -print | sort
npx prettier --check AGENTS.md apps/components/**/AGENTS.md
```

Stop if:

- a nested AGENTS file would mostly duplicate the module README.

### Phase 5. Documentation Fitness

Intent:

- keep agent/module documentation from drifting after the rewrite.

Candidate script:

```text
governance/documentation/module-documentation-fitness.mjs
```

Report-only checks:

- every active `apps/components/**/package.json` boundary has a README;
- module README has the stable heading set or an explicit exemption;
- README `Boundary` section package name matches `package.json`;
- README source path matches `module-boundary-map.mjs`;
- active module READMEs do not use stale `features/` or `services/` ownership
  vocabulary except inside a clearly marked historical note;
- nested AGENTS files do not exceed the agreed size limit unless exempted.

Report-only acceptance criteria:

- the script scans only active documentation surfaces selected by the boundary
  map;
- historical plans are excluded unless explicitly selected;
- output groups findings by boundary key and recommended action;
- findings are precise enough for a bounded README cleanup slice;
- no source behavior changes are required to make the report useful.

Hard-gate candidates after cleanup:

- README presence for active component packages;
- package name/source path agreement;
- stale active path vocabulary in root AGENTS and architecture docs.

Hard-gate deferrals:

- semantic judgment about whether prose is "good";
- enforcing the same optional headings on every module;
- forcing DDD aggregate vocabulary on supporting apps, tools, web apps, config,
  or infrastructure;
- scanning all historical docs for old paths;
- failing docs because a module's ownership needs a model-change decision.

Validation:

```sh
npm run fitness:module-docs
npm run fitness:module-docs -- --report .tmp/project-structure/module-doc-inventory.md
node governance/documentation/module-documentation-fitness.mjs --strict
npm run fitness
```

Stop if:

- historical docs or migration evidence are being scanned as active module
  docs.

### Phase 6. Architecture Doc Alignment

Intent:

- make durable docs point to the same operating model.

Work:

1. Update `docs/architecture/project-structure.md` only for durable source
   layout changes.
2. Update `docs/architecture/module-operating-model.md` only for stable module
   contract changes.
3. Keep plan execution evidence in `docs/plan/**`, not root AGENTS or
   architecture docs.
4. Record final validation commands and residual risk in the plan.

Validation:

```sh
npx prettier --check AGENTS.md docs/architecture docs/plan/project-structure/agent-context-documentation-governance-plan.md
python3 artifacts/loop-architecture/scripts/loop_fitness.py artifacts/agents/project-structure
npm run fitness
```

## Module README Quality Bar

A module README is ready when:

- it identifies the module by current package name and boundary-map key;
- it states durable ownership and explicit non-ownership;
- it names provided and consumed collaborations without leaking internal file
  paths as public API;
- it lists package export surfaces from `package.json`;
- it mentions only non-obvious structure deviations;
- it gives focused validation commands;
- it avoids stale path vocabulary;
- it can be read quickly before a refactor.

## Review Checklist

Before delivering a documentation slice, confirm:

- Does this document describe the current structure rather than a past move?
- Is this information in the narrowest useful place?
- Does it avoid duplicating facts that code, exports, or governance checks
  already expose?
- Does every package name and path match `module-boundary-map.mjs` and
  `package.json`?
- Does public surface guidance match `package.json` exports?
- Does the README help a refactor worker know what to preserve?
- Does the README avoid inventing responsibilities not proven by current
  evidence?
- Are validation commands real package scripts or root scripts?
- Would a nested AGENTS file add non-obvious operational guidance, or would it
  repeat the README?

## Anti-Patterns To Remove

- Generated directory tours in root AGENTS.
- Current branch status in durable docs.
- README sections that describe old `features/` or `services/` roots as if
  they are current.
- Module docs that imply ownership because a file currently lives nearby.
- Public API descriptions that encourage feature root imports when explicit
  `inbound`, `read-model`, or `composition` surfaces exist.
- Nested AGENTS files that repeat README content.
- Validation instructions that say only "run tests" without naming the local
  package command.

## Validation Commands For This Plan

Plan/document validation:

```sh
npx prettier --check docs/plan/project-structure/agent-context-documentation-governance-plan.md
git diff --check -- docs/plan/project-structure/agent-context-documentation-governance-plan.md
```

Loop validation:

```sh
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/loop_fitness.py artifacts/agents/project-structure
python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts
python3 artifacts/loop-architecture/scripts/check_loop_registry.py
```

Future implementation validation:

```sh
npm run lint
npm run typecheck
npm run fitness
```

## Branch Operation Contract

- Base branch: `origin/main`
- Work branch: `agent/project-structure-reorg-loop`
- Source-control mode: `continue_current_branch`
- Worktree policy: use the current dedicated project-structure reorg worktree
- Branch scope: agent context and module responsibility documentation plan,
  followed by bounded README/AGENTS updates
- PR target: `main`
- Update policy: merge `origin/main` into a published branch; do not rebase
  without explicit approval
- Commit policy: split by reviewable meaning:
  - plan and inventory;
  - root AGENTS pruning;
  - module README rewrite slices;
  - documentation fitness;
  - architecture doc alignment
- Required checks: documentation format, loop validation, affected package
  checks for modules whose docs are changed, `npm run fitness` when governance
  or source structure rules change
- PR evidence: plan refs, module docs changed, validation commands, remaining
  undocumented modules, residual risk
