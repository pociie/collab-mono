# Artifact Plugins

`artifacts/plugins/**` owns independently versioned Plugin packages that expose
Skills and Tools as one discoverable capability unit. A package can project an
existing repository Artifact or own the stable profile for an external
provider surface. It does not create an additional binding contract between a
Plugin and a work loop.

## Responsibility Boundary

| Concern                | Plugin responsibility                                                                                          | Responsibility retained elsewhere                                                                  |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| discovery              | searchable front matter, positive and negative use cues, and capability ids                                    | task intent and current runtime facts                                                              |
| Skill exposure         | a Codex-compatible Skill projection and exact native or package-owned external-surface refs                    | procedure acceptance owned by the native Loop or active work loop                                  |
| Tool exposure          | exact Tool refs, contracts, ownership class, invocation kind, effect class, and safety hints                   | tool selection, capability admission, effect admission, and execution                              |
| quality                | a package-local use, evaluation, improvement, and retirement rubric                                            | outcome acceptance and reusable-source promotion                                                   |
| lifecycle              | package-local states, invalidation conditions, rollback, and retirement rules                                  | work-loop phase state and resource settlement                                                      |
| Codex compatibility    | exact Codex name/version projection, supported consumer surfaces, portability class, and compatibility rubric | installation, enablement, authentication, App Server initialization, and effective host policy     |
| progressive disclosure | the order in which discovery, descriptor, selected capability, native artifact, and runtime context are loaded | runtime context construction and memory retention                                                  |
| generated outputs      | declare where outputs must go and prohibit Plugin-local generation                                             | mutable state under `.collab/memory/**`; sanitized immutable evidence under `.collab/artifacts/**` |

Selection only identifies a qualified candidate package. It grants no Tool
invocation, runtime effect, approval, acceptance, integration, promotion, or
settlement authority.

## Package Membership And Task Discovery

Each declared capability has one ownership class and is either `required` or
`conditional`. `native_artifact` (the default for existing packages) projects
an exact Skill or Tool owned outside `artifacts/plugins`. `external_surface`
owns the stable provider profile and scoped Skill inside the package because
the installed binary, API, MCP server, or app has no repository-native
semantic owner. An external-surface profile is not a copied provider manual;
it records capability group, contracts, safety boundaries, freshness rules,
and runtime evidence requirements.

Required
members are indispensable to the package's cohesive purpose and must all exist
for that package version to qualify. Conditional members remain part of the
versioned package but are disclosed only for a matching work requirement.
Neither classification creates a dependency from a native Artifact back to its
Plugin, and neither implies loading or invoking every member.

When an accepted upstream requirement explicitly needs host packaging, bind an
exact package id and version and validate its required-member closure. When
packaging may help but no exact package is required, use the report-only
`artifacts/agent-loop/execution-preparation/plugin-capability-resolution/loop.yaml`.
When one native Skill or Tool is already sufficient, use it directly without
loading Plugin descriptors.

## Management Loop

Package lifecycle operations are coordinated by
`artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml`. That
report-only Loop discovers `plugin.md` front matter, binds only plausible
package descriptors, checks portfolio identity and host-name collisions,
joins package-local Checker and rubric evidence, and proposes one owner action
for authoring, qualification, extension, update, improvement, deprecation,
retirement, rollback, or drift reconciliation.

The Loop does not replace the contracts stored in each Plugin, keep a generated
catalog, or maintain consumer bindings. A package owns its local policy and
version; the management Loop owns only the reusable operation over those
package-local contracts. Mutable inventory and lifecycle events are scoped to
the active `.collab/memory/**` binding. A Workflow owner may publish sanitized
immutable results under `.collab/artifacts/<work>/<run>/**`.

Repository-wide conformance belongs to
`governance/artifacts/artifact-plugin-fitness.mjs`. It discovers each package's
declared local Checker and tests, runs the management-Loop and Workflow checks,
and is called by the central `governance/governance-fitness.mjs` entrypoint.
Package maintenance checks are not Tool capabilities and must not be added to
the Tool Capability Resolution checker registry.

Task-relative selection is deliberately separate from management. Plugin
Capability Resolution applies package-local discovery and rubric evidence and
returns exact-package, discoverable-package, direct-native, not-required, or
unresolved evidence. Artifact Reuse Resolution consumes qualified evidence for
cross-family planning. Tool Capability Resolution remains the only owner of an
exact Tool binding candidate.

## Adjacent Plugin Terms

This family is narrower than every repository use of the word "plugin":

- `apps/plugins/**` contains product UI and runtime bundles.
- `apps/components/generic-sub-domain/plugin-catalog/**` owns server-side
  catalog entries and the use cases that map activation reads to service slots;
  `apps/components/supporting-domain/plugin-catalog/**` owns its gRPC runtime
  process.
- `artifacts/plugins/**` packages repository-owned AI Skills and Tool
  capabilities for discovery, qualification, and lifecycle operation.

Neither application tree catalogs, qualifies, or activates an Artifact Plugin.
An integration that connects these concepts must be owned by an application
composition boundary; shared naming is not an implicit dependency.

## Artifact And Component Coverage

An Artifact Plugin packages only the Skills and Tools that need a cohesive,
independently operated capability surface. It does not absorb every Artifact
family or copy the control semantics of Loop Architecture.

| Native concern                                                               | Artifact Plugin projection                 | Membership rule                                              |
| ---------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------ |
| execution routing and requirement realization                                | `architecture/loop-architecture-control`   | routing Skill is required                                    |
| artifact reuse planning                                                      | `architecture/loop-architecture-control`   | reuse Skill and selection Checker are required               |
| domain work-pattern judgment                                                 | `architecture/loop-architecture-control`   | conditional on a domain/work-pattern question                |
| Tool need and candidate resolution                                           | `architecture/loop-architecture-control`   | conditional; exact Tool binding remains native-loop evidence |
| Loop conformance and governance baseline                                     | `architecture/loop-architecture-assurance` | assurance Skills and their read-only Checkers are required   |
| explicit `.loopop`, Component, Composition, and algorithm assurance          | `architecture/loop-architecture-assurance` | conditional on the selected assurance need                   |
| topology, agentic architecture, coordination, queueing, and adaptive control | no copied Plugin contract                  | use the native Components and their validation directly      |

This split makes the mandatory package closure explicit while leaving
task-specific capability choice to Plugin Capability Resolution. A new Plugin
may extend the portfolio without changing a shared protocol or generated
catalog.

## Package Shape

```text
artifacts/plugins/<domain>/<plugin-id>/
  .codex-plugin/plugin.json       # Codex host projection
  README.md                       # package-local operating guide
  plugin.md                       # discovery front matter
  artifact-plugin.json            # provider-neutral capability descriptor
  artifact-plugin.schema.json     # descriptor contract owned by this package
  plugin-use-rubric.json          # use/evaluate/improve/retire rubric
  plugin-operation-policy.md      # lifecycle and output-boundary policy
  skills/<plugin-skill>/SKILL.md  # thin host router
  scripts/                        # package-local validation only
```

The visible capability split is `skills/` plus
`artifact-plugin.json#capabilities.tools`. A `native_artifact` repository
script remains owned at its native path; copying it into a Plugin would fork
semantics. An `external_surface` capability instead points to the profile and
rubric inside its owning package; live binaries, sessions, credentials, and
provider state remain runtime facts. If a Plugin later provides a callable MCP server or app, it
uses Codex-native `.mcp.json` or `.app.json` projection files and declares that
exposure explicitly. A large tree split by schema, rubric, lifecycle, and
exposure feature is intentionally avoided: these are package-level contracts,
not independently operated products.

There is no shared `protocol/`, generated catalog, or central package-use
rubric. Each `<plugin-id>` is independently versioned, validated, improved,
rolled back, and retired with the contracts stored at its root. The separate
management-owned timing rubric judges whether a boundary should exist; it does
not define how a package is used. This lets another Plugin evolve without
synchronizing against a global schema release.

Across packages, the management Loop compares capability identities as
`<plugin-id>:<kind>:<capability-id>`. Multiple Plugins may reference the same
native Skill or Tool without taking ownership of it. Duplicate Plugin ids and
conflicting host package names are blocking portfolio collisions; shared native
refs are composition evidence, not collisions.

## External Codex Consumer Compatibility

Every package declares `consumerCompatibility` in its own
`artifact-plugin.json` and validates it with its adjacent schema and use
rubric. The current packages support three distinct surfaces:

- a Codex Plugin host consumes `.codex-plugin/plugin.json` directly;
- an application embedding the Codex SDK controls a host runtime and must
  probe its current installation state; and
- a Codex App Server client initializes and observes its host runtime without
  requiring experimental Plugin-management methods.

All current packages are `repository_bound`: their Codex Skills may route to
native Artifacts outside the package. The consumer adapter therefore binds the
repository root, exact revision, Plugin installation state, and effective host
policy. It owns installation, enablement, authentication, settings, approvals,
and App Server client identity. None of those mutable facts belongs in Plugin
source.

The application boundary is also explicit. Product Plugins, the product Plugin
Catalog, and the product Tool runtime must not import Artifact Plugin
descriptors or treat reference-only Tool entries as callable. A dedicated
adapter or composition root may launch Codex and retain runtime receipts, but
it consumes host capabilities rather than converting `artifact-plugin.json`
into a product-domain contract. See
[`codex-consumer-compatibility.md`](codex-consumer-compatibility.md) for the
complete repository-owned contract.

## Progressive Disclosure

Consumers load only the context required for the current decision:

1. Read `plugin.md` front matter to decide whether the package is a candidate.
2. Read `artifact-plugin.json` to compare capability and host constraints.
3. Read only the selected package Skill or Tool entry and its contracts.
4. At use time, read the exact native Artifact or selected package-owned
   external-surface profile section referenced by that capability.
5. Construct task/run context from the active work loop and its memory space.

Do not load every Plugin member during discovery. Negative cues in front matter
are first-class routing inputs, and a Tool cannot be treated as callable merely
because it appears in the descriptor.

## Runtime Output Boundary

Plugin packages are immutable reusable source during a run. They must not own
a `generated/` directory, current lifecycle state, work assignments, prompts,
transcripts, private reasoning, secrets, credentials, runtime handles, or
provider session state.

- Mutable observations, lifecycle events, context amendments, and improvement
  hypotheses belong in the active `.collab/memory/**` source namespace.
- Sanitized, portable, immutable validation or evaluation evidence may be
  published under `.collab/artifacts/<work>/<run>/**` by the work-loop owner.
- Accepted reusable changes return through the package owner and produce a new
  qualified Plugin version; runtime evidence never mutates Plugin source by
  itself.

## Current Packages

- `architecture/loop-architecture-control`: unifies the native Skills and
  reference-only Tool used to route, assess reuse, apply work-pattern rubrics,
  and resolve Tool needs.
- `architecture/loop-architecture-assurance`: unifies Loop conformance,
  governance-baseline, explicit operation modeling, and high-level Component,
  Composition, and algorithm assurance without acquiring native ownership.
- `engineering/harbor-artifact-improvement`: unifies the repository-owned
  Harbor simulation, evaluation, and bounded-improvement Skills with their
  deterministic engineering Tools.
- `tooling/workspace-agent-operations`: owns Orca and Codex provider profiles
  for managed workspace, session, and orchestration work.
- `tooling/source-collaboration`: owns Git and GitHub profiles for local and
  hosted source collaboration.
- `tooling/container-build-delivery`: owns Docker, BuildKit, Buildx, and Bake
  profiles for build planning, construction, publication, and verification.

## External Tool Boundary Classification

Classify a command by the responsibility it introduces, not by the fact that a
binary name appears in an Artifact:

| Observed surface                                                | Classification                                 | Owner and reason                                                                                                                                                     |
| --------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Orca, Codex                                                     | external domain capability                     | `tooling/workspace-agent-operations`; these surfaces own mutable workspace, session, dispatch, or provider state                                                     |
| Git, GitHub CLI/API/MCP                                         | external domain capability                     | `tooling/source-collaboration`; local source state and hosted collaboration have independent identities and effects                                                  |
| Docker, BuildKit, Buildx, Bake                                  | external domain capability                     | `tooling/container-build-delivery`; build, cache, output, registry, and attestation effects require a cohesive safety rubric                                         |
| Node, Python, shell, npm/npx, Turbo                             | native Tool implementation mechanism           | remain an `invocationKind` of the repository-owned checker/generator unless a task depends on provider-specific package-registry or runtime administration semantics |
| `.loopop` and repository checker scripts                        | native Artifact capability                     | remain with their Component, Loop, or Skill owner and may be projected as `native_artifact`                                                                          |
| Prisma, NestJS, database or application SDKs                    | module adapter/domain dependency               | remain in module architecture and composition; package them only if an independently operated external Tool surface is later required                                |
| AWS, Terraform, Kubernetes, or other names in research evidence | evidence source, not installed Tool capability | do not create a Plugin until active repository work requires a stable callable surface with separate state, effects, recovery, and lifecycle                         |

A new external Tool belongs in an existing package when it serves the same
domain purpose and can use the same mandatory rubric axes. Create another
package when it introduces an independently versioned capability purpose,
authority/effect boundary, target identity model, recovery policy, or host
projection. Mere command frequency is not a package boundary.

Concurrency is evaluated by the external domain resource, not by worktree or
session count. Source collaboration classifies path/generated writes separately
from serialized Git index/ref and integration effects; workspace-agent
operations preserves native scoped claims across provider placement; container
build delivery claims builders, caches, image identities, output groups, and
registry tags. The Plugin owns these reusable rubric axes, while the active
work loop owns runtime claims, effect admission, and settlement.

## Package Boundary Timing

The management-owned
`artifacts/agent-loop/management/artifact-plugin-lifecycle/rubrics/plugin-boundary-timing.rubric.json`
is applied only when a package is authored, extended, split, or merged. It
separates mandatory ownership, cohesion, lifecycle, contract, validation,
authority, and output-boundary axes from qualifying discovery/composition/reuse
axes and later comparative/observational evidence. No weighted score can hide
a failed mandatory axis.

| Audited candidate                                                             | Current disposition                                         | Reassessment boundary                                                                                        |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Loop conformance, governance, operation modeling, and architecture validation | `package_now` as `architecture/loop-architecture-assurance` | requalify on native member, contract, host, or rubric change                                                 |
| shared-worktree and GitHub issue native procedures                            | `defer_until_trigger`                                       | reconsider after stable `agent-loop/v2` procedure contracts or recurring cross-capability discovery evidence |
| design editor, design source, and visual parity Loops                         | `defer_until_trigger`                                       | require lifecycle hardening, `agent-loop/v2`, package-local validation, and a second consumer                |
| runtime-context discovery and execution supervision                           | `defer_until_trigger`                                       | require `agent-loop/v2` and proof that mutable runtime state remains outside the package                     |
| cross-cutting engineering Skills and mandatory lifecycle Hooks                | `retain_native_direct`                                      | direct native discovery and lifecycle attachment remain the smaller boundary                                 |
| provider names appearing only in research evidence                            | `reject_packaging`                                          | reassess as a new candidate only when a stable callable surface exists                                       |

The detailed objective-scoped assessment lives in `.collab/memory/**`, not in
the Plugin source tree. These dispositions provide decision support and grant
no source, installation, Tool, effect, or acceptance authority.

## Architecture Assessment And Enforced Response

The external-tool refactor applies the repository's non-compensatory
engineering evaluation style. Every tooling package evaluates `domain_fit`,
`least_capability`, `surface_freshness`, `target_identity`,
`state_axis_separation`, `authority_effect`, `recovery_reversibility`,
`evidence_privacy`, and `settlement_postcondition`. One failed mandatory axis
cannot be offset by a weighted total. Each domain package adds its own mandatory
collision/resource/output axes; those axes also remain non-compensatory.

| Finding                                                                                | Risk                                                                                                            | Enforced response                                                                                                                           |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| six-mode routing embedded provider profile IDs                                         | high-level architecture selected vendors before task-relative discovery                                         | command families now express provider-neutral capabilities and defer Plugin discovery and Tool binding to their separate Loops              |
| external-tool context selected Knowledge pages and admitted only Orca, Git, and GitHub | capability ownership was duplicated and Codex/container surfaces could not be represented honestly              | context records now bind a Plugin ID/profile revision and support Orca, Codex, Git, GitHub, and Docker                                      |
| lifecycle and discovery validators assumed every capability was owned outside Plugins  | a package could not truthfully own an external provider profile                                                 | `native_artifact` and `external_surface` ownership classes now have opposite, validated path boundaries                                     |
| Orca execution instructions lived in the general Agent Skill tree                      | provider procedure, profile, and lifecycle could drift independently                                            | the Skill and prompt contract are package-local to `tooling/workspace-agent-operations`                                                     |
| Node/Python/npm command frequency resembled external domain use                        | creating runtime-by-runtime Plugins would fragment native checker ownership                                     | language/toolchain executors remain invocation mechanisms unless a separate registry/runtime administration domain is selected              |
| provider output could be mistaken for reusable Plugin content                          | credentials, handles, mutable state, and generated evidence could leak into source packages                     | all packages prohibit `generated/`, keep mutable state in `.collab/memory/**`, and leave sanitized publication to the active workflow owner |
| physical worktree count was treated as the concurrency policy                          | disjoint scoped work was blocked while shared Git, builder, cache, or provider effects remained underclassified | package rubrics classify domain resources and Tool effects; native scoped claims admit source writes and shared effects serialize           |

Validate a package with the checker and tests stored inside that package. The
package README contains its exact commands. Validate the complete Plugin
portfolio and management boundary with:

```sh
node governance/artifacts/artifact-plugin-fitness.mjs
```
