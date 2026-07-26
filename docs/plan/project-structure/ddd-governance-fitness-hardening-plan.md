# DDD Governance Fitness Hardening Plan

## Purpose

This plan defines how to strengthen `governance/**` fitness functions so the
`apps/components/**` DDD module structure remains consistent during the
project-structure reorganization without making the current branch layout the
only acceptable future layout.

The target is not to make every DDD idea executable. The target is to turn the
parts that are already represented in this repository into repeatable fitness
checks:

- bounded context and subdomain placement;
- hexagonal layer shape;
- layer dependency direction;
- public package surfaces;
- import path discipline, including absolute path bans;
- TypeScript and ESLint configuration drift;
- source/generated/documentation boundary consistency.

This plan is a loop-backed project-structure plan. It should be operated with
the registered project-structure loop package under
`artifacts/agents/project-structure/` and common loop architecture under
`artifacts/loop-architecture/`.

## Source Documents And References

Local source documents:

- `AGENTS.md`
- `docs/architecture/project-structure.md`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- `config/project-structure/module-boundary-map.mjs`
- `governance/governance-fitness.mjs`
- `governance/ddd/context-map-fitness.mjs`
- `governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs`
- `governance/hexagonal-architecture/component-layer-dependency-fitness.mjs`
- `governance/hexagonal-architecture/composition-boundary-fitness.mjs`
- `governance/public-surfaces/package-export-surface-fitness.mjs`
- `governance/public-surfaces/root-facade-fitness.mjs`
- `governance/public-surfaces/package-public-import-fitness.mjs`
- `governance/public-surfaces/feature-composition-surface-fitness.mjs`
- `governance/module-boundaries/package-naming-fitness.mjs`
- `eslint.config.js`

Loop architecture documents:

- `artifacts/loop-architecture/README.md`
- `artifacts/loop-architecture/package/loop-package-standard.md`
- `artifacts/loop-architecture/package/loop-fitness-checks.md`
- `artifacts/loop-architecture/skill/loop-plan-generation/references/plan-document-template.md`
- `artifacts/agents/project-structure/project-structure-governance-structure.md`
- `artifacts/agents/project-structure/skill/project-structure-reorg/SKILL.md`

External references:

- Martin Fowler, "Bounded Context":
  https://martinfowler.com/bliki/BoundedContext.html
- Martin Fowler, "Domain Driven Design":
  https://martinfowler.com/bliki/DomainDrivenDesign.html
- Microsoft Azure Architecture Center, "Use domain analysis to model
  microservices":
  https://learn.microsoft.com/en-us/azure/architecture/microservices/model/domain-analysis
- Vlad Khononov, "Bounded Contexts are NOT Microservices":
  https://vladikk.com/2018/01/21/bounded-contexts-vs-microservices/
- Thoughtworks, "Fitness function-driven development":
  https://www.thoughtworks.com/en-us/insights/articles/fitness-function-driven-development
- ESLint `no-restricted-imports`:
  https://eslint.org/docs/latest/rules/no-restricted-imports
- typescript-eslint `no-restricted-imports`:
  https://typescript-eslint.io/rules/no-restricted-imports/
- typescript-eslint `consistent-type-imports`:
  https://typescript-eslint.io/rules/consistent-type-imports/

## DDD Interpretation For This Repository

DDD strategic design says a large domain should be divided into bounded
contexts with explicit relationships. In this repository, a bounded context is
represented by a package boundary in `config/project-structure/module-boundary-map.mjs`.

The current `apps/components/**` vocabulary maps this way:

| Repository Layer     | DDD Role                                          | Examples                                                                      |
| -------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------- |
| `core-domain`        | core business capability context                  | `agent-runtime`, `conversation`, `team-collaboration`, `workspace`            |
| `generic-sub-domain` | reusable service subdomain or app service runtime | `chat-gateway`, `reporting`, `provenance`, `admin`, `board`, `plugin-catalog` |
| `supporting-domain`  | supporting capability used by tools or runtimes   | `design-preview`, `display-system`, `tool-runtime`, `design-tooling`          |

Tactical DDD is represented by the standard module shape:

```text
domain/          pure business language and invariants
application/     ports and use cases
adapters/        external integration
composition/     runtime wiring and anti-corruption layers
```

Fitness functions should enforce the above where the rule is objective. They
should not guess the domain model, rename concepts, infer business intent, or
collapse two contexts just because they share a word.

## Current Pressure

Current governance already exists but some older checks were narrower than the
active structure:

- The older `hexagonal-structure-fitness.mjs` hard-coded `conversation`,
  `agent-runtime`, and `chat-gateway`; it has been removed in favor of
  boundary-map-driven shape, public-surface, composition, layer, and context-map
  checks.
- The older `layer-dependency-fitness.mjs` checked only three modules; central
  governance uses the boundary-map-driven
  `component-layer-dependency-fitness.mjs` instead.
- `composition-boundary-fitness.mjs` originally checked only `chat-gateway`
  application and `apps/web/react/src/application`; it now derives application
  roots from the boundary map.
- The older `feature-public-import-fitness.mjs` checked only selected feature
  packages and older root names such as `engine`, `features`, `services`, and
  `scripts`; central governance uses `package-public-import-fitness.mjs`,
  `package-export-surface-fitness.mjs`, and `root-facade-fitness.mjs` instead.
- Root `eslint.config.js` has an override for `apps/services/**/*.ts`, while the
  active service/component structure is under `apps/components/**`.
- Root `package.json` and root `tsconfig.json` may still contain older path
  vocabulary. This is known reorg drift and should be handled as a bounded
  slice, not incidental cleanup.

The result is that a new or moved module can bypass the same DDD rules that are
already enforced for older pilot modules.

## Target State

The target state has three layers of enforcement.

### 1. Shared Governance Registry

Governance scripts should derive module scope from
`config/project-structure/module-boundary-map.mjs` instead of duplicating module
lists in each script.

Each boundary should expose or be mappable to:

- module key;
- source root;
- package name;
- layer;
- DDD role;
- expected root files;
- expected root directories;
- whether the module is full hexagonal, runtime app, supporting app, web app,
  tool, test, config, or intentionally thin.

### 2. Report-only Audits Before Hard Gates

New rules should start as report-only commands with `--strict` support. They
become hard gates only after a phase validates that current violations are
expected drift or have been fixed.

This follows the loop architecture rule that checks start report-only and are
promoted to hard gates through lifecycle hardening.

### 3. Central Fitness Integration

Accepted hard gates should be called by `governance/governance-fitness.mjs`.
Report-only audits may be exposed as separate npm scripts until promoted.

## Anti-Overconstraint Rules

Fitness functions must protect explicit architecture decisions without freezing
one temporary project shape. Apply these rules before any candidate below is
promoted to a hard gate:

- Prefer `module-boundary-map.mjs` role and shape metadata over path-prefix
  inference.
- Treat package name prefixes and repository bands as default expectations, not
  DDD truth. A boundary-map entry with explicit role metadata may override the
  default.
- Enforce full hexagonal shape only for modules classified as
  `full-hexagonal`. Thin contracts, tools, web apps, generated artifacts, and
  transitional packages need their own shape classification.
- Keep adapter behavior checks report-only until the repository has stable
  static signals for ports, use cases, and adapter implementation patterns.
- Do not make documentation or historical plan references fail active source
  fitness until those documents have been classified as active, historical, or
  generated evidence.
- A new rule must name whether it is `report-only`, `warning`, or `hard gate`.
  Ambiguous rules start as report-only.

## Overconstraint Risk Review

The first implementation slice must be audited against these risks before any
new check is wired into `governance/governance-fitness.mjs`.

| Risk                                         | Why It Can Overconstrain                                                                                                   | Mitigation                                                                                                                                                |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Package prefix treated as DDD truth          | A future context may be correctly placed but use a different package name.                                                 | Keep prefix mismatches as warnings until boundary-map role metadata is explicit and accepted.                                                             |
| Repository band treated as the whole model   | `core-domain`, `generic-sub-domain`, and `supporting-domain` are storage bands, not full context maps.                     | Fail only clear layer/band contradictions; let explicit boundary-map metadata override defaults.                                                          |
| Full hexagonal shape applied to every module | Runtime apps, tools, web apps, and thin packages may be intentionally non-hexagonal.                                       | Apply full shape checks only when `shape === "full-hexagonal"`.                                                                                           |
| Adapter behavior inferred from filenames     | Static names may not reliably prove DDD intent during migration.                                                           | Keep behavior checks report-only until port/use-case conventions are stable.                                                                              |
| Historical docs scanned as active source     | Plans and generated evidence can mention old paths by design.                                                              | Classify docs as active, historical, or generated before making doc references fail.                                                                      |
| Broad tsconfig alias drift hard-failed early | Existing builds may still rely on aliases during reorganization.                                                           | Warn first; hard-fail only absolute filesystem targets.                                                                                                   |
| Pilot feature public surfaces copied as law  | `agent-runtime` and `conversation` have migration-specific export limits that should not block future contexts by default. | Keep exact export and legacy facade bans in boundary `governance.*Policy` metadata; default feature checks require only stable public surface categories. |
| Context relationships hard-coded in scripts  | A future bounded context may validly depend on another context through an agreed contract.                                 | Express forbidden package dependencies in `governance.contextMapPolicy` instead of naming contexts in checker code.                                       |

Implementation review result:

- Boundary selection is now centralized through
  `governance/lib/boundary-governance.mjs`; DDD checks do not keep their own
  package lists.
- `governance.role`, `governance.shape`, `governance.shapePolicy`,
  `governance.repositoryBands`, `governance.packageNamePrefixes`,
  `governance.publicSurfacePolicy`, `governance.packageExportPolicy`,
  `governance.compositionSurfacePolicy`, `governance.rootFacadePolicy`, and
  `governance.contextMapPolicy` may be added to a boundary-map entry to
  override or strengthen default layer/path heuristics. This keeps the current
  repository bands useful as defaults without making them permanent DDD law.
- Package prefix mismatches remain warnings unless explicit
  `governance.packageNamePrefixes` metadata is provided.
- Repository band mismatches remain hard failures only for default layer/band
  contradictions. If a future module intentionally crosses the current
  storage-band convention, it must declare explicit `governance.repositoryBands`
  metadata instead of changing the checker.
- Full hexagonal shape checks are selected only by the `full-hexagonal` shape,
  and boundary-specific deviations must be declared through
  `governance.shapePolicy` instead of being hard-coded into the checker.
- The central fitness runner promotes only checks that are objective in the
  current worktree: workspace registration, DDD package registration,
  package-public internal-layer import bans, inner-layer dependency rules,
  path/config drift checks, generated-artifact boundaries, and full-hexagonal
  structural shape.

Current implementation status:

- `governance/lib/boundary-governance.mjs` centralizes boundary-map access and
  adds default role/shape metadata without editing the source registry. It also
  leaves optional governance metadata hooks for future role, shape, repository
  band, package-prefix, and public-surface exceptions. The helper now exposes
  role predicates such as `isComponentModule`, `isCoreDomain`,
  `isGenericSubDomain`, `isSupportingDomain`, `isTool`, `isWeb`, and
  `isIntentionallyThin`, so new scripts can select scope by policy instead of
  path-local package lists.
- `governance/ddd/module-responsibility-fitness.mjs` is report-only by default
  and supports `--strict`; prefix mismatches are warnings unless explicit
  package-prefix metadata is present.
- `governance/ddd/context-map-fitness.mjs` checks only context relationships
  that are explicitly declared in boundary metadata. The current hard gate
  preserves the `conversation` and `agent-runtime` mutual dependency ban
  through `governance.contextMapPolicy.forbiddenPackageDependencies` instead
  of hard-coding feature names inside the script.
- `governance/module-boundaries/import-path-fitness.mjs` hard-fails absolute
  filesystem imports and workspace-relative module specifiers, while tsconfig
  aliases are limited to exact package public surfaces or explicitly declared
  integration aliases.
- `governance/module-boundaries/workspace-boundary-fitness.mjs` verifies that
  root `package.json` workspaces, actual package directories, and
  `module-boundary-map.mjs` package boundaries stay aligned.
- `governance/public-surfaces/package-public-import-fitness.mjs` audits
  `@collab/*` imports against each package's declared `exports` map and reports
  cross-package `domain/`, `application/`, and `adapters/` imports before the
  rule is promoted. It also enforces `publicSurfacePolicy.allowRootImports`,
  whose default forbids root imports for `layer: feature` packages unless a
  boundary explicitly opts in.
- `governance/public-surfaces/package-export-surface-fitness.mjs` checks
  package `exports` maps from boundary metadata. Feature packages must expose
  the stable public categories `.`, `./inbound`, `./read-model`, and
  `./composition`; exact export allowlists are applied only when
  `governance.packageExportPolicy.allowedExports` is declared.
- `governance/public-surfaces/root-facade-fitness.mjs` keeps root `index.ts`
  files from re-exporting internal layers when root feature imports are
  disabled. Legacy facade bans such as `./runtime-orchestration`,
  `./chat-session`, `./coordination`, and `./routing` are boundary metadata, not
  global feature law.
- `governance/public-surfaces/feature-composition-surface-fitness.mjs` derives
  feature composition entries from package exports and reads optional
  `governance.compositionSurfacePolicy` metadata for exact export allowlists.
  Generic forbidden export patterns still apply across every feature
  composition surface.
- `governance/typescript/typescript-eslint-config-fitness.mjs` is report-only
  by default and surfaces lint/type configuration drift without rewriting
  project references.
- `governance/module-boundaries/generated-artifact-boundary-fitness.mjs`
  checks that boundary-map entries, workspaces, TypeScript references, and
  source imports do not point at generated outputs such as `.tmp/`, `dist/`,
  `.turbo/`, or `coverage/`; it does not treat loop packages under `artifacts/`
  as generated by path alone.
- `governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs`
  audits every boundary-map module classified as `full-hexagonal`; unexpected
  child directories, missing port directions, and missing domain concept
  aggregate boundaries are warnings in report mode and hard failures in
  `--strict` mode.
- `governance/hexagonal-architecture/component-layer-dependency-fitness.mjs`
  expands domain/application dependency checks across full-hexagonal modules in
  strict mode; framework/runtime and inward-to-outward layer imports are checked
  by boundary-map-selected modules instead of the older pilot module list.
- `governance/hexagonal-architecture/composition-boundary-fitness.mjs` now
  derives application roots from the boundary map instead of hard-coding only
  `chat-gateway`. It prevents application-layer source from depending on
  cross-package composition surfaces; composition layers may still adapt those
  surfaces behind local ports.
- Root `package.json` workspaces and root `tsconfig.json` references have been
  aligned to current boundary-map paths, and `config` plus `apps/infra` are
  registered as explicit non-component boundaries.
- `workspace-boundary-fitness.mjs`, `module-responsibility-fitness.mjs`,
  `package-public-import-fitness.mjs`, and
  `component-layer-dependency-fitness.mjs` are promoted to
  `governance/governance-fitness.mjs` with `--strict` because they are clean in
  the current worktree and protect objective boundaries without relying on
  unresolved migration drift.
- `import-path-fitness.mjs`, `generated-artifact-boundary-fitness.mjs`, and
  `typescript-eslint-config-fitness.mjs` are now also promoted to
  `governance/governance-fitness.mjs` with `--strict`. In these scripts,
  strict mode treats warnings as failures so central fitness cannot silently
  pass newly introduced alias, generated-output, or config drift.
- `component-hexagonal-shape-fitness.mjs` is now also promoted to
  `governance/governance-fitness.mjs` with `--strict` after resolving current
  warnings and moving intentional deviations into `governance.shapePolicy`.
- The older pilot-only composition boundary check was replaced by the
  generalized boundary-map-driven command and promoted to
  `governance/governance-fitness.mjs` with `--strict` after the `admin` and
  `board` application use cases were changed to depend on local storage
  operations ports rather than feature composition descriptor types.
- The older pilot-only `layer-dependency-fitness.mjs` file was deleted because
  `component-layer-dependency-fitness.mjs --strict` now covers the same
  dependency direction for every `full-hexagonal` boundary.
- The older pilot-only `feature-public-import-fitness.mjs` file was deleted
  because `package-public-import-fitness.mjs --strict` now enforces feature
  root-import bans through boundary-level `publicSurfacePolicy` and validates
  all registered package exports.
- The older pilot-only `hexagonal-structure-fitness.mjs` file was deleted
  because its objective structure checks are covered by boundary-map-driven
  shape, package export, root facade, public import, composition surface, layer
  dependency, and context map checks.
- `feature-composition-surface-fitness.mjs` was moved from a hard-coded
  agent-runtime/conversation allowlist to boundary-map metadata. The
  agent-runtime and conversation exact export policies now live in
  `module-boundary-map.mjs`, while team-collaboration and workspace are checked
  by generic composition-surface export patterns.
- 2026-07-18 validation confirmed that `npm run lint`,
  `npm run typecheck`, `npm run fitness`, and project-structure loop fitness
  pass after these changes. The lint/DDD conflict around single-extends role
  interfaces was resolved by allowing `@typescript-eslint/no-empty-object-type`
  only for that explicit interface shape. Remaining lint output is warning-only:
  React hook/Fast Refresh warnings in `apps/web/react` and one OpenAI adapter
  `no-explicit-any` warning in `feature-conversation`.
- Audit status on 2026-07-18: generated-artifact, package-public import,
  package-export surface, root-facade, context-map, layer-dependency,
  workspace-boundary, hexagonal-shape, import-path, and TypeScript/ESLint
  config checks pass without warnings.
- Composition-boundary audit status on 2026-07-18: the generalized audit passes
  without warnings and is included in central governance fitness.
- Import-path audit was tightened so exact aliases to registered package
  public exports are not reported as boundary escapes. This keeps the audit
  focused on wildcard aliases and true package-boundary escapes. During that
  refinement, `apps/components/generic-sub-domain/reporting/rsc/tsconfig.json`
  and RSC source imports were corrected to the current `apps/plugins/**`
  location, and `apps/plugins/report-viewer/index.ts` now exports the
  `DecisionView` type used by the reporting RSC adapter.
- Broad `@collab/*` and `@/*` tsconfig aliases were replaced with exact
  package public surface aliases across component packages and e2e. The
  remaining reporting RSC vendor type stub is allowed only through explicit
  `collabGovernance.allowedEscapedPathAliases`, which keeps integration escape
  hatches local and reviewable instead of baking plugin-specific paths into the
  audit script.
- Hexagonal-shape audit now reads `governance.shapePolicy` from the boundary
  map for intentionally documented shape deviations such as runtime root
  entrypoints, application-layer collaborator directories, or intentionally
  absent port directions. This removed warnings for known transitional surfaces
  in `agent-runtime`, `reporting`, `provenance`, and `plugin-catalog` without
  adding module-specific allowlists to the audit script.
- The remaining hexagonal-shape warnings were resolved by adding thin
  `index.ts` aggregate files to domain concept directories in
  `team-collaboration`, `workspace`, `reporting`, and `provenance`. This keeps
  the rule focused on discoverable domain concept boundaries rather than
  forcing naming changes, behavior inference, or a single aggregate design.
- `AGENTS.md`, `docs/architecture/project-structure.md`, and
  `docs/architecture/module-operating-model.md` were updated to match the
  promoted governance rules: root workspace/config drift is now guarded by
  fitness, feature consumers should prefer explicit `inbound`, `read-model`,
  and `composition` subpaths, and context-map/package-surface/root-facade
  checks are part of the normal validation vocabulary.

## Fitness Rule Candidates

### A. DDD Module Responsibility Fitness

Candidate script:

```text
governance/ddd/module-responsibility-fitness.mjs
```

Checks:

- every `apps/components/**/package.json` package appears in
  `module-boundary-map.mjs` or is explicitly classified as transitional;
- every boundary path under `apps/components/core-domain` has a feature package
  name such as `@collab/feature-*`;
- every boundary path under `apps/components/generic-sub-domain` has either
  `@collab/service-*` or `@collab/app-*`, with app/service distinctions
  recorded in the boundary map;
- every boundary path under `apps/components/supporting-domain` has a
  supporting app package name such as `@collab/app-*`;
- duplicated basename contexts such as `plugin-catalog` are allowed only when
  their DDD role differs and the boundary map records that distinction;
- no module is placed under `core-domain` only because it is technically shared;
  shared technical kernels belong in `shared/` or supporting modules.

Mode:

- start report-only;
- promote to hard gate after `module-boundary-map.mjs` has explicit role
  metadata for all active components.

### B. Hexagonal Shape Fitness For All Components

Candidate script:

```text
governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs
```

Checks:

- full domain/service modules have `domain/`, `application/`, `adapters/`, and
  `composition/`;
- `application/` contains only allowed child directories such as `ports/`,
  `use-cases/`, and explicitly accepted collaborators;
- `application/ports` separates `inbound/` and `outbound/`;
- `adapters/` separates `inbound/` and `outbound/`;
- each `domain/<concept>/` directory has an `index.ts` when the concept is
  intended as a public internal domain concept;
- root files and root directories are checked through a role-based allowlist
  rather than per-script hard-coded module lists;
- `dist/`, `.turbo/`, `coverage/`, and generated folders are ignored or flagged
  as generated, never treated as source architecture.

Mode:

- start as report-only with a JSON or Markdown drift report;
- promote stable parts to `governance-fitness.mjs`.

### C. Layer Dependency Fitness Expansion

Candidate update:

```text
governance/hexagonal-architecture/component-layer-dependency-fitness.mjs
```

Checks:

- derive checked modules from the boundary map;
- `domain/` must not import:
  - `application/`, `adapters/`, or `composition/`;
  - React or React DOM;
  - NestJS, Dapr, Socket.IO, OpenAI SDK, Strands SDK, MCP SDK;
  - `node:*`, browser DOM helpers, filesystem, process env, or child process;
- `application/` must not import:
  - concrete adapters;
  - composition roots;
  - runtime framework modules;
  - filesystem, child process, or socket transport;
- inbound adapters should call application ports/use cases, not domain
  mutation functions directly, when the module exposes an application layer;
- outbound adapters should implement outbound ports and should not define new
  domain concepts.

Mode:

- expand in two steps: first domain/application dependency checks, then adapter
  behavior checks.

### D. Public Surface And Deep Import Fitness

Candidate update:

```text
governance/public-surfaces/package-public-import-fitness.mjs
governance/public-surfaces/package-export-surface-fitness.mjs
governance/public-surfaces/root-facade-fitness.mjs
```

Checks:

- cross-package imports must use package names and approved subpaths;
- consumers must not import another module's `domain/`, `application/`,
  `adapters/`, or `composition/` by filesystem path;
- package root imports are allowed only when that package root is intentionally
  a domain/application surface;
- adapter subpaths such as `./react`, `./rsc`, `./grpc`, `./client`, or
  `./composition` must be explicit in `package.json` exports;
- deprecated package names from the boundary map must not appear in source,
  manifests, or documentation unless the path is explicitly historical.

Mode:

- start with active TypeScript source only;
- add documentation checks only after historical docs are classified.

### E. Absolute Path And Alias Discipline Fitness

Candidate script:

```text
governance/module-boundaries/import-path-fitness.mjs
```

Checks:

- root `package.json` workspaces should point only at package directories that
  exist in the current worktree;
- every active package directory under `config`, `shared`, `apps/components`,
  `apps/infra`, `apps/web`, `apps/tools`, and `e2e` should be represented in
  root workspaces;
- package boundaries registered in `module-boundary-map.mjs` should be present
  in root workspaces when they have a `package.json`;
- source imports must not use absolute filesystem paths beginning with `/`;
- source imports must not use workspace-relative path strings such as
  `apps/components/...` as module specifiers;
- no imports may reference a local machine path, for example
  `/Users/<name>/...`;
- `tsconfig.json` `compilerOptions.paths` must not introduce broad aliases that
  bypass package public surfaces;
- `tsconfig.json` path targets that leave the package boundary must either
  resolve to a registered package export or be named in
  `collabGovernance.allowedEscapedPathAliases` for a local integration surface;
- relative imports are allowed within a package;
- cross-package imports should use `@collab/*` package names and approved
  subpaths.

This is the safest way to enforce the user's "absolute path usage forbidden"
requirement without fighting normal relative imports inside a module.

Mode:

- can become a hard gate early because absolute filesystem imports should be
  objectively forbidden.

### F. TypeScript And ESLint Configuration Fitness

Candidate script:

```text
governance/typescript/typescript-eslint-config-fitness.mjs
```

Checks:

- root ESLint config does not contain stale path overrides such as
  `apps/services/**/*.ts` unless that path exists and is intentional;
- TypeScript-only import rules stay enabled:
  `@typescript-eslint/consistent-type-imports` and
  `@typescript-eslint/no-import-type-side-effects`;
- `@typescript-eslint/no-restricted-imports` is used instead of the base ESLint
  rule when TypeScript type-only import exceptions are needed;
- `no-explicit-any` remains warning or stricter globally, with explicit
  adapter/runtime exceptions only where needed;
- domain and application files may not loosen `no-explicit-any` through file
  patterns;
- package `tsconfig.json` files do not introduce broad `baseUrl` or `paths`
  aliases that bypass package exports;
- root `tsconfig.json` references are compared with the boundary map and
  classified as `referenced`, `intentionally external`, or `drift`.

Mode:

- start report-only because current config has known reorg drift;
- promote individual checks when the drift is resolved.

### G. Generated Artifact Boundary Fitness

Candidate script:

```text
governance/module-boundaries/generated-artifact-boundary-fitness.mjs
```

Checks:

- generated folders are not added to source module allowlists;
- generated outputs under `.collab.artifact/**`, `.tmp/**`, `dist/**`,
  `coverage/**`, and `.turbo/**` are excluded from TypeScript source
  architecture checks unless the script explicitly audits artifacts;
- loop packages and durable governance assets under `artifacts/**` are not
  treated as generated by path alone;
- docs under `docs/architecture/**` and `docs/operations/**` do not point to
  generated run outputs as source-of-truth;
- plans under `docs/plan/**` may cite artifacts as evidence but must not treat
  generated evidence as stable architecture.

Mode:

- report-only first;
- harden after artifact cleanup plans settle.

Validation:

```sh
node governance/module-boundaries/generated-artifact-boundary-fitness.mjs
npm run fitness:generated-artifacts-audit
```

## Phase Plan

### Phase 0. Baseline And Drift Report

Intent:

- capture current governance behavior before adding rules.

Work:

1. Run current governance fitness and record known failures or pass state.
2. Inventory all `apps/components/*/*/package.json` packages.
3. Compare that inventory with `module-boundary-map.mjs`.
4. Compare root `package.json` workspaces and root `tsconfig.json` references
   with the boundary map.
5. Record findings in a generated report under `.tmp/` or a plan follow-up, not
   in the loop package.

Validation:

```sh
npm run fitness
node -e "const p=require('./package.json'); console.log(p.workspaces.join('\n'))"
find apps/components -maxdepth 3 -name package.json -print | sort
```

Stop if:

- current `npm run fitness` is already failing for unrelated reasons that would
  hide new rule behavior.

### Phase 1. Governance Registry Helper

Intent:

- remove duplicate module lists from governance scripts.

Work:

1. Create a governance helper that reads
   `config/project-structure/module-boundary-map.mjs`.
2. Add role predicates such as `isComponentModule`, `isCoreDomain`,
   `isGenericSubDomain`, `isSupportingDomain`, `isTool`, `isWeb`, and
   `isIntentionallyThin`.
3. Keep script-specific policy data close to the script, but source module
   identity from the helper.
4. Add tests or fixture assertions if governance helper complexity grows.

Validation:

```sh
node governance/module-boundaries/package-naming-fitness.mjs
npm run fitness
```

Stop if:

- the boundary map does not have enough metadata to distinguish app/service
  roles without hard-coding current path names.

### Phase 2. DDD Responsibility Audit

Intent:

- make bounded-context placement and package-role drift visible.

Work:

1. Add `governance/ddd/module-responsibility-fitness.mjs`.
2. Produce report-only output by default.
3. Add `--strict` support.
4. Check package roots, package names, duplicate basename exceptions, and
   unregistered components.
5. Add context-map dependency checks only from explicit boundary metadata.
6. Add npm scripts such as `fitness:ddd-audit` and `fitness:context-map`
   before adding the scripts to
   `governance-fitness.mjs`.

Validation:

```sh
node governance/ddd/module-responsibility-fitness.mjs
node governance/ddd/module-responsibility-fitness.mjs --strict
node governance/ddd/context-map-fitness.mjs
node governance/ddd/context-map-fitness.mjs --strict
```

Stop if:

- the script would require renaming modules instead of reporting drift.

### Phase 3. Hexagonal Shape Coverage Expansion

Intent:

- apply canonical DDD tactical structure beyond the initial pilot modules.

Work:

1. Replace hard-coded module lists in hexagonal shape checks with role-based
   boundary-map selection.
2. Add a report-only `component-hexagonal-shape-fitness.mjs` if changing the
   existing script would be too disruptive.
3. Separate full hexagonal modules from thin runtime/config/tool modules.
4. Keep generated folder handling explicit.

Validation:

```sh
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs --strict
npm run fitness:hexagonal-shape-audit
npm run fitness
```

Stop if:

- a module has a deliberately different shape that needs a documented role
  classification before enforcement.
- strict mode would require module-specific checker code instead of
  boundary-map `governance.shapePolicy` metadata.

### Phase 4. Layer Dependency Expansion

Intent:

- enforce DDD dependency inversion consistently across all full component
  modules.

Work:

1. Use `component-layer-dependency-fitness.mjs` for boundary-map-selected
   modules.
2. Add framework/runtime import deny lists by layer.
3. Add package-local relative import checks for crossing from inner to outer
   layers.
4. Add cross-package deep import checks only after public-surface rules are
   stable.
5. Generalize composition-boundary checks from pilot application roots to all
   boundary-map application roots, but keep them report-only until composition
   descriptor coupling is removed or modeled as local ports.

Validation:

```sh
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs
node governance/hexagonal-architecture/composition-boundary-fitness.mjs
npm run fitness:composition-boundary-audit
npm run fitness:layer-dependency-audit
npm run fitness
```

Stop if:

- adapter or composition imports are currently used as compatibility shims and
  need a separate migration slice.

### Phase 5. Import Path And Public Surface Hardening

Intent:

- prevent cross-context coupling through filesystem imports, absolute paths, or
  undeclared package subpaths.

Work:

1. Add `governance/module-boundaries/import-path-fitness.mjs`.
2. Ban absolute filesystem imports and workspace-relative module specifiers.
3. Expand public import fitness from selected features to all package boundaries
   with exports metadata.
4. Add package export-surface checks that require stable feature public
   categories by default and exact allowlists only from boundary metadata.
5. Add root facade checks that block internal-layer re-export by default and
   block legacy subpaths only from boundary metadata.
6. Add `@typescript-eslint/no-restricted-imports` only where ESLint can provide
   faster developer feedback than governance scripts.

Validation:

```sh
node governance/module-boundaries/import-path-fitness.mjs
node governance/public-surfaces/package-public-import-fitness.mjs
node governance/public-surfaces/package-export-surface-fitness.mjs
node governance/public-surfaces/root-facade-fitness.mjs
npm run fitness:public-import-audit
npm run fitness:package-export-surface
npm run fitness:root-facade
npm run lint
```

Stop if:

- the repository still relies on path aliases or workspace-relative imports for
  build correctness.

### Phase 6. TypeScript And ESLint Drift Fitness

Intent:

- keep type/lint configuration aligned with the new component structure.

Work:

1. Add `governance/typescript/typescript-eslint-config-fitness.mjs`.
2. Report stale ESLint path patterns.
3. Report broad `baseUrl` or `paths` aliases in package `tsconfig.json`.
4. Compare root TypeScript references with boundary-map modules.
5. Add an npm script such as `fitness:ts-eslint-config`.
6. Propose separate follow-up slices for actual config rewrites.

Validation:

```sh
npm run fitness:ts-eslint-config
node governance/typescript/typescript-eslint-config-fitness.mjs
npm run lint
npm run typecheck
```

Stop if:

- config drift is caused by a broader workspace migration that should be fixed
  before hard gating.

### Phase 7. Governance Fitness Promotion

Intent:

- promote accepted report-only checks into the central fitness runner.

Work:

1. For each script, decide whether it is report-only, warning, or hard gate.
2. Add hard gates to `governance/governance-fitness.mjs`.
3. Keep report-only audits as npm scripts until accepted.
4. Update `AGENTS.md` only if a non-obvious operational trap remains after
   governance is in place.
5. Update `docs/architecture/module-operating-model.md` if a new stable rule
   changes module expectations.

Validation:

```sh
npm run fitness
node governance/governance-fitness.mjs
npm run fitness:context-map
npm run fitness:import-path
npm run fitness:package-export-surface
npm run fitness:root-facade
npm run fitness:ts-eslint-config
npm run fitness:generated-artifacts-audit
npx prettier --check AGENTS.md docs/architecture docs/operations docs/plan/project-structure/ddd-governance-fitness-hardening-plan.md
python3 artifacts/loop-architecture/scripts/loop_fitness.py artifacts/agents/project-structure
```

Stop if:

- a rule fails broadly and no bounded cleanup slice has been selected.

## Slice Rules

- Add one fitness category per slice.
- Prefer report-only script introduction before hard-gating in
  `governance-fitness.mjs`.
- Keep structural fitness and behavior changes separate.
- Do not rewrite root workspace or TypeScript references as a side effect of
  adding a checker.
- Do not encode temporary branch status in `artifacts/agents/project-structure`.
- Generated reports belong under `.tmp/**` or an explicit artifact location,
  not under `docs/architecture/**`.

## Stop Conditions

Stop and write a follow-up decision if:

- a rule requires changing public package names;
- a rule requires moving a module to a new DDD role;
- a bounded context relationship is ambiguous and needs a context map decision;
- a script would fail because of known historical docs rather than active
  source;
- a lint rule would block necessary type-only imports that a governance script
  can classify more safely;
- current root config drift must be resolved before a hard gate is meaningful.

## Validation Commands

Plan/document validation:

```sh
npx prettier --check docs/plan/project-structure/ddd-governance-fitness-hardening-plan.md
git diff --check -- docs/plan/project-structure/ddd-governance-fitness-hardening-plan.md
```

Loop package validation:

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
- Branch scope: governance fitness hardening plan and future bounded fitness
  slices
- PR target: `main`
- Update policy: merge `origin/main` into a published branch; do not rebase
  without explicit approval
- Commit policy: split by reviewable meaning: plan, report-only audit,
  hard-gate promotion, config cleanup
- Required checks: affected governance scripts, `npm run fitness` when hard
  gates change, loop validation for artifact package references
- PR evidence: plan refs, changed governance scripts, validation commands,
  current known drift, residual risk
- Merge policy: PR merge only; no direct push to `main`
- Post-merge: verify central fitness and any CI checks that own governance

## Governance And Fitness Rules

This plan itself establishes these governance rules:

- boundary-map-derived module selection should replace per-script hard-coded
  module lists;
- DDD role checks should start report-only;
- absolute filesystem imports are always invalid in source code;
- cross-package imports should use package public surfaces;
- TypeScript/ESLint config drift should be visible before it becomes a hard
  gate;
- loop architecture artifacts remain reusable and must not absorb current task
  status.

## Completion Criteria

This plan is complete when:

- the plan document exists under `docs/plan/project-structure/`;
- it names DDD-backed fitness candidates for components;
- it separates report-only audits from hard gates;
- it defines validation commands for plan, loop, and future implementation
  slices;
- it uses the existing `artifacts/agents/project-structure` loop package rather
  than creating a duplicate package;
- another worker can implement Phase 0 or Phase 1 without prior conversation.
