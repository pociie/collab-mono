# Project Structure

This document describes the current source layout for the project-structure
reorganization worktree. It is an operational guide for humans and coding
agents. Historical plans remain under `docs/plan/**`.

## Source Of Truth

Use these files first when the structure is unclear:

- `config/project-structure/module-boundary-map.mjs`: current module boundary
  registry, package names, layers, and selected legacy names.
- `governance/governance-fitness.mjs`: central architecture fitness runner.
- `docs/plan/project-structure/target-layout.md`: target-layout decision frame.
- `docs/plan/project-structure/reorg-inventory.md`: snapshot of the branch
  operation and drift signals.

## Current Source Roots

```text
apps/
  agent/                  MCP and agent-facing runtime packages
  components/             domain, service, and supporting runtime components
  infra/                  local runtime infrastructure and Dapr support
  plugins/                plugin packages and renderers
  tools/                  local developer and observer tools
  web/                    frontend apps and web shared package
config/                   build, CI, deploy, lint, formatting, structure config
docs/                     source-managed documentation and plans
e2e/                      end-to-end and cross-module contract tests
governance/               architecture fitness functions
shared/                   `@collab/engine` shared core package
artifacts/                durable loop architecture and agent packages
resources/                reusable skills, fixtures, and legacy artifact inputs
```

The main active source consolidation is under `apps/components`.

Generated or run-managed outputs are not source roots. Reusable agent
instructions, skills, MCP adapter refs, and initialization assets are stable
inputs only when they live in a validated package under `artifacts/agents/**`.
Mutable agent settings and assignments belong under `.collab/memory/**`.
Sanitized immutable dynamic blueprints, execution outputs, validation,
settlement, and composition-improvement evidence belong under tracked
`.collab/artifacts/<work>/<run>/**`; these generated artifacts are repository-visible execution
evidence, not reusable source or an alternate active runtime root. Mutable
callback mappings, assignments, claims, provider locators, and retry state stay
under ignored `.collab/memory/**`.
Legacy `.collab.artifact/**` output may be cited as historical evidence but
must not be treated as an agent configuration source.

## Component Domain Layout

```text
apps/components/
  core-domain/
    agent-runtime/
    conversation/
    team-collaboration/
    workspace/
  generic-sub-domain/
    admin/
    board/
    chat-gateway/
    plugin-catalog/
    provenance/
    reporting/
  supporting-domain/
    design-preview/
    design-tooling/
    display-system/
    plugin-catalog/
    tool-runtime/
```

### Core Domain

`apps/components/core-domain/*` owns product domain capabilities.

- `agent-runtime`: agent definitions, runtime preparation, workflow
  declaration, tool/runtime collaboration, quality, confidence, traces, and
  handoff.
- `conversation`: channel, conversation, exchange, input, execution routing,
  workflow, memory, and thread language.
- `team-collaboration`: team, project, work area, personal settings, harness,
  and workspace context language.
- `workspace`: document, mission, goal workspace, workflow, and agent workflow
  model.

Core domain packages should keep business rules in `domain/`, use-case
coordination in `application/`, external details in `adapters/`, and wiring in
`composition/`.

### Generic Sub-domain

`apps/components/generic-sub-domain/*` owns reusable service subdomains and app
service runtimes.

- `chat-gateway`: chat transport, prompt-run orchestration, route workflow
  projection, CLI/socket ingress, and RSC composition.
- `reporting`: report write side, evidence, publication, review, tracking, and
  CQRS surfaces.
- `provenance`: tracking graph and provenance path tracing.
- `plugin-catalog`: plugin catalog service domain, clients, and composition.
- `admin`: team API runtime vocabulary and team settings surfaces.
- `board`: workspace API runtime vocabulary and workspace dashboard surfaces.

### Supporting Domain

`apps/components/supporting-domain/*` owns runtime support capabilities.

- `design-preview`: design preview host SDK and postMessage protocol.
- `display-system`: display preferences, theme, and display bridge logic.
- `tool-runtime`: tool manifests, launch, bindings, installation, settings,
  sessions, and preview surfaces.
- `design-tooling`: generated design/tooling registries and composition.
- `plugin-catalog`: supporting app runtime for plugin catalog/settings.

## Web, Tools, Plugins, And Agent Packages

- `apps/web/react` is the primary React app.
- `apps/web/shared` is `@collab/web-shared`.
- `apps/web/metrix-observer` is an observer app with metrics-specific scripts.
- `apps/tools/design-editor` is the design editor tool UI and source-apply
  workflow surface.
- `apps/tools/agent-runtime-observer` is the observer tool and design-editor run
  artifact bridge.
- `apps/plugins/*` owns plugin manifests, renderers, transforms, and plugin
  client code.
- `apps/agent/collab-agent-mcp` owns MCP-facing agent integration.

## Governance And Fitness

Architecture conformance is code, not only prose.

- `governance/module-boundaries/*` checks module naming and package naming.
- `governance/ddd/*` checks bounded-context placement and explicit context-map
  dependency rules.
- `governance/public-surfaces/*` checks package imports, package export maps,
  root facades, and composition surfaces.
- `governance/hexagonal-architecture/*` checks hexagonal structure and layer
  dependency rules.
- `governance/documentation/*` checks active module README coverage, current
  boundary identity, public surface notes, and stale active path vocabulary.
- `governance/environment/*` checks secret and environment ownership.
- `governance/refactor-coupling/*` merges architecture fitness into coupling
  reports.
- `governance/web/*` checks web-specific boundaries.

Use `npm run fitness` for cross-module architecture work. For exploratory
diagnostics, run the specific script that owns the rule you are inspecting.

## Known Reorg Drift

Most root structure configuration has been aligned to the
`apps/components/...` layout. Treat remaining historical references as known
plan/document drift, not as permission for broad cleanup.

- `config/project-structure/module-boundary-map.mjs` points to the current
  `apps/components/...` structure.
- Root `package.json` workspaces, root `tsconfig.json` references, and package
  `tsconfig.json` aliases are guarded by governance fitness.
- Some plan documents still mention `resources/plan/**` or
  `resources/artifacts/**` while newer source-managed plans live under
  `docs/plan/**`. Durable loop and agent capability packages belong under
  `artifacts/**`; current runtime assignment and configuration projections
  belong under `.collab/memory/**`; sanitized immutable per-run composition
  evidence belongs under `.collab/artifacts/**`. Other legacy generated `.collab.artifact/**`
  producers are migration surfaces and must not receive new personal-agent
  sources.

Only align these drift points in a bounded structure slice with validation.

## Documentation Placement

- Put durable architecture guides under `docs/architecture/`.
- Put operational runbooks under `docs/operations/`.
- Put reusable source-backed project knowledge under `docs/reference/**` using
  its wiki page contract; keep the provider-neutral knowledge lifecycle and
  packet schemas under `artifacts/loop-architecture/**`.
- Put active or historical plans under `docs/plan/<area>/`.
- Put active component responsibility and collaboration contracts in the owning
  `apps/components/**/README.md`.
- Add nested `AGENTS.md` files only for non-obvious subtree-specific operating
  traps that a README or governance check cannot express.
- Keep generated run outputs out of `docs/`.
- Prefer short entry documents that route to specific references over long
  all-in-one guides.

## Reference Principles

This documentation strategy follows a few external practices:

- Addy Osmani's AGENTS.md guidance: keep context files focused on
  non-discoverable traps and operating decisions, not generated directory tours.
- Addy Osmani's agent spec guidance: include commands, testing, structure,
  style, workflow, and boundaries, but load them by task scope.
- Architecture fitness function practice: make architectural intent executable
  through checks such as `npm run fitness`.
- Hexagonal architecture: keep business logic in the core and isolate external
  integration through ports and adapters.
