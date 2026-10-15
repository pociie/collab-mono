# Artifact Plugin Lifecycle Management

## Purpose

This management Loop owns the reusable operation for discovering and assessing
Artifact Plugin packages under `artifacts/plugins/**`. It binds one requested
operation to package-local contracts, cross-package collision evidence, a
proposed lifecycle transition, and one named owner action. It does not own a
Plugin's packaged Skill or Tool semantics, invoke a capability, edit package
source, publish a host package, or approve a transition.

The managed unit is one independently versioned Plugin directory. The Loop is
portfolio-aware but does not create a shared Plugin protocol, global schema,
consumer binding registry, or generated catalog.

## Responsibility Boundary

| Owner                                     | Owns                                                                                                                                                                       | Must not own                                                                                                                  |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `artifacts/plugins/<domain>/<plugin-id>/` | discovery front matter, provider-neutral descriptor, Codex/host projections and consumer-compatibility declaration, package-local schema, rubric, lifecycle policy, local Checkers, and external-surface profiles | native Artifact meaning, consumer bindings, host installation/configuration, live invocation state, or generated runtime output |
| this management Loop                      | operation intake, bounded portfolio discovery, collision analysis, package-contract binding, lifecycle proposal, independent decision validation, and owner routing        | package source, local rubric meaning, capability selection, effect admission, acceptance, distribution, or retirement effects |
| Plugin Capability Resolution              | requirement-relative exact-package, discovery, direct-native, and not-required decisions using package-local rubrics                                                       | Plugin lifecycle, Tool invocation, effects, or consumer bindings                                                              |
| Artifact Reuse Resolution                 | cross-family candidate normalization and reusable-Artifact coverage planning                                                                                               | Plugin discovery operation, package lifecycle, version transitions, or package repair                                         |
| Tool Capability Resolution                | least-sufficient exact Tool binding and effect boundary                                                                                                                    | Plugin qualification, packaging, installation, or lifecycle                                                                   |
| project governance                        | repository-wide Plugin package shape, prohibited central roots, and execution of package-local plus management-boundary checks                                             | Plugin discovery, capability invocation, local rubric semantics, or lifecycle decisions                                       |
| Loop Architecture Composition             | inter-component order and injected candidate families                                                                                                                      | Plugin inventory, package ownership, or lifecycle state                                                                       |
| active Workflow                           | inter-Loop order, typed handoff, joins, and convergence                                                                                                                    | Loop-local stages, Plugin policy, or runtime memory contents                                                                  |
| native Skill/Tool owner                   | capability semantics, contracts, implementation, and acceptance criteria                                                                                                   | Plugin portfolio decisions                                                                                                    |

Selection, qualification, and a clean validation report all have
`authorityEffect: none`.

## Operation Model

The closed operation vocabulary is:

- `discover`: return a bounded package candidate set from front matter;
- `author`: assess a proposed new package identity and minimum package-local
  contract;
- `qualify`: evaluate an exact package version with its own Checker and rubric;
- `extend`: add a Skill, Tool, MCP server, app, or host projection without
  changing the package's declared purpose silently;
- `update`: revise existing package metadata, policy, or member refs and require
  a new version plus requalification;
- `improve`: route observed selection or operation failures to the smallest
  native or package owner;
- `deprecate`: propose a bounded deprecation with replacement and active-use
  settlement evidence;
- `retire`: propose removal or projection revocation only after active uses and
  evidence retention are settled;
- `rollback`: propose the last qualified version and invalidate the failed host
  projection receipt;
- `reconcile`: classify descriptor, native member, host, Checker, or rubric
  drift without repairing it.

Every non-discovery operation binds an exact Plugin id and package ref. Package
identity is the path below `artifacts/plugins/`; capability comparison uses the
external key `<plugin-id>:<kind>:<capability-id>`. The same native Skill or Tool
may be referenced by more than one Plugin; this is composition, not ownership.
Duplicate Plugin ids or conflicting host package names are blocking collisions.

## Progressive Discovery

1. Enumerate only package-level `plugin.md` files within the bounded Plugin
   root.
2. Read front matter and apply positive, indirect, and negative cues.
3. Load `artifact-plugin.json` only for plausible candidates.
4. Bind only the selected capability entries and package-local contracts.
5. Load an exact native Skill or Tool contract only when a later work Loop
   selects that capability.

The discovery inventory is an objective-scoped runtime projection. Mutable
inventory, current lifecycle events, retries, and improvement hypotheses live
under the source-namespaced `.collab/memory/**` binding. Sanitized immutable
validation evidence may be published under
`.collab/artifacts/<work>/<run>/**` by the active Workflow owner. Neither is a
Plugin source catalog, and `artifacts/plugins/**/generated/` is prohibited.

## Package Qualification And Lifecycle

The management Loop does not define a universal Plugin rubric or lifecycle
schema. For each selected package it binds the package's own:

- `plugin.md` discovery front matter;
- `.codex-plugin/plugin.json` or other declared host projection;
- `artifact-plugin.json` descriptor and adjacent schema;
- use/evaluation/improvement/retirement rubric;
- lifecycle and output-boundary policy; and
- package-local Checker and negative tests.

Qualification is non-compensatory. A failed mandatory criterion, dishonest host
projection, invalid `native_artifact` or `external_surface` ownership boundary,
Plugin-local generated state, missing
version alignment, or blocking identity collision cannot be offset by a score.
Observed precision/recall, false-positive/false-negative cases, context cost,
and drift may motivate an improvement, but cannot update or promote a package.

Codex consumer compatibility is one package-local mandatory axis. It checks
exact repository/host identity and version alignment, honest capability
exposure, repository-bound context, consumer-owned runtime configuration, and
the absence of a dependency on experimental Plugin-management methods. A
manifest, portability, SDK/App Server surface, or host-policy change invalidates
prior compatibility evidence and enters this Loop as package drift. The Loop
may propose requalification or a versioned update; it never installs the
Plugin, rewrites consumer configuration, or records a durable consumer binding.

### Boundary Timing Rubric

Before an `author`, `extend`, split, or merge proposal changes a package
boundary, apply
`rubrics/plugin-boundary-timing.rubric.json`. This management rubric decides
whether packaging is timely; it does not replace the selected package's own use
and lifecycle rubric.

Apply its axes only at their last responsible stage:

1. during discovery, test cohesive purpose, host-discovery value,
   multi-capability composition value, and independent consumer evidence;
2. before authoring or splitting, prove native semantic ownership,
   independent lifecycle, contract readiness, state/effect/authority
   separation, and runtime-output exclusion;
3. before qualification, require package-local validation closure and current
   member contracts; and
4. after observed use, compare context reduction, overlap cost, recurrence, and
   contract maturity.

The closed dispositions are `package_now`, `extend_existing_now`,
`defer_until_trigger`, `retain_native_direct`, and `reject_packaging`.
Mandatory and qualifying failures cannot be compensated by comparative or
observational evidence. A deferred candidate must name an exact reassessment
trigger. `package_now` is eligibility evidence only: it grants no source
mutation, qualification, installation, capability admission, or acceptance.

Objective-scoped assessments belong under the bound `.collab/memory/**`
namespace. They are not copied into a Plugin, promoted to a generated catalog,
or treated as durable consumer bindings. Only stable rubric, schema, Checker,
and test contracts live with this management Loop.

A proposed transition is only eligible for owner review when its package-local
policy ref, evidence refs, source and candidate versions, validation results,
active-use settlement where applicable, rollback, and unresolved facts are
explicit. The package owner performs an accepted source change and publishes a
new qualified version through a separately admitted engineering workflow.

## Workflow Use

Use the report-only
`artifacts/workflows/plugin-management/artifact-plugin-lifecycle-round/workflow.json`
when an operation needs an objective-scoped Working Memory binding. The
Workflow supplies only the operation request and metadata-only memory binding;
this Loop retains discovery, qualification, lifecycle, and settlement meaning.

Ordinary task execution does not run this management Loop simply because a
Plugin is selected. Task-relative Plugin discovery is owned by
`artifacts/agent-loop/execution-preparation/plugin-capability-resolution/loop.yaml`;
Artifact Reuse Resolution consumes its qualified candidate evidence, and an
exact Tool still requires Tool Capability Resolution and separate effect
admission.

## Instruction And Evaluation Boundary

The operating Skill keeps only stable decision rules and uses progressive
disclosure. Any material model-backed specialization must bind a report-only
Prompt Engineering Contract through
`artifacts/agent-loop/execution-preparation/prompt-assistance/` and
`knowledge:ai:prompt-design-quality-engineering`. Prompt bodies, transcripts,
private reasoning, provider handles, and mutable evaluation state remain in the
runtime-private namespace. Discovery quality is evaluated with direct,
indirect, and negative cases from each package rubric; one changed metadata
field is compared at a time, and a repeated unchanged failure fingerprint
stops the revision.

## Validation

```sh
node governance/artifacts/artifact-plugin-fitness.mjs

node artifacts/agent-loop/management/artifact-plugin-lifecycle/scripts/check_plugin_boundary_assessment.cjs
node artifacts/agent-loop/management/artifact-plugin-lifecycle/scripts/test_check_plugin_boundary_assessment.cjs

python3 artifacts/agent-loop/management/artifact-plugin-lifecycle/scripts/check_artifact_plugin_lifecycle.py \
  --plugins-root artifacts/plugins \
  --request artifacts/agent-loop/management/artifact-plugin-lifecycle/examples/artifact-plugin-operation-request.example.json \
  --decision artifacts/agent-loop/management/artifact-plugin-lifecycle/examples/artifact-plugin-lifecycle-decision.example.json

python3 artifacts/agent-loop/management/artifact-plugin-lifecycle/scripts/test_check_artifact_plugin_lifecycle.py
node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs
node artifacts/workflows/spec/scripts/check_workflow_composition_v2.cjs
```

The project-governance entrypoint discovers and runs the package-local checks;
the remaining commands are focused diagnostics for this Loop. None are Tool
Capability Resolution registry entries. Passing validation proves bounded
structural invariants only. It grants no source, capability, host, acceptance,
distribution, or lifecycle-transition authority.
